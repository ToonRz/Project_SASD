namespace Webboard.DataAccess.Entities;

public class Topic
{
    public int Id { get; set; }
    public int RoomId { get; set; } = 1;
    public Room Room { get; set; } = null!;
    public required string AuthorName { get; set; }
    public required string Title { get; set; }
    public required string Body { get; set; }
    public DateTime CreatedAt { get; set; }
    public List<Comment> Comments { get; set; } = [];
    public List<TopicTag> TopicTags { get; set; } = [];
}
