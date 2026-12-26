namespace TpdTemplate.Infrastructure.ExternalServices.ExchangeRate;

/// <summary>Adapter: translates the provider's contract into the port.</summary>
internal sealed class ExchangeRateService(IExchangeRateApi api) : IExchangeRateService
{
    public const string ServiceName = "ExchangeRate";

    public async Task<Application.Abstractions.ExternalServices.ExchangeRate> GetLatestAsync(
        string source, string target, CancellationToken cancellationToken)
    {
        LatestRatesResponse response = await api.GetLatest(source, target, cancellationToken).HandleResponse(ServiceName);
        if (!response.Rates.TryGetValue(target, out decimal rate))
            throw new ExternalServiceException(ServiceName, $"no rate for {source}/{target}.");
        return new(source, target, rate, response.Date);
    }
}
