using TpdTemplate.Infrastructure.ExternalServices;
using TpdTemplate.Infrastructure.ExternalServices.ExchangeRate;

namespace TpdTemplate.Infrastructure.Storage.Currency;

/// <summary>The time-to-live is the longest staleness a user can observe. Currencies hardly ever change.</summary>
internal sealed class CurrencyStorage(IDateTimeProvider clock) : StorageBase<CurrencyInfo, string>(TimeSpan.FromDays(1), clock);

internal sealed class CurrencyStorageService(CurrencyStorage storage, IExchangeRateApi api)
    : StorageServiceBase<CurrencyInfo, string>(storage)
{
    protected override async Task<IReadOnlyDictionary<string, CurrencyInfo>> FetchItems(
        IReadOnlyCollection<string> keys, CancellationToken cancellationToken)
    {
        // The provider only offers the whole list: one call warms every currency.
        Dictionary<string, string> currencies = await api.GetCurrencies(cancellationToken).HandleResponse(ExchangeRateService.ServiceName);
        return currencies.ToDictionary(c => c.Key, c => new CurrencyInfo(c.Key, c.Value));
    }
}
