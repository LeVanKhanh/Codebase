# Storage Design

**Scope:** the in-memory read-through store for **reference data owned by another system**:
`IStorageServiceProvider`, `StorageServiceBase`, `StorageBase`.

**Open this document when a use case looks up slow-changing external data by key.** To choose between this store and FusionCache,
start with [caching-design §2](caching-design.md).

---

## 1. Responsibility

Some data is asked for constantly and almost never changes: is this a known currency, what is its name? The store keeps it in the
process for a fixed time. It answers what it has, and fetches **all the misses in one call**, which a cache wrapped around a
single-item call cannot do.

| Piece | Lifetime | Knows |
|---|---|---|
| `StorageBase<TItem, TKey>` | singleton | keeping items for one time-to-live |
| `StorageServiceBase<TItem, TKey>` | scoped | what is missing, and how to fetch it |
| `IStorageServiceProvider` | scoped | which sets exist: the door for use cases |

---

## 2. Canonical code

### 2.1 Using it

From [`OrderPlace.cs`](../../../src/TpdTemplate.Application/Features/Orders/Commands/OrderPlace.cs):

```csharp
if (await storageServiceProvider.Currency.GetItem(currency, cancellationToken) is null)
    throw OrderErrors.CurrencyNotSupported.ValidatorException(currency);
```

For several keys use `GetItems`; a key the other system does not know is simply absent from the result.

### 2.2 The read-through logic (inherited, do not rewrite it)

[`StorageServiceBase.cs`](../../../src/TpdTemplate.Infrastructure/Storage/StorageServiceBase.cs):

```csharp
Dictionary<TKey, TItem> items = storage.GetFresh(keys);
List<TKey> missing = keys.Where(k => !items.ContainsKey(k)).Distinct().ToList();
if (missing.Count == 0) return items;

foreach ((TKey key, TItem item) in await FetchItems(missing, cancellationToken))
{
    storage.Set(key, item);
    if (missing.Contains(key)) items[key] = item;
}
return items;
```

`FetchItems` may return more than asked, which warms the store, or less, in which case the key stays a miss.

### 2.3 A concrete set

[`CurrencyStorage.cs`](../../../src/TpdTemplate.Infrastructure/Storage/Currency/CurrencyStorage.cs) is the whole of it:

```csharp
internal sealed class CurrencyStorage(IDateTimeProvider clock) : StorageBase<CurrencyInfo, string>(TimeSpan.FromDays(1), clock);

internal sealed class CurrencyStorageService(CurrencyStorage storage, IExchangeRateApi api)
    : StorageServiceBase<CurrencyInfo, string>(storage)
{
    protected override async Task<IReadOnlyDictionary<string, CurrencyInfo>> FetchItems(
        IReadOnlyCollection<string> keys, CancellationToken cancellationToken)
    {
        // The provider only offers the whole list: one call warms every currency.
        Dictionary<string, string> currencies = await api.GetCurrencies(cancellationToken).HandleResponse(ExchangeRateService.ServiceName);
        return currencies.ToDictionary(c => c.Key, c => new CurrencyInfo(c.Key, c.Value));
    }
}
```

---

## 3. Adding a cached type

1. The item record and the property, in
   [`IStorageService.cs`](../../../src/TpdTemplate.Application/Abstractions/Storage/IStorageService.cs).
2. `Infrastructure/Storage/<Reference>/<Reference>Storage.cs`: the store with its time-to-live, and the service with `FetchItems`.
3. The property on [`StorageServiceProvider`](../../../src/TpdTemplate.Infrastructure/Storage/StorageServiceProvider.cs).
4. Two registrations: the store as a **singleton**, the service as scoped.
5. The fake in the test support.

---

## 4. Choosing a time-to-live

It is the longest staleness a user can observe. Ask what goes wrong if the data is that old:

| Data | Time-to-live |
|---|---|
| hardly ever changes (currencies, countries) | a day |
| changes during the day, harmless if late (names, labels) | minutes to an hour |
| decides something about money, rights or stock | do not store it: ask live |

---

## 5. What it does not do

| Behaviour | Consequence |
|---|---|
| nothing is evicted, expired items are overwritten | only for **bounded** sets of keys |
| an unknown key is not remembered | each lookup of it asks the provider again |
| no fail-safe | when an item has expired and the provider is down, the call fails with 502 |
| concurrent misses each fetch | harmless for a cheap call |
| one store per instance, no invalidation | instances may differ for up to one time-to-live |

If one of these is a problem, the data wants [FusionCache](caching-design.md) instead.

---

## 6. Registration

`AddStorage` in [`StorageServiceProvider.cs`](../../../src/TpdTemplate.Infrastructure/Storage/StorageServiceProvider.cs):

```csharp
services.AddScoped<IStorageServiceProvider, StorageServiceProvider>();
services.AddSingleton<CurrencyStorage>();
services.AddScoped<CurrencyStorageService>();
```

---

## 7. Anti-patterns

| Don't | Do |
|---|---|
| store data of our own database | query it |
| store data that depends on who asks | one entry would be served to everyone |
| `GetItem` in a loop | `GetItems` |
| register the store as scoped | it would be empty on every request |
| inject `CurrencyStorageService` | `IStorageServiceProvider`: the rest is `internal` |

---

## 8. Testing

Scenarios fake `IStorageServiceProvider`. The logic of the base classes (hit, expiry, partial miss) deserves a plain xUnit test with a
controllable `IDateTimeProvider`: the store takes its time from it, so expiry needs no waiting.
