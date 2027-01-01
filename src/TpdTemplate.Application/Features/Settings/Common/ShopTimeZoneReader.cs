using TpdTemplate.Domain.Settings;

namespace TpdTemplate.Application.Features.Settings.Common;

/// <summary>How a handler learns what day it is at the shop.</summary>
public static class ShopTimeZoneReader
{
    /// <summary>Read each time and never kept: a change counts at once, on every instance of the API.</summary>
    public static async Task<ShopTimeZone> GetShopTimeZoneAsync(this IUnitOfWork unitOfWork, CancellationToken cancellationToken) =>
        ShopTimeZone.Of(await unitOfWork.SiteSettings.Entities.Select(s => s.TimeZone).SingleAsync(cancellationToken));
}
