# Domain Design

**Scope:** `src/TpdTemplate.Domain`: aggregates, value objects, domain events, invariants, enums and the
persistence contracts.

**Open this document when the change adds or changes an entity, or a rule over an entity's own state.**
Mapping it to a table is [data-accessor-design](data-accessor-design.md). A rule that needs other rows
or another system belongs to the use case, see
[validation-workflow-design](../CodeFlow/validation-workflow-design.md).

---

## 1. Responsibility

The domain holds what is true whatever the use case: an order has at least one line, a price in force is
never edited, two currencies cannot be added. It **references nothing**, neither package nor project, so
these rules can be read and tested without a database, a web server or a mock.

---

## 2. What lives here

| Folder | Content |
|---|---|
| `Categories`, `Products`, `Customers`, `Orders` | one folder per aggregate: root, children, events |
| `ValueObjects` | [`Money`](../../../src/TpdTemplate.Domain/ValueObjects/Money.cs) |
| `Enums` | [`OrderStatus`](../../../src/TpdTemplate.Domain/Enums/OrderStatus.cs) |
| `Primitives` | `BaseEntity`, `AggregateRoot`, `IDomainEvent`, `DomainException`, marker interfaces |
| `Persistence` | `IUnitOfWork`, `IRepository<T>` |
| `History` | [`EntityChangeHistory`](../../../src/TpdTemplate.Domain/History/EntityChangeHistory.cs), one recorded change |

| Aggregate root | Children | References by id |
|---|---|---|
| `Category` | — | — |
| `Product` | `ProductPrice` (dated versions) | `CategoryId` |
| `Customer` | — | — |
| `Order` | `OrderLine` (snapshot of what was sold) | `CustomerId`, `ProductId` on the line |

---

## 3. Canonical code

### 3.1 The aggregate root

[`AggregateRoot.cs`](../../../src/TpdTemplate.Domain/Primitives/AggregateRoot.cs):

```csharp
public abstract class AggregateRoot : BaseEntity
{
    private readonly List<IDomainEvent> _domainEvents = [];

    /// <summary>Optimistic-concurrency token. Renewed by every mutation, including one that only touches a child.</summary>
    public Guid Version { get; private set; } = Guid.NewGuid();
    …
    protected void Raise(IDomainEvent domainEvent) => _domainEvents.Add(domainEvent);

    /// <summary>Call from every method that changes the aggregate.</summary>
    protected void MarkChanged() => Version = Guid.NewGuid();
}
```

The token is on the root and is renewed by hand. A database row version would not change when only a
child is inserted, and two users could then each schedule a price without noticing the other.

### 3.2 A mutation

[`Product.SchedulePrice`](../../../src/TpdTemplate.Domain/Products/Product.cs): guard, change, `MarkChanged()`.

```csharp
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

`today` is a parameter: the domain has no clock. The rule reads `_prices`, so the handler must
`Include` them. An invariant over children that were not loaded checks nothing.

### 3.3 The shape rules

- `private` setters and a private constructor for EF Core. Creation goes through a static factory
  named after the business (`Order.Place`, `Customer.Register`, `Product.Create`).
- Children have an `internal` constructor, and are exposed as `IReadOnlyCollection<T>`.
- **Another aggregate is referenced by id, never by navigation.**
- A length limit is a constant on the entity (`Category.NameMaxLength`), used by the validator and by the EF configuration.
- One rule for normalising a value: `Product.NormalizeSku` serves both what is stored and what
  uniqueness is checked against.

### 3.4 The value object

`Money` is an immutable record with a private constructor. `Money.Of` is the only way in; it refuses a
negative amount or an invalid currency and rounds to two decimals. `Add` refuses another currency.

### 3.5 Markers

| Marker | Effect at save time |
|---|---|
| `IAuditableEntity` (on every `BaseEntity`) | `CreatedBy/Date` and `UpdatedBy/Date` are stamped |
| `ITrackingHistoryEntity` | field-level changes go to `EntityChangeHistory` |
| `[HistoryReadable("Stock")]` | names the field in that history the way users read it |

The work is done by the [save interceptor](data-accessor-design.md). An entity never sets these fields.

---

## 4. Where a rule goes

| The rule needs… | Put it in | Refusal |
|---|---|---|
| only the shape of the input | nested `Validator` | 422, message per property |
| only the aggregate's own state | a method of the aggregate | `DomainException`, 422 |
| other rows, another aggregate, the caller | the handler, or a `Validate<Rule>` sub-request when it quotes numbers | `ErrorType`, 422/403/404 |

A rule may exist twice on purpose. `ValidateStockAvailability` answers with every short product and a
diagnostic; `Product.ReserveStock` remains the invariant nobody can bypass.

Offer a question next to a guarded transition when a use case must report before acting:
`Order.CanChangeTo` lets `OrdersChangeStatus` list all ineligible orders, and `ChangeStatus` still refuses.

---

## 5. Domain events

An event says that something happened inside an aggregate and that **another aggregate must react in the
same transaction**. Cancelling an order gives its stock back:

```csharp
if (status == OrderStatus.Cancelled)
    Raise(new OrderCancelledDomainEvent(Id, _lines.Select(l => new OrderCancelledDomainEvent.Line(l.ProductId, l.Quantity)).ToList()));
```

To add one: a `sealed record <Event>DomainEvent : IDomainEvent` in the aggregate's folder, `Raise` it from
the mutation, and an `IDomainEventHandler<T>` in `Features/<F>/DomainEventHandlers`
([`RestockOnOrderCancelled`](../../../src/TpdTemplate.Application/Features/Orders/DomainEventHandlers/RestockOnOrderCancelled.cs)).

- The handler runs inside `SaveChangesAsync`, before the write. It must not save, nor do I/O outside the database.
- Events are dispatched **before** the insert, so an event raised by a factory would carry `Id` 0.
- A side effect that must follow the commit is a [notification](notifications-design.md), not a domain event.

---

## 6. Enums are a published contract

Values are explicit, stored in the database, and exposed by the API (by name, through
`JsonStringEnumConverter`). Add new values at the end. Never renumber or rename one.

---

## 7. Anti-patterns

| Don't | Do |
|---|---|
| a public setter, or a handler that assigns fields | a method named after the business action |
| change state without `MarkChanged()` | call it last in every mutation, or concurrent changes overwrite each other silently |
| a navigation to another aggregate | its id |
| `DateTime.UtcNow` in an entity | pass the date in |
| a repository or service injected into an entity | do it in the handler, or raise a domain event |
| keep a live link to data that must not change | copy it, as `OrderLine.ProductName` and `UnitPrice` do |

---

## 8. Registration

None for the entities. A new root needs a property on `IUnitOfWork` and an EF configuration
([data-accessor-design §3.1](data-accessor-design.md)). Domain event handlers are discovered by the
mediator scan.

## 9. Testing

Most invariants are exercised through the use case that reaches them, in a Reqnroll scenario asserting
the code (`Then it is refused with "PRODUCT_PRICE_NOT_FUTURE"`). A pure calculation with many cases may
have a plain xUnit test, with no mock. See [testing-design](testing-design.md).
