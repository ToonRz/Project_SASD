using Microsoft.EntityFrameworkCore;
using Webboard.Api.Dtos;
using Webboard.DataAccess;
using Webboard.DataAccess.Entities;

namespace Webboard.Api.Services;

public class CommentService(WebboardDbContext db, TimeProvider time)
{
    public async Task<(CommentDto? Comment, bool TopicNotFound, Dictionary<string, string[]>? Errors)> CreateAsync(
        int topicId,
        CreateCommentRequest request)
    {
        if (!await db.Topics.AnyAsync(t => t.Id == topicId))
        {
            return (null, true, null);
        }

        if (request.ParentCommentId is int parentId)
        {
            var parentExistsInTopic = await db.Comments.AnyAsync(c => c.Id == parentId && c.TopicId == topicId);
            if (!parentExistsInTopic)
            {
                return (
                    null,
                    false,
                    new Dictionary<string, string[]>
                    {
                        ["ParentCommentId"] = ["Parent comment must belong to the same topic."],
                    });
            }
        }

        var comment = new Comment
        {
            TopicId = topicId,
            AuthorName = request.AuthorName.Trim(),
            ParentCommentId = request.ParentCommentId,
            Body = request.Body.Trim(),
            CreatedAt = time.GetUtcNow().UtcDateTime,
        };
        db.Comments.Add(comment);
        await db.SaveChangesAsync();

        return (
            new CommentDto(comment.Id, comment.TopicId, comment.ParentCommentId, comment.AuthorName, comment.Body, comment.CreatedAt),
            false,
            null);
    }
}
