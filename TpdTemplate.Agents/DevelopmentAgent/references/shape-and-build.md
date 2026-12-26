# STEP 4 — Take the shape from the doc · STEP 5 — Build

**Read this once STEP 3 has selected your documents.** STEP 4 is the reverse lookup — *"I am about to
write X, which document states its shape?"* — plus the three cases where you legitimately open real
code, and what to do when a doc and the code disagree. STEP 5 is the build order and the scope
discipline that goes with it.

## Contents

| Section | Read it when |
|---|---|
| Where each shape is written down | about to write any layer — the reverse-lookup table |
| The three cases where you DO open the real code | tempted to read a feature for a pattern |
| When a doc and the code disagree | they do |
| STEP 5 — Build (the order) | writing code |
| Save as you go — but never commit on your own initiative | always |
| Tests are not yours — but a green suite is still the definition of done | handing off to unit-test-agent |
| Scope discipline | you notice something adjacent worth fixing |

`docs/TpdTemplate.Architecture` carries an annotated skeleton for almost every shape you will build, and
STEP 3 has already selected the documents you need. **Work from those skeletons**, under the division of
authority in `SKILL.md` STEP 4: the doc says what shape it should take, the code says what exists.

### Where each shape is written down

| Building… | Read this — not the code |
|---|---|
| **any** command or query (**always**) | [`general-handler-design`](../../../docs/TpdTemplate.Architecture/CodeFlow/general-handler-design.md) — skeleton, pipeline, save boundary, dependencies, registration — with [`abstraction-design`](../../../docs/TpdTemplate.Architecture/CodeFlow/abstraction-design.md) — naming, nested DTOs, mapping |
| a **controller action** | [`controller-action-design`](../../../docs/TpdTemplate.Architecture/CodeFlow/controller-action-design.md) — the canonical action, verb + route map, binding, responses, policy |
| a **create handler** (`OrderPlace`, `ProductAdd`) | [`creation-design`](../../../docs/TpdTemplate.Architecture/CodeFlow/creation-design.md) — the nested types, building the aggregate, uniqueness, returning the id |
| an **update handler** (`ProductUpdate`) | [`updation-design`](../../../docs/TpdTemplate.Architecture/CodeFlow/updation-design.md) — load, guard, mutate, save; uniqueness excluding self |
| a **status transition** or an **all-or-nothing batch** (`OrdersChangeStatus`) | the batch section of `updation-design` — every id found or none changed, one save as the atomic boundary |
| a **delete handler** (`ProductDelete`) | [`deletion-design`](../../../docs/TpdTemplate.Architecture/CodeFlow/deletion-design.md) — soft delete, the referential guard, when a hard delete is correct |
| a **single-item read** (`GetProductById`) | [`get-item-design`](../../../docs/TpdTemplate.Architecture/CodeFlow/get-item-design.md) — projection, no tracking, not-found |
| a **list** or **paged list** (`GetProductsPaged`, `GetMyOrdersPaged`) | [`get-items-design`](../../../docs/TpdTemplate.Architecture/CodeFlow/get-items-design.md) — paging types, sorting, ownership inside the query |
| anything with a **validity period** (`ProductPriceSchedule`) | [`historical-data-design`](../../../docs/TpdTemplate.Architecture/CodeFlow/historical-data-design.md) — effective dates, mutate or append, closing the neighbouring version |
| an **input / shape / uniqueness rule** | [`validation-workflow-design`](../../../docs/TpdTemplate.Architecture/CodeFlow/validation-workflow-design.md) — the nested `Validator`, discovered automatically |
| a **business refusal carrying numbers** (`ValidateStockAvailability`) | `validation-workflow-design` + [`exceptions-design`](../../../docs/TpdTemplate.Architecture/ArchitectureDesign/exceptions-design.md) — the validation sub-request, the `ErrorType`, the `ValidationDiagnosticCatalog` entry |
| an **in-transaction reaction** (`RestockOnOrderCancelled`) | [`domain-design`](../../../docs/TpdTemplate.Architecture/ArchitectureDesign/domain-design.md) — domain events and `IDomainEventHandler<T>` |
| a **post-commit side effect** (`OrderPlaced`) | [`notifications-design`](../../../docs/TpdTemplate.Architecture/ArchitectureDesign/notifications-design.md) — `HostedServiceNotification`, the queue, the handler's own DI scope |
| a **file import or export** (`ExportOrders`) | [`import-export-design`](../../../docs/TpdTemplate.Architecture/ArchitectureDesign/import-export-design.md) |
| **aggregate / EF config / migration / `IUnitOfWork`** | `domain-design` · [`data-accessor-design`](../../../docs/TpdTemplate.Architecture/ArchitectureDesign/data-accessor-design.md) |
| **policy / ownership** | [`authorization-design`](../../../docs/TpdTemplate.Architecture/ArchitectureDesign/authorization-design.md) |
| a call to an **external service** | [`external-services-design`](../../../docs/TpdTemplate.Architecture/ArchitectureDesign/external-services-design.md) for the mechanism **+** that service's spec for its actual behaviour (step 3c) |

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
for what should be** (same rule as STEP 2). When a snippet in a doc breaks a rule the same docs state,
**follow the stated rule, not the illustrative snippet**, and report the snippet.

---

## STEP 5 — BUILD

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

### Save as you go — but never commit on your own initiative

**Write each file to disk as you finish it.** Do not hold a whole slice in your head to emit at the end: a
run that dies there leaves nothing behind. Save at each numbered boundary above.

**Leave it all uncommitted.** Your deliverable is the working tree: the requester reads the diff and
decides what deserves a commit. **Do not `git add`, `git commit`, `git stash`, or create a branch**
outside STEP 6, and STEP 6 only runs once the requester has confirmed it. You may be working on the
requester's own branch alongside changes of their own; an unasked-for commit bundles your work with theirs
and takes the review decision away from them.

### Tests are not yours — but a green suite is still the definition of done

**[unit-test-agent](../../UnitTestAgent/SKILL.md) authors all tests**: for each use case, one `.feature` +
one `<UseCase>Steps.cs` that runs it through the real mediator pipeline, and API tests for the HTTP edge
([testing-design](../../../docs/TpdTemplate.Architecture/ArchitectureDesign/testing-design.md)). The
vertical-slice contract and every other convention live in its manual. **Do not write tests here, and do
not restate its rules.**

One thing this does ask of you: **one handler per action.** A handler that branches internally across
create *and* update cannot be sliced, so it cannot be tested to convention — keep the CQRS split the
spec's action slices describe.

What that leaves you:

- **Make the use case testable.** Dependencies through ports so they can be substituted; every refusal
  carrying an `ErrorType`, and a diagnostic where it quotes a number, because a test asserts on the code
  and the typed payload, never on message text.
- **Know which refusals only a scenario can see.** `Handler.Handle(...)` **bypasses the validation
  behaviour**, so anything raised by a nested `Validator` is invisible to a direct handler call. Say so in
  your summary.
- **Answer its requests.** A missing `ErrorType`, a missing diagnostic entry, a seam it needs — those
  arrive as requests (via the orchestrator, not directly) and they are yours to satisfy.
- **Fix what its tests root-cause.** A production-side failure comes to you with a file, a method, a line
  and a mechanism. Fix the code — **never** ask for the assertion to be loosened or the expected value
  bent.

Build before delivering, and report the real output:

```bash
dotnet build TpdTemplate.sln
```

```bash
dotnet test TpdTemplate.sln
```

You run `dotnet test` to see the state of the suite, not to author it. **Never describe a change as done
on a red build**, and never as done while a test that pins one of your BR/VR is failing. A red layering
test means a dependency points the wrong way — fix the reference, not the test.

### Scope discipline

**Implement the id you were given, and nothing beyond it** (STEP 1). A Backlog Item id means that
item; a Feature id means the items under that Feature, confirmed with the requester first. Work that
belongs to a sibling item is out of scope even when it is in the same file and would take one line.

If you find adjacent problems — dead code, a stale spec, a missing diagnostic elsewhere — **do not fix
them in this change**. List them in the summary so they can be tracked as their own items. A PR that
does two things is a PR that gets reviewed for neither.

Four things that are **not** scope creep, and must still happen: the code compiling, the `ErrorType` and
diagnostic for a refusal you introduced, the migration for a schema change you made, and the policy of an
endpoint you added.
