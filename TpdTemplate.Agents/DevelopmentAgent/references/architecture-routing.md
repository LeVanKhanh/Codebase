# STEP 3 — Design against the architecture

**Read this when you reach STEP 3 in `SKILL.md`** — after the spec gate has passed and before you
write any code. It carries the three routing decisions that select *which* architecture documents
actually rule your change, and the cross-cutting non-negotiables that hold regardless.

## Contents

| Section | Read it when |
|---|---|
| 3a — Code flow | deciding which flow document(s) govern what you are building |
| 3b — Concerns | the change touches auth, caching, storage, notifications, import/export, observability |
| 3c — External services | you call an integration |
| Say which documents you opened | writing the report |
| Non-negotiables, from the architecture's cross-cutting rules | always — these hold for every change |


**Three routing decisions, in this order. Each starts at a README and ends with the one or two
documents that actually rule your change.** Read the index; open what it selects; do not work from
memory of these conventions, and do not read a folder wholesale.

```
3a  CODE FLOW      docs/TpdTemplate.Architecture/CodeFlow/README.md
                     → the flow doc(s) for what you are building
3b  CONCERNS       docs/TpdTemplate.Architecture/ArchitectureDesign/README.md
                     → the technical design doc per cross-cutting concern the change touches
3c  EXTERNAL DATA  docs/TpdTemplate.Architecture/ExternalServices/README.md
                     → the spec for each integration you call   (only if you call one)
```

### 3a — Code flow: which flow am I implementing?

Start at [`CodeFlow/README.md`](../../../docs/TpdTemplate.Architecture/CodeFlow/README.md). Its decision
tree maps the work to its flow document. **Three of them apply to every use case; the rest are chosen
by what the change does.**

| Always open | Why |
|---|---|
| [`general-handler-design.md`](../../../docs/TpdTemplate.Architecture/CodeFlow/general-handler-design.md) | the contract every use case obeys — the mediator pipeline, the handler skeleton, the `IUnitOfWork`/port rules, the transaction & save boundary, the result shape, registration |
| [`abstraction-design.md`](../../../docs/TpdTemplate.Architecture/CodeFlow/abstraction-design.md) | naming + file mapping, where DTOs and mapping live, what may be shared and what must be duplicated |
| [`validation-workflow-design.md`](../../../docs/TpdTemplate.Architecture/CodeFlow/validation-workflow-design.md) | where each BR/VR belongs — validator, diagnostic sub-request, handler guard, or domain invariant |

| Then, for what the change actually does | Open |
|---|---|
| an endpoint — route, verb, binding, status codes | [`controller-action-design.md`](../../../docs/TpdTemplate.Architecture/CodeFlow/controller-action-design.md) |
| **adding** a row (a create/Add handler) | [`creation-design.md`](../../../docs/TpdTemplate.Architecture/CodeFlow/creation-design.md) |
| **changing** a row, a status transition, or an all-or-nothing batch | [`updation-design.md`](../../../docs/TpdTemplate.Architecture/CodeFlow/updation-design.md) |
| **removing or disabling** a row | [`deletion-design.md`](../../../docs/TpdTemplate.Architecture/CodeFlow/deletion-design.md) |
| reading **one** item | [`get-item-design.md`](../../../docs/TpdTemplate.Architecture/CodeFlow/get-item-design.md) |
| reading **many** — a list, or a paged/filtered/sorted list | [`get-items-design.md`](../../../docs/TpdTemplate.Architecture/CodeFlow/get-items-design.md) |
| the row has a **validity period** (`StartDate`/`EndDate`, "applies from"), or the change must not affect past orders | [`historical-data-design.md`](../../../docs/TpdTemplate.Architecture/CodeFlow/historical-data-design.md) — **in addition to** the write-flow doc |

> **Worked example.** The item says *"schedule a new price for a product from a future date"*. CodeFlow
> README → a use case that adds a dated `ProductPrice` version → open `general-handler-design.md` +
> `abstraction-design.md` + `validation-workflow-design.md` + `updation-design.md` +
> `controller-action-design.md`; and because a price carries a validity period, also
> `historical-data-design.md`. You do **not** open `get-items-design.md` or `deletion-design.md`.

### 3b — Concerns: what else does the change touch?

Start at
[`ArchitectureDesign/README.md`](../../../docs/TpdTemplate.Architecture/ArchitectureDesign/README.md) and
run its **decision tree** for everything outside the request path:

| If the change… | Open |
|---|---|
| adds a **new endpoint**, or behaves differently per role or owner | [authorization-design](../../../docs/TpdTemplate.Architecture/ArchitectureDesign/authorization-design.md) |
| adds or changes an entity, or a rule over its own fields | [domain-design](../../../docs/TpdTemplate.Architecture/ArchitectureDesign/domain-design.md) |
| reads or writes the TpdTemplate database | [data-accessor-design](../../../docs/TpdTemplate.Architecture/ArchitectureDesign/data-accessor-design.md) |
| calls an external service | [external-services-design](../../../docs/TpdTemplate.Architecture/ArchitectureDesign/external-services-design.md) **+ step 3c** |
| needs cached reference data | [storage-design](../../../docs/TpdTemplate.Architecture/ArchitectureDesign/storage-design.md) |
| caches a computed result | [caching-design](../../../docs/TpdTemplate.Architecture/ArchitectureDesign/caching-design.md) |
| must notify or sync after the commit | [notifications-design](../../../docs/TpdTemplate.Architecture/ArchitectureDesign/notifications-design.md) |
| introduces a new refusal | [exceptions-design](../../../docs/TpdTemplate.Architecture/ArchitectureDesign/exceptions-design.md) |
| produces or consumes a file | [import-export-design](../../../docs/TpdTemplate.Architecture/ArchitectureDesign/import-export-design.md) |
| adds logging | [observability-design](../../../docs/TpdTemplate.Architecture/ArchitectureDesign/observability-design.md) |
| (to know what each test layer can prove — **unit-test-agent** authors them) | [testing-design](../../../docs/TpdTemplate.Architecture/ArchitectureDesign/testing-design.md) |

> **Worked example.** Placing an order must confirm it to the customer after the commit →
> ArchitectureDesign README → Notifications → open `notifications-design.md` (`Notifications/OrderPlaced`).

### 3c — External services: whose data am I calling?

Only if the change reaches outside TpdTemplate's own database. Start at the
[External Services Map](../../../docs/TpdTemplate.Architecture/ExternalServices/README.md) and load **at
most one or two** specs from its *symptom → spec* table. Each spec is self-contained: identity,
per-endpoint *when/how to use*, failure behaviour, gotchas.

> **Worked example.** An order total must be converted to another currency → External Services Map →
> exchange rates → open the one spec it names. The code reaches it as
> `IExternalServiceProvider.ExchangeRate`.

`external-services-design.md` (3b) tells you the **mechanism** — Refit behind
`IExternalServiceProvider`, resilience, error handling. The service spec (3c) tells you **what that
particular API actually returns and how it fails**. A change that calls an external service needs both.

### Say which documents you opened

List them in your summary and in the PR description. It is how a reviewer checks you designed against
the architecture rather than against a sibling feature — and when a flow doc turns out not to cover
your case, naming it is what gets the doc fixed (STEP 4's third exception).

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

---

