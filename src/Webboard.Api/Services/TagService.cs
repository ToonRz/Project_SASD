using Microsoft.EntityFrameworkCore;
using Webboard.Api.Dtos;
using Webboard.DataAccess;

namespace Webboard.Api.Services;

public class TagService(WebboardDbContext db)
{
    public async Task<IReadOnlyList<TagDto>> ListAsync() =>
        await db.Tags
            .AsNoTracking()
            .Where(t => t.TopicTags.Count > 0)
            .OrderByDescending(t => t.TopicTags.Count)
            .ThenBy(t => t.Name)
            .Select(t => new TagDto(t.Name, t.TopicTags.Count))
            .ToListAsync();
}
