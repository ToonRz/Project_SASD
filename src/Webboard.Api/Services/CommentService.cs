using Microsoft.EntityFrameworkCore;
using Webboard.Api.Dtos;
using Webboard.DataAccess;
using Webboard.DataAccess.Entities;

namespace Webboard.Api.Services;

public class CommentService(WebboardDbContext db, TimeProvider time)
{
    /// <summary>Returns null when the topic does not exist.</summary>
    public async Task<CommentDto?> CreateAsync(int topicId, CreateCommentRequest request)
    {
        if (!await db.Topics.AnyAsync(t => t.Id == topicId))
        {
            return null;
        }

        var comment = new Comment
        {
            TopicId = topicId,
            AuthorName = request.AuthorName.Trim(),
            ParentCommentId = null, // Reply is out of MVP scope (spec D13)
            Body = request.Body.Trim(),
            CreatedAt = time.GetUtcNow().UtcDateTime,
        };
        db.Comments.Add(comment);
        await db.SaveChangesAsync();

        return new CommentDto(comment.Id, comment.TopicId, comment.ParentCommentId, comment.AuthorName, comment.Body, comment.CreatedAt);
    }
}
