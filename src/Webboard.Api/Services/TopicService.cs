using System.Text.RegularExpressions;
using Microsoft.EntityFrameworkCore;
using Webboard.Api.Dtos;
using Webboard.DataAccess;
using Webboard.DataAccess.Entities;

namespace Webboard.Api.Services;

public partial class TopicService(WebboardDbContext db, TimeProvider time)
{
    private const int MaxTagsPerTopic = 5;
    private const int MaxTagLength = 30;
    private const int ExcerptMaxLength = 220;

    [GeneratedRegex(@"\s+")]
    private static partial Regex WhitespaceRegex();

    public static string NormalizeTag(string raw) =>
        WhitespaceRegex().Replace(raw.Trim().TrimStart('#'), "-").ToLowerInvariant();

    public async Task<IReadOnlyList<TopicSummaryDto>> ListAsync(int? roomId = null, string? tag = null, string? q = null)
    {
        var query = db.Topics.AsNoTracking().AsQueryable();

        if (roomId is int rid)
        {
            query = query.Where(t => t.RoomId == rid);
        }

        if (!string.IsNullOrWhiteSpace(tag))
        {
            var normalized = NormalizeTag(tag);
            query = query.Where(t => t.TopicTags.Any(tt => tt.Tag.Name == normalized));
        }

        if (!string.IsNullOrWhiteSpace(q))
        {
            var pattern = $"%{q.Trim()}%";
            query = query.Where(t => EF.Functions.ILike(t.Title, pattern) || EF.Functions.ILike(t.Body, pattern));
        }

        var rows = await query
            .OrderByDescending(t => t.CreatedAt).ThenByDescending(t => t.Id)
            .Select(t => new
            {
                t.Id,
                t.RoomId,
                RoomName = t.Room.Name,
                RoomColor = t.Room.Color,
                t.Title,
                t.Body,
                t.AuthorName,
                t.CreatedAt,
                CommentCount = t.Comments.Count,
                Tags = t.TopicTags.OrderBy(tt => tt.Tag.Name).Select(tt => tt.Tag.Name).ToList(),
            })
            .ToListAsync();

        return rows.Select(t => new TopicSummaryDto(
            t.Id,
            t.RoomId,
            t.RoomName,
            t.RoomColor,
            t.Title,
            MakeExcerpt(t.Body),
            t.AuthorName,
            t.CreatedAt,
            t.CommentCount,
            t.Tags)).ToList();
    }

    public Task<TopicDetailDto?> GetAsync(int id) =>
        db.Topics
            .AsNoTracking()
            .Where(t => t.Id == id)
            .Select(t => new TopicDetailDto(
                t.Id,
                t.RoomId,
                t.Room.Name,
                t.Room.Color,
                t.Title,
                t.Body,
                t.AuthorName,
                t.CreatedAt,
                t.TopicTags.OrderBy(tt => tt.Tag.Name).Select(tt => tt.Tag.Name).ToList(),
                t.Comments
                    .OrderBy(c => c.CreatedAt).ThenBy(c => c.Id)
                    .Select(c => new CommentDto(c.Id, c.TopicId, c.ParentCommentId, c.AuthorName, c.Body, c.CreatedAt))
                    .ToList()))
            .SingleOrDefaultAsync();

    public async Task<(TopicSummaryDto? Topic, Dictionary<string, string[]>? Errors)> CreateAsync(CreateTopicRequest request)
    {
        var errors = new Dictionary<string, string[]>();

        var room = await db.Rooms.AsNoTracking().SingleOrDefaultAsync(r => r.Id == request.RoomId);
        if (room is null)
        {
            errors["RoomId"] = ["Room not found."];
        }

        var normalizedTags = (request.Tags ?? [])
            .Select(NormalizeTag)
            .Where(t => t.Length > 0)
            .Distinct()
            .ToList();

        if (normalizedTags.Count > MaxTagsPerTopic)
        {
            errors["Tags"] = [$"A topic can have at most {MaxTagsPerTopic} tags."];
        }
        else if (normalizedTags.Any(t => t.Length > MaxTagLength))
        {
            errors["Tags"] = [$"Each tag must be at most {MaxTagLength} characters."];
        }

        if (errors.Count > 0)
        {
            return (null, errors);
        }

        var existingTags = normalizedTags.Count == 0
            ? []
            : await db.Tags.Where(t => normalizedTags.Contains(t.Name)).ToListAsync();

        var tagMap = existingTags.ToDictionary(t => t.Name);
        var topic = new Topic
        {
            RoomId = request.RoomId,
            AuthorName = request.AuthorName.Trim(),
            Title = request.Title.Trim(),
            Body = request.Body.Trim(),
            CreatedAt = time.GetUtcNow().UtcDateTime,
        };

        foreach (var tagName in normalizedTags)
        {
            if (!tagMap.TryGetValue(tagName, out var tagEntity))
            {
                tagEntity = new Tag { Name = tagName };
                db.Tags.Add(tagEntity);
                tagMap[tagName] = tagEntity;
            }

            topic.TopicTags.Add(new TopicTag { Topic = topic, Tag = tagEntity });
        }

        db.Topics.Add(topic);
        await db.SaveChangesAsync();

        var orderedTags = normalizedTags.OrderBy(t => t, StringComparer.Ordinal).ToList();
        return (
            new TopicSummaryDto(
                topic.Id,
                room!.Id,
                room.Name,
                room.Color,
                topic.Title,
                MakeExcerpt(topic.Body),
                topic.AuthorName,
                topic.CreatedAt,
                0,
                orderedTags),
            null);
    }

    private static string MakeExcerpt(string body) =>
        body.Length <= ExcerptMaxLength ? body : $"{body[..ExcerptMaxLength].TrimEnd()}…";
}
