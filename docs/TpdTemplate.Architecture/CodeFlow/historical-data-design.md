# Historical Data Design

**Scope:** data that has a *when* — a value that changes over time and must keep its past (the version
timeline), and the audit trail of who changed what (`EntityChangeHistory`).

**Open this document whenever a row has a validity date** — `EffectiveFrom`, "applies from", "as of" — or
whenever a spec says that a change must not affect the past.

**Common ground:** [general-handler-design.md](general-handler-design.md). Flows that use this one:
[creation](creation-design.md), [updation §4](updation-design.md), [deletion §3](deletion-design.md).

---

## 1. Two different things called "history"

| Kind | What it is | Who writes it |
|---|---|---|
| **The version timeline** | a business value with several dated versions, one in force on any day: `ProductPrice` | **you**, through a method of the aggregate (§2–§8) |
| **The audit trail** | which field changed, from what to what, by whom, when: `EntityChangeHistory` | **the infrastructure**, at every save (§9) |

An audit row does not make a price effective on a date, and a timeline does not say who changed it.
There is a third, simpler tool: the **snapshot**. `OrderLine` copies the product's name and price at the
moment of the sale, so an order never needs the timeline to be read again.

---

## 2. The principle

**The past is read-only.** A change to a dated value is one of these:

| The change takes effect… | Operation |
|---|---|
| after today | **append** a version |
| today or before | **refuse** — it would rewrite what has already been charged |
| never: scheduled by mistake, not started yet | remove the future version. *Not implemented; when a spec asks, add a method on `Product` that refuses anything already in force* |

There is no "edit the version in force", and `Product` offers no method for it.

---

## 3. The vocabulary

[`ProductPrice`](../../../src/TpdTemplate.Domain/Products/ProductPrice.cs) is the model of a version:

| Field | Meaning |
|---|---|
| `EffectiveFrom` | first day the version applies. A `DateOnly`: a price has no time of day |
| `Price` | the value itself, a `Money` |

| State on day *d* | Predicate |
|---|---|
| in force | the latest version with `EffectiveFrom <= d` |
| future | `EffectiveFrom > d` |
| past | started before the one in force |

**There is no end date.** A version ends when the next one starts. One date per version means the
timeline cannot contain a gap or an overlap, and there is no neighbour to update.

---

## 4. `EffectiveFrom` is checked against an injected clock

"After today" needs a today: the handler passes `clock.Today` (UTC, from `IDateTimeProvider`) into the
aggregate. The domain never reads the system clock, and a scenario sets the date it wants. If the
business day follows a time zone other than UTC, that decision belongs in `IDateTimeProvider`, once.

---

## 5. Append — the aggregate decides

[`Product.SchedulePrice`](../../../src/TpdTemplate.Domain/Products/Product.cs):

```csharp
/// <summary>The past is read-only: a price in force is never edited, a new version is scheduled after today.</summary>
public void SchedulePrice(Money price, DateOnly effectiveFrom, DateOnly today)
{
    if (effectiveFrom <= today)
        throw new DomainException("PRODUCT_PRICE_NOT_FUTURE", "A new price must take effect after today.");
    if (_prices.Any(p => p.EffectiveFrom == effectiveFrom))
        throw new DomainException("PRODUCT_PRICE_DUPLICATE", $"A price already takes effect on {effectiveFrom:yyyy-MM-dd}.");
    if (_prices.Any(p => p.Price.Currency != price.Currency))
        throw new DomainException("PRODUCT_PRICE_CURRENCY_CHANGED", "All prices of a product must use the same currency.");

    _prices.Add(new ProductPrice(price, effectiveFrom));
    MarkChanged();
}
```

These rules are **invariants**, so they live on the root and hold for every caller
([validation-workflow §5](validation-workflow-design.md)). The first version comes from `Product.Create`,
effective today: a product always has a price.

---

## 6. The neighbour versions need no fix-up

Appending never touches another row (§3). If a new kind of dated data really needs an explicit end — a
promotion that stops without a successor — then closing, reopening, gaps and overlaps become invariants
of its root. Do not add an end date "for convenience".

---

## 7. How many future versions?

Several are allowed, one per date. The unique index `(ProductId, EffectiveFrom)` backs the duplicate
rule, and `MarkChanged()` makes two simultaneous schedules on the same product conflict (409).

---

## 8. Changing the timeline from a command

[`ProductPriceSchedule`](../../../src/TpdTemplate.Application/Features/Products/Commands/ProductPriceSchedule.cs)
is thin, because the rules are elsewhere:

```csharp
Product product = await unitOfWork.Product.Entities
    .Include(p => p.Prices)
    .FirstOrDefaultAsync(p => p.Id == request.ProductId, cancellationToken)
    ?? throw ProductErrors.NotFound.NotFoundException(request.ProductId);

// The timeline rules are invariants of the aggregate, not of this use case.
product.SchedulePrice(Money.Of(request.Price, request.Currency), request.EffectiveFrom, clock.Today);
await unitOfWork.SaveChangesAsync(cancellationToken);
```

**`Include(p => p.Prices)` is mandatory.** Without it the collection is empty and the duplicate and
currency rules pass on anything.

### 8.1 Reading the timeline

| To answer | Use |
|---|---|
| the price on a date, aggregate loaded | `product.PriceAt(date)`, as in `OrderPlace` |
| the price in force, in a projection | `p.Prices.Where(v => v.EffectiveFrom <= today).OrderByDescending(v => v.EffectiveFrom)…FirstOrDefault()`, as in `GetProductsPaged` |
| every version | order by `EffectiveFrom`, as in `GetProductById` |

Never take "the last row": by id or by date, it may be a future version.

---

## 9. The audit trail is automatic — do not write it by hand

[`AuditSaveChangesInterceptor`](../../../src/TpdTemplate.Infrastructure/DataAccessor/AuditSaveChangesInterceptor.cs)
runs in every save:

| For | It does |
|---|---|
| every `IAuditableEntity` (all entities deriving from `BaseEntity`) | stamps `CreatedBy` / `CreatedDate`, or `UpdatedBy` / `UpdatedDate` |
| a **modified** entity marked `ITrackingHistoryEntity` (`Product`, `Order`) | adds one `EntityChangeHistory` row in the same save |

`Changes` is a JSON array, one entry per field: `[{"field":"Stock","oldValue":"10","newValue":"8"}]`.

To track an entity, add the marker; to name a field the way users do, add `[HistoryReadable("Stock")]`.

What it does **not** record:

- creations and deletions, only modifications;
- changes to children: scheduling a price writes no history row, since the new `ProductPrice` is its own
  record, with its own `CreatedBy` and `CreatedDate`;
- audit fields and `Version`;
- properties inside a complex type (`Order.Total`);
- anything done with `ExecuteUpdate` / `ExecuteDelete`, which bypass the change tracker.

Changes made by a domain event handler are recorded like any other: a cancellation shows both the order's
status and the product's restored stock. Placing an order writes a row for `Number` too, set by the
second save.

There is no read endpoint yet, and `IUnitOfWork` does not expose the table: it is not an aggregate.
When a spec needs it, add a dedicated read port.

---

## 10. Anti-patterns

| Don't | Do |
|---|---|
| edit or delete the version in force | append a version (§2) |
| add an end date to each version | the next version ends it (§3) |
| `DateTime.UtcNow` in the domain or the handler | pass `clock.Today` (§4) |
| check timeline rules in the handler or the validator | a method on the root (§5) |
| change the timeline without `Include` | load the versions first (§8) |
| take the last version as the current one | filter on `EffectiveFrom <= date` (§8.1) |
| read today's price to explain an old order | the order line is a snapshot (§1) |
| insert an `EntityChangeHistory` row from a handler | mutate the tracked entity (§9) |
| `ExecuteUpdate` on a tracked entity | load, mutate, save (§9) |
