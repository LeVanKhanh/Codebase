# TpdTemplate.Architecture

The **implementation contract** of TpdTemplate: where every kind of code lives, what it is called, and
which design document rules it. It answers *"I have an approved spec and a work item. Where do the
files go, and what shape must they have?"* The development-agent, and any human doing the same job,
starts at the [quick guide](../quick-guide.md) and comes here for depth.

| Layer of documentation | Lives in | Answers |
|---|---|---|
| **What** the product must do (BR/VR, acceptance criteria) | `docs/TpdTemplate.Specs/Features/**` | behaviour |
| **How** the code is built (this folder) | `docs/TpdTemplate.Architecture/**` | structure and conventions |
| **Why** it is built that way | this folder: each document opens with the responsibility of its concern | rationale |

---

## 1. Document index

| Document | Open it when you are touching… |
|---|---|
| **README.md** (this file) | the code map |
| [SolutionProfile](../../SolutionProfile/README.md) | what an AI agent needs to find: commands, tracker, delivery, telemetry, test and review conventions |
| CodeFlow | the request path: [handlers and transactions](../CodeFlow/general-handler-design.md), [where a rule goes](../CodeFlow/validation-workflow-design.md), [dated values](../CodeFlow/historical-data-design.md), [notes per kind of use case](../CodeFlow/use-case-notes.md) |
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
| [`src/TpdTemplate.Domain`](../../../../src/TpdTemplate.Domain) | aggregates, value objects, enums, domain events, invariants, persistence **contracts** | any package or project reference |
| [`src/TpdTemplate.Application`](../../../../src/TpdTemplate.Application) | use cases, validators, notifications, domain event handlers, exceptions, and the **ports** in `Abstractions/` | HTTP types, a `DbContext`, a Refit client |
| [`src/TpdTemplate.Infrastructure`](../../../../src/TpdTemplate.Infrastructure) | EF Core, the mediator implementation, external services, storage, JWT checking, the notification queue | business rules |
| [`src/TpdTemplate.Api`](../../../../src/TpdTemplate.Api) | controllers, error handling, OpenAPI, the composition root | business rules, EF queries |

Four decisions to know before you start:

1. **Dependencies are inverted.** Application declares what it needs (`IExternalServiceProvider`,
   `INotificationService`, `ICurrentUser`…) and Infrastructure implements it. Application never
   references Infrastructure, so an implementation can be replaced without touching a use case.
   Implementations are `internal`: nothing outside Infrastructure can depend on one by accident.
2. **Application references the EF Core package, for the async LINQ operators and `Include` only.**
   A handler composes its query on `IQueryable`. Provider and `DbContext` stay in Infrastructure.
3. **The mediator is in-house.** The contracts are in
   [`Application/Abstractions/Mediator`](../../../../src/TpdTemplate.Application/Abstractions/Mediator),
   the implementation in [`Infrastructure/Mediator`](../../../../src/TpdTemplate.Infrastructure/Mediator).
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

## 4. Which document do I open?

The [quick guide](../quick-guide.md) decides: where a change goes, which slice to copy, the rules the code does not show, and the few cases that need one
of the documents above. It is the only routing table, so add a new case there and not here.

---

## 5. Contract for the technical documents

Each document contains, in this order: scope, responsibility, links to the canonical code (quote a few lines at most: a copy goes stale),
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

## 6. Scope — this folder is the whole answer

**What** the product must do is in `docs/TpdTemplate.Specs/**`, routed by the
[Spec Map](../../../TpdTemplate.Specs/Features/README.md). **How** it is built is here. A convention that is
written in neither is not a convention: raise it rather than inferring it from a sample.

When a document and the code disagree, the code is canonical for *what exists*. Fix the document in
the same pull request.
