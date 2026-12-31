# ExchangeRate — Frankfurter API

| | |
|---|---|
| Provider | [Frankfurter](https://frankfurter.dev): public, free, no API key |
| Base address | `ExternalServices:ExchangeRateBaseAddress` = `https://api.frankfurter.dev/v1` |
| Ports | `IExchangeRateService` (rates), `IStorageService<CurrencyInfo, string>` (currencies) |
| Code | [`ExternalServices/ExchangeRate`](../../../../src/TpdTemplate.Infrastructure/ExternalServices/ExchangeRate), [`Storage/Currency`](../../../../src/TpdTemplate.Infrastructure/Storage/Currency) |
| Used by | `OrderPlace`, only when a product is priced in another currency than the order |
| Personal data sent | none: two currency codes |

---

## 1. Purpose

An order has one currency; each product has its own. `OrderPlace` converts the unit prices with the latest
published rate and stores the **converted** price on the order line. The rate itself is not stored.

---

## 2. Endpoints

Declared in
[`IExchangeRateApi.cs`](../../../../src/TpdTemplate.Infrastructure/ExternalServices/ExchangeRate/IExchangeRateApi.cs).

### 2.1 `GET /latest?base={source}&symbols={target}`

```json
{ "amount": 1.0, "base": "EUR", "date": "2026-12-24", "rates": { "USD": 1.0695 } }
```

| Field | Read as |
|---|---|
| `rates[target]` | `ExchangeRate.Rate`: units of target for one unit of source |
| `date` | `ExchangeRate.Date`: publication day of the rate, not the day of the call |
| `base` | deserialized, not used |
| `amount` | ignored |

**When to use:** to convert an amount now. **How:**

```csharp
rates[source] = (await externalServiceProvider.ExchangeRate.GetLatestAsync(source, currency, cancellationToken)).Rate;
```

Then `Money.ConvertTo(currency, rate)`, which rounds to 2 decimals. Pass upper-case codes, and never the
same currency twice: the provider refuses the pair. `OrderPlace` skips the call in that case.

### 2.2 `GET /currencies`

```json
{ "AUD": "Australian Dollar", "BRL": "Brazilian Real", "CAD": "Canadian Dollar" }
```

The whole list, code → name. There is no endpoint for a single one. **When to use:** to know whether a
currency is supported. **How:**

```csharp
if (await storageServiceProvider.Currency.GetItem(currency, cancellationToken) is null)
    throw OrderErrors.CurrencyNotSupported.ValidatorException(currency);
```

---

## 3. Flow

```
OrderPlace.Handler
 ├─ IStorageServiceProvider.Currency → CurrencyStorageService → CurrencyStorage (1 day)
 │                                        └─ miss → IExchangeRateApi.GetCurrencies
 └─ IExternalServiceProvider.ExchangeRate → CachedExchangeRateService (10 min)
                                              └─ miss → ExchangeRateService → IExchangeRateApi.GetLatest
```

Both happen before the database transaction. When every product is already in the order's currency,
neither is called.

---

## 4. Failure behaviour

| Situation | Provider answers | What the caller of our API gets |
|---|---|---|
| a currency Frankfurter does not list | — (not in `/currencies`) | 422 `ORDER_CURRENCY_NOT_SUPPORTED`, before any rate is asked |
| a *product* priced in an unlisted currency, such as VND in the sample | 404 `{"message":"not found"}` | 502, unless a cached rate exists |
| same source and target | 422 `{"message":"bad currency pair"}` | cannot happen from `OrderPlace` |
| 200 without the requested rate | — | 502: "no rate for EUR/USD." |
| error status, network failure or timeout, after the retries | — | the last known rate if there is one (§5), otherwise 502 |

502 has the code `EXTERNAL_SERVICE_FAILED`. The order is not created, no stock is reserved, and the caller
may simply retry.

A *product's* currency is not checked against `/currencies` when the product is added: any three letters
are accepted. A typo there surfaces only when someone orders in another currency, as a 502.

---

## 5. Caching

| Data | Where | Fresh for | When the provider is down |
|---|---|---|---|
| rate, per pair | [`CachedExchangeRateService`](../../../../src/TpdTemplate.Infrastructure/ExternalServices/ExchangeRate/CachedExchangeRateService.cs) (FusionCache) | 10 minutes | the last known rate is served up to 12 hours after it was stored, and the provider is asked again at most every 30 seconds |
| currencies | [`CurrencyStorage`](../../../../src/TpdTemplate.Infrastructure/Storage/Currency/CurrencyStorage.cs) (singleton dictionary) | 1 day | nothing expired is served: 502 |

- Both are **in memory, per instance**. A restart empties them, and two instances may briefly use different
  rates.
- A stale rate is silent for the caller: the order succeeds.
- An unknown code is never cached, so each request for one fetches the whole list again.

---

## 6. Gotchas

- **"Latest" is a daily reference rate**, not a market price. On days without publication it is the one of the
  last publication.
- **The rate is not kept on the order.** To explain an old total, compare `OrderLine.UnitPrice` with the
  product's price on that day. If an audit needs the rate, store it.
- **One call per foreign currency**, one after the other. An order mixing many currencies is slower.
- Moving to another provider changes `IExchangeRateApi`, `ExchangeRateService`, `CurrencyStorageService` and
  the base address. Ports and use cases stay as they are.

---

## 7. Tests

`FakeExternalServices` replaces both providers, so no scenario reaches the network — and none exercises the
Refit client, the adapter or the caches. In
[`OrderPlace.feature`](../../../../tests/TpdTemplate.Application.Tests/Features/Orders/OrderPlace.feature):
same currency without a call (`OPL_CUS_ORD_HP_001`), conversion (`HP_002`), unknown currency (`IN_001`),
provider down (`IN_002`).

## 8. Related

[external-services-design](../ArchitectureDesign/external-services-design.md) ·
[storage-design](../ArchitectureDesign/storage-design.md) ·
[order-place-specs](../../../TpdTemplate.Specs/Features/Orders/order-place-specs.md)
