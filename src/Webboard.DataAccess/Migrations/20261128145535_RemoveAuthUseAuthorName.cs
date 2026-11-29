using System;
using Microsoft.EntityFrameworkCore.Migrations;
using Npgsql.EntityFrameworkCore.PostgreSQL.Metadata;

#nullable disable

namespace Webboard.DataAccess.Migrations
{
    /// <inheritdoc />
    public partial class RemoveAuthUseAuthorName : Migration
    {
        /// <summary>
        /// Drops accounts (app_user) and stores the typed username directly on topic/comment.
        /// Existing rows keep their author: author_name is copied from app_user.username before the table goes.
        /// </summary>
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<string>(
                name: "author_name",
                table: "topic",
                type: "character varying(30)",
                maxLength: 30,
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "author_name",
                table: "comment",
                type: "character varying(30)",
                maxLength: 30,
                nullable: true);

            migrationBuilder.Sql("UPDATE topic t SET author_name = u.username FROM app_user u WHERE u.id = t.user_id;");
            migrationBuilder.Sql("UPDATE comment c SET author_name = u.username FROM app_user u WHERE u.id = c.user_id;");

            migrationBuilder.AlterColumn<string>(
                name: "author_name",
                table: "topic",
                type: "character varying(30)",
                maxLength: 30,
                nullable: false,
                oldClrType: typeof(string),
                oldType: "character varying(30)",
                oldMaxLength: 30,
                oldNullable: true);

            migrationBuilder.AlterColumn<string>(
                name: "author_name",
                table: "comment",
                type: "character varying(30)",
                maxLength: 30,
                nullable: false,
                oldClrType: typeof(string),
                oldType: "character varying(30)",
                oldMaxLength: 30,
                oldNullable: true);

            migrationBuilder.DropForeignKey(
                name: "fk_comment_users_user_id",
                table: "comment");

            migrationBuilder.DropForeignKey(
                name: "fk_topic_users_user_id",
                table: "topic");

            migrationBuilder.DropIndex(
                name: "ix_topic_user_id",
                table: "topic");

            migrationBuilder.DropIndex(
                name: "ix_comment_user_id",
                table: "comment");

            migrationBuilder.DropColumn(
                name: "user_id",
                table: "topic");

            migrationBuilder.DropColumn(
                name: "user_id",
                table: "comment");

            migrationBuilder.DropTable(
                name: "app_user");
        }

        /// <summary>
        /// Best-effort rollback: recreates app_user with one row per distinct author_name.
        /// Passwords and 2FA cannot be restored (password_hash is empty, so nobody can log in until re-registered).
        /// </summary>
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.CreateTable(
                name: "app_user",
                columns: table => new
                {
                    id = table.Column<int>(type: "integer", nullable: false)
                        .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                    created_at = table.Column<DateTimeOffset>(type: "timestamptz", nullable: false),
                    display_name = table.Column<string>(type: "character varying(50)", maxLength: 50, nullable: false),
                    failed_login_count = table.Column<int>(type: "integer", nullable: false),
                    lockout_until = table.Column<DateTimeOffset>(type: "timestamptz", nullable: true),
                    password_hash = table.Column<string>(type: "text", nullable: false),
                    totp_last_step = table.Column<long>(type: "bigint", nullable: true),
                    totp_secret_protected = table.Column<string>(type: "text", nullable: true),
                    two_factor_enabled = table.Column<bool>(type: "boolean", nullable: false),
                    username = table.Column<string>(type: "character varying(30)", maxLength: 30, nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("pk_app_user", x => x.id);
                });

            migrationBuilder.CreateIndex(
                name: "ix_app_user_username",
                table: "app_user",
                column: "username",
                unique: true);

            migrationBuilder.Sql("""
                INSERT INTO app_user (username, display_name, password_hash, two_factor_enabled, failed_login_count, created_at)
                SELECT name, name, '', false, 0, now()
                FROM (SELECT author_name AS name FROM topic UNION SELECT author_name FROM comment) authors;
                """);

            migrationBuilder.AddColumn<int>(
                name: "user_id",
                table: "topic",
                type: "integer",
                nullable: true);

            migrationBuilder.AddColumn<int>(
                name: "user_id",
                table: "comment",
                type: "integer",
                nullable: true);

            migrationBuilder.Sql("UPDATE topic t SET user_id = u.id FROM app_user u WHERE u.username = t.author_name;");
            migrationBuilder.Sql("UPDATE comment c SET user_id = u.id FROM app_user u WHERE u.username = c.author_name;");
            migrationBuilder.Sql("ALTER TABLE topic ALTER COLUMN user_id SET NOT NULL;");
            migrationBuilder.Sql("ALTER TABLE comment ALTER COLUMN user_id SET NOT NULL;");

            migrationBuilder.DropColumn(
                name: "author_name",
                table: "topic");

            migrationBuilder.DropColumn(
                name: "author_name",
                table: "comment");

            migrationBuilder.CreateIndex(
                name: "ix_topic_user_id",
                table: "topic",
                column: "user_id");

            migrationBuilder.CreateIndex(
                name: "ix_comment_user_id",
                table: "comment",
                column: "user_id");

            migrationBuilder.AddForeignKey(
                name: "fk_comment_users_user_id",
                table: "comment",
                column: "user_id",
                principalTable: "app_user",
                principalColumn: "id",
                onDelete: ReferentialAction.Restrict);

            migrationBuilder.AddForeignKey(
                name: "fk_topic_users_user_id",
                table: "topic",
                column: "user_id",
                principalTable: "app_user",
                principalColumn: "id",
                onDelete: ReferentialAction.Restrict);
        }
    }
}
