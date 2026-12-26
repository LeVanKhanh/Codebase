# Get Item Design

**Scope:** the single-item read — by id, or "mine": one projection from the database into a nested
`Result`.

**Common ground:** the handler contract, the pipeline and the dependency rules are in
[general-handler-design.md](general-handler-design.md). This document states only what a single-item
read adds. Lists: [get-items-design.md](get-items-design.md).

---

## 1. The shape — self-contained, one screen

[`GetProductById.cs`](../../../src/TpdTemplate.Application/Features/Products/Queries/GetProductById.cs):

```csharp
public static class GetProductById
{
    public sealed record Query(int ProductId) : IRequest<Result>;

    public sealed class Result
    {
        public required int ProductId { get; init; }
        public required string Sku { get; init; }
        public required string Name { get; init; }
        public required int CategoryId { get; init; }
        public required string? CategoryName { get; init; }
        public required int StockQuantity { get; init; }
        public required IReadOnlyList<PriceVersion> Prices { get; init; }

        public sealed record PriceVersion(decimal Amount, string Currency, DateOnly EffectiveFrom);
    }

    public sealed class Handler(IUnitOfWork unitOfWork) : IRequestHandler<Query, Result>
    {
        public async Task<Result> Handle(Query request, CancellationToken cancellationToken) =>
            await unitOfWork.Product.Entities
                .Where(p => p.Id == request.ProductId)
                .Select(p => new Result
                {
                    ProductId = p.Id,
                    Sku = p.Sku,
                    Name = p.Name,
                    CategoryId = p.CategoryId,
                    CategoryName = unitOfWork.Category.Entities.Where(c => c.Id == p.CategoryId).Select(c => c.Name).FirstOrDefault(),
                    StockQuantity = p.StockQuantity,
                    Prices = p.Prices
                        .OrderBy(v => v.EffectiveFrom)
                        .Select(v => new Result.PriceVersion(v.Price.Amount, v.Price.Currency, v.EffectiveFrom))
                        .ToList()
                })
                .FirstOrDefaultAsync(cancellationToken)
            ?? throw ProductErrors.NotFound.NotFoundException(request.ProductId);
    }
}
```

---

## 2. The rules for a single-item read

1. **Project, do not load then map.** `.Select(… => new Result { … })` makes EF read only those columns
   and track nothing. No `Include`, no `AsNoTracking()` needed.
2. **Another aggregate is a subquery.** There is no `p.Category` navigation; `CategoryName` comes from
   `unitOfWork.Category.Entities` inside the projection. It is still one SQL statement.
3. **Not found is an exception.** The caller addressed one resource: `?? throw …NotFoundException(…)`.
   Return `null` only when "absent" is a normal answer the client displays.
4. **`required` on every property of `Result`.** A property added later cannot be forgotten in the
   projection: it does not compile.
5. **Flatten value objects.** `Money` becomes `Amount` + `Currency`; the wire contract does not depend on
   a domain type.
6. **Order child collections.** `Prices` by `EffectiveFrom`, `Lines` by `Id`: SQL promises no order.
7. **Copy captured values into locals** when they come from a service: `string externalId = currentUser.Id;`
   before the query. EF then sees a plain parameter.

### 2.8 Scope: reads that depend on the caller

[`GetOrderById`](../../../src/TpdTemplate.Application/Features/Orders/Queries/GetOrderById.cs) — a customer
sees their own orders, an administrator all of them:

```csharp
string externalId = currentUser.Id;
bool isAdmin = currentUser.IsAdmin;

return await unitOfWork.Order.Entities
    .Where(o => o.Id == request.OrderId)
    .Where(o => isAdmin || unitOfWork.Customer.Entities.Any(c => c.Id == o.CustomerId && c.ExternalId == externalId))
    .Select(o => new Result { … })
    .FirstOrDefaultAsync(cancellationToken)
    ?? throw OrderErrors.NotFound.NotFoundException(request.OrderId);
```

The scope is a `Where`, so an order the caller may not see and one that does not exist give the **same
404**. A 403 would confirm that the id exists.

[`GetMyCustomer`](../../../src/TpdTemplate.Application/Features/Customers/Queries/GetMyCustomer.cs) goes one
step further: the query has no parameter, the caller *is* the key. Its 404 (`CUSTOMER_NOT_REGISTERED`)
tells the client to show the registration screen.

---

## 3. The variant selector

When callers need different *versions* of the same item, put the selector on the `Query` with a default,
and compose the `IQueryable` — do not write two near-identical queries.

No current query needs one. `GetProductById` returns every price version, and the client can tell past,
current and future apart from `EffectiveFrom`; `GetProductsPaged` returns only the price in force. If
one were needed, "as of a date" is the natural selector: `Query(int ProductId, DateOnly? AsOf = null)`,
falling back to `clock.Today`. The predicate is in
[historical-data §8.1](historical-data-design.md).

---

## 4. Hydrating what the database cannot reach

A value owned by another system cannot be in the SQL projection. Project first, then complete the result
in memory:

```csharp
// Illustration: the name of a currency, from the reference-data cache.
CurrencyInfo? currency = await storageServiceProvider.Currency.GetItem(code, cancellationToken);
```

- One call per item, after the row is known to exist; `GetItems` for several keys.
- Reference data comes from `IStorageServiceProvider`, live data from `IExternalServiceProvider`
  ([general-handler §4.2](general-handler-design.md)).
- Decide what the screen shows when the other system is down. `ExternalServiceException` makes the whole
  read a 502; for a decorative value, catch it and return `null`.

---

## 5. Anti-patterns

| Don't | Do |
|---|---|
| load the entity, then map it | project in the `IQueryable` (§2.1) |
| add a navigation between aggregates to read one name | a subquery (§2.2) |
| return `null` for a resource addressed by id | throw `NotFoundException` (§2.3) |
| expose `Money` or an entity in `Result` | flatten it (§2.5) |
| return a child list without `OrderBy` | order it (§2.6) |
| load, then compare the owner, then 403 | filter by owner in the query ⇒ 404 (§2.8) |
| call Storage or an external service inside the projection | project first, hydrate after (§4) |
| two queries for "current" and "as of" | one selector on the `Query` (§3) |
| reuse another query's `Result` | nest your own ([abstraction §3](abstraction-design.md)) |
