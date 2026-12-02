using System.ComponentModel.DataAnnotations;

namespace Webboard.Api.Dtos;

/// <summary>AuthorName is the username the user typed; it is not verified (ADR-username-identity).</summary>
public record CreateCommentRequest(
    [Required, MaxLength(30)] string AuthorName,
    [Required] string Body,
    int? ParentCommentId = null);
