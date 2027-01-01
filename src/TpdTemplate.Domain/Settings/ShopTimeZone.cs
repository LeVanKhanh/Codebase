namespace TpdTemplate.Domain.Settings;

/// <summary>The clock at the shop. A day of the shop is a day on this clock, wherever the API or the user is.</summary>
public sealed class ShopTimeZone
{
    public const int NameMaxLength = 64;

    private readonly TimeZoneInfo _zone;

    private ShopTimeZone(TimeZoneInfo zone) => _zone = zone;

    /// <summary>An IANA name that this computer can work with. On Windows .NET has names of its own too, which no browser knows.</summary>
    public static bool IsKnown(string? name) =>
        name is { Length: > 0 and <= NameMaxLength } && TimeZoneInfo.TryFindSystemTimeZoneById(name, out TimeZoneInfo? zone) && zone.HasIanaId;

    public static ShopTimeZone Of(string name) => new(TimeZoneInfo.FindSystemTimeZoneById(name));

    /// <summary>The date and the time that the clock shows at a moment in UTC.</summary>
    public DateTime TimeAt(DateTime utc) => TimeZoneInfo.ConvertTimeFromUtc(utc, _zone);

    public DateOnly DayOf(DateTime utc) => DateOnly.FromDateTime(TimeAt(utc));

    /// <summary>The first moment of a day, in UTC.</summary>
    public DateTime StartOf(DateOnly day)
    {
        DateTime start = day.ToDateTime(TimeOnly.MinValue);
        // Where the clocks go forward at midnight, as in Beirut, there is no 0:00: the day starts with the first time there is.
        while (_zone.IsInvalidTime(start)) start = start.AddMinutes(1);
        // Where they go back to midnight, as in Havana, it is 0:00 twice. .NET would take the second one.
        return _zone.IsAmbiguousTime(start)
            ? DateTime.SpecifyKind(start - _zone.GetAmbiguousTimeOffsets(start).Max(), DateTimeKind.Utc)
            : TimeZoneInfo.ConvertTimeToUtc(start, _zone);
    }

    /// <summary>The start of the next day, in UTC. The last day there is has no next one.</summary>
    public DateTime EndOf(DateOnly day) =>
        day == DateOnly.MaxValue ? DateTime.SpecifyKind(DateTime.MaxValue, DateTimeKind.Utc) : StartOf(day.AddDays(1));
}
