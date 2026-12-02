using Microsoft.AspNetCore.Mvc;
using Webboard.Api.Dtos;
using Webboard.Api.Services;

namespace Webboard.Api.Controllers;

[ApiController]
[Route("api/rooms")]
public class RoomsController(RoomService rooms) : ControllerBase
{
    [HttpGet]
    public async Task<IReadOnlyList<RoomDto>> List() => await rooms.ListAsync();
}
