namespace TpdTemplate.Domain.Primitives;

/// <summary>Marker: field-level changes of this entity are recorded in the change history at save time.</summary>
public interface ITrackingHistoryEntity;

/// <summary>Names a field the way users read it in the change history.</summary>
[AttributeUsage(AttributeTargets.Property)]
public sealed class HistoryReadableAttribute(string label) : Attribute
{
    public string Label { get; } = label;
}
