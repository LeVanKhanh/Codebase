using System.Reflection;
using System.Text.Json;
using Microsoft.EntityFrameworkCore.ChangeTracking;
using Microsoft.EntityFrameworkCore.Diagnostics;
using TpdTemplate.Domain.History;

namespace TpdTemplate.Infrastructure.DataAccessor;

/// <summary>
/// On every save: stamps the audit fields, and records field-level changes of <see cref="ITrackingHistoryEntity"/> entities.
/// The history rows are part of the same save, so a change and its trace cannot diverge.
/// </summary>
internal sealed class AuditSaveChangesInterceptor(ICurrentUser currentUser, IDateTimeProvider clock) : SaveChangesInterceptor
{
    private static readonly HashSet<string> s_ignored =
    [
        nameof(IAuditableEntity.CreatedBy), nameof(IAuditableEntity.CreatedDate),
        nameof(IAuditableEntity.UpdatedBy), nameof(IAuditableEntity.UpdatedDate), nameof(AggregateRoot.Version)
    ];

    public override ValueTask<InterceptionResult<int>> SavingChangesAsync(
        DbContextEventData eventData, InterceptionResult<int> result, CancellationToken cancellationToken = default)
    {
        if (eventData.Context is { } context) Apply(context);
        return base.SavingChangesAsync(eventData, result, cancellationToken);
    }

    public override InterceptionResult<int> SavingChanges(DbContextEventData eventData, InterceptionResult<int> result)
    {
        if (eventData.Context is { } context) Apply(context);
        return base.SavingChanges(eventData, result);
    }

    private void Apply(DbContext context)
    {
        DateTime now = clock.UtcNow;
        List<EntityChangeHistory> histories = [];

        foreach (EntityEntry<IAuditableEntity> entry in context.ChangeTracker.Entries<IAuditableEntity>())
        {
            if (entry.State == EntityState.Added)
            {
                entry.Entity.CreatedBy = currentUser.Id;
                entry.Entity.CreatedDate = now;
            }
            else if (entry.State == EntityState.Modified)
            {
                entry.Entity.UpdatedBy = currentUser.Id;
                entry.Entity.UpdatedDate = now;
                if (entry.Entity is ITrackingHistoryEntity and BaseEntity entity && Describe(entry, entity, now) is { } history)
                    histories.Add(history);
            }
        }
        context.AddRange(histories);
    }

    private EntityChangeHistory? Describe(EntityEntry entry, BaseEntity entity, DateTime now)
    {
        var changes = entry.Properties
            .Where(p => p.IsModified && !IsIgnored(p) && !Equals(p.OriginalValue, p.CurrentValue))
            .Select(p => new { field = LabelOf(p), oldValue = Text(p.OriginalValue), newValue = Text(p.CurrentValue) })
            .ToList();
        if (changes.Count == 0) return null;

        return new EntityChangeHistory
        {
            EntityName = entry.Metadata.ClrType.Name,
            EntityId = entity.Id,
            Changes = JsonSerializer.Serialize(changes),
            ChangedBy = currentUser.Id,
            ChangedDate = now
        };
    }

    private static bool IsIgnored(PropertyEntry property) =>
        s_ignored.Contains(property.Metadata.Name) || property.Metadata.PropertyInfo?.GetCustomAttribute<HistoryIgnoredAttribute>() is not null;

    private static string LabelOf(PropertyEntry property) =>
        property.Metadata.PropertyInfo?.GetCustomAttribute<HistoryReadableAttribute>()?.Label ?? property.Metadata.Name;

    private static string? Text(object? value) => Convert.ToString(value, System.Globalization.CultureInfo.InvariantCulture);
}
