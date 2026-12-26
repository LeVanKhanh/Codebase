# Caching Design

**Scope:** choosing a cache, and caching live external calls with FusionCache.

**Open this document before you cache anything.** The other mechanism, the reference-data store, is described in
[storage-design](storage-design.md).

---

## 1. Responsibility

A cache trades correctness for speed or availability. Use one when a measurement or a spec asks for it, decide how stale the data may
be, and hide it behind the port, so that the use case reads the same with or without it.

Our own database is not cached: a projection by key is fast, and a stale stock or status would be a wrong answer.

---

## 2. Two mechanisms — choose before you write

| | [Storage](storage-design.md) | FusionCache decorator |
|---|---|---|
| For | **reference data**: a bounded set of items, by key | the **result of a live call** that is slow, limited or fragile |
| Example | `IStorageServiceProvider.Currency`, 1 day | `IExchangeRateService.GetLatestAsync`, 10 minutes |
| Reached through | its own port, visibly a cache | the normal port, invisibly |
| Several keys | misses fetched in one call | one entry per key |
| Provider down | 502 once expired | last known value, for a limited time |
| Concurrent misses | each fetches | one fetches, the others wait |
| Eviction | none | after expiry |

- *Looked up by key, from a known list, changes rarely* → Storage.
- *Must be recent, but may survive a short outage* → FusionCache.
- *Must be exact at the moment of the decision* → neither.

---

## 3. Canonical code

[`CachedExchangeRateService.cs`](../../../src/TpdTemplate.Infrastructure/ExternalServices/ExchangeRate/CachedExchangeRateService.cs), a
decorator of the port:

```csharp
private static readonly FusionCacheEntryOptions s_options = new FusionCacheEntryOptions(TimeSpan.FromMinutes(10))
    .SetFailSafe(true, maxDuration: TimeSpan.FromHours(12), throttleDuration: TimeSpan.FromSeconds(30));

public async Task<Application.Abstractions.ExternalServices.ExchangeRate> GetLatestAsync(
    string source, string target, CancellationToken cancellationToken) =>
    await cache.GetOrSetAsync<Application.Abstractions.ExternalServices.ExchangeRate>(
        $"exchange-rate:{source}:{target}",
        async (_, token) => await inner.GetLatestAsync(source, target, token),
        s_options,
        token: cancellationToken);
```

---

## 4. Failures

A failure is an exception, and an exception is never cached. When the call fails:

- a value that has expired, but is younger than `maxDuration`, is served again, and the provider is left alone for `throttleDuration`;
- otherwise the `ExternalServiceException` surfaces, as 502.

So an order may use a rate up to 12 hours old during an outage. That is a business decision written in code: if a spec sets a limit, the
limit belongs in `maxDuration`. `ExchangeRate.Date` tells which day a rate is from.

---

## 5. Key conventions

- `<subject>:<argument>:<argument>`, in lower-case kebab-case for the subject: `exchange-rate:EUR:USD`.
- **Every argument that changes the answer is in the key**, in a normalised form. `eur` and `EUR` would be two entries, which is why
  `OrderPlace` upper-cases the currency first.
- If the answer depends on the caller, the caller's id is in the key. A missing one shows a user someone else's data.
- Change the subject when the shape of the cached type changes, if the cache ever becomes distributed.

---

## 6. Choosing entry options

| Option | Question it answers |
|---|---|
| duration | how stale may it be when everything works? |
| fail-safe `maxDuration` | how stale may it be when the provider is down? |
| `throttleDuration` | how often do we try a provider that is down? |

---

## 7. Anti-patterns

| Don't | Do |
|---|---|
| use `IFusionCache` in a handler | a decorator in Infrastructure |
| cache an entity tracked by EF Core | a record |
| cache a null or an error to "protect" the provider | throw; the resilience handler and fail-safe protect it |
| cache an authorization decision | compute it |
| add a cache to hide a slow query | fix the query |

---

## 8. Registration

`services.AddFusionCache()` and one `Decorate` line per cached port, in
[`ExternalServicesDependencyInjection.cs`](../../../src/TpdTemplate.Infrastructure/ExternalServices/ExternalServicesDependencyInjection.cs).
The order matters: register the adapter, then decorate it.

The cache is in the memory of each instance. FusionCache can add a distributed level and a backplane by configuration, without changing
the decorators.

## 9. Testing

Scenarios fake the provider above the decorator, so no scenario depends on a cache. To test a decorator, use a real `FusionCache` and a
mocked inner service: call twice and assert one inner call.
