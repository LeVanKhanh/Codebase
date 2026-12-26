namespace TpdTemplate.Application.Abstractions.Storage;

/// <summary>Read-through cache over reference data owned by another system.</summary>
public interface IStorageService<TItem, TKey> where TItem : class where TKey : notnull
{
    Task<TItem?> GetItem(TKey key, CancellationToken cancellationToken);

    /// <summary>Fetches all misses in one call: prefer it over a loop of <see cref="GetItem"/>.</summary>
    Task<IReadOnlyDictionary<TKey, TItem>> GetItems(IReadOnlyCollection<TKey> keys, CancellationToken cancellationToken);
}

public interface IStorageServiceProvider
{
    IStorageService<CurrencyInfo, string> Currency { get; }
}

public sealed record CurrencyInfo(string Code, string Name);
