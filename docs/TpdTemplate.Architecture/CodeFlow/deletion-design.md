# Deletion Design

**Scope:** the `DELETE` flow — refusing to delete what is in use, disabling what must survive for
history, and when a physical delete is acceptable.

**Common ground:** the handler contract, the pipeline, the dependency rules and the save boundary are in
[general-handler-design.md](general-handler-design.md). This document states only what deletion adds.
Rules: [validation-workflow-design.md](validation-workflow-design.md).

---

## 1. Soft delete is the default

A product is referenced by the orders that sold it. Deleting the row would break or rewrite the past, so
"delete" sets a flag.

[`ProductDelete.cs`](../../../src/TpdTemplate.Application/Features/Products/Commands/ProductDelete.cs):

```csharp
/// <summary>Soft delete with a referential guard.</summary>
public static class ProductDelete
{
    public sealed record Command(int ProductId) : IRequest;

    public sealed class Handler(IUnitOfWork unitOfWork) : IRequestHandler<Command>
    {
        public async Task Handle(Command request, CancellationToken cancellationToken)
        {
            Product product = await unitOfWork.Product.Entities
                .FirstOrDefaultAsync(p => p.Id == request.ProductId, cancellationToken)
                ?? throw ProductErrors.NotFound.NotFoundException(request.ProductId);

            bool isOrdered = await unitOfWork.Order.ExistAsync(
                o => o.StatusId == OrderStatus.Pending && o.Lines.Any(l => l.ProductId == request.ProductId), cancellationToken);
            if (isOrdered) throw ProductErrors.HasPendingOrders.ValidatorException(request.ProductId);

            product.Disable();
            await unitOfWork.SaveChangesAsync(cancellationToken);
        }
    }
}
```

Three pieces make a soft delete work:

| Piece | Where |
|---|---|
| the flag, set by a method | `Product.Disabled`, `Product.Disable()` |
| the global filter that hides disabled rows from every query | `builder.HasQueryFilter(p => !p.Disabled)` in [`ProductConfig`](../../../src/TpdTemplate.Infrastructure/DataAccessor/Config/ProductConfig.cs) |
| the queries that must still see them | `IgnoreQueryFilters()`, explicitly |

---

## 2. The rules

1. **Existence first, then the referential guard.** Missing ⇒ 404; there but in use ⇒ 422. Two answers,
   two `ErrorType`s.
2. **The guard is in the handler.** In the `Validator` it would run before the existence check. The
   command has no `Validator` at all: an unknown id is simply not found.
3. **The guard states a business rule, not a foreign key.** Only a *pending* order blocks the deletion; a
   confirmed or cancelled one keeps its own snapshot (`OrderLine.ProductName`, `UnitPrice`) and does not
   need the product to be visible. Which statuses block is a spec fact.
4. **Deleting twice gives 404**: the filter already hides the row.
5. **Know who must ignore the filter.** Two places do, each with a comment saying why: the SKU
   uniqueness check in `ProductAdd` (a deleted product still owns its SKU) and
   `RestockOnOrderCancelled` (a product deleted since the order still gets its stock back). When you add
   a flag to an entity, look for the equivalents.
6. **The trace is automatic.** `UpdatedBy` / `UpdatedDate` are stamped, and because `Product` is an
   `ITrackingHistoryEntity` a `Disabled: False → True` row records who and when
   ([historical-data §9](historical-data-design.md)).
7. **Disable the root only.** `ProductPrice` rows are reached through their product, so hiding the root
   hides them.

> The guard and the save are separate statements. An order placed between the two on the same product
> renews `Product.Version`, so the delete fails with 409 rather than leaving a pending order on a
> deleted product.

---

## 3. When a hard delete is correct

Only for a row that **nothing dated depends on** and whose disappearance needs no trace. No current use
case does it. When a spec asks for one:

- a root: `unitOfWork.<Root>.Remove(entity)` then one save. The foreign keys towards roots are
  `DeleteBehavior.Restrict`, so the database refuses to remove a referenced one — but as a plain
  `DbUpdateException`, a 500. **Guard first**; the constraint is the safety net, not the message.
- a child: a method on its root removes it from the collection. Children have no repository, and cascade
  with their root.
- a future dated version, such as a price scheduled by mistake: allowed as long as it has not taken
  effect — [historical-data §2](historical-data-design.md).

A hard delete leaves **no history row**: the interceptor records modifications, not deletions. If the
trace matters, soft delete.

---

## 4. Batch delete

Same mechanism as the batch status change: fetch with the scope, run every guard on the whole set, then
mutate, then one save. The shape and its rules are in [updation §5](updation-design.md); only the
mutation differs.

---

## 5. What the controller contributes

```csharp
[HttpDelete("{id:int}"), Authorize(Policy = Policies.Admin)]
[ProducesResponseType(StatusCodes.Status204NoContent)]
public async Task<IActionResult> Delete(int id, CancellationToken cancellationToken)
{
    await mediator.Send(new ProductDelete.Command(id), cancellationToken);
    return NoContent();
}
```

204 and no body: the command returns nothing, and a failure is an exception, not a message. See
[controller-action-design §3](controller-action-design.md).

---

## 6. Anti-patterns

| Don't | Do |
|---|---|
| physically delete a row that history points at | set the flag through the aggregate (§1) |
| `Where(p => !p.Disabled)` in every query | the global query filter (§1) |
| `IgnoreQueryFilters()` without a reason | say in a comment who needs the hidden rows (§2.5) |
| 404 for a row that exists but is in use | 404 is "not there", 422 is "not allowed" (§2.1) |
| rely on the foreign key to refuse | guard first; the raw violation is a 500 (§3) |
| block on every reference without asking | the blocking statuses come from the spec (§2.3) |
| return a success or failure string | 204, or an exception (§5) |
| loop a batch and collect failures while mutating | all guards, then mutate, then one save (§4) |
