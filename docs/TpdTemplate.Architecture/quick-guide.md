# Quick guide: change the backend

`profile:architecture-index` and `profile:code-conventions`. **Read this, then the one reference slice nearest to your change. For most changes that is all.**
Open a design document only when the last column of §1 or §4 sends you there. This is the only place that says which document to open.

The web client has [its own rules](../../src/TpdTemplate.Client/README.md).

## 1. Where it goes, and what to copy

Paths are under `src/TpdTemplate.*`; `<F>` is the feature. One use case is one file: a static class with `Command` or `Query`, `Validator`, `Result`, `Handler`.

| I add… | Where | Copy the shape of | Open only if… |
|---|---|---|---|
| a create | `Application/Features/<F>/Commands` | `CategoryAdd`, with children `ProductAdd` | it needs an id before the save, or several saves: [notes §2](CodeFlow/use-case-notes.md) |
| an update | same | `ProductUpdate` | |
| a batch or a status change | same | `OrdersChangeStatus` | [notes §3.1](CodeFlow/use-case-notes.md) |
| a delete (soft) | same | `ProductDelete` | the row must really disappear: [notes §4.1](CodeFlow/use-case-notes.md) |
| a read of one | `…/Queries` | `GetProductById`, "mine" `GetOrderById` | |
| a list, paged | `…/Queries` | `GetProductsPaged`, "mine" `GetMyOrdersPaged` | a new kind of filter or sort: [notes §6](CodeFlow/use-case-notes.md) |
| an endpoint | `Api/Controllers/<F>Controller.cs` | `ProductsController` | another verb or route: [notes §7](CodeFlow/use-case-notes.md). A new policy or sign-in provider: [authorization](ArchitectureDesign/authorization-design.md) |
| a refusal | `…/<F>/Common/<F>Errors.cs` | `OrderErrors` | it quotes numbers: `ValidateStockAvailability` and [exceptions §4–5](ArchitectureDesign/exceptions-design.md) |
| an entity or column | `Domain/<Aggregate>`, `Infrastructure/DataAccessor/Config`, migration | `Product`, `ProductConfig` | a new aggregate root: [data-accessor §3.1](ArchitectureDesign/data-accessor-design.md) |
| a value valid from a date | the aggregate | `ProductPriceSchedule` | always: [historical-data](CodeFlow/historical-data-design.md) |
| a reaction in the same transaction | `…/DomainEventHandlers` | `RestockOnOrderCancelled` | a new event: [domain §5](ArchitectureDesign/domain-design.md) |
| an e-mail, after the commit | `…/Notifications` | `OrderPlaced` | always: [notifications](ArchitectureDesign/notifications-design.md) |
| a call to another system | port in `Application/Abstractions`, adapter in `Infrastructure/ExternalServices` | `ExchangeRate` | always: [external-services](ArchitectureDesign/external-services-design.md) and its [spec](ExternalServices/README.md) |
| cached data | `Infrastructure/Storage` or a decorator | `CurrencyStorage` | always: [caching §2](ArchitectureDesign/caching-design.md) says which cache |
| an export or import | `…/Queries` | `ExportOrders` | an import: [import-export](ArchitectureDesign/import-export-design.md) |

Handlers and validators register themselves. Only a new port needs a line in `Infrastructure/Setup.cs`.

## 2. Rules the code does not tell you

**Data and time**
- A handler uses ports only: `IUnitOfWork` (our data), `IExternalServiceProvider`, `IStorageServiceProvider`, `INotificationService`, `ICurrentUser`,
  `IDateTimeProvider`, `IMediator`. Never a `DbContext`, a Refit client or `DateTime.UtcNow`.
- Handler order: load → guard → mutate through the aggregate → **one** `SaveChangesAsync` → notify. One save is already a transaction. Call other systems
  before opening one, publish after the commit.
- Reads project with `Select`. Writes load the tracked entity, with `Include` for the children they change.
- Another aggregate is referenced by id; read its name with a subquery, never a navigation.
- Every change method of an aggregate ends with `MarkChanged()`, or concurrent edits overwrite each other silently.
- A price or other value in force is never edited: add a version. Audit fields and change history write themselves.
- A paged sort ends with `ThenBy(x => x.Id)`, and sortable columns are a closed list.

**Refusals**
- Input alone, or a lookup on it → `Validator`. Needs the loaded row or the caller → guard in the handler. Compares numbers → `Validate<Rule>` sub-request
  with a diagnostic. Must always hold → the aggregate, with `DomainException`.
- Not there, **or someone else's** → 404, never 403. There but not allowed now → 422. Wrong role for the action → 403.
- One cause, one code. Never rename a code or renumber an enum: clients depend on both.
- Messages reach the client and the log: no personal data.
- A unique field needs both: the check in the `Validator`, and a unique index. Soft-deleted rows keep their key: `IgnoreQueryFilters()` in that check.

**Endpoint**
- Say its policy, even the default (any signed-in user). "Mine" is filtered in the query by `ICurrentUser`, never by an id from the request.
- The id comes from the route only: use a body record without it. 201 with `Result` for a create, 204 for a change.

**Style**
- No `Dto/` or `Mapper/` folder, no shared `Result`, no mapping library. Pass the `CancellationToken` everywhere. Package versions go in
  `Directory.Packages.props`. Warnings are errors.

## 3. Build order

Domain → Application (use case, then its errors) → Infrastructure (mapping, migration, adapter) → Api → notification. Names come from the spec's `Target`.
A schema change ships its migration:

```bash
dotnet ef migrations add <Name> --project src/TpdTemplate.Infrastructure --startup-project src/TpdTemplate.Api --output-dir DataAccessor/Migrations
```

Tests follow the [test conventions](SolutionProfile/test-conventions.md): they are written from the spec and run through `IMediator.Send`: `Handler.Handle` would skip the `Validator`. Hand over every refusal code, route, policy,
migration and new setting.

## 4. When this is not enough

| Situation | Open |
|---|---|
| where a rule belongs is not clear | [validation-workflow §6](CodeFlow/validation-workflow-design.md) |
| two use cases seem to need the same code | [notes §1.2](CodeFlow/use-case-notes.md) |
| transactions, concurrency, what happens on save | [general-handler §2.2](CodeFlow/general-handler-design.md), [data-accessor §5–6](ArchitectureDesign/data-accessor-design.md) |
| logging, health, monitoring | [observability](ArchitectureDesign/observability-design.md) |
| what a test can prove | [testing](ArchitectureDesign/testing-design.md) |
| why it is built this way | the [design index](ArchitectureDesign/README.md) and the [use-case notes](CodeFlow/use-case-notes.md) |

Grep before you create or call something: a type, an `ErrorType`, a member of a port. Say in the hand-over which documents you opened, and which case none of
them covers. If a document and the code disagree, the code says what exists; report the difference.
