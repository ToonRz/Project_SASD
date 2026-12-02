using Microsoft.AspNetCore.Mvc;
using Webboard.Api.Dtos;
using Webboard.Api.Services;

namespace Webboard.Api.Controllers;

[ApiController]
[Route("api/topics")]
public class TopicsController(TopicService topics) : ControllerBase
{
    [HttpGet]
    public async Task<IReadOnlyList<TopicSummaryDto>> List(
        [FromQuery] int? roomId = null,
        [FromQuery] string? tag = null,
        [FromQuery] string? q = null) =>
        await topics.ListAsync(roomId, tag, q);

    [HttpGet("{id:int}")]
    public async Task<ActionResult<TopicDetailDto>> Get(int id)
    {
        var topic = await topics.GetAsync(id);
        return topic is null ? Problem(statusCode: StatusCodes.Status404NotFound, detail: "Topic not found.") : topic;
    }

    [HttpPost]
    public async Task<ActionResult<TopicSummaryDto>> Create(CreateTopicRequest request)
    {
        var (topic, errors) = await topics.CreateAsync(request);
        if (errors is not null)
        {
            return ValidationProblem(new ValidationProblemDetails(errors));
        }

        return Created($"/api/topics/{topic!.Id}", topic);
    }
}
