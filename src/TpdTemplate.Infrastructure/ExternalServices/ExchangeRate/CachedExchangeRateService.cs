using ZiggyCreatures.Caching.Fusion;

namespace TpdTemplate.Infrastructure.ExternalServices.ExchangeRate;

/// <summary>Decorator: short cache, and the last known rate for a while when the provider is down.</summary>
internal sealed class CachedExchangeRateService(IExchangeRateService inner, IFusionCache cache) : IExchangeRateService
{
    private static readonly FusionCacheEntryOptions s_options = new FusionCacheEntryOptions(TimeSpan.FromMinutes(10))
        .SetFailSafe(true, maxDuration: TimeSpan.FromHours(12), throttleDuration: TimeSpan.FromSeconds(30));

    public async Task<Application.Abstractions.ExternalServices.ExchangeRate> GetLatestAsync(
        string source, string target, CancellationToken cancellationToken) =>
        await cache.GetOrSetAsync<Application.Abstractions.ExternalServices.ExchangeRate>(
            $"exchange-rate:{source}:{target}",
            async (_, token) => await inner.GetLatestAsync(source, target, token),
            s_options,
            token: cancellationToken);
}
