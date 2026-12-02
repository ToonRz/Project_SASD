namespace Webboard.DataAccess.Entities;

public class Tag
{
    public int Id { get; set; }
    public required string Name { get; set; }
    public List<TopicTag> TopicTags { get; set; } = [];
}
