namespace TpdTemplate.Application.Abstractions.ExternalServices;

/// <summary>
/// The single door to data this application does not own. One property per external system, resolved on first use.
/// </summary>
public interface IExternalServiceProvider
{
    IExchangeRateService ExchangeRate { get; }
}
