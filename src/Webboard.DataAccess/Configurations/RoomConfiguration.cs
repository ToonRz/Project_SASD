using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using Webboard.DataAccess.Entities;

namespace Webboard.DataAccess.Configurations;

public class RoomConfiguration : IEntityTypeConfiguration<Room>
{
    public void Configure(EntityTypeBuilder<Room> builder)
    {
        builder.ToTable("room");
        builder.Property(r => r.Name).HasMaxLength(50);
        builder.Property(r => r.Description).HasMaxLength(200);
        builder.Property(r => r.Color).HasMaxLength(20);
        builder.Property(r => r.Icon).HasMaxLength(30);
        builder.Property(r => r.Sticker).HasMaxLength(50);
        builder.HasIndex(r => r.Name).IsUnique();

        builder.HasData(
            new Room { Id = 1, Name = "ทั่วไป", Color = "caramel", Icon = "i-chat", Description = "คุยเรื่องทั่วไป แนะนำตัว ถามตอบสารพัด", Sticker = "คุยเล่นได้" },
            new Room { Id = 2, Name = "การเรียน", Color = "stone", Icon = "i-book", Description = "ติวหนังสือ แชร์สรุป ปรึกษาเรื่องเรียนและฝึกงาน", Sticker = "ติวด้วยกัน" },
            new Room { Id = 3, Name = "เทคโนโลยี", Color = "honey", Icon = "i-code", Description = "โค้ด ฐานข้อมูล เครื่องมือ และปัญหาระหว่างทำโปรเจกต์", Sticker = "ถามได้ทุกบั๊ก" },
            new Room { Id = 4, Name = "อาหาร", Color = "peach", Icon = "i-bowl", Description = "ร้านอร่อย สูตรอาหาร และรีวิวของกิน", Sticker = "หิวแล้ว" },
            new Room { Id = 5, Name = "ท่องเที่ยว", Color = "latte", Icon = "i-plane", Description = "แผนเที่ยว รีวิวที่พัก และการเดินทาง", Sticker = "ไปกัน!" },
            new Room { Id = 6, Name = "ดนตรี", Color = "matcha", Icon = "i-music", Description = "แชร์เพลง เครื่องดนตรี และคอนเสิร์ต", Sticker = "เปิดดังๆ" }
        );
    }
}
