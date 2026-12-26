namespace TpdTemplate.Domain.Primitives;

public abstract class BaseEntity : IAuditableEntity
{
    public int Id { get; private set; }

    public string CreatedBy { get; set; } = string.Empty;
    public DateTime CreatedDate { get; set; }
    public string? UpdatedBy { get; set; }
    public DateTime? UpdatedDate { get; set; }
}
