# Updation Design

**Scope:** the `PUT` / `PATCH` flows — a command that changes rows that already exist: a single
aggregate, or an all-or-nothing status change over a list of ids.

**Common ground:** the handler contract, the pipeline, the dependency rules and the save boundary are in
[general-handler-design.md](general-handler-design.md). This document states only what updation adds.
Rules: [validation-workflow-design.md](validation-workflow-design.md). Dated values:
[historical-data-design.md](historical-data-design.md).

---

## 1. The four phases

```
a. LOAD     — fetch the exact row(s) you will change; missing ⇒ 404
b. GUARD    — permission, eligibility: everything the validator could not know
c. MUTATE   — through a method of the aggregate
d. SAVE     — one SaveChangesAsync
   ⤷ then side effects, after the commit
```

[`ProductUpdate.cs`](../../../src/TpdTemplate.Application/Features/Products/Commands/ProductUpdate.cs) is
the smallest case; it needs no guard:

```csharp
public static class ProductUpdate
{
    public sealed record Command(int ProductId, string Name, int CategoryId) : IProductDetails, IRequest;

    public sealed class Validator(IUnitOfWork unitOfWork) : ProductBaseValidator<Command>(unitOfWork);

    public sealed class Handler(IUnitOfWork unitOfWork) : IRequestHandler<Command>
    {
        public async Task Handle(Command request, CancellationToken cancellationToken)
        {
            Product product = await unitOfWork.Product.Entities
                .FirstOrDefaultAsync(p => p.Id == request.ProductId, cancellationToken)
                ?? throw ProductErrors.NotFound.NotFoundException(request.ProductId);

            product.Update(request.Name, request.CategoryId);
            await unitOfWork.SaveChangesAsync(cancellationToken);
        }
    }
}
```

---

## 2. Phase a — load the row you will change

1. **Load the entity, tracked.** Not a projection, not `AsNoTracking()`: the save writes what the change
   tracker saw.
2. **`Include` the children the mutation reads or changes.** `ProductPriceSchedule` includes `Prices`
   because the timeline rules look at them; `OrdersChangeStatus` includes `Lines` because cancelling
   gives their stock back. A missing `Include` is not an error, it is an empty list and a wrong result.
3. **Missing ⇒ `NotFoundException`** (404), through the feature's `ErrorType`.
4. **The soft-delete filter applies.** A disabled product is not found, hence not updatable.

---

## 3. Phase b — the guards update adds

| Guard | Where it goes |
|---|---|
| shapes, lengths, "does the referenced category exist" | the `Validator`, usually a base shared with create |
| uniqueness of a field that can change | the `Validator`, via `MustAsync`, **excluding the row itself** (`&& x.Id != command.Id`). No current slice needs it: a product's SKU cannot be updated |
| may this caller change *this* row | the handler, via `ICurrentUser` |
| is the row in a state that allows it | the handler, asking the aggregate (`order.CanChangeTo(status)`) |
| a refusal that quotes numbers | a `Validate<Rule>` sub-request — [validation-workflow §3](validation-workflow-design.md) |

---

## 4. Phase c — mutate in place, or create a new version?

**In place** for ordinary fields, always through a method that says what happens:

```csharp
public void Update(string name, int categoryId)
{
    Name = name.Trim();
    CategoryId = categoryId;
    MarkChanged();
}
```

`MarkChanged()` renews `Version`, the concurrency token. **Every mutating method calls it**, including
one that only touches a child: otherwise two people changing the same aggregate overwrite each other
silently. With it, the second save fails with 409.

> The token protects from the load to the save, inside one request. It does not detect that the *user*
> was looking at an old screen: no command carries the version the client read. If a spec needs that,
> return `Version` from the query, accept it in the command and compare.

**A new version** when the value has a validity date. A price in force is never edited; `Product` has no
method to do it. See [historical-data-design](historical-data-design.md).

---

## 5. The batch status transition — all-or-nothing

[`OrdersChangeStatus.cs`](../../../src/TpdTemplate.Application/Features/Orders/Commands/OrdersChangeStatus.cs)
applies one status to a list of orders, or refuses the whole request:

```csharp
public async Task Handle(Command request, CancellationToken cancellationToken)
{
    if (request.Status == OrderStatus.Confirmed && !currentUser.IsAdmin)
        throw OrderErrors.ConfirmForbidden.ForbiddenException();

    List<int> ids = request.OrderIds.Distinct().ToList();
    List<Order> orders = await VisibleOrders()
        .Include(o => o.Lines)
        .Where(o => ids.Contains(o.Id))
        .ToListAsync(cancellationToken);

    List<int> missing = ids.Except(orders.Select(o => o.Id)).ToList();
    if (missing.Count > 0) throw OrderErrors.NotFound.NotFoundException(string.Join(", ", missing));

    List<Order> ineligible = orders.Where(o => !o.CanChangeTo(request.Status)).ToList();
    if (ineligible.Count > 0)
        throw OrderErrors.NotEligible.ValidatorException(string.Join(", ", ineligible.Select(o => o.Number)), request.Status);

    // Cancelling raises OrderCancelledDomainEvent: the stock is given back in this same save.
    foreach (Order order in orders) order.ChangeStatus(request.Status);
    await unitOfWork.SaveChangesAsync(cancellationToken);
}
```

1. **Three guards, three answers, in this order:** permitted (403), exists (404), eligible (422). Each has
   its own `ErrorType` and names the offending rows, so the caller knows what to fix.
2. **All guards run before the first mutation.** That, plus the single save, is the all-or-nothing
   guarantee. Do not collect per-id failures inside the mutating loop.
3. **`Distinct()` first**, so an id sent twice is one order.
4. **Scope is part of the query.** `VisibleOrders()` returns everything to an administrator and only their
   own orders to a customer. Someone else's order is "not found", so its existence does not leak.
5. **The transition table lives on the aggregate.** `CanChangeTo` answers, `ChangeStatus` enforces — it
   throws a `DomainException` if a caller forgot to ask.
6. **The consequence on another aggregate is a domain event.** `ChangeStatus(Cancelled)` raises
   `OrderCancelledDomainEvent`;
   [`RestockOnOrderCancelled`](../../../src/TpdTemplate.Application/Features/Orders/DomainEventHandlers/RestockOnOrderCancelled.cs)
   restocks the products inside the same `SaveChangesAsync`. No explicit transaction is needed.
7. **Shape stays in the `Validator`:** `OrderIds` not empty, `Status` one of `Confirmed` / `Cancelled`.

---

## 6. Variants

| Variant | What changes |
|---|---|
| **single-row status change** | send a list of one; do not write a second command |
| **partial update** (one field) | its own command with only that field, and its own method on the aggregate. Never a DTO whose absent fields would overwrite with `null` |
| **shares rules with create** | base validator — [abstraction §5.1](abstraction-design.md) |
| **a dated value** | [historical-data-design](historical-data-design.md) |
| **must change another aggregate too** | domain event (§5.6): same transaction |
| **must tell the outside world** | notification after the commit — [notifications-design](../ArchitectureDesign/notifications-design.md) |

---

## 7. Anti-patterns

| Don't | Do |
|---|---|
| load with `AsNoTracking()` or a projection, then save | load the tracked entity (§2.1) |
| mutate children that were not included | `Include` them (§2.2) |
| 422 for a row that is not there | `NotFoundException` (§2.3) |
| public setters, or a mutating method without `MarkChanged()` | a named method that ends with it (§4) |
| set `UpdatedBy` / `UpdatedDate` | the save stamps them |
| edit a price that is in force | schedule a new version (§4) |
| loop the batch and collect failures while mutating | all guards first, then mutate, then one save (§5.2) |
| one `ErrorType` for forbidden + missing + ineligible | one per cause (§5.1) |
| re-code the allowed transitions in a handler | `CanChangeTo` (§5.5) |
| restock from the cancelling handler | the domain event does it, for every way of cancelling (§5.6) |
