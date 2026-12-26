# Code conventions

`profile:code-conventions`. How a change to the .NET backend is designed and built: which documents rule it, what shape each
piece has, in which order to build it, and the rules no compiler catches. The web client has its own rules in
[its README](../../../src/TpdTemplate.Client/README.md).

## 1. Which documents rule this change

**Three routing decisions, in this order. Each starts at a README and ends with the one or two
documents that actually rule your change.** Read the index; open what it selects; do not work from
memory of these conventions, and do not read a folder wholesale.

```
1a  CODE FLOW      docs/TpdTemplate.Architecture/CodeFlow/README.md
                     → the flow doc(s) for what you are building
1b  CONCERNS       docs/TpdTemplate.Architecture/ArchitectureDesign/README.md
                     → the technical design doc per cross-cutting concern the change touches
1c  EXTERNAL DATA  docs/TpdTemplate.Architecture/ExternalServices/README.md
                     → the spec for each integration you call   (only if you call one)
```

### 1a — Code flow: which flow am I implementing?

Start at [`CodeFlow/README.md`](../CodeFlow/README.md). Its decision
tree maps the work to its flow document. **Three of them apply to every use case; the rest are chosen
by what the change does.**

| Always open | Why |
|---|---|
| [`general-handler-design.md`](../CodeFlow/general-handler-design.md) | the contract every use case obeys — the mediator pipeline, the handler skeleton, the `IUnitOfWork`/port rules, the transaction & save boundary, the result shape, registration |
| [`abstraction-design.md`](../CodeFlow/abstraction-design.md) | naming + file mapping, where DTOs and mapping live, what may be shared and what must be duplicated |
| [`validation-workflow-design.md`](../CodeFlow/validation-workflow-design.md) | where each BR/VR belongs — validator, diagnostic sub-request, handler guard, or domain invariant |

| Then, for what the change actually does | Open |
|---|---|
| an endpoint — route, verb, binding, status codes | [`controller-action-design.md`](../CodeFlow/controller-action-design.md) |
| **adding** a row (a create/Add handler) | [`creation-design.md`](../CodeFlow/creation-design.md) |
| **changing** a row, a status transition, or an all-or-nothing batch | [`updation-design.md`](../CodeFlow/updation-design.md) |
| **removing or disabling** a row | [`deletion-design.md`](../CodeFlow/deletion-design.md) |
| reading **one** item | [`get-item-design.md`](../CodeFlow/get-item-design.md) |
| reading **many** — a list, or a paged/filtered/sorted list | [`get-items-design.md`](../CodeFlow/get-items-design.md) |
| the row has a **validity period** (`StartDate`/`EndDate`, "applies from"), or the change must not affect past orders | [`historical-data-design.md`](../CodeFlow/historical-data-design.md) — **in addition to** the write-flow doc |

> **Worked example.** The item says *"schedule a new price for a product from a future date"*. CodeFlow
> README → a use case that adds a dated `ProductPrice` version → open `general-handler-design.md` +
> `abstraction-design.md` + `validation-workflow-design.md` + `updation-design.md` +
> `controller-action-design.md`; and because a price carries a validity period, also
> `historical-data-design.md`. You do **not** open `get-items-design.md` or `deletion-design.md`.

### 1b — Concerns: what else does the change touch?

Start at
[`ArchitectureDesign/README.md`](../ArchitectureDesign/README.md) and
run its **decision tree** for everything outside the request path:

| If the change… | Open |
|---|---|
| adds a **new endpoint**, or behaves differently per role or owner | [authorization-design](../ArchitectureDesign/authorization-design.md) |
| adds or changes an entity, or a rule over its own fields | [domain-design](../ArchitectureDesign/domain-design.md) |
| reads or writes the TpdTemplate database | [data-accessor-design](../ArchitectureDesign/data-accessor-design.md) |
| calls an external service | [external-services-design](../ArchitectureDesign/external-services-design.md) **+ step 1c** |
| needs cached reference data | [storage-design](../ArchitectureDesign/storage-design.md) |
| caches a computed result | [caching-design](../ArchitectureDesign/caching-design.md) |
| must notify or sync after the commit | [notifications-design](../ArchitectureDesign/notifications-design.md) |
| introduces a new refusal | [exceptions-design](../ArchitectureDesign/exceptions-design.md) |
| produces or consumes a file | [import-export-design](../ArchitectureDesign/import-export-design.md) |
| adds logging | [observability-design](../ArchitectureDesign/observability-design.md) |
| (to know what each test layer can prove — **unit-test-agent** authors them) | [testing-design](../ArchitectureDesign/testing-design.md) |

> **Worked example.** Placing an order must confirm it to the customer after the commit →
> ArchitectureDesign README → Notifications → open `notifications-design.md` (`Notifications/OrderPlaced`).

### 1c — External services: whose data am I calling?

Only if the change reaches outside TpdTemplate's own database. Start at the
[External Services Map](../ExternalServices/README.md) and load **at
most one or two** specs from its *symptom → spec* table. Each spec is self-contained: identity,
per-endpoint *when/how to use*, failure behaviour, gotchas.

> **Worked example.** An order total must be converted to another currency → External Services Map →
> exchange rates → open the one spec it names. The code reaches it as
> `IExternalServiceProvider.ExchangeRate`.

`external-services-design.md` (1b) tells you the **mechanism** — Refit behind
`IExternalServiceProvider`, resilience, error handling. The service spec (1c) tells you **what that
particular API actually returns and how it fails**. A change that calls an external service needs both.

### Say which documents you opened

List them in your summary and in the PR description. It is how a reviewer checks you designed against
the architecture rather than against a sibling feature — and when a flow doc turns out not to cover
your case, naming it is what gets the doc fixed.

### Non-negotiables, from the architecture's cross-cutting rules

These are the ones most often got wrong. Verify each against your plan before you write code:

1. **Dependencies point inward.** Domain references nothing; Application references Domain only and owns
   its ports in `Abstractions/`; Infrastructure references Application and implements them. An
   Infrastructure type in an Application file is a defect, not a shortcut.
2. **Reach every dependency through its port** — `IUnitOfWork` for TpdTemplate data,
   `IExternalServiceProvider` for other services, `IStorageServiceProvider` for cached reference data,
   `ICurrentUser` for the caller, `IDateTimeProvider` for the clock. Never an injected Refit client,
   `DbContext`, or `DateTime.UtcNow`.
3. **One use case, one file** — DTOs nest in `Command`/`Query`/`Result`; mapping nests in the
   use-case class. **No `Dto/` or `Mapper/` folders**, no `<X>Dto` names.
4. **An invariant lives on the aggregate**, not in the handler. The handler loads, calls the aggregate,
   saves.
5. **A new endpoint states its policy.** Authenticated by default; `Policies.Admin` when admin-only;
   anonymous only with a written reason. A row owned by a customer is also checked against `ICurrentUser`.
6. **Every refusal has an `ErrorType`, and a 422 that quotes a number carries a `ValidationDiagnostic`**
   with its `ValidationDiagnosticCatalog` entry. Without it users-support-agent cannot explain the refusal.
7. **A schema change ships its EF migration** in the same change
   (`src/TpdTemplate.Infrastructure/DataAccessor/Migrations`).
8. **In-transaction work is an `IDomainEventHandler<T>`; post-commit work is a
   `HostedServiceNotification`** published with `INotificationService.PublishAsync`. Background handlers
   get their own DI scope and never hold a user's token.
9. **The mediator is in-house** and there is no auto-mapping library — write the mapping.

## 2. Which document states the shape

Work from the annotated skeletons in the documents. The document says what shape a piece should have; the code says what exists.

### Where each shape is written down

| Building… | Read this — not the code |
|---|---|
| **any** command or query (**always**) | [`general-handler-design`](../CodeFlow/general-handler-design.md) — skeleton, pipeline, save boundary, dependencies, registration — with [`abstraction-design`](../CodeFlow/abstraction-design.md) — naming, nested DTOs, mapping |
| a **controller action** | [`controller-action-design`](../CodeFlow/controller-action-design.md) — the canonical action, verb + route map, binding, responses, policy |
| a **create handler** (`OrderPlace`, `ProductAdd`) | [`creation-design`](../CodeFlow/creation-design.md) — the nested types, building the aggregate, uniqueness, returning the id |
| an **update handler** (`ProductUpdate`) | [`updation-design`](../CodeFlow/updation-design.md) — load, guard, mutate, save; uniqueness excluding self |
| a **status transition** or an **all-or-nothing batch** (`OrdersChangeStatus`) | the batch section of `updation-design` — every id found or none changed, one save as the atomic boundary |
| a **delete handler** (`ProductDelete`) | [`deletion-design`](../CodeFlow/deletion-design.md) — soft delete, the referential guard, when a hard delete is correct |
| a **single-item read** (`GetProductById`) | [`get-item-design`](../CodeFlow/get-item-design.md) — projection, no tracking, not-found |
| a **list** or **paged list** (`GetProductsPaged`, `GetMyOrdersPaged`) | [`get-items-design`](../CodeFlow/get-items-design.md) — paging types, sorting, ownership inside the query |
| anything with a **validity period** (`ProductPriceSchedule`) | [`historical-data-design`](../CodeFlow/historical-data-design.md) — effective dates, mutate or append, closing the neighbouring version |
| an **input / shape / uniqueness rule** | [`validation-workflow-design`](../CodeFlow/validation-workflow-design.md) — the nested `Validator`, discovered automatically |
| a **business refusal carrying numbers** (`ValidateStockAvailability`) | `validation-workflow-design` + [`exceptions-design`](../ArchitectureDesign/exceptions-design.md) — the validation sub-request, the `ErrorType`, the `ValidationDiagnosticCatalog` entry |
| an **in-transaction reaction** (`RestockOnOrderCancelled`) | [`domain-design`](../ArchitectureDesign/domain-design.md) — domain events and `IDomainEventHandler<T>` |
| a **post-commit side effect** (`OrderPlaced`) | [`notifications-design`](../ArchitectureDesign/notifications-design.md) — `HostedServiceNotification`, the queue, the handler's own DI scope |
| a **file import or export** (`ExportOrders`) | [`import-export-design`](../ArchitectureDesign/import-export-design.md) |
| **aggregate / EF config / migration / `IUnitOfWork`** | `domain-design` · [`data-accessor-design`](../ArchitectureDesign/data-accessor-design.md) |
| **policy / ownership** | [`authorization-design`](../ArchitectureDesign/authorization-design.md) |
| a call to an **external service** | [`external-services-design`](../ArchitectureDesign/external-services-design.md) for the mechanism **+** that service's spec for its actual behaviour (1c) |

**Each flow document lists its anti-patterns.** Read them before you write the file and again before you
call the slice done — it is the shortest form of everything above.

The menu of handler dependencies — ports from `Application/Abstractions` only. Take **only the ones you
actually use**:

| Port | For |
|---|---|
| `IUnitOfWork` | TpdTemplate data and the save boundary |
| `IExternalServiceProvider` | other services (`.ExchangeRate`) |
| `IStorageServiceProvider` | cached reference data (`.Currency`) |
| `INotificationService` | publishing a post-commit notification |
| `ICurrentUser` | who is asking — `Id`, `Email`, `Name`, `IsAdmin` |
| `IDateTimeProvider` | the clock |
| the mediator | dispatching a validation sub-request |
| `ILogger<T>` | logging |

### The three cases where you DO open the real code

1. **A shared abstract base you must inherit from.** An inheritance contract is not distillable into a
   skeleton — you need its real template methods and signatures.
2. **A signature, member or helper you are about to call.** Always grep rather than assume — an
   `IUnitOfWork` property name, an existing `ErrorType`, an extension method. This is a targeted grep, not
   a file study.
3. **A shape no document covers.** Then, and only then, find the nearest real example, **say in your
   summary which pattern had no doc**, and treat that as a gap worth writing up — the next run should not
   have to re-derive it either.

### When a doc and the code disagree

Report it; do not silently follow either. The **repo is canonical for what exists**, the **doc is canonical
for what should be**. When a snippet in a doc breaks a rule the same docs state,
**follow the stated rule, not the illustrative snippet**, and report the snippet.

## 3. Build order

Work in this order; each step makes the next reviewable, and each depends only on what is above it:

1. **Domain** — the aggregate, value object or domain event, its invariants, the repository contract if a
   new aggregate needs one.
2. **Application** — the `static class` with nested `Command`/`Query`, `Validator`, `Result`, `Handler`
   and mapping. Use the **handler name from the spec's `Target`**. A new outside dependency is a **port in
   `Abstractions/`**, never a reference to Infrastructure.
3. **Refusals** — an `ErrorType` for each, plus a `ValidationDiagnostic` and its
   `ValidationDiagnosticCatalog` entry for any 422 that quotes a number.
4. **Infrastructure** — EF configuration, the `IUnitOfWork` property, the **migration**, the port
   implementation and its registration.
5. **Api** — thin: bind, send, return. Route `api/v1/<kebab-case>` matching the spec's `Target.API`, and
   an **explicit policy decision**: default authenticated, `Policies.Admin`, or justified anonymous.
6. **Notifications** — only after the commit, named in the past tense. Pass ids and values in the
   notification, never the request's user context.
7. **Hand off for tests** — you do not author them. Make sure the use case is *testable*: dependencies
   behind ports, every refusal with an `ErrorType`, and nothing a test must assert on buried in a private
   local.

### Leave it testable

- One handler per action. A handler that branches between create and update cannot be tested to convention.
- `Handler.Handle(...)` called directly **bypasses the validation behaviour**. A refusal raised by a nested `Validator` is only
  visible through the mediator: list those rules in the hand-over.
- A new endpoint is reported with its route, verb and policy; a schema change with its migration; a new setting with its key.
