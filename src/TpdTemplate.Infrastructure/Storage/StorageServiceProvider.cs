using TpdTemplate.Infrastructure.Storage.Currency;

namespace TpdTemplate.Infrastructure.Storage;

internal sealed class StorageServiceProvider(IServiceProvider serviceProvider) : IStorageServiceProvider
{
    public IStorageService<CurrencyInfo, string> Currency => field ??= serviceProvider.GetRequiredService<CurrencyStorageService>();
}

internal static class StorageDependencyInjection
{
    public static IServiceCollection AddStorage(this IServiceCollection services)
    {
        services.AddScoped<IStorageServiceProvider, StorageServiceProvider>();
        services.AddSingleton<CurrencyStorage>();
        services.AddScoped<CurrencyStorageService>();
        return services;
    }
}
