namespace Webboard.Api.Dtos;

public record RoomDto(
    int Id,
    string Name,
    string Description,
    string Color,
    string Icon,
    string? Sticker,
    int TopicCount);
