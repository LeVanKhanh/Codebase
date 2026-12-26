using Refit;

namespace TpdTemplate.Infrastructure.ExternalServices.ExchangeRate;

/// <summary>Refit client of the Frankfurter API (https://frankfurter.dev): free, no key. The provider's vocabulary stops here.</summary>
internal interface IExchangeRateApi
{
    [Get("/latest")]
    Task<ApiResponse<LatestRatesResponse>> GetLatest([AliasAs("base")] string source, [AliasAs("symbols")] string target, CancellationToken cancellationToken);

    /// <summary>Currency code → name.</summary>
    [Get("/currencies")]
    Task<ApiResponse<Dictionary<string, string>>> GetCurrencies(CancellationToken cancellationToken);
}

internal sealed record LatestRatesResponse(string Base, DateOnly Date, Dictionary<string, decimal> Rates);
