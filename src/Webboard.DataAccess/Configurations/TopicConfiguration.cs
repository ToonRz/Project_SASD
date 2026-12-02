using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using Webboard.DataAccess.Entities;

namespace Webboard.DataAccess.Configurations;

public class TopicConfiguration : IEntityTypeConfiguration<Topic>
{
    public void Configure(EntityTypeBuilder<Topic> builder)
    {
        builder.ToTable("topic");
        builder.Property(t => t.RoomId).HasDefaultValue(1);
        builder.Property(t => t.Title).HasMaxLength(200);
        builder.Property(t => t.CreatedAt).HasColumnType("timestamptz");
        builder.Property(t => t.AuthorName).HasMaxLength(30);
        builder.HasOne(t => t.Room).WithMany(r => r.Topics).HasForeignKey(t => t.RoomId).OnDelete(DeleteBehavior.Restrict);
        builder.HasMany(t => t.Comments).WithOne(c => c.Topic).HasForeignKey(c => c.TopicId).OnDelete(DeleteBehavior.Cascade);
        builder.HasIndex(t => t.CreatedAt);
        builder.HasIndex(t => t.RoomId);
    }
}
