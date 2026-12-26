# TpdTemplate.Architecture

The **implementation contract** of TpdTemplate: where every kind of code lives, what it is called, and
which design document rules it. It answers *"I have an approved spec and a work item. Where do the
files go, and what shape must they have?"* The development-agent, and any human doing the same job,
reads it before writing a line.

| Layer of documentation | Lives in | Answers |
|---|---|---|
| **What** the product must do (BR/VR, acceptance criteria) | `docs/TpdTemplate.Specs/Features/**` | behaviour |
| **How** the code is built (this folder) | `docs/TpdTemplate.Architecture/**` | structure and conventions |
| **Why** it is built that way | this folder: each document opens with the responsibility of its concern | rationale |

---

## 1. Document index

| Document | Open it when you are touching… |
|---|---|
| **README.md** (this file) | anything: the code map and the decision tree |
| [SolutionProfile](../SolutionProfile/README.md) | what an AI agent needs to find: commands, tracker, delivery, telemetry, test and review conventions |
| [CodeFlow](../CodeFlow/README.md) | controllers, commands, queries, handlers, validators, mapping: the request path |
| [domain-design](domain-design.md) | aggregates, value objects, invariants, domain events, enums |
| [data-accessor-design](data-accessor-design.md) | `IUnitOfWork`, `IRepository<T>`, EF configuration, migrations, transactions, audit and history |
| [external-services-design](external-services-design.md) | calling another system: port, adapter, Refit client, resilience |
| [ExternalServices](../ExternalServices/README.md) | which external systems exist and what each one offers |
| [storage-design](storage-design.md) | the in-memory read-through store for reference data |
| [caching-design](caching-design.md) | FusionCache decorators, and **which of the two caches to use** |
| [notifications-design](notifications-design.md) | side effects after the commit, such as e-mail |
| [exceptions-design](exceptions-design.md) | refusals, HTTP status mapping, `ValidationDiagnostic` |
| [authorization-design](authorization-design.md) | **adding an endpoint**, JWT checking, sign-in providers, policies, row-level visibility |
| [import-export-design](import-export-design.md) | `.xlsx` export; the recommended shape for an import or an upload |
| [observability-design](observability-design.md) | logging conventions, correlation, health, and where a product adds its monitoring tool |
| [testing-design](testing-design.md) | Reqnroll scenarios, API tests, architecture tests |

---

## 2. The solution as it actually is

Clean Architecture. Every arrow is a project reference, and all of them point inwards:

```
TpdTemplate.Api ──► TpdTemplate.Infrastructure ──► TpdTemplate.Application ──► TpdTemplate.Domain
       └───────────────────────────────────────────────────▲
```

| Project | Owns | Never contains |
|---|---|---|
| [`src/TpdTemplate.Domain`](../../../src/TpdTemplate.Domain) | aggregates, value objects, enums, domain events, invariants, persistence **contracts** | any package or project reference |
| [`src/TpdTemplate.Application`](../../../src/TpdTemplate.Application) | use cases, validators, notifications, domain event handlers, exceptions, and the **ports** in `Abstractions/` | HTTP types, a `DbContext`, a Refit client |
| [`src/TpdTemplate.Infrastructure`](../../../src/TpdTemplate.Infrastructure) | EF Core, the mediator implementation, external services, storage, JWT checking, the notification queue | business rules |
| [`src/TpdTemplate.Api`](../../../src/TpdTemplate.Api) | controllers, error handling, OpenAPI, the composition root | business rules, EF queries |

Four decisions to know before you start:

1. **Dependencies are inverted.** Application declares what it needs (`IExternalServiceProvider`,
   `INotificationService`, `ICurrentUser`…) and Infrastructure implements it. Application never
   references Infrastructure, so an implementation can be replaced without touching a use case.
   Implementations are `internal`: nothing outside Infrastructure can depend on one by accident.
2. **Application references the EF Core package, for the async LINQ operators and `Include` only.**
   A handler composes its query on `IQueryable`. Provider and `DbContext` stay in Infrastructure.
3. **The mediator is in-house.** The contracts are in
   [`Application/Abstractions/Mediator`](../../../src/TpdTemplate.Application/Abstractions/Mediator),
   the implementation in [`Infrastructure/Mediator`](../../../src/TpdTemplate.Infrastructure/Mediator).
4. **Two kinds of event, never interchangeable.** A *domain event* runs in the transaction and keeps
   aggregates consistent. A *notification* runs after the commit and may be lost (§4.5).

Each project has a `GlobalUsings.cs`. Do not repeat in a file what it already imports.

---

## 3. Code mapping (generic)

### 3.1 The vertical slice

One feature is one folder under `Application/Features/`, plus one controller, plus the Domain and
Infrastructure code it needs.

```
src/TpdTemplate.Api/
  Controllers/<Feature>Controller.cs            thin: bind, mediator.Send, return
  ErrorHandling/ExpectedExceptionHandler.cs     the only place where a failure becomes a response

src/TpdTemplate.Application/
  Abstractions/<Concern>/                       ports
  Common/                                       errors, exceptions, paging, pipeline behaviors
  Features/<Feature>/
    Commands/<UseCase>.cs                       static class: Command, Result, Validator, Handler
    Queries/<UseCase>.cs                        static class: Query, Result, Validator?, Handler
    Validators/                                 a base validator, or a Validate<Rule> sub-request
    Notifications/<Event>.cs                    Notification + NotificationHandler (post-commit)
    DomainEventHandlers/<Reaction>On<Event>.cs  in-transaction reaction
    Common/<Feature>Errors.cs                   the error catalogue of the feature

src/TpdTemplate.Domain/
  <Aggregate>/                                  root, children, domain events
  ValueObjects/  Enums/  Primitives/  Persistence/  History/

src/TpdTemplate.Infrastructure/
  DataAccessor/  DataAccessor/Config/<Entity>Config.cs  DataAccessor/Migrations/
  ExternalServices/<System>/                    Refit client, adapter, optional cache decorator
  Storage/<Reference>/                          store + read-through service
  Identity/  Mediator/  Notifications/  Services/

tests/TpdTemplate.Application.Tests/            Features/<Feature>/*.feature + Steps/<Feature>/*Steps.cs
tests/TpdTemplate.Api.Tests/                    JWT, status mapping, layering
```

### 3.2 "I need to add…" → where it goes

| I need to add… | Where | Shape | Deep dive |
|---|---|---|---|
| an endpoint | `Api/Controllers` | one action, and **an explicit decision on its policy** | [controller-action](../CodeFlow/controller-action-design.md), [authorization §3.4](authorization-design.md) |
| a state-changing use case | `Features/<F>/Commands` | static class with `Command`, `Validator`, `Result`, `Handler` | [creation](../CodeFlow/creation-design.md), [updation](../CodeFlow/updation-design.md), [deletion](../CodeFlow/deletion-design.md) |
| a read | `Features/<F>/Queries` | static class with `Query`, `Result`, `Handler` | [get-item](../CodeFlow/get-item-design.md), [get-items](../CodeFlow/get-items-design.md) |
| an input rule | the nested `Validator` | FluentValidation | [validation-workflow](../CodeFlow/validation-workflow-design.md) |
| a refusal that quotes numbers | `Features/<F>/Validators/Validate<Rule>.cs` | sub-request that throws with a diagnostic | [exceptions §5](exceptions-design.md) |
| a rule over an aggregate's own state | the aggregate method | `DomainException` | [domain](domain-design.md) |
| an entity, a column, an index | `Domain/<Aggregate>` + `DataAccessor/Config` + a migration | `AggregateRoot` or `BaseEntity` | [data-accessor §3.1](data-accessor-design.md) |
| a reaction of another aggregate | `Features/<F>/DomainEventHandlers` | `IDomainEventHandler<TEvent>` | [domain §5](domain-design.md) |
| an e-mail or another side effect | `Features/<F>/Notifications` | `HostedServiceNotification` + handler | [notifications](notifications-design.md) |
| a call to another system | port in `Application/Abstractions/ExternalServices`, adapter in `Infrastructure/ExternalServices/<System>` | property on `IExternalServiceProvider` | [external-services](external-services-design.md) |
| cached reference data | `Infrastructure/Storage/<Reference>` | property on `IStorageServiceProvider` | [storage](storage-design.md) |
| an export | `Features/<F>/Queries` | query + `ISpreadsheetWriter` | [import-export](import-export-design.md) |
| a sign-in provider | configuration only | `Authentication:Providers:<Name>` | [authorization §5](authorization-design.md) |
| a test | `tests/` | `.feature` + steps | [testing](testing-design.md) |

### 3.3 Reference slice

| Read | For |
|---|---|
| [`CategoryAdd.cs`](../../../src/TpdTemplate.Application/Features/Categories/Commands/CategoryAdd.cs) | the smallest complete write: copy it to start a command |
| [`OrderPlace.cs`](../../../src/TpdTemplate.Application/Features/Orders/Commands/OrderPlace.cs) | everything at once: diagnostic rule, external service, storage, transaction, notification |
| [`GetProductById.cs`](../../../src/TpdTemplate.Application/Features/Products/Queries/GetProductById.cs) | a single projection |
| [`GetProductsPaged.cs`](../../../src/TpdTemplate.Application/Features/Products/Queries/GetProductsPaged.cs) | paging, filtering, sorting |
| [`OrdersController.cs`](../../../src/TpdTemplate.Api/Controllers/OrdersController.cs) | a controller |

---

## 4. Decision tree — which document do I open?

```mermaid
flowchart TD
    A[Approved spec + work item] --> C[CodeFlow: general-handler + the flow document]
    C --> Z{New endpoint, or behaviour<br/>that depends on WHO asks?}
    Z -->|yes| Z1[authorization-design] --> Y
    Z -->|no| Y{Entity, or rule over its own state?}
    Y -->|yes| Y1[domain-design] --> D
    Y -->|no| D{Reads or writes our database?}
    D -->|yes| D1[data-accessor-design] --> E
    D -->|no| E{Needs data we do not own?}
    E -->|live| E1[external-services-design] --> G
    E -->|reference data, by key| E2[storage-design] --> G
    E -->|live, but expensive or fragile| E3[caching-design] --> G
    E -->|no| G{Something must happen<br/>after the commit?}
    G -->|yes| G1[notifications-design] --> H
    G -->|no| H{A new way to say no?}
    H -->|yes| H1[exceptions-design] --> L
    H -->|no| L{Produces or consumes a file?}
    L -->|yes| L1[import-export-design] --> T
    L -->|no| T[testing-design]
    T --> O[Adding logs? observability-design]
```

### 4.1 CodeFlow — the default entry point

Open it for **every** use case. A command mutates and returns a minimal `Result` (ids, computed
totals). A query mutates nothing and returns a projection.

### 4.2 data-accessor-design — persistence

Inject `IUnitOfWork`, compose one query on `Entities`, save once. Open an explicit transaction only
when saves must be interleaved. A schema change is a migration in the same pull request.

### 4.3 external-services-design — other systems, live

A handler calls `externalServiceProvider.<System>`, which speaks our vocabulary. The Refit client is
internal to Infrastructure. Any failure of the other system surfaces as 502.

### 4.4 storage-design — reference data, cached

A handler calls `storageServiceProvider.<Reference>.GetItem(key)`. Use it when the data belongs to
another system, is looked up by key, and may be stale for the time-to-live.

### 4.5 notifications-design — after the commit

Commit first, then `notificationService.PublishAsync(...)`. The handler runs in the background, in its
own DI scope, **without the user's token**. The queue is in memory: what must never be lost needs an
outbox instead.

### 4.6 exceptions-design — refusals and failures

| Throw | HTTP | For |
|---|---|---|
| `ForbiddenException` | 403 | authenticated, not allowed |
| `NotFoundException` | 404 | does not exist, or the caller may not know that it does |
| `AppConcurrencyException` | 409 | someone else changed the data first (thrown by `UnitOfWork`) |
| `ValidatorException`, `DomainException` | 422 | understood, and the answer is no |
| `ExternalServiceException` | 502 | a system we depend on failed |

A 422 that quotes a number carries a `ValidationDiagnostic`.

---

## 5. Cross-cutting rules

1. **Layers point inwards**, and the architecture tests check it.
2. **Controllers are thin**: bind, send, return.
3. **Primary constructors** for dependency injection.
4. **`CancellationToken` everywhere** in the request path, passed on to EF and HTTP.
5. **Reach data through its door**: `IUnitOfWork` for ours, `IExternalServiceProvider` for others',
   `IStorageServiceProvider` for cached reference data.
6. **One use case, one file.** Input nests in `Command`/`Query`, output in `Result`. No `Dto/` or
   `Mapper/` folders, no mapping library.
7. **Error text lives in the catalogue** (`<Feature>Errors.cs`). Error codes are a contract: never rename one.
8. **Enum values are a contract**: extend, never renumber.
9. **Time comes from `IDateTimeProvider`**, in UTC. Never `DateTime.Now` or `DateTime.UtcNow` in a use case or an aggregate.
10. **Identity comes from `ICurrentUser`**, never from the request body.
11. **A new endpoint states its policy.** Saying nothing means "any signed-in user".
12. **Warnings are errors** (`Directory.Build.props`), and package versions are declared only in `Directory.Packages.props`.
13. **Every change ships with tests.**

---

## 6. Contract for the technical documents

Each document contains, in this order: scope, responsibility, canonical code quoted from live source,
naming and file mapping, decision rules and anti-patterns, registration, testing. An `…` in a sample
marks an omission. Checklists for extending a concern:

| Document | Checklist |
|---|---|
| data-accessor-design | §3.1 adding an entity |
| domain-design | §4 where a rule goes, §5 adding a domain event |
| external-services-design | §3.1 adding a system |
| storage-design | §3 adding a cached type |
| notifications-design | §5 the rules of a handler |
| exceptions-design | §5 adding a refusal |
| authorization-design | §3.4 adding an endpoint, §5 adding a sign-in provider |
| caching-design | §2 choosing the cache |
| import-export-design | §3 adding an import |
| testing-design | §6 the checklist per change |

---

## 7. Scope — this folder is the whole answer

**What** the product must do is in `docs/TpdTemplate.Specs/**`, routed by the
[Spec Map](../../TpdTemplate.Specs/Features/README.md). **How** it is built is here. A convention that is
written in neither is not a convention: raise it rather than inferring it from a sample.

When a document and the code disagree, the code is canonical for *what exists*. Fix the document in
the same pull request.
