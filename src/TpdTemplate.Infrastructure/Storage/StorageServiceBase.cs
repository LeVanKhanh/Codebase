namespace TpdTemplate.Infrastructure.Storage;

/// <summary>Read-through logic: answer from the store, fetch the misses in one call, store them.</summary>
internal abstract class StorageServiceBase<TItem, TKey>(StorageBase<TItem, TKey> storage) : IStorageService<TItem, TKey>
    where TItem : class where TKey : notnull
{
    public async Task<TItem?> GetItem(TKey key, CancellationToken cancellationToken) =>
        (await GetItems([key], cancellationToken)).GetValueOrDefault(key);

    public async Task<IReadOnlyDictionary<TKey, TItem>> GetItems(IReadOnlyCollection<TKey> keys, CancellationToken cancellationToken)
    {
        Dictionary<TKey, TItem> items = storage.GetFresh(keys);
        List<TKey> missing = keys.Where(k => !items.ContainsKey(k)).Distinct().ToList();
        if (missing.Count == 0) return items;

        foreach ((TKey key, TItem item) in await FetchItems(missing, cancellationToken))
        {
            storage.Set(key, item);
            if (missing.Contains(key)) items[key] = item;
        }
        return items;
    }

    /// <summary>May return more than asked (it warms the store) or less (the key stays a miss).</summary>
    protected abstract Task<IReadOnlyDictionary<TKey, TItem>> FetchItems(IReadOnlyCollection<TKey> keys, CancellationToken cancellationToken);
}
