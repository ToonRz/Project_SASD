using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using Microsoft.Extensions.DependencyInjection;
using Webboard.DataAccess;
using Webboard.DataAccess.Entities;

namespace Webboard.Api.Tests;

[Collection("Database")]
public class TopicsApiTests(WebboardApiFactory factory) : IAsyncLifetime
{
    private readonly HttpClient _client = factory.CreateClient();

    public Task InitializeAsync() => factory.ResetDatabaseAsync();

    public Task DisposeAsync()
    {
        _client.Dispose();
        return Task.CompletedTask;
    }

    private Task<HttpResponseMessage> PostTopicAsync(object body) => _client.PostAsJsonAsync("/api/topics", body);

    private static async Task<JsonElement> Json(HttpResponseMessage response) =>
        await response.Content.ReadFromJsonAsync<JsonElement>();

    private static void AssertFieldError(JsonElement problem, string field) =>
        Assert.Contains(problem.GetProperty("errors").EnumerateObject(), p => p.Name.Equals(field, StringComparison.OrdinalIgnoreCase));

    [Fact]
    public async Task List_ReturnsTopicsNewestFirstWithCommentCount()
    {
        Assert.Equal(HttpStatusCode.Created, (await PostTopicAsync(new { authorName = "alice", title = "first", body = "b" })).StatusCode);
        Assert.Equal(HttpStatusCode.Created, (await PostTopicAsync(new { authorName = "alice", title = "second", body = "b" })).StatusCode);
        await AddCommentsAsync(topicId: 1, count: 3);

        var response = await _client.GetAsync("/api/topics");

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        var items = (await Json(response)).EnumerateArray().ToList();
        Assert.Equal(["second", "first"], items.Select(i => i.GetProperty("title").GetString()));
        Assert.Equal([0, 3], items.Select(i => i.GetProperty("commentCount").GetInt32()));
        Assert.Equal("alice", items[0].GetProperty("authorName").GetString());
    }

    [Fact]
    public async Task Get_UnknownTopic_Returns404ProblemJson()
    {
        var response = await _client.GetAsync("/api/topics/999");

        Assert.Equal(HttpStatusCode.NotFound, response.StatusCode);
        Assert.Equal("application/problem+json", response.Content.Headers.ContentType?.MediaType);
    }

    [Fact]
    public async Task Get_ExistingTopic_ReturnsDetailWithBodyAndComments()
    {
        await PostTopicAsync(new { authorName = "alice", title = "t", body = "the body" });

        var response = await _client.GetAsync("/api/topics/1");

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        var detail = await Json(response);
        Assert.Equal("the body", detail.GetProperty("body").GetString());
        Assert.Equal("alice", detail.GetProperty("authorName").GetString());
        Assert.Equal(0, detail.GetProperty("comments").GetArrayLength());
    }

    [Theory]
    [InlineData(null)]
    [InlineData("")]
    [InlineData("   ")]
    public async Task Post_MissingOrBlankAuthorName_Returns400WithAuthorNameError(string? authorName)
    {
        var response = await PostTopicAsync(new { authorName, title = "t", body = "b" });

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
        AssertFieldError(await Json(response), "AuthorName");
    }

    [Fact]
    public async Task Post_AuthorNameOf31Chars_Returns400()
    {
        var response = await PostTopicAsync(new { authorName = new string('a', 31), title = "t", body = "b" });

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
        AssertFieldError(await Json(response), "AuthorName");
    }

    [Fact]
    public async Task Post_EmptyTitle_Returns400WithTitleError()
    {
        var response = await PostTopicAsync(new { authorName = "alice", title = "", body = "b" });

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
        AssertFieldError(await Json(response), "Title");
    }

    [Fact]
    public async Task Post_TitleOf201Chars_Returns400()
    {
        var response = await PostTopicAsync(new { authorName = "alice", title = new string('a', 201), body = "b" });

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
    }

    [Fact]
    public async Task Post_Valid_Returns201WithLocationAndTrimmedAuthorName()
    {
        var response = await PostTopicAsync(new { authorName = "  alice  ", title = "hello", body = "world" });

        Assert.Equal(HttpStatusCode.Created, response.StatusCode);
        var created = await Json(response);
        var id = created.GetProperty("id").GetInt32();
        Assert.Equal($"/api/topics/{id}", response.Headers.Location?.OriginalString);
        Assert.Equal("alice", created.GetProperty("authorName").GetString());
        Assert.Equal("hello", created.GetProperty("title").GetString());
        Assert.Equal(0, created.GetProperty("commentCount").GetInt32());
    }

    [Fact]
    public async Task RoomsAndTags_AndTopicFilters_WorkEndToEnd()
    {
        var res1 = await PostTopicAsync(new
        {
            authorName = "alice",
            roomId = 3,
            title = "EF Core migration tips",
            body = "Always pull main first",
            tags = new[] { "#EF Core", "DotNet", "dotnet" },
        });
        Assert.Equal(HttpStatusCode.Created, res1.StatusCode);
        var t1 = await Json(res1);
        Assert.Equal(3, t1.GetProperty("roomId").GetInt32());
        Assert.Equal(["dotnet", "ef-core"], t1.GetProperty("tags").EnumerateArray().Select(e => e.GetString()).ToList());

        var res2 = await PostTopicAsync(new { authorName = "bob", roomId = 4, title = "ข้าวมันไก่สามย่าน", body = "เปิดดึก", tags = new[] { "รีวิว" } });
        Assert.Equal(HttpStatusCode.Created, res2.StatusCode);

        var rooms = (await Json(await _client.GetAsync("/api/rooms"))).EnumerateArray().ToList();
        Assert.Equal(6, rooms.Count);
        Assert.Equal(1, rooms.Single(r => r.GetProperty("id").GetInt32() == 3).GetProperty("topicCount").GetInt32());

        var tags = (await Json(await _client.GetAsync("/api/tags"))).EnumerateArray().ToList();
        Assert.Equal(3, tags.Count);

        var byRoom = (await Json(await _client.GetAsync("/api/topics?roomId=3"))).EnumerateArray().ToList();
        Assert.Single(byRoom);
        Assert.Equal("EF Core migration tips", byRoom[0].GetProperty("title").GetString());

        var byTag = (await Json(await _client.GetAsync("/api/topics?tag=ef-core"))).EnumerateArray().ToList();
        Assert.Single(byTag);

        var byQuery = (await Json(await _client.GetAsync("/api/topics?q=ข้าวมันไก่"))).EnumerateArray().ToList();
        Assert.Single(byQuery);
        Assert.Equal(4, byQuery[0].GetProperty("roomId").GetInt32());
    }

    [Fact]
    public async Task Post_InvalidRoomIdOrTooManyTags_Returns400()
    {
        var badRoom = await PostTopicAsync(new { authorName = "alice", roomId = 999, title = "t", body = "b" });
        Assert.Equal(HttpStatusCode.BadRequest, badRoom.StatusCode);
        AssertFieldError(await Json(badRoom), "RoomId");

        var tooManyTags = await PostTopicAsync(new
        {
            authorName = "alice",
            roomId = 1,
            title = "t",
            body = "b",
            tags = new[] { "a", "b", "c", "d", "e", "f" },
        });
        Assert.Equal(HttpStatusCode.BadRequest, tooManyTags.StatusCode);
        AssertFieldError(await Json(tooManyTags), "Tags");
    }

    private async Task AddCommentsAsync(int topicId, int count)
    {
        using var scope = factory.Services.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<WebboardDbContext>();
        for (var i = 0; i < count; i++)
        {
            db.Comments.Add(new Comment { TopicId = topicId, AuthorName = "bob", Body = $"c{i}", CreatedAt = DateTime.UtcNow });
        }

        await db.SaveChangesAsync();
    }
}
