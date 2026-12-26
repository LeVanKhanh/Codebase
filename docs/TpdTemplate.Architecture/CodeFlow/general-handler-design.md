# General Handler Design

**Scope:** the contract every use case obeys, whatever it does — the handler skeleton, the result
shape, the save boundary, the mediator pipeline, the dependencies a handler may inject, errors,
registration and testing.

**Open this document for every change that has a use case.** The per-flow documents
([creation](creation-design.md), [updation](updation-design.md), [deletion](deletion-design.md),
[get-item](get-item-design.md), [get-items](get-items-design.md),
[historical-data](historical-data-design.md)) assume everything here and only state what their flow
adds. Rules: [validation-workflow-design.md](validation-workflow-design.md). Sharing:
[abstraction-design.md](abstraction-design.md). HTTP edge:
[controller-action-design.md](controller-action-design.md).

---

## 1. Responsibility

**Commands** change state and return the minimum the caller needs. **Queries** return a projection and
change nothing. Each is a self-contained *use case*: one file holding the request, its validation, its
result and its handler. The controller does not know how the use case works; the handler does not know
it was reached over HTTP. That is what makes a use case callable from a controller, from another
handler or from a test without change.

**The mediator is in-house**: contracts in
[`Application/Abstractions/Mediator`](../../../src/TpdTemplate.Application/Abstractions/Mediator),
implementation in [`Infrastructure/Mediator`](../../../src/TpdTemplate.Infrastructure/Mediator). It
resembles MediatR but is not it; its semantics are in §3.

---

## 2. The handler skeleton

[`CategoryAdd.cs`](../../../src/TpdTemplate.Application/Features/Categories/Commands/CategoryAdd.cs) is
the smallest complete write slice — copy it to start a new command (validator abridged):

```csharp
public static class CategoryAdd
{
    public sealed record Command(string Name, string? Description) : IRequest<Result>;

    public sealed record Result(int CategoryId);

    public sealed class Validator : AbstractValidator<Command> { … }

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

Dependencies are primary-constructor parameters used directly. A longer handler keeps this order:

1. **load** what the decision needs;
2. **guard** — permission, existence, eligibility, business rules, external data;
3. **mutate** through methods of the aggregate;
4. **save** — the atomic boundary;
5. **side effects**, only once the change is durable.

### 2.1 Result shape

| Use case | Contract |
|---|---|
| creates something | `IRequest<Result>`; `Result` holds the id and what the server computed — `OrderPlace.Result(OrderId, Number, Total, Currency)` |
| changes or deletes something | `IRequest` — nothing to return: `ProductUpdate`, `ProductDelete`, `OrdersChangeStatus` |
| query | a projection: `Result`, `IReadOnlyList<Result>` or `PagedResponse<Result>` |

Never return an entity.

### 2.2 The save boundary

| Situation | Boundary |
|---|---|
| in-memory mutations, one save | **`await unitOfWork.SaveChangesAsync(cancellationToken)`** — already one transaction |
| saves must interleave, e.g. a generated id feeds later work | `await using` a transaction from `BeginTransactionAsync(…)`, then `CommitAsync`. Disposing without a commit rolls back |

State **why** in the code when you open one. `OrderPlace` does: the order number derives from the
generated id.

`SaveChangesAsync` does more than write ([`UnitOfWork.cs`](../../../src/TpdTemplate.Infrastructure/DataAccessor/UnitOfWork.cs)):

- it first dispatches pending **domain events**; what an `IDomainEventHandler<T>` changes is written by
  the same save;
- `AuditSaveChangesInterceptor` stamps the audit fields and records the change history
  ([historical-data §9](historical-data-design.md));
- a stale `Version`, or a unique-index violation, becomes `AppConcurrencyException` (409).

**Two rules about time.** Call external systems *before* opening a transaction: no lock is held during
an HTTP call. Publish notifications *after* the commit: a handler must not announce what may roll back.

---

## 3. The pipeline — what actually happens on `Send`

`Mediator.Send` picks a `RequestProcessor` from the runtime type of the request, which wraps the
handler in the registered `IPipelineBehavior`s. The first one registered is outermost.

There is one behavior,
[`ValidationBehavior`](../../../src/TpdTemplate.Application/Common/Behaviors/ValidationBehavior.cs): it
runs every `IValidator<TRequest>` one after the other (they share the scoped `DbContext`) and throws
one `ValidatorException` holding all failures by property. If anything fails the handler never runs.

Consequences:

- A handler may assume its request is valid.
- A sub-request sent from a handler goes through the same pipeline, in the **same DI scope**: same
  `DbContext`, same transaction.
- Behaviors have no error handling. Exceptions reach
  [`ExpectedExceptionHandler`](../../../src/TpdTemplate.Api/ErrorHandling/ExpectedExceptionHandler.cs)
  unchanged.
- A new cross-cutting behavior is one class for each `IPipelineBehavior` interface (with and without a
  response) and two lines in `MediatorDependencyInjection`.

### 3.1 The full flow — `OrderPlace`

[`OrderPlace.cs`](../../../src/TpdTemplate.Application/Features/Orders/Commands/OrderPlace.cs) uses every
mechanism once:

```mermaid
sequenceDiagram
    autonumber
    actor Client
    participant C as OrdersController
    participant M as IMediator
    participant V as ValidationBehavior
    participant H as OrderPlace.Handler
    participant S as ValidateStockAvailability
    participant X as Storage / ExchangeRate
    participant U as IUnitOfWork
    participant Q as Notification queue
    participant B as OrderPlaced.NotificationHandler

    Client->>C: POST /api/v1/orders
    C->>M: Send(OrderPlace.Command)
    M->>V: Handle(request, next)
    Note over V: invalid: ValidatorException (422), handler not run
    V->>H: next()
    H->>U: load Customer, then Products with Prices
    Note over H: not registered: 422 — unknown product: 404
    H->>M: Send(ValidateStockAvailability.Command)
    M->>S: pipeline, then Handle
    Note over S: shortage: ValidatorException (422) with a diagnostic
    S-->>H: ok
    opt a product is priced in another currency
        H->>X: Storage.Currency.GetItem(currency)
        Note over H: unknown currency: 422
        H->>X: ExchangeRate.GetLatestAsync(source, currency)
        Note over X: provider down, no usable cached rate: 502
    end
    rect rgba(128, 128, 128, 0.15)
        H->>U: BeginTransactionAsync(ReadCommitted)
        H->>H: product.ReserveStock, Order.Place
        H->>U: SaveChangesAsync (1st: the id is generated)
        Note over U: stale Product.Version: 409
        H->>H: order.AssignNumber
        H->>U: SaveChangesAsync (2nd: the number is stored)
        H->>U: CommitAsync
    end
    H->>Q: PublishAsync(OrderPlaced.Notification)
    H-->>C: Result
    C-->>Client: 201 Created
    Note over Q,B: later, in its own DI scope
    Q->>B: Publish, then Handle
    B->>U: read the order and the customer's e-mail
    B->>B: IEmailSender.SendAsync (a failure is logged, the order stays)
```

---

## 4. Dependencies

### 4.1 A handler reaches data through `IUnitOfWork` — only

[`IUnitOfWork`](../../../src/TpdTemplate.Domain/Persistence/IUnitOfWork.cs) exposes one
`IRepository<T>` per **aggregate root**: `Category`, `Product`, `Customer`, `Order`. Children
(`ProductPrice`, `OrderLine`) are reached through their root.

| Member | Use |
|---|---|
| `Entities` | the `IQueryable` entry point: compose the whole query, execute it once |
| `ExistAsync(predicate, ct)` | "is there any" |
| `AddAsync(entity, ct)` | add a root; its children go with it |
| `Remove(entity)` | physical delete — see [deletion §3](deletion-design.md) first |

None of them saves. Aggregates reference each other by id, so a cross-aggregate read is a subquery:
`unitOfWork.Customer.Entities.Any(c => c.Id == o.CustomerId && c.ExternalId == externalId)`.

`Application` cannot reference `Infrastructure`, so injecting `AppDbContext` does not compile.

### 4.2 …and every other dependency through its provider

| Need | Inject | Example |
|---|---|---|
| live data from another system | `IExternalServiceProvider` | `externalServiceProvider.ExchangeRate.GetLatestAsync(…)` |
| cached reference data | `IStorageServiceProvider` | `storageServiceProvider.Currency.GetItem(…)` |

Both resolve their members on first use, so a handler that takes a branch without external data pays
nothing. Details: [external-services-design](../ArchitectureDesign/external-services-design.md),
[storage-design](../ArchitectureDesign/storage-design.md),
[ExternalServices catalog](../ExternalServices/README.md).

### 4.3 The rest of the standard toolbox

| Port | For |
|---|---|
| `ICurrentUser` | who is asking: `Id`, `Email`, `Name`, `IsAuthenticated`, `IsAdmin` |
| `IDateTimeProvider` | `UtcNow`, `Today` — never `DateTime.UtcNow`, so a scenario can set the clock |
| `INotificationService` | `PublishAsync` a post-commit side effect ([notifications-design](../ArchitectureDesign/notifications-design.md)) |
| `IMediator` | send a sub-request such as `ValidateStockAvailability` |
| `ISpreadsheetWriter`, `IEmailSender`, `ILogger<T>` | files, mail, logs |

A background notification handler has no HTTP request: `ICurrentUser.Id` is `"system"` there. The
publisher's id is on `notification.UserId`.

---

## 5. Errors

Throw; never return a status or a message string. Expected failures come from an `ErrorType` in the
feature's catalog — `throw ProductErrors.NotFound.NotFoundException(request.ProductId)` — or from an
aggregate as a `DomainException`. The exception handler maps each type to a status once.

Mechanisms and catalog: [validation-workflow-design](validation-workflow-design.md). Mapping and body:
[exceptions-design](../ArchitectureDesign/exceptions-design.md).

---

## 6. Registration

**A new use case needs no registration line.**

- Handlers: `AddMediator` scans the Application assembly for `IRequestHandler<>`, `IRequestHandler<,>`,
  `INotificationHandler<>` and `IDomainEventHandler<>`, as transient.
- Validators: `AddValidatorsFromAssembly` in `AddApplication`, as transient.

Only a new *port* needs a line, next to its implementation in
[`Infrastructure/Setup.cs`](../../../src/TpdTemplate.Infrastructure/Setup.cs) or the
`…DependencyInjection.cs` it calls.

---

## 7. Testing

A use case is tested **through `IMediator.Send`**, never by calling `Handler.Handle`: otherwise its
validator does not run, and much of the behaviour is the refusal.

[`ScenarioContextBase`](../../../tests/TpdTemplate.Application.Tests/Support/ScenarioContextBase.cs)
wires the real application over in-memory SQLite and fakes only the edges: clock, user, notifications,
mail, external services. Scenarios live in `Features/<Feature>/<UseCase>.feature`, their steps in
`Steps/<Feature>/<UseCase>Steps.cs`.

When a rule carries a diagnostic, assert its content too, as
[`OrderPlace.feature`](../../../tests/TpdTemplate.Application.Tests/Features/Orders/OrderPlace.feature)
does. Conventions: [testing-design](../ArchitectureDesign/testing-design.md).

---

## 8. Anti-patterns

| Don't | Do |
|---|---|
| inject a repository, a storage service or an external port directly | `IUnitOfWork`, or the provider (§4) |
| mutate state in a query handler | write a command (§1) |
| return an entity | return `Result` (§2.1) |
| open a transaction around a single save | one save is already atomic (§2.2) |
| call an external system inside a transaction | call it before (§2.2) |
| publish a notification before the commit | commit, then `PublishAsync` (§2.2) |
| re-check in the handler what the `Validator` guarantees | trust the pipeline (§3) |
| call `SaveChangesAsync` in a domain event handler | the save that raised the event writes it (§2.2) |
| `DateTime.UtcNow` | `IDateTimeProvider` (§4.3) |
| `AddCategoryCommand` / `AddCategoryHandler` | `CategoryAdd.Command` / `CategoryAdd.Handler` ([abstraction §2](abstraction-design.md)) |
| omit `CancellationToken`, or block with `.Result` | thread the token through every `await` |
