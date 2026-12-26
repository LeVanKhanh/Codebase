# TpdTemplate External Services Map

The catalog of the external systems TpdTemplate calls, and the checklist to add one. **Given a symptom,
load the one spec that governs the integration.** Each spec is self-contained.

How the mechanism works (ports, adapters, resilience) is
[external-services-design](../ArchitectureDesign/external-services-design.md); the cached side is
[storage-design](../ArchitectureDesign/storage-design.md). If the question is "why did the product decide
that?", go to the [Spec Map](../../../TpdTemplate.Specs/Features/README.md) instead.

The source of truth is
[`src/TpdTemplate.Infrastructure/ExternalServices`](../../../../src/TpdTemplate.Infrastructure/ExternalServices).
Where a spec and the code disagree, the code wins: report the drift.

---

## 1. Catalog

| System | Provides | Port | Reached through | Setting | Spec |
|---|---|---|---|---|---|
| **ExchangeRate** ([Frankfurter](https://frankfurter.dev), public, no key) | reference exchange rates; the list of currencies | `IExchangeRateService`; `IStorageService<CurrencyInfo, string>` | `IExternalServiceProvider.ExchangeRate`; `IStorageServiceProvider.Currency` | `ExternalServices:ExchangeRateBaseAddress` | [exchange-rate-spec.md](exchange-rate-spec.md) |

| Symptom | Load |
|---|---|
| ordering fails with 502 `EXTERNAL_SERVICE_FAILED` | [exchange-rate-spec §4](exchange-rate-spec.md) |
| an order total looks converted at an old rate | [exchange-rate-spec §5](exchange-rate-spec.md) |
| 422 `ORDER_CURRENCY_NOT_SUPPORTED` for a real currency | [exchange-rate-spec §4](exchange-rate-spec.md) |

---

## 2. Access rule — always through the provider

```csharp
// Reference data: cached. The rate: asked live.
if (await storageServiceProvider.Currency.GetItem(currency, cancellationToken) is null)
    throw OrderErrors.CurrencyNotSupported.ValidatorException(currency);
…
rates[source] = (await externalServiceProvider.ExchangeRate.GetLatestAsync(source, currency, cancellationToken)).Rate;
```

| Data | Inject | Why |
|---|---|---|
| changes often, or the answer matters now | `IExternalServiceProvider` | the port, possibly with a short cache |
| reference data, rarely changing | `IStorageServiceProvider` | a read-through cache, by key |

The Refit client (`IExchangeRateApi`) is `internal` to Infrastructure: a handler cannot see it, nor the
provider's JSON. The same two providers work in a request and in a background notification handler; no
call carries the user's token.

---

## 3. Shared transport contract

What every client gets without writing anything:

| Concern | Provided by |
|---|---|
| base address from configuration, checked at startup | `ExternalServicesSettings` (`[Required, Url]`, `ValidateOnStart`) |
| retry, timeouts, circuit breaker | `AddStandardResilienceHandler(…)` in [`AddClient<TClient>`](../../../../src/TpdTemplate.Infrastructure/ExternalServices/ExternalServicesDependencyInjection.cs), with the library's defaults |
| one failure type | [`HandleResponse(serviceName)`](../../../../src/TpdTemplate.Infrastructure/ExternalServices/ExternalServiceHelper.cs): a network error, a timeout, an error status or an empty body becomes `ExternalServiceException` |
| HTTP answer to our caller | 502, code `EXTERNAL_SERVICE_FAILED`, logged as an error with the inner exception |

Cancellation by the caller is not converted: `OperationCanceledException` passes through.

> Only reads are retried (`DisableForUnsafeHttpMethods`): repeating a `POST` could apply it twice.

---

## 4. Add a new external service, end to end

Example names: a parcel carrier, `Shipping`. Follow `ExchangeRate` file by file.

**Application** — our vocabulary, no HTTP

1. `Abstractions/ExternalServices/IShippingService.cs`: the port and its records. Only the operations a use
   case needs, named as we speak. Document `ExternalServiceException`.
2. Add `IShippingService Shipping { get; }` to `IExternalServiceProvider`.

**Infrastructure** — `ExternalServices/Shipping/`

3. `IShippingApi.cs`: the Refit interface, `internal`, returning `Task<ApiResponse<T>>`, with the
   provider's response records. Their names stop here.
4. `ShippingService.cs`: the adapter. Call, `.HandleResponse(ServiceName)`, translate. Treat an unusable
   answer as a failure, as `ExchangeRateService` does for a missing rate.
5. `ExternalServicesSettings`: add `ShippingBaseAddress` with `[Required, Url]`, and its value in
   `appsettings.json`. A key or secret goes in user secrets or environment variables, never in a
   committed file.
6. `AddExternalServices`: `services.AddClient<IShippingApi>(s => s.ShippingBaseAddress);` and
   `services.AddScoped<IShippingService, ShippingService>();`
7. `ExternalServiceProvider`: the lazy property, `field ??= serviceProvider.GetRequiredService<…>()`.

**Caching** — a decision, not a default

8. Volatile data that tolerates a few minutes: a decorator like `CachedExchangeRateService`. Reference data
   read by key: a `StorageBase` + `StorageServiceBase` pair, a property on `IStorageServiceProvider`, and
   its registration in `AddStorage`. Neither: say so in the spec.

**Use it**

9. In the handler: **before** the transaction, through the provider
   ([general-handler §2.2](../CodeFlow/general-handler-design.md)). Decide what the use case does when the
   service is down: fail (the default, 502) or continue without the data.
10. If the call *tells* the other system something, make it a post-commit notification
    ([notifications-design](../ArchitectureDesign/notifications-design.md)).

**Prove it**

11. `FakeExternalServices` in
    [`Support/Fakes.cs`](../../../../tests/TpdTemplate.Application.Tests/Support/Fakes.cs): implement the new
    member, with a way to simulate an outage.
12. Two scenarios at least: it answers, and it is down. `OPL_CUS_ORD_HP_002` and `OPL_CUS_ORD_IN_002` in
    [`OrderPlace.feature`](../../../../tests/TpdTemplate.Application.Tests/Features/Orders/OrderPlace.feature)
    are the models.

**Document it**

13. `<system>-spec.md` in this folder, with the sections of
    [exchange-rate-spec.md](exchange-rate-spec.md), and its row in §1.

---

## 5. Maintaining this folder

- One spec per external system. "How to use" quotes a real call site, through the provider.
- Record what triage needs: which layer throws, what degrades silently, how stale the data can be.
- Say explicitly when an endpoint is declared but not used.
- Update the spec in the same change as the client.
