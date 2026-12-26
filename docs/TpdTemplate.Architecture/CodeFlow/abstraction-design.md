# Abstraction Design

**Scope:** what a use case owns, what it may share, and what it must duplicate — naming and file mapping,
where shapes live, where mapping lives, which abstractions are legitimate.

**Open this document when you are about to extract, share or reuse a type** — a result, a mapper, a base
class, a helper. The handler contract itself is [general-handler-design.md](general-handler-design.md).

---

## 1. Responsibility

A type shared between two use cases couples them: changing one caller's payload silently changes the
other's contract, and neither file shows it. The default is therefore **one use case, one file, no shared
types**, and the duplication that follows is intended. `GetProductById.Result` and
`GetProductsPaged.Result` both have a `Sku` and a `Name`; they are two shapes that match today.

What *is* worth abstracting is **behaviour that must not drift**: a rule two commands enforce identically,
an invariant, a cross-cutting concern. §5 lists the legitimate forms.

---

## 2. Naming and file mapping

| Artifact | Path | Type shape |
|---|---|---|
| Controller | `Api/Controllers/<Feature>Controller.cs` | `sealed class`, only `IMediator` |
| Command | `Application/Features/<F>/Commands/<Noun><Verb>.cs` | `static class` nesting `Command`, `Validator`, `Result`, `Handler` |
| Query | `Application/Features/<F>/Queries/Get<Something>.cs` | `static class` nesting `Query`, `Validator`, `Result`, `Handler` |
| Shared input rules | `Application/Features/<F>/Validators/<Noun>BaseValidator.cs` | `abstract class … : AbstractValidator<TCommand>` + a small interface |
| Rule with a diagnostic | `Application/Features/<F>/Validators/Validate<Rule>.cs` | `static class` nesting `Command`, `Handler` |
| Post-commit side effect | `Application/Features/<F>/Notifications/<PastEvent>.cs` | `static class` nesting `Notification`, `NotificationHandler` |
| In-transaction reaction | `Application/Features/<F>/DomainEventHandlers/<Reaction>On<Event>.cs` | `sealed class : IDomainEventHandler<TEvent>` |
| Error catalog | `Application/Features/<F>/Common/<F>Errors.cs` | part of `static partial class ErrorMessageTypes` |
| Port | `Application/Abstractions/<Concern>/I<Name>.cs` | implemented in Infrastructure |
| Aggregate | `Domain/<Aggregates>/<Aggregate>.cs` | `sealed class : AggregateRoot` |

There is **no `Dto/` and no `Mapper/` folder** — see §3 and §4.

- **Commands are `<Noun><Verb>`**: `CategoryAdd`, `ProductPriceSchedule`, `OrdersChangeStatus` (plural
  noun: it takes a batch). **Queries are `Get<Something>`**; another verb when it is not a "get":
  `ExportOrders`. A paged query ends in `Paged`.
- **Nested types keep the bare names** `Command`, `Query`, `Validator`, `Result`, `Handler`. The call site
  reads `new CategoryAdd.Command(…)`.
- `Command` is a positional `sealed record`. A paged `Query` is a class because it inherits
  `QueryParameter`. `Result` is a record when small, a class with `required` properties when larger.

---

## 3. DTOs live on the request and the result

| Shape | Where it goes |
|---|---|
| the input | `Command` / `Query` **is** the input |
| a child of the input | nested inside it: `OrderPlace.Command.Line` |
| the output | `Result` |
| a child of the output | nested inside it: `GetOrderById.Result.Line`, `GetProductById.Result.PriceVersion` |
| a list | `IReadOnlyList<Result>` or `PagedResponse<Result>` |

```csharp
public sealed record Command(string Currency, IReadOnlyList<Command.Line> Lines) : IRequest<Result>
{
    public sealed record Line(int ProductId, int Quantity);
}
```

**No `<X>Dto` names**: `GetOrderById.Result.Line` is already unambiguous. Swagger keeps them apart too: the
schema id is the full nested name.

One shape lives outside: a body record in a controller, when the route already carries the id —
[controller-action §3.1](controller-action-design.md).

---

## 4. Mapping

There is no mapping library. Conversions are written by hand, inside the use case.

### 4.1 Where the mapping goes

| Direction | Put it |
|---|---|
| request → aggregate | the aggregate's factory or method: `Category.Create(request.Name, request.Description)` |
| database → result | `.Select(… => new Result { … })` in the query |
| computed values → result | the last line of the handler: `new Result(order.Id, order.Number!, …)` |
| provider contract → our vocabulary | the adapter in Infrastructure: `ExchangeRateService` |

If a handler needs more than that, a `private static` method on the `Handler`. Never a public mapper.

### 4.2 Projection beats mapping

```csharp
Lines = o.Lines.OrderBy(l => l.Id)
    .Select(l => new Result.Line(l.ProductId, l.ProductName, l.Quantity, l.UnitPrice.Amount)).ToList()
```

EF reads only these columns, tracks nothing, and there is no intermediate object to keep in step. Map in
memory only what the query cannot reach: [get-item §4](get-item-design.md).

---

## 5. The abstractions that are legitimate

### 5.1 A base validator for add/edit variants

[`ProductBaseValidator.cs`](../../../src/TpdTemplate.Application/Features/Products/Validators/ProductBaseValidator.cs)
holds what `ProductAdd` and `ProductUpdate` must validate identically:

```csharp
public interface IProductDetails
{
    string Name { get; }
    int CategoryId { get; }
}

public abstract class ProductBaseValidator<TCommand> : AbstractValidator<TCommand> where TCommand : IProductDetails
{
    protected ProductBaseValidator(IUnitOfWork unitOfWork)
    {
        RuleFor(c => c.Name)
            .NotEmpty().WithMessage(CommonErrors.Required.Format(nameof(IProductDetails.Name)))
            .MaximumLength(Product.NameMaxLength)
                .WithMessage(CommonErrors.MaxLength.Format(nameof(IProductDetails.Name), Product.NameMaxLength));

        RuleFor(c => c.CategoryId)
            .MustAsync((id, cancellationToken) => unitOfWork.Category.ExistAsync(c => c.Id == id, cancellationToken))
            .WithMessage(c => CategoryErrors.NotFound.Format(c.CategoryId));
    }
}
```

`ProductAdd.Validator` adds the SKU, stock and price rules; `ProductUpdate.Validator` adds nothing. The
commands stay separate records: they share an **interface**, a view for the rules, not a base type that
would tie their payloads together.

**The limit:** a base validator holds rules only. There is no base handler, and none should be added.

### 5.2 A shared rule as a sub-request

A business rule with numbers, or one needed by several commands, becomes a `Validate<Rule>` request:
`ValidateStockAvailability`. See [validation-workflow §3](validation-workflow-design.md).

### 5.3 A method on the aggregate

A rule or computation that concerns one aggregate belongs on it, and every use case calls it:
`Product.PriceAt(date)`, `Product.NormalizeSku(sku)`, `Order.CanChangeTo(status)`. **Look here first**
before extracting a service or a helper.

### 5.4 A value object, or a pure policy class

Stateless arithmetic that belongs to no single aggregate goes on a value object: `Money.ConvertTo`,
`Money.Add`, `Money.IsCurrencyCode`. If it fits none, a `static` class of pure functions in
`Features/<F>/Common/`, taking dates and values as parameters. No current use case needs one.

An algorithm that several use cases share *and* that needs data can become an interface and its
implementation in the feature, registered in `AddApplication`. With a single caller it stays a private
method of that handler, like `OrderPlace.Handler.GetUnitPricesAsync`.

### 5.5 Primitives you must reuse, not re-declare

| Need | Use |
|---|---|
| paging | `QueryParameter`, `PagedResponse<T>`, `ToPagedResponseAsync` |
| refusals | `ErrorType`, `ValidationDiagnosticCatalog` |
| time, caller | `IDateTimeProvider`, `ICurrentUser` |
| audit, concurrency, events | `BaseEntity`, `AggregateRoot` |
| EF mapping of a root | `AggregateRootConfig<TEntity>` |
| a cached reference list | `StorageBase` + `StorageServiceBase` |
| an HTTP client | `AddClient<TClient>`, `HandleResponse` |

---

## 6. The abstractions that are not

| Temptation | Why not |
|---|---|
| a `ProductDto` shared by the list and the detail | couples two contracts (§1) |
| calling one query from another handler to reuse its projection | the second caller inherits columns and scope it did not ask for. Write the projection it needs |
| `BaseHandler`, `CrudHandler<T>` | hides the four phases that make a handler readable |
| a repository method per query (`GetPendingOrders()`) | `Entities` already composes; the query belongs to its use case |
| an interface with one implementation inside Application | a port exists to cross the layer boundary. Inside the layer, call the class |
| a helper extracted at its second use | wait until the copies *must* change together |

---

## 7. Anti-patterns

| Don't | Do |
|---|---|
| create a `Dto/` or `Mapper/` folder | nest the shape and the mapping (§3, §4) |
| reuse another use case's `Result` | declare your own (§1) |
| `AddCategoryCommand` | `CategoryAdd.Command` (§2) |
| a base command record for two commands | an interface for the shared rules (§5.1) |
| copy a business rule into two handlers | the aggregate, or a `Validate<Rule>` (§5.2, §5.3) |
| a `StockHelper` service | a method on `Product` (§5.3) |
| expose an entity through the API to avoid a `Result` | project (§4.2) |
| re-declare paging or error types | reuse the primitives (§5.5) |
