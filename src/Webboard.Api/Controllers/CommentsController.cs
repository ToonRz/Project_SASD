using Microsoft.AspNetCore.Mvc;
using Webboard.Api.Dtos;
using Webboard.Api.Services;

namespace Webboard.Api.Controllers;

[ApiController]
[Route("api/topics/{topicId:int}/comments")]
public class CommentsController(CommentService comments) : ControllerBase
{
    [HttpPost]
    public async Task<ActionResult<CommentDto>> Create(int topicId, CreateCommentRequest request)
    {
        var comment = await comments.CreateAsync(topicId, request);
        // There is no single-comment endpoint; the comment is read as part of its topic.
        return comment is null
            ? Problem(statusCode: StatusCodes.Status404NotFound, detail: "Topic not found.")
            : Created($"/api/topics/{topicId}", comment);
    }
}
