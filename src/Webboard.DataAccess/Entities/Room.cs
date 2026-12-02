namespace Webboard.DataAccess.Entities;

public class Room
{
    public int Id { get; set; }
    public required string Name { get; set; }
    public required string Description { get; set; }
    public required string Color { get; set; }
    public required string Icon { get; set; }
    public string? Sticker { get; set; }
    public List<Topic> Topics { get; set; } = [];
}
