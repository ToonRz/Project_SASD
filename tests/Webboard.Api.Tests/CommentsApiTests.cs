using System.Net;
using System.Net.Http.Json;
using System.Text.Json;

namespace Webboard.Api.Tests;

[Collection("Database")]
public class CommentsApiTests(WebboardApiFactory factory) : IAsyncLifetime
{
    private readonly HttpClient _client = factory.CreateClient();

    public Task InitializeAsync() => factory.ResetDatabaseAsync();

    public Task DisposeAsync()
    {
        _client.Dispose();
        return Task.CompletedTask;
    }

    private static async Task<JsonElement> Json(HttpResponseMessage response) =>
        await response.Content.ReadFromJsonAsync<JsonElement>();

    private async Task<int> CreateTopicAsync()
    {
        var response = await _client.PostAsJsonAsync("/api/topics", new { authorName = "alice", title = "t", body = "b" });
        return (await Json(response)).GetProperty("id").GetInt32();
    }

    [Fact]
    public async Task Post_UnknownTopic_Returns404()
    {
        var response = await _client.PostAsJsonAsync("/api/topics/999/comments", new { authorName = "alice", body = "hi" });

        Assert.Equal(HttpStatusCode.NotFound, response.StatusCode);
        Assert.Equal("application/problem+json", response.Content.Headers.ContentType?.MediaType);
    }

    [Fact]
    public async Task Post_EmptyBody_Returns400WithBodyError()
    {
        var topicId = await CreateTopicAsync();

        var response = await _client.PostAsJsonAsync($"/api/topics/{topicId}/comments", new { authorName = "alice", body = "" });

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
        var errors = (await Json(response)).GetProperty("errors");
        Assert.Contains(errors.EnumerateObject(), p => p.Name.Equals("Body", StringComparison.OrdinalIgnoreCase));
    }

    [Theory]
    [InlineData(null)]
    [InlineData("  ")]
    [InlineData("aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa")] // 31 chars
    public async Task Post_InvalidAuthorName_Returns400WithAuthorNameError(string? authorName)
    {
        var topicId = await CreateTopicAsync();

        var response = await _client.PostAsJsonAsync($"/api/topics/{topicId}/comments", new { authorName, body = "hi" });

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
        var errors = (await Json(response)).GetProperty("errors");
        Assert.Contains(errors.EnumerateObject(), p => p.Name.Equals("AuthorName", StringComparison.OrdinalIgnoreCase));
    }

    [Fact]
    public async Task Post_Valid_Returns201WithTypedAuthorAndNullParent()
    {
        var topicId = await CreateTopicAsync();

        var response = await _client.PostAsJsonAsync(
            $"/api/topics/{topicId}/comments",
            new { authorName = " bob ", body = "hi" });

        Assert.Equal(HttpStatusCode.Created, response.StatusCode);
        var comment = await Json(response);
        Assert.Equal("bob", comment.GetProperty("authorName").GetString());
        Assert.Equal(JsonValueKind.Null, comment.GetProperty("parentCommentId").ValueKind);
        Assert.Equal(topicId, comment.GetProperty("topicId").GetInt32());
        Assert.Equal("hi", comment.GetProperty("body").GetString());
        Assert.False(string.IsNullOrEmpty(response.Headers.Location?.OriginalString));
    }

    [Fact]
    public async Task Post_ReplyToExistingComment_Returns201WithParentCommentId()
    {
        var topicId = await CreateTopicAsync();
        var parentRes = await _client.PostAsJsonAsync($"/api/topics/{topicId}/comments", new { authorName = "alice", body = "parent" });
        var parentId = (await Json(parentRes)).GetProperty("id").GetInt32();

        var replyRes = await _client.PostAsJsonAsync(
            $"/api/topics/{topicId}/comments",
            new { authorName = "bob", body = "child", parentCommentId = parentId });

        Assert.Equal(HttpStatusCode.Created, replyRes.StatusCode);
        var reply = await Json(replyRes);
        Assert.Equal(parentId, reply.GetProperty("parentCommentId").GetInt32());
    }

    [Fact]
    public async Task Post_ReplyToUnknownOrOtherTopicParent_Returns400WithParentCommentIdError()
    {
        var topic1 = await CreateTopicAsync();
        var topic2 = await CreateTopicAsync();
        var parentRes = await _client.PostAsJsonAsync($"/api/topics/{topic1}/comments", new { authorName = "alice", body = "in topic 1" });
        var parentId = (await Json(parentRes)).GetProperty("id").GetInt32();

        var badReply = await _client.PostAsJsonAsync(
            $"/api/topics/{topic2}/comments",
            new { authorName = "bob", body = "cross-topic", parentCommentId = parentId });

        Assert.Equal(HttpStatusCode.BadRequest, badReply.StatusCode);
        var errors = (await Json(badReply)).GetProperty("errors");
        Assert.Contains(errors.EnumerateObject(), p => p.Name.Equals("ParentCommentId", StringComparison.OrdinalIgnoreCase));
    }

    [Fact]
    public async Task TwoComments_AreReturnedOldestFirstAndCounted()
    {
        var topicId = await CreateTopicAsync();
        await _client.PostAsJsonAsync($"/api/topics/{topicId}/comments", new { authorName = "alice", body = "first" });
        await _client.PostAsJsonAsync($"/api/topics/{topicId}/comments", new { authorName = "bob", body = "second" });

        var detail = await Json(await _client.GetAsync($"/api/topics/{topicId}"));
        var list = await Json(await _client.GetAsync("/api/topics"));

        var comments = detail.GetProperty("comments").EnumerateArray().ToList();
        Assert.Equal(["first", "second"], comments.Select(c => c.GetProperty("body").GetString()));
        Assert.Equal(["alice", "bob"], comments.Select(c => c.GetProperty("authorName").GetString()));
        Assert.Equal(2, list[0].GetProperty("commentCount").GetInt32());
    }
}
