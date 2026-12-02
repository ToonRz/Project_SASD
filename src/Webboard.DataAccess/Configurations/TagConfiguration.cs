using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using Webboard.DataAccess.Entities;

namespace Webboard.DataAccess.Configurations;

public class TagConfiguration : IEntityTypeConfiguration<Tag>
{
    public void Configure(EntityTypeBuilder<Tag> builder)
    {
        builder.ToTable("tag");
        builder.Property(t => t.Name).HasMaxLength(30);
        builder.HasIndex(t => t.Name).IsUnique();
    }
}
