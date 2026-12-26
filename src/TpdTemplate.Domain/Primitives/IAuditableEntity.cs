namespace TpdTemplate.Domain.Primitives;

/// <summary>The four audit fields. Stamped at save time by the infrastructure, never by a handler.</summary>
public interface IAuditableEntity
{
    string CreatedBy { get; set; }
    DateTime CreatedDate { get; set; }
    string? UpdatedBy { get; set; }
    DateTime? UpdatedDate { get; set; }
}
