using Microsoft.AspNetCore.Mvc;
using Webboard.Api.Dtos;
using Webboard.Api.Services;

namespace Webboard.Api.Controllers;

[ApiController]
[Route("api/tags")]
public class TagsController(TagService tags) : ControllerBase
{
    [HttpGet]
    public async Task<IReadOnlyList<TagDto>> List() => await tags.ListAsync();
}
