using Microsoft.EntityFrameworkCore.Metadata.Builders;
using TpdTemplate.Domain.History;

namespace TpdTemplate.Infrastructure.DataAccessor.Config;

internal sealed class EntityChangeHistoryConfig : IEntityTypeConfiguration<EntityChangeHistory>
{
    public void Configure(EntityTypeBuilder<EntityChangeHistory> builder)
    {
        builder.ToTable("EntityChangeHistory");
        builder.Property(h => h.EntityName).HasMaxLength(128);
        builder.Property(h => h.ChangedBy).HasMaxLength(AuditConfigExtensions.UserIdMaxLength);
        builder.HasIndex(h => new { h.EntityName, h.EntityId });
    }
}
