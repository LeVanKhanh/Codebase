# Creation Design

**Scope:** the `POST` flow — a command that adds a new aggregate, alone or with its children, and
returns its id.

**Common ground:** the handler contract, the pipeline, the dependency rules and the save boundary are in
[general-handler-design.md](general-handler-design.md). This document states only what creation adds.
Rules: [validation-workflow-design.md](validation-workflow-design.md).

---

## 1. The shape — one file, four nested types

[`CategoryAdd.cs`](../../../src/TpdTemplate.Application/Features/Categories/Commands/CategoryAdd.cs):

```csharp
/// <summary>The smallest complete write slice: copy this one to start a new command.</summary>
public static class CategoryAdd
{
    public sealed record Command(string Name, string? Description) : IRequest<Result>;

    public sealed record Result(int CategoryId);

    public sealed class Validator : AbstractValidator<Command>
    {
        public Validator(IUnitOfWork unitOfWork)
        {
            RuleFor(c => c.Name)
                .Cascade(CascadeMode.Stop)
                .NotEmpty().WithMessage(CommonErrors.Required.Format(nameof(Command.Name)))
                .MaximumLength(Category.NameMaxLength)
                    .WithMessage(CommonErrors.MaxLength.Format(nameof(Command.Name), Category.NameMaxLength))
                .MustAsync(async (name, cancellationToken) =>
                {
                    string trimmed = name.Trim();
                    return !await unitOfWork.Category.ExistAsync(c => c.Name == trimmed, cancellationToken);
                })
                .WithMessage(c => CategoryErrors.NameExists.Format(c.Name.Trim()));

            RuleFor(c => c.Description)
                .MaximumLength(200).WithMessage(CommonErrors.MaxLength.Format(nameof(Command.Description), 200));
        }
    }

    public sealed class Handler(IUnitOfWork unitOfWork) : IRequestHandler<Command, Result>
    {
        public async Task<Result> Handle(Command request, CancellationToken cancellationToken)
        {
            Category category = Category.Create(request.Name, request.Description);
            await unitOfWork.Category.AddAsync(category, cancellationToken);
            await unitOfWork.SaveChangesAsync(cancellationToken);
            return new Result(category.Id);
        }
    }
}
```

An aggregate with a child differs only in its factory.
[`ProductAdd`](../../../src/TpdTemplate.Application/Features/Products/Commands/ProductAdd.cs) creates the
product **and** its first `ProductPrice` in one call:

```csharp
Product product = Product.Create(
    request.Sku, request.Name, request.CategoryId, request.StockQuantity,
    Money.Of(request.Price, request.Currency), clock.Today);
```

---

## 2. The rules this shape encodes

1. **The aggregate builds itself.** Constructors and setters are private; a static factory
   (`Category.Create`, `Product.Create`, `Order.Place`) is the only way in, so an invalid instance
   cannot exist. The handler never assigns properties.
2. **Uniqueness of an input belongs in the `Validator`** — `MustAsync` + `ExistAsync`, after
   `Cascade(CascadeMode.Stop)` so that it never queries for an empty value.
3. **…and a unique index backs it.** Two simultaneous requests can both pass the validator. The index
   stops the second one, which surfaces as 409 (`AppConcurrencyException`).
4. **Check exactly what will be stored.** `CategoryAdd` compares the trimmed name because
   `Category.Create` stores it trimmed. `ProductAdd` compares `Product.NormalizeSku(sku)`, the same
   function `Product.Create` uses.
5. **Mind the soft-delete filter.** A deleted product still owns its SKU in the index, so the SKU check
   uses `Entities.IgnoreQueryFilters()`. Without it the caller gets a 409 instead of a clear message.
6. **Add the root once; children follow.** Never save the parent and reload it to attach children.
7. **Do not touch the audit fields.** The save stamps `CreatedBy` and `CreatedDate`
   ([historical-data §9](historical-data-design.md)).
8. **Server-owned values are not input.** The initial status (`Pending`), the total, the number, the
   placed date and the customer of an order are never in `OrderPlace.Command`.
9. **Return the id** and what the server computed, not the entity.

---

## 3. What the controller contributes

```csharp
[HttpPost]
[ProducesResponseType<OrderPlace.Result>(StatusCodes.Status201Created)]
public async Task<IActionResult> Place(OrderPlace.Command command, CancellationToken cancellationToken)
{
    OrderPlace.Result result = await mediator.Send(command, cancellationToken);
    return CreatedAtAction(nameof(GetById), new { id = result.OrderId }, result);
}
```

201, a `Location` header pointing at the read endpoint, and the `Result`. The rest is
[controller-action-design](controller-action-design.md).

---

## 4. Variants

| Variant | Example | What changes |
|---|---|---|
| **no follow-up work** | `CategoryAdd` | §1 as is: one save, no transaction |
| **shares rules with update** | `ProductAdd` / `ProductUpdate` | common rules in `ProductBaseValidator`; each validator adds its own — [abstraction §5.1](abstraction-design.md) |
| **for the signed-in user** | `CustomerRegister` | identity from `ICurrentUser`, never from the body. The uniqueness check is a handler guard: it concerns the caller, not an input field |
| **needs a computed refusal** | `OrderPlace` | `Send(new ValidateStockAvailability.Command(…))` before mutating — [validation-workflow §3](validation-workflow-design.md) |
| **needs the generated id** | `OrderPlace` | explicit transaction, two saves, one commit (§4.1) |
| **followed by a side effect** | `OrderPlace` | `PublishAsync` after the commit |
| **a new version of a dated value** | `ProductPriceSchedule` | adds a child to an existing root — [historical-data](historical-data-design.md) |

### 4.1 The full flow — `OrderPlace`

The sequence diagram is in [general-handler §3.1](general-handler-design.md). The part specific to
creation, from
[`OrderPlace.cs`](../../../src/TpdTemplate.Application/Features/Orders/Commands/OrderPlace.cs):

```csharp
await using IUnitOfWorkTransaction transaction =
    await unitOfWork.BeginTransactionAsync(IsolationLevel.ReadCommitted, cancellationToken);

foreach (Product product in products) product.ReserveStock(quantities[product.Id]);

Order order = Order.Place(
    customer.Id,
    currency,
    products.Select(p => new OrderLineDraft(p.Id, p.Name, quantities[p.Id], unitPrices[p.Id])).ToList(),
    clock.UtcNow);
await unitOfWork.Order.AddAsync(order, cancellationToken);
await unitOfWork.SaveChangesAsync(cancellationToken);

order.AssignNumber();
await unitOfWork.SaveChangesAsync(cancellationToken);
await transaction.CommitAsync(cancellationToken);

await notificationService.PublishAsync(new OrderPlaced.Notification { OrderId = order.Id }, cancellationToken);
```

- **Repeated lines are merged first** (`GroupBy(l => l.ProductId)`), so two lines of 2 are checked
  against the stock as 4.
- **`ReadCommitted` is enough.** Overselling is prevented by `Product.Version`: if another order changed
  the product since it was loaded, the save fails with 409.
- **The line is a snapshot.** It copies the product's name and the converted price, so a later rename or
  price change does not rewrite the order.

---

## 5. Anti-patterns

| Don't | Do |
|---|---|
| `new Product { Name = … }` in a handler | the aggregate's factory (§2.1) |
| check the uniqueness of an input field in the handler | `MustAsync` in the `Validator` (§2.2) |
| rely on the validator alone for uniqueness | add the unique index (§2.3) |
| compare the raw input and store the normalized one | normalize with the same function (§2.4) |
| forget disabled rows in a uniqueness check | `IgnoreQueryFilters()` when they keep the key (§2.5) |
| save the parent, reload it, attach children | build the graph, `AddAsync` once (§2.6) |
| accept a status, a total or a user id from the client | compute it on the server (§2.8) |
| open a transaction for a single save | one save is already atomic (§4) |
| publish the notification before `CommitAsync` | commit, then publish (§4.1) |
