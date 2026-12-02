using System.ComponentModel.DataAnnotations;

namespace Webboard.Api.Dtos;

public record TopicSummaryDto(
    int Id,
    int RoomId,
    string RoomName,
    string RoomColor,
    string Title,
    string BodyExcerpt,
    string AuthorName,
    DateTime CreatedAt,
    int CommentCount,
    IReadOnlyList<string> Tags);

public record TopicDetailDto(
    int Id,
    int RoomId,
    string RoomName,
    string RoomColor,
    string Title,
    string Body,
    string AuthorName,
    DateTime CreatedAt,
    IReadOnlyList<string> Tags,
    IReadOnlyList<CommentDto> Comments);

/// <summary>AuthorName is the username the user typed; it is not verified (ADR-username-identity).</summary>
public record CreateTopicRequest(
    [Required, MaxLength(30)] string AuthorName,
    [Required, MaxLength(200)] string Title,
    [Required] string Body,
    int RoomId = 1,
    IReadOnlyList<string>? Tags = null);
