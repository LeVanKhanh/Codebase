# External Services Design

**Scope:** the mechanism for calling a system we do not own: port, adapter, Refit client, resilience, configuration,
failure.

**Open this document when a use case needs live data from another system.** What each system offers is listed in
[ExternalServices](../ExternalServices/README.md). Reference data looked up by key belongs to
[storage-design](storage-design.md).

---

## 1. Responsibility

A use case asks a question in **our** vocabulary, and does not know who answers. Three pieces make this work:

| Piece | Where | Knows |
|---|---|---|
| Port: `IExchangeRateService` | `Application/Abstractions/ExternalServices` | our words only |
| Adapter: `ExchangeRateService` | `Infrastructure/ExternalServices/ExchangeRate` | both |
| Client: `IExchangeRateApi` (Refit, `internal`) | same folder | the provider's routes and JSON |

Replacing the provider changes the last two, and no use case.

---

## 2. Canonical code

### 2.1 The port

[`IExchangeRateService.cs`](../../../../src/TpdTemplate.Application/Abstractions/ExternalServices/IExchangeRateService.cs):

```csharp
public interface IExchangeRateService
{
    /// <summary>Units of <paramref name="target"/> for one unit of <paramref name="source"/>.</summary>
    /// <exception cref="ExternalServiceException">The provider failed or does not quote the pair.</exception>
    Task<ExchangeRate> GetLatestAsync(string source, string target, CancellationToken cancellationToken);
}
```

### 2.2 The client

[`IExchangeRateApi.cs`](../../../../src/TpdTemplate.Infrastructure/ExternalServices/ExchangeRate/IExchangeRateApi.cs). Always return
`ApiResponse<T>`, so that a failure is data for the adapter:

```csharp
[Get("/latest")]
Task<ApiResponse<LatestRatesResponse>> GetLatest([AliasAs("base")] string source, [AliasAs("symbols")] string target, CancellationToken cancellationToken);
```

### 2.3 The adapter

[`ExchangeRateService.cs`](../../../../src/TpdTemplate.Infrastructure/ExternalServices/ExchangeRate/ExchangeRateService.cs):

```csharp
LatestRatesResponse response = await api.GetLatest(source, target, cancellationToken).HandleResponse(ServiceName);
if (!response.Rates.TryGetValue(target, out decimal rate))
    throw new ExternalServiceException(ServiceName, $"no rate for {source}/{target}.");
return new(source, target, rate, response.Date);
```

### 2.4 Calling it from a handler

Through the provider, the single door to data this application does not own:

```csharp
foreach (string source in foreignCurrencies)
    rates[source] = (await externalServiceProvider.ExchangeRate.GetLatestAsync(source, currency, cancellationToken)).Rate;
```

Call **before** opening a transaction, and only when needed: `OrderPlace` does not call for an order in the currency of
its products.

### 2.5 Unwrapping — `HandleResponse`

[`ExternalServiceHelper`](../../../../src/TpdTemplate.Infrastructure/ExternalServices/ExternalServiceHelper.cs) turns any failure
(network, timeout, open circuit, error status, empty body) into one `ExternalServiceException`, hence one status: **502**. A
cancellation by the caller passes through unchanged. When a particular status has a business meaning, for example 404 for "no
such item", the adapter reads the `ApiResponse` itself.

---

## 3. Naming and file mapping

| Element | File |
|---|---|
| port and its records | `Application/Abstractions/ExternalServices/I<System>Service.cs` |
| Refit client and its payloads | `Infrastructure/ExternalServices/<System>/I<System>Api.cs`, `internal` |
| adapter | `Infrastructure/ExternalServices/<System>/<System>Service.cs` |
| cache decorator, optional | `Infrastructure/ExternalServices/<System>/Cached<System>Service.cs` |

### 3.1 Adding a system end-to-end

1. The port, in our vocabulary, and a property on `IExternalServiceProvider`.
2. The Refit client and the adapter.
3. A lazy property on [`ExternalServiceProvider`](../../../../src/TpdTemplate.Infrastructure/ExternalServices/ExternalServiceProvider.cs).
4. A `[Required, Url]` address in
   [`ExternalServicesSettings`](../../../../src/TpdTemplate.Infrastructure/ExternalServices/ExternalServicesSettings.cs) and in `appsettings.json`.
5. `AddClient<...>` and `AddScoped<port, adapter>` in `AddExternalServices`.
6. The fake in the test support, and the entry in [ExternalServices](../ExternalServices/README.md).

---

## 4. One provider, in and out of a request

There is a single provider, and no variant for background work. The client is stateless and holds no user's token; a
notification handler runs in its own DI scope and injects `IExternalServiceProvider` like any handler.

If a system needs authentication, use **the application's own credentials** (an API key, or client credentials), added by a
`DelegatingHandler` on its client. Forwarding the caller's token would tie the call to a request that background work does not
have, and hand a token issued for us to someone else.

The provider resolves each service on first use, so a handler that needs one system does not build all of them. In tests it is
the one seam to replace.

---

## 5. Resilience

Every client gets the standard resilience handler: retries with back-off, a timeout per attempt and in total, and a circuit
breaker. There is nothing to add per client.

**Only reads are retried.** `DisableForUnsafeHttpMethods` excludes `POST`, `PUT`, `PATCH` and `DELETE`, because repeating one could apply it
twice. Enable retries for such a call only if the provider honours an idempotency key.

---

## 6. Configuration

```json
"ExternalServices": {
  "ExchangeRateBaseAddress": "https://api.frankfurter.dev/v1"
}
```

Validated at startup (`ValidateOnStart`): a missing address stops the application instead of failing the first order. Keys and
secrets come from a vault or environment variables, never from `appsettings.json`.

---

## 7. Decorators

Caching is a decorator over the port, so neither the adapter nor the use case knows about it:

```csharp
services.AddScoped<IExchangeRateService, ExchangeRateService>();
services.Decorate<IExchangeRateService, CachedExchangeRateService>();
```

See [caching-design](caching-design.md).

---

## 8. Anti-patterns

| Don't | Do |
|---|---|
| expose a provider's payload in the port | translate it in the adapter |
| inject the Refit client in Application | it is `internal`: use `IExternalServiceProvider` |
| call in a loop when a batch endpoint exists | one call |
| call inside a transaction | before it |
| catch `ExternalServiceException` in a handler to go on with a default | let it surface as 502, unless the spec defines the fallback |
| add your own Polly policy or `HttpClient` | the standard handler |

---

## 9. Registration

[`AddExternalServices`](../../../../src/TpdTemplate.Infrastructure/ExternalServices/ExternalServicesDependencyInjection.cs), called by
`AddInfrastructure`. Provider and services are scoped.

## 10. Testing

Scenarios replace `IExternalServiceProvider` by a fake that serves configured rates, counts calls and can be "down". No test calls
the real provider. [`ExchangeRateServiceTests`](../../../../tests/TpdTemplate.Api.Tests/ExchangeRateServiceTests.cs) covers the
real registration (Refit client, resilience, adapter and cache) with only the network replaced: do the same for a new service.
