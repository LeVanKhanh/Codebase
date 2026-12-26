namespace TpdTemplate.Infrastructure.ExternalServices;

internal sealed class ExternalServiceProvider(IServiceProvider serviceProvider) : IExternalServiceProvider
{
    public IExchangeRateService ExchangeRate => field ??= serviceProvider.GetRequiredService<IExchangeRateService>();
}
