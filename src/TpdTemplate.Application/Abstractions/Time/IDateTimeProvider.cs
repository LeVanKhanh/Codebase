namespace TpdTemplate.Application.Abstractions.Time;

/// <summary>
/// The clock. Always UTC, always injected, so a scenario can control it. It does not say which day it is: that depends on the time zone
/// of the shop, see <see cref="Domain.Settings.ShopTimeZone"/>.
/// </summary>
public interface IDateTimeProvider
{
    DateTime UtcNow { get; }
}
