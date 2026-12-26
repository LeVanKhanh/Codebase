using OpenTelemetry.Trace;

namespace TpdTemplate.Api.Observability;

internal static class ObservabilityDependencyInjection
{
    /// <summary>
    /// Application Insights, enabled by its connection string alone ("ApplicationInsights:ConnectionString", or the
    /// environment variable ApplicationInsights__ConnectionString). Without one, the application only logs to the console.
    /// Application code uses ILogger and never depends on a telemetry SDK.
    /// </summary>
    public static IServiceCollection AddObservability(this IServiceCollection services, IConfiguration configuration)
    {
        string? connectionString = configuration["ApplicationInsights:ConnectionString"];
        if (string.IsNullOrWhiteSpace(connectionString)) return services;

        services.AddApplicationInsightsTelemetry(options => options.ConnectionString = connectionString);
        // The SDK only exports the sources it knows. This one links a background notification to the request that published it.
        services.ConfigureOpenTelemetryTracerProvider(tracing => tracing.AddSource(Infrastructure.Setup.NotificationsActivitySource));
        return services;
    }
}
