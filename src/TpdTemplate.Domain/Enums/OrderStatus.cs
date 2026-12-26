namespace TpdTemplate.Domain.Enums;

/// <summary>Stored in the database and exposed by the API: extend, never renumber.</summary>
public enum OrderStatus
{
    Pending = 1,
    Confirmed = 2,
    Cancelled = 3
}
