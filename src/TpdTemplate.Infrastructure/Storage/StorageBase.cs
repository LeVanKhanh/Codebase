using System.Collections.Concurrent;

namespace TpdTemplate.Infrastructure.Storage;

/// <summary>The store: a singleton keyed cache with one time-to-live. Knows nothing about fetching.</summary>
internal abstract class StorageBase<TItem, TKey>(TimeSpan timeToLive, IDateTimeProvider clock)
    where TItem : class where TKey : notnull
{
    private readonly ConcurrentDictionary<TKey, (TItem Value, DateTime StoredAt)> _items = new();

    public Dictionary<TKey, TItem> GetFresh(IEnumerable<TKey> keys)
    {
        DateTime oldest = clock.UtcNow - timeToLive;
        var fresh = new Dictionary<TKey, TItem>();
        foreach (TKey key in keys)
        {
            if (_items.TryGetValue(key, out (TItem Value, DateTime StoredAt) item) && item.StoredAt > oldest) fresh[key] = item.Value;
        }
        return fresh;
    }

    public void Set(TKey key, TItem value) => _items[key] = (value, clock.UtcNow);
}
