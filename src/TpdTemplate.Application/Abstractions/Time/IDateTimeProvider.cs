namespace TpdTemplate.Application.Abstractions.Time;

/// <summary>The clock. Always UTC, always injected, so a scenario can control it.</summary>
public interface IDateTimeProvider
{
    DateTime UtcNow { get; }
    DateOnly Today => DateOnly.FromDateTime(UtcNow);
}
