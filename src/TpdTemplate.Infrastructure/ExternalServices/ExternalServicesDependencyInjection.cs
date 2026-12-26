using Microsoft.Extensions.Http.Resilience;
using Microsoft.Extensions.Options;
using Refit;
using TpdTemplate.Infrastructure.ExternalServices.ExchangeRate;
using ZiggyCreatures.Caching.Fusion;

namespace TpdTemplate.Infrastructure.ExternalServices;

internal static class ExternalServicesDependencyInjection
{
    public static IServiceCollection AddExternalServices(this IServiceCollection services, IConfiguration configuration)
    {
        services.AddOptions<ExternalServicesSettings>()
            .Bind(configuration.GetSection(ExternalServicesSettings.SectionName))
            .ValidateDataAnnotations()
            .ValidateOnStart();

        services.AddFusionCache();
        services.AddScoped<IExternalServiceProvider, ExternalServiceProvider>();

        services.AddClient<IExchangeRateApi>(s => s.ExchangeRateBaseAddress);
        services.AddScoped<IExchangeRateService, ExchangeRateService>();
        services.Decorate<IExchangeRateService, CachedExchangeRateService>();
        return services;
    }

    /// <summary>
    /// Every client gets the same retry, timeout and circuit breaker. Nothing to add per client.
    /// Only reads are retried: repeating a POST could apply it twice.
    /// </summary>
    private static void AddClient<TClient>(this IServiceCollection services, Func<ExternalServicesSettings, string> baseAddress)
        where TClient : class =>
        services.AddRefitClient<TClient>()
            .ConfigureHttpClient((serviceProvider, client) => client.BaseAddress =
                new Uri(baseAddress(serviceProvider.GetRequiredService<IOptions<ExternalServicesSettings>>().Value)))
            .AddStandardResilienceHandler(options => options.Retry.DisableForUnsafeHttpMethods());
}
