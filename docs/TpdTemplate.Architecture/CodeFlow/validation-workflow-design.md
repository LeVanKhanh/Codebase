# Validation Workflow Design

**Scope:** where a rule lives and how a refusal is expressed — FluentValidation, the diagnostic
sub-request, the in-handler guard, the domain invariant, and the error catalog that names them all.

**Open this document whenever a spec sentence contains "must", "cannot", "only if" or a number.** Every
BR/VR lands in one of the four mechanisms below.

The handler that runs these rules is [general-handler-design.md](general-handler-design.md); the HTTP
status they surface as is [exceptions-design](../ArchitectureDesign/exceptions-design.md).

---

## 1. The four places a rule can live

| # | Mechanism | Sees | Result |
|---|---|---|---|
| 1 | nested `Validator : AbstractValidator<Command>` (§2) | the request, and lookups about it | 422, errors **by property**, no code, no diagnostic |
| 2 | `Validate<Rule>` sub-request (§3) | the database, computed numbers | 422, code + **diagnostic** |
| 3 | guard in the handler, through an `ErrorType` (§4) | the loaded rows, the caller | 403, 404 or 422, with a code |
| 4 | method on the aggregate, `DomainException` (§5) | the aggregate's own state | 422, with a code |

They run in that order: the pipeline validates the request, then the handler loads, asks, and mutates.

---

## 2. Mechanism 1 — FluentValidation (the default)

Any `AbstractValidator<TRequest>` in the Application assembly is discovered and run by
[`ValidationBehavior`](../../../src/TpdTemplate.Application/Common/Behaviors/ValidationBehavior.cs)
before the handler. All failures are reported together, grouped by property.

Use it for required / length / range, format, cross-field rules, uniqueness and "does the referenced row
exist". From `ProductAdd.Validator`:

```csharp
RuleFor(c => c.Sku)
    .Cascade(CascadeMode.Stop)
    .NotEmpty().WithMessage(CommonErrors.Required.Format(nameof(Command.Sku)))
    .MaximumLength(Product.SkuMaxLength)
        .WithMessage(CommonErrors.MaxLength.Format(nameof(Command.Sku), Product.SkuMaxLength))
    .MustAsync(async (sku, cancellationToken) =>
    {
        string normalized = Product.NormalizeSku(sku);
        // IgnoreQueryFilters: a deleted product still owns its SKU (unique index).
        return !await unitOfWork.Product.Entities.IgnoreQueryFilters()
            .AnyAsync(p => p.Sku == normalized, cancellationToken);
    })
    .WithMessage(c => ProductErrors.SkuExists.Format(Product.NormalizeSku(c.Sku)));
```

- **`Cascade(CascadeMode.Stop)` before a `MustAsync`**, so the database is not asked about an empty value
  and the lambda never sees `null`.
- **Limits are constants of the domain** (`Product.SkuMaxLength`), shared with the EF mapping.
- **The text comes from the catalog**: `ErrorType.Format(…)`. When the message quotes the input, use the
  lambda overload of `WithMessage`.
- **Rules on list items** use `RuleForEach(…).ChildRules(…)`; the key becomes `Lines[0].Quantity`
  (`OrderPlace`).
- **Rules shared by two commands** go in a base validator — `ProductBaseValidator`,
  [abstraction §5.1](abstraction-design.md).
- **Queries have validators too**: `GetProductsPaged` (sortable columns), `ExportOrders` (period).

> This path sets **no error code and no diagnostic**: the client gets messages by property, to show next
> to the fields. A refusal that clients or support must recognise by code needs another mechanism.

---

## 3. Mechanism 2 — a sub-request that throws a diagnostic

When a refusal compares *numbers*, support needs them as they were at that moment: tomorrow's stock is not
the one the rule saw. Such a rule is its own request in `Features/<Feature>/Validators/`.

[`ValidateStockAvailability.cs`](../../../src/TpdTemplate.Application/Features/Orders/Validators/ValidateStockAvailability.cs):

```csharp
public static class ValidateStockAvailability
{
    /// <param name="QuantityByProductId">Requested quantity per product.</param>
    public sealed record Command(IReadOnlyDictionary<int, int> QuantityByProductId) : IRequest;

    public sealed class Handler(IUnitOfWork unitOfWork) : IRequestHandler<Command>
    {
        public async Task Handle(Command request, CancellationToken cancellationToken)
        {
            List<int> ids = request.QuantityByProductId.Keys.ToList();
            var stocks = await unitOfWork.Product.Entities
                .Where(p => ids.Contains(p.Id))
                .Select(p => new { p.Id, p.Sku, p.StockQuantity })
                .ToListAsync(cancellationToken);

            List<StockInsufficientDiagnosticData.Line> shortages = stocks
                .Where(s => request.QuantityByProductId[s.Id] > s.StockQuantity)
                .Select(s => new StockInsufficientDiagnosticData.Line(s.Id, s.Sku, request.QuantityByProductId[s.Id], s.StockQuantity))
                .ToList();

            if (shortages.Count > 0)
                throw OrderErrors.StockInsufficient.ValidatorExceptionWithDiagnostic(
                    new StockInsufficientDiagnosticData(shortages), string.Join(", ", shortages.Select(s => s.Sku)));
        }
    }
}
```

Called from `OrderPlace` before anything is mutated:

```csharp
await mediator.Send(new ValidateStockAvailability.Command(quantities), cancellationToken);
```

- It returns nothing: it passes or it throws.
- It reports **every** short product, not the first one.
- It reads the database, so it does not see unsaved changes: send it before mutating.
- It does not check that the products exist; its caller has already done so.

**Adding a diagnostic** — in
[`ValidationDiagnosticCatalog.cs`](../../../src/TpdTemplate.Application/Common/Exceptions/ValidationDiagnosticCatalog.cs):

1. the code, in `ValidationDiagnosticErrorCodes` — a wire contract, never renamed;
2. the payload record, `<Rule>DiagnosticData`;
3. the definition: code → request type, kind, payload type. A wrong payload type throws at the first use;
4. the `ErrorType`, built on that same code constant;
5. a row in the [ticket playbook](../../TpdTemplate.Specs/Support/ticket-analysis-playbook.md);
6. a scenario that asserts the payload, as `OPL_CUS_ORD_BR_002` does.

**A refusal that quotes a number carries that number in the diagnostic.** In the message alone it cannot
be read by a program.

---

## 4. Mechanism 3 — the in-handler guard

For what is only known once the rows are loaded or the caller is considered:

```csharp
if (request.Status == OrderStatus.Confirmed && !currentUser.IsAdmin)
    throw OrderErrors.ConfirmForbidden.ForbiddenException();
…
if (missing.Count > 0) throw OrderErrors.NotFound.NotFoundException(string.Join(", ", missing));
…
if (ineligible.Count > 0)
    throw OrderErrors.NotEligible.ValidatorException(string.Join(", ", ineligible.Select(o => o.Number)), request.Status);
```

1. **Order: permitted → exists → eligible**, each with its own `ErrorType`. When the permission depends on
   the row, make it part of the query instead: the row is then "not found"
   ([updation §5](updation-design.md)).
2. **The status says what kind of "no" it is:** 403 the caller may not, 404 it is not there, 422 it is
   there and its state refuses.
3. **All guards before the first mutation.**

---

## 5. Mechanism 4 — the domain invariant

What an aggregate can *never* violate, in any use case, is enforced by the method that would violate it:

```csharp
public void ReserveStock(int quantity)
{
    EnsurePositive(quantity);
    if (quantity > StockQuantity)
        throw new DomainException("PRODUCT_STOCK_INSUFFICIENT", $"Only {StockQuantity} unit(s) of {Sku} are in stock.");
    …
}
```

Other examples: `Product.SchedulePrice`, `Order.ChangeStatus`, `Money.Of`. A `DomainException` surfaces as
a 422 with its code, without a diagnostic.

**Stock is checked twice on purpose.** `ValidateStockAvailability` explains the refusal to the caller;
`ReserveStock` guarantees that no future use case can go below zero. When both exist, the good message
comes first and the invariant is the safety net. If two use cases could legitimately disagree about a
rule, it is not an invariant.

See [domain-design](../ArchitectureDesign/domain-design.md).

---

## 6. Choosing the mechanism

```
Is it about the input alone, or a lookup on an input value?    → 1. Validator
Does the refusal compare numbers someone will ask about?       → 2. Validate<Rule> + diagnostic
Must it hold for every use case, forever?                      → 4. method on the aggregate
Otherwise: it needs the loaded row or the caller               → 3. guard in the handler
```

| Flow | Typically validator | Typically handler or domain |
|---|---|---|
| [creation](creation-design.md) | required, lengths, uniqueness, references exist | caller is registered, stock, factory invariants |
| [updation](updation-design.md) | same rules as create, by a base validator | row exists, transition allowed, timeline |
| [deletion](deletion-design.md) | — | row exists, not in use |
| [get-item](get-item-design.md) / [get-items](get-items-design.md) | sortable columns, period length | caller scope (in the query), not found |

---

## 7. Errors — the catalog

Each feature declares its errors in `Features/<Feature>/Common/<Feature>Errors.cs`, a part of the partial
class `ErrorMessageTypes`:

```csharp
namespace TpdTemplate.Application.Common.Errors;

public static partial class ErrorMessageTypes
{
    public static class ProductErrors
    {
        public static readonly ErrorType NotFound = new("PRODUCT_NOT_FOUND", "Product {0} does not exist.");
        public static readonly ErrorType SkuExists = new("PRODUCT_SKU_EXISTS", "A product with SKU '{0}' already exists.");
        …
    }
}
```

Mind the namespace: always `TpdTemplate.Application.Common.Errors`, whatever the folder, or the class is
not partial with the others. Use cases then write
`using static TpdTemplate.Application.Common.Errors.ErrorMessageTypes;`.

| [`ErrorType`](../../../src/TpdTemplate.Application/Common/Errors/ErrorType.cs) member | Builds |
|---|---|
| `ValidatorException(args)` | 422 |
| `ValidatorExceptionWithDiagnostic(data, args)` | 422 + diagnostic |
| `NotFoundException(args)` | 404 |
| `ForbiddenException(args)` | 403 |
| `Format(args)` | the text, for a FluentValidation message |

Generic texts (`Required`, `MaxLength`, `GreaterThan`, …) are in `CommonErrors`. The domain cannot see the
catalog, so a `DomainException` carries its own code and text; keep the same `ENTITY_REASON` form.

**One cause, one code.** The code is what clients and support match on.

---

## 8. Anti-patterns

| Don't | Do |
|---|---|
| a stock or limit rule in a FluentValidation `Validator` | a `Validate<Rule>` sub-request (§3) |
| put the figures only in the message | also in the diagnostic (§3) |
| check the state of a loaded row in the `Validator` | a guard in the handler (§4) |
| one `ErrorType` for forbidden / missing / ineligible | one per cause (§4) |
| 404 for a row that exists but refuses | 422 (§4) |
| rely on the validator to protect an invariant | the aggregate enforces it too (§5) |
| inline a message in a `throw` | an `ErrorType` (§7) |
| copy a rule into two validators | base validator, or sub-request ([abstraction §5](abstraction-design.md)) |
| `MustAsync` without `Cascade(Stop)` | stop on empty first (§2) |
| rename a published code | add a new one (§3) |
| test the rule through `Handler.Handle` | `Send`, so that the validator runs ([general-handler §7](general-handler-design.md)) |
