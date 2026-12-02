using Microsoft.EntityFrameworkCore.Migrations;
using Npgsql.EntityFrameworkCore.PostgreSQL.Metadata;

#nullable disable

#pragma warning disable CA1814 // Prefer jagged arrays over multidimensional

namespace Webboard.DataAccess.Migrations
{
    /// <inheritdoc />
    public partial class AddRoomsAndTags : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<int>(
                name: "room_id",
                table: "topic",
                type: "integer",
                nullable: false,
                defaultValue: 1);

            migrationBuilder.CreateTable(
                name: "room",
                columns: table => new
                {
                    id = table.Column<int>(type: "integer", nullable: false)
                        .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                    name = table.Column<string>(type: "character varying(50)", maxLength: 50, nullable: false),
                    description = table.Column<string>(type: "character varying(200)", maxLength: 200, nullable: false),
                    color = table.Column<string>(type: "character varying(20)", maxLength: 20, nullable: false),
                    icon = table.Column<string>(type: "character varying(30)", maxLength: 30, nullable: false),
                    sticker = table.Column<string>(type: "character varying(50)", maxLength: 50, nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("pk_room", x => x.id);
                });

            migrationBuilder.CreateTable(
                name: "tag",
                columns: table => new
                {
                    id = table.Column<int>(type: "integer", nullable: false)
                        .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                    name = table.Column<string>(type: "character varying(30)", maxLength: 30, nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("pk_tag", x => x.id);
                });

            migrationBuilder.CreateTable(
                name: "topic_tag",
                columns: table => new
                {
                    topic_id = table.Column<int>(type: "integer", nullable: false),
                    tag_id = table.Column<int>(type: "integer", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("pk_topic_tag", x => new { x.topic_id, x.tag_id });
                    table.ForeignKey(
                        name: "fk_topic_tag_tag_tag_id",
                        column: x => x.tag_id,
                        principalTable: "tag",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Cascade);
                    table.ForeignKey(
                        name: "fk_topic_tag_topic_topic_id",
                        column: x => x.topic_id,
                        principalTable: "topic",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.InsertData(
                table: "room",
                columns: new[] { "id", "color", "description", "icon", "name", "sticker" },
                values: new object[,]
                {
                    { 1, "caramel", "คุยเรื่องทั่วไป แนะนำตัว ถามตอบสารพัด", "i-chat", "ทั่วไป", "คุยเล่นได้" },
                    { 2, "stone", "ติวหนังสือ แชร์สรุป ปรึกษาเรื่องเรียนและฝึกงาน", "i-book", "การเรียน", "ติวด้วยกัน" },
                    { 3, "honey", "โค้ด ฐานข้อมูล เครื่องมือ และปัญหาระหว่างทำโปรเจกต์", "i-code", "เทคโนโลยี", "ถามได้ทุกบั๊ก" },
                    { 4, "peach", "ร้านอร่อย สูตรอาหาร และรีวิวของกิน", "i-bowl", "อาหาร", "หิวแล้ว" },
                    { 5, "latte", "แผนเที่ยว รีวิวที่พัก และการเดินทาง", "i-plane", "ท่องเที่ยว", "ไปกัน!" },
                    { 6, "matcha", "แชร์เพลง เครื่องดนตรี และคอนเสิร์ต", "i-music", "ดนตรี", "เปิดดังๆ" }
                });

            migrationBuilder.CreateIndex(
                name: "ix_topic_room_id",
                table: "topic",
                column: "room_id");

            migrationBuilder.CreateIndex(
                name: "ix_room_name",
                table: "room",
                column: "name",
                unique: true);

            migrationBuilder.CreateIndex(
                name: "ix_tag_name",
                table: "tag",
                column: "name",
                unique: true);

            migrationBuilder.CreateIndex(
                name: "ix_topic_tag_tag_id",
                table: "topic_tag",
                column: "tag_id");

            migrationBuilder.AddForeignKey(
                name: "fk_topic_room_room_id",
                table: "topic",
                column: "room_id",
                principalTable: "room",
                principalColumn: "id",
                onDelete: ReferentialAction.Restrict);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropForeignKey(
                name: "fk_topic_room_room_id",
                table: "topic");

            migrationBuilder.DropTable(
                name: "room");

            migrationBuilder.DropTable(
                name: "topic_tag");

            migrationBuilder.DropTable(
                name: "tag");

            migrationBuilder.DropIndex(
                name: "ix_topic_room_id",
                table: "topic");

            migrationBuilder.DropColumn(
                name: "room_id",
                table: "topic");
        }
    }
}
