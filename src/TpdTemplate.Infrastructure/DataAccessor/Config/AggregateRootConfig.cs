using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace TpdTemplate.Infrastructure.DataAccessor.Config;

/// <summary>What every aggregate root maps identically: audit columns and the concurrency token.</summary>
internal abstract class AggregateRootConfig<TEntity> : IEntityTypeConfiguration<TEntity> where TEntity : AggregateRoot
{
    public void Configure(EntityTypeBuilder<TEntity> builder)
    {
        builder.HasKey(e => e.Id);
        builder.Ignore(e => e.DomainEvents);
        builder.Property(e => e.Version).IsConcurrencyToken();
        builder.ConfigureAudit();
        ConfigureEntity(builder);
    }

    protected abstract void ConfigureEntity(EntityTypeBuilder<TEntity> builder);
}

internal static class AuditConfigExtensions
{
    public const int UserIdMaxLength = 256;

    public static void ConfigureAudit<TEntity>(this EntityTypeBuilder<TEntity> builder) where TEntity : BaseEntity
    {
        builder.Property(e => e.CreatedBy).HasMaxLength(UserIdMaxLength);
        builder.Property(e => e.UpdatedBy).HasMaxLength(UserIdMaxLength);
    }
}
