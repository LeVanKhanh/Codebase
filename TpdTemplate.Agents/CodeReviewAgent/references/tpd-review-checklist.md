# TpdTemplate review checklist — the conventions no compiler catches

Open this at **STEP 6** of [`../SKILL.md`](../SKILL.md), and run it **over the changed files only**.
Every row is a rule written down in `docs/TpdTemplate.Architecture` — cite that document in the finding, so
the author can read the rule rather than take your word for it.

The **Severity** column is the *default* for a clean miss. Raise it when the blast radius is wider (a
shared port, an enum, an aggregate).

> **A neighbour is not a precedent.** A new file that copies a sibling's deviation from these rules is still
> a finding: the documents are the convention, not the nearest file.

---

## 1. Layer boundaries — `ArchitectureDesign/README.md`

Dependencies point inward: Api → Application/Infrastructure, Infrastructure → Application → Domain. The
architecture tests in `tests/TpdTemplate.Api.Tests` catch reference violations; you catch the rest.

| Check | Severity |
|---|---|
| `TpdTemplate.Domain` references anything — EF Core, an SDK, another layer | blocker |
| `TpdTemplate.Application` references Infrastructure, an HTTP type (`HttpContext`, `IActionResult`) or raw SQL | blocker |
| A layering test relaxed or deleted to let a change through | blocker |
| A port declared in Infrastructure instead of `Application/Abstractions` | major |
| `TpdTemplate.Api` contains a business rule or an EF query | blocker |
| `TpdTemplate.Infrastructure` contains use-case logic (a rule that belongs in a handler, validator or aggregate) | major |
| A Refit client or its transport types visible outside Infrastructure | major |

## 2. The use-case shape — `CodeFlow/general-handler-design.md`, `abstraction-design.md`

| Check | Severity |
|---|---|
| A use case is not a `static class` with nested `Command`/`Query`, `Validator`, `Result` and `Handler` in one file | major |
| **A `Query` handler mutates state** | blocker |
| A Command returns more than a minimal `Result` (ids, computed totals) | minor |
| A new `Dto/` or `Mapper/` folder, a `<X>Dto` type, or mapping outside the use-case class | major |
| Two use cases in one file, or a handler with two responsibilities | major |
| DI is not constructor injection, or a new service is not registered | major |
| A controller action does anything but bind, send through the mediator, and return | major |
| A route that is not `api/v1/<kebab-case>`, or a verb that does not match the operation | minor |

## 3. Dependencies — ports, never the raw thing

| Check | Severity |
|---|---|
| `DbContext` or a repository injected directly instead of `IUnitOfWork` | major |
| An external client reached other than through `IExternalServiceProvider` | major |
| Reference data fetched directly instead of through `IStorageServiceProvider` | major |
| A new external call with no spec in `ExternalServices/README.md` | major |
| The caller read from the HTTP context instead of `ICurrentUser` | major |
| `DateTime.Now`/`UtcNow` inline instead of `IDateTimeProvider`, or any other dependency a test cannot substitute | major |

## 4. Where the rule belongs — `CodeFlow/validation-workflow-design.md`

| Check | Severity |
|---|---|
| An input rule (required, max length, range, enum membership) enforced in the handler instead of the nested `Validator` | major |
| A business guard duplicated in both the validator and the handler, with the two able to disagree | major |
| A domain invariant enforced in the application layer instead of on the aggregate — `domain-design.md` | major |
| A public setter or exposed mutable collection that lets a caller break an invariant | major |
| A reusable validator left nested, or a single-use one lifted into `Validators/` | nit |

## 5. Refusals and errors — `ArchitectureDesign/exceptions-design.md`

| Check | Severity |
|---|---|
| **A 422 that quotes a number with no `ValidationDiagnostic`** or no `ValidationDiagnosticCatalog` entry — this is the payload users-support-agent root-causes tickets from | blocker |
| A refusal with no `ErrorType`, or a bare `Exception` | major |
| The wrong exception for the case — 400 `BadRequestException`, 403 `ForbiddenException`, 404 `NotFoundException`, 409 `AppConcurrencyException`, 422 `ValidatorException` / `DomainException` | major |
| A new exception type with no status mapping in the middleware | blocker |
| An error message that leaks internals (a SQL fragment, a stack trace) to the caller | major |
| An empty `catch`, a `catch` that logs and continues over a failed write, or `throw ex` (stack reset) | major |

## 6. Authentication and authorization — `ArchitectureDesign/authorization-design.md`

| Check | Severity |
|---|---|
| `[AllowAnonymous]` on a new endpoint with no written reason | blocker |
| An admin-only operation without `[Authorize(Policy = Policies.Admin)]` | blocker |
| **A new endpoint whose policy is not stated** in the PR or spec, even when the authenticated default is right | major |
| An endpoint returning or changing customer-owned data with no ownership check against `ICurrentUser` | blocker |
| An id taken from the request and used without re-checking it against the caller | blocker |
| Token validation loosened — issuer, audience, lifetime, signature, algorithm | blocker |

## 7. Persistence and data access — `ArchitectureDesign/data-accessor-design.md`

| Check | Severity |
|---|---|
| **A schema change with no EF migration**, or a migration that does not match the model | blocker |
| A migration that drops or rewrites data without saying so in the PR | blocker |
| Mapping, index or relationship configured outside the entity's EF configuration class | major |
| A read path missing no-tracking | minor |
| `ToList()` before the filter, paging in memory, or a collection `Include` followed by paging | major |
| A query inside a loop (N+1) | major |
| Multiple writes that must be atomic but sit outside one save boundary | blocker |
| A uniqueness rule enforced only by a pre-read (check-then-write race) with no DB constraint | major |
| A persisted enum renumbered, or a value inserted that shifts the others — enums are contract, `domain-design.md` | blocker |

## 8. Side effects, caching, files

| Check | Severity |
|---|---|
| A post-commit side effect run inline in the handler instead of a `HostedServiceNotification` — `notifications-design.md` | major |
| Work that must be atomic with the change done in a notification instead of an `IDomainEventHandler<T>` | blocker |
| A background handler that relies on the request — its scope, its `ICurrentUser`, the caller's token | major |
| A cache key that does not cover every argument, or a value cached before the commit succeeds — `caching-design.md` | major |
| Caching added to data the spec requires fresh — `storage-design.md` | minor |
| An export that loads an unbounded result into memory — `import-export-design.md` | major |

## 9. Observability — `ArchitectureDesign/observability-design.md`

| Check | Severity |
|---|---|
| **PII or a token in a log line, exception message or telemetry property** | blocker |
| String-interpolated log messages instead of structured placeholders | minor |
| A new failure path with no log at all, leaving observability-agent nothing to triage | major |

## 10. Tests over the change — `ArchitectureDesign/testing-design.md`

| Check | Severity |
|---|---|
| A new or changed use case with **no `.feature` scenario** (route to unit-test-agent, never to development-agent) | major |
| The slice contract broken — not one handler = one `.feature` = one steps class | major |
| A business rule pinned by a standalone xUnit test instead of a scenario | major |
| A scenario that traces to no BR/VR, has no id tag, or carries a renumbered Matrix id | major |
| A no-op assertion, an assertion of the implementation back at itself, or a test clearly written from the code | major |
| A steps class that reimplements handler logic instead of exercising the real production class | major |
| Unscoped bindings (`[Scope(Feature = "...")]` missing) | minor |
| A change to JWT checks, a policy or a status mapping with no test in `tests/TpdTemplate.Api.Tests` | major |
| Red build or red test | blocker |

## 11. Secrets and configuration

| Check | Severity |
|---|---|
| A connection string, token, key, password or PAT anywhere in the diff — including a test fixture or `appsettings*.json`. The documented DEV-only signing key is the one exception, and only in development configuration | blocker |
| A new setting with no default and no note that the environment must supply it | major |
| A hard-coded environment URL or a hard-coded user id | major |
| A package version set in a `.csproj` instead of `Directory.Packages.props` | minor |

## 12. The delivery gaps to surface explicitly

Not code findings — **things the requester owes outside the repo**, which silently break the change if
nobody says them out loud. Always list them, even on an Approve:

- Any **migration** an environment must have applied before this version runs.
- Any new **configuration/secret** the environment must carry.
- Any new identity provider entry under `Authentication:Providers`.
- Any **spec drift or gap** for manage-specs-agent.
- Anything only a **deployed environment** can prove, for testing-agent.
