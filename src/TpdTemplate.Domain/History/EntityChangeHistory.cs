namespace TpdTemplate.Domain.History;

/// <summary>One recorded change of an <see cref="Primitives.ITrackingHistoryEntity"/>. Written automatically at save time.</summary>
public sealed class EntityChangeHistory
{
    public int Id { get; private set; }
    public required string EntityName { get; init; }
    public required int EntityId { get; init; }

    /// <summary>JSON array of { field, oldValue, newValue }.</summary>
    public required string Changes { get; init; }
    public required string ChangedBy { get; init; }
    public required DateTime ChangedDate { get; init; }
}
