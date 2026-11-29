using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Infrastructure;
using Microsoft.EntityFrameworkCore.Migrations;
using Microsoft.Extensions.DependencyInjection;
using Webboard.DataAccess;

namespace Webboard.Api.Tests;

/// <summary>
/// RemoveAuthUseAuthorName must keep each existing topic/comment's author (app_user.username → author_name),
/// and its Down must be able to roll back a database that already holds rows.
/// </summary>
[Collection("Database")]
public class RemoveAuthMigrationTests(WebboardApiFactory factory) : IAsyncLifetime
{
    private const string BeforeRemoveAuth = "20261031073006_AddTopicAndComment";

    public Task InitializeAsync() => factory.ResetDatabaseAsync();

    // Leave the shared test database on the latest migration for the other tests.
    public async Task DisposeAsync()
    {
        using var scope = factory.Services.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<WebboardDbContext>();
        await db.Database.MigrateAsync();
        await factory.ResetDatabaseAsync();
    }

    [Fact]
    public async Task Up_CopiesUsernameIntoAuthorName_AndDown_RestoresUsers()
    {
        using var scope = factory.Services.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<WebboardDbContext>();
        var migrator = db.GetService<IMigrator>();

        await migrator.MigrateAsync(BeforeRemoveAuth);
        await db.Database.ExecuteSqlRawAsync("""
            INSERT INTO app_user (id, username, display_name, password_hash, two_factor_enabled, failed_login_count, created_at)
            VALUES (1, 'alice', 'Alice A.', 'x', true, 0, now()), (2, 'bob', 'Bob B.', 'x', true, 0, now());
            INSERT INTO topic (id, user_id, title, body, created_at) VALUES (1, 1, 't', 'b', now());
            INSERT INTO comment (id, topic_id, user_id, body, created_at) VALUES (1, 1, 2, 'c', now());
            """);

        await migrator.MigrateAsync();

        Assert.Equal("alice", await db.Topics.Select(t => t.AuthorName).SingleAsync());
        Assert.Equal("bob", await db.Comments.Select(c => c.AuthorName).SingleAsync());

        await migrator.MigrateAsync(BeforeRemoveAuth);

        var restored = await db.Database
            .SqlQueryRaw<string>("SELECT u.username AS \"Value\" FROM topic t JOIN app_user u ON u.id = t.user_id")
            .SingleAsync();
        Assert.Equal("alice", restored);
    }
}
