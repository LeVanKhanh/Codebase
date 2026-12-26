namespace TpdTemplate.Application.Abstractions.ExternalServices;

/// <summary>Port to a foreign-exchange provider. Speaks our vocabulary, not the provider's.</summary>
public interface IExchangeRateService
{
    /// <summary>Units of <paramref name="target"/> for one unit of <paramref name="source"/>.</summary>
    /// <exception cref="ExternalServiceException">The provider failed or does not quote the pair.</exception>
    Task<ExchangeRate> GetLatestAsync(string source, string target, CancellationToken cancellationToken);
}

public sealed record ExchangeRate(string Source, string Target, decimal Rate, DateOnly Date);
