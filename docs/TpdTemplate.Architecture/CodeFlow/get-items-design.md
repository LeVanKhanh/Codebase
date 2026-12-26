# Get Items Design

**Scope:** the multi-item read — a plain list, and the paged, filtered, sorted list behind most screens.

**Common ground:** the handler contract, the pipeline and the dependency rules are in
[general-handler-design.md](general-handler-design.md). The projection rules of
[get-item-design.md](get-item-design.md) all apply here too.

---

## 1. Plain list or paged list?

| Return | When | Example |
|---|---|---|
| `IReadOnlyList<Result>` | a small, bounded set the caller always wants whole | `GetCategories` |
| `PagedResponse<Result>` | anything that grows with customers, orders or time | `GetProductsPaged`, `GetMyOrdersPaged` |

When in doubt, page. A "small" list that grows becomes a timeout, and paging it later breaks the API
contract. The plain form is one expression
([`GetCategories.cs`](../../../src/TpdTemplate.Application/Features/Categories/Queries/GetCategories.cs)):

```csharp
await unitOfWork.Category.Entities
    .OrderBy(c => c.Name)
    .Select(c => new Result(c.Id, c.Name, c.Description))
    .ToListAsync(cancellationToken);
```

An empty list is a normal answer: 200 with `[]`, never 404.

---

## 2. The three paging types — do not hand-roll

All in [`Common/Paging/Paging.cs`](../../../src/TpdTemplate.Application/Common/Paging/Paging.cs):

| Type | Gives you |
|---|---|
| `QueryParameter` | base of the `Query`: `Page` (default 1), `Limit` (default 10, **clamped to 1–50**), `OrderBy`, `Descending` |
| `PagedResponse<TItem>` | the wire contract: `CurrentPage`, `TotalItems`, `TotalPages`, `Items` |
| `ToPagedResponseAsync(parameter, ct)` | runs the count and the page. A page past the end is empty, not an error |

Out-of-range values are clamped, not refused: `Limit=500` returns 50 rows.

A paged `Query` is a `class`, because it inherits `QueryParameter` and is bound with `[FromQuery]`
([controller-action §3.1](controller-action-design.md)).

---

## 3. The shape

[`GetProductsPaged.cs`](../../../src/TpdTemplate.Application/Features/Products/Queries/GetProductsPaged.cs)
(abridged):

```csharp
public static class GetProductsPaged
{
    public sealed class Query : QueryParameter, IRequest<PagedResponse<Result>>
    {
        public string? Search { get; set; }
        public int? CategoryId { get; set; }
    }

    public sealed class Result { … }

    /// <summary>Sortable columns are a closed list: a caller never reaches an arbitrary property.</summary>
    private static readonly HashSet<string> s_sortable = new(StringComparer.OrdinalIgnoreCase)
    {
        nameof(Result.Name), nameof(Result.Sku), nameof(Result.StockQuantity)
    };

    public sealed class Validator : AbstractValidator<Query>
    {
        public Validator() =>
            RuleFor(q => q.OrderBy)
                .Must(orderBy => string.IsNullOrEmpty(orderBy) || s_sortable.Contains(orderBy))
                .WithMessage(q => CommonErrors.NotSortable.Format(q.OrderBy!));
    }

    public sealed class Handler(IUnitOfWork unitOfWork, IDateTimeProvider clock) : IRequestHandler<Query, PagedResponse<Result>>
    {
        public async Task<PagedResponse<Result>> Handle(Query request, CancellationToken cancellationToken)
        {
            DateOnly today = clock.Today;
            IQueryable<Product> products = unitOfWork.Product.Entities;

            if (!string.IsNullOrWhiteSpace(request.Search))
            {
                string search = request.Search.Trim();
                products = products.Where(p => p.Name.Contains(search) || p.Sku.Contains(search));
            }
            if (request.CategoryId is int categoryId) products = products.Where(p => p.CategoryId == categoryId);

            return await Sort(products, request)
                .Select(p => new Result { … })
                .ToPagedResponseAsync(request, cancellationToken);
        }

        private static IQueryable<Product> Sort(IQueryable<Product> products, Query request)
        {
            IOrderedQueryable<Product> ordered = (request.OrderBy?.ToUpperInvariant(), request.Descending) switch
            {
                ("SKU", false) => products.OrderBy(p => p.Sku),
                ("SKU", true) => products.OrderByDescending(p => p.Sku),
                …
                (_, true) => products.OrderByDescending(p => p.Name),
                _ => products.OrderBy(p => p.Name)
            };
            return ordered.ThenBy(p => p.Id);
        }
    }
}
```

The order is always **filter → sort → project → page**.

---

## 4. The rules this shape encodes

1. **Inherit `QueryParameter`.** A `Query` with its own `Page` / `Limit` loses the clamp and lets a caller
   ask for every row.
2. **Sorting is caller input, so it is a closed list.** `s_sortable` validates it (422
   "Cannot sort by '…'"), the `switch` maps it. Adding a column means touching **both**: a column only in
   the set silently sorts by name.
3. **End every sort on a unique key** (`ThenBy(p => p.Id)`). Otherwise two rows with the same name may
   appear on two pages, or on none.
4. **An absent filter adds no predicate.** Test each optional filter before adding its `Where`.
5. **Compose first, execute once.** Nothing before `ToPagedResponseAsync` touches the database; no
   `ToList()` on the way.
6. **One row holds the version in force, not the history.** The price is a correlated subquery on
   `EffectiveFrom <= today`. The full timeline belongs to `GetProductById`.
7. **External data is fetched once per page**, for the distinct keys of the page
   (`storageServiceProvider.<X>.GetItems(keys, …)`), after paging. Never per row.
8. **The result carries what the list shows**, not what the detail shows. `GetMyOrdersPaged` has no lines.

---

## 5. Scope is part of the query, not an afterthought

[`GetMyOrdersPaged`](../../../src/TpdTemplate.Application/Features/Orders/Queries/GetMyOrdersPaged.cs):

```csharp
string externalId = currentUser.Id;
return await unitOfWork.Order.Entities
    .Where(o => unitOfWork.Customer.Entities.Any(c => c.Id == o.CustomerId && c.ExternalId == externalId))
    .Where(o => request.Status == null || o.StatusId == request.Status)
    .OrderByDescending(o => o.Id)
    .Select(o => new Result { … })
    .ToPagedResponseAsync(request, cancellationToken);
```

The scope is an **unconditional `Where`**, the first one, and never a parameter. A list that shows rows
the caller may not see is a leak no validator will catch, because nothing was refused. Someone who is
not registered simply gets an empty page.

This query has a fixed order, newest first, and ignores `OrderBy`. That is acceptable when documented on
the `Query`, as it is there. See also
[authorization-design](../ArchitectureDesign/authorization-design.md).

---

## 6. Anti-patterns

| Don't | Do |
|---|---|
| re-declare `Page` / `Limit` / `OrderBy` | inherit `QueryParameter` (§4.1) |
| build the sort from the caller's string by reflection | a closed list and a `switch` (§4.2) |
| add a column to `s_sortable` only | add its two `switch` arms too (§4.2) |
| sort on a non-unique column alone | end with `ThenBy(x => x.Id)` (§4.3) |
| `ToListAsync()` then `Skip` / `Take` in memory | `ToPagedResponseAsync` (§4.5) |
| return the whole timeline per row | project the version in force (§4.6) |
| call Storage or an external service per row | once per page, by distinct keys (§4.7) |
| leave the visibility scope to the client | an unconditional `Where` (§5) |
| return an unpaged list that grows with usage | page it (§1) |
| 404 for an empty list | 200 with no items (§1) |
