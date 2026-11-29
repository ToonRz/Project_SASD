using Microsoft.EntityFrameworkCore;
using Webboard.Api.Dtos;
using Webboard.DataAccess;
using Webboard.DataAccess.Entities;

namespace Webboard.Api.Services;

public class TopicService(WebboardDbContext db, TimeProvider time)
{
    public async Task<IReadOnlyList<TopicSummaryDto>> ListAsync() =>
        await db.Topics
            .AsNoTracking()
            .OrderByDescending(t => t.CreatedAt).ThenByDescending(t => t.Id)
            .Select(t => new TopicSummaryDto(t.Id, t.Title, t.AuthorName, t.CreatedAt, t.Comments.Count))
            .ToListAsync();

    public Task<TopicDetailDto?> GetAsync(int id) =>
        db.Topics
            .AsNoTracking()
            .Where(t => t.Id == id)
            .Select(t => new TopicDetailDto(
                t.Id,
                t.Title,
                t.Body,
                t.AuthorName,
                t.CreatedAt,
                t.Comments
                    .OrderBy(c => c.CreatedAt).ThenBy(c => c.Id)
                    .Select(c => new CommentDto(c.Id, c.TopicId, c.ParentCommentId, c.AuthorName, c.Body, c.CreatedAt))
                    .ToList()))
            .SingleOrDefaultAsync();

    public async Task<TopicSummaryDto> CreateAsync(CreateTopicRequest request)
    {
        var topic = new Topic
        {
            AuthorName = request.AuthorName.Trim(),
            Title = request.Title.Trim(),
            Body = request.Body.Trim(),
            CreatedAt = time.GetUtcNow().UtcDateTime,
        };
        db.Topics.Add(topic);
        await db.SaveChangesAsync();

        return new TopicSummaryDto(topic.Id, topic.Title, topic.AuthorName, topic.CreatedAt, 0);
    }
}
