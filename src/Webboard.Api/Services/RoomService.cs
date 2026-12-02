using Microsoft.EntityFrameworkCore;
using Webboard.Api.Dtos;
using Webboard.DataAccess;

namespace Webboard.Api.Services;

public class RoomService(WebboardDbContext db)
{
    public async Task<IReadOnlyList<RoomDto>> ListAsync() =>
        await db.Rooms
            .AsNoTracking()
            .OrderBy(r => r.Id)
            .Select(r => new RoomDto(
                r.Id,
                r.Name,
                r.Description,
                r.Color,
                r.Icon,
                r.Sticker,
                r.Topics.Count))
            .ToListAsync();
}
