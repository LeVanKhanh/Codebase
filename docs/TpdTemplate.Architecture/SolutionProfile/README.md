# Solution profile: TpdTemplate

The index an AI agent opens first. The agents' method is generic and lives outside this repo; everything specific to TpdTemplate is
here, in the specs and in the architecture documents. An agent asks for a **slot** and finds the file or command that fills it.

**This is a sample coffee-shop website, to take over**: see [product.md](../../TpdTemplate.Specs/product.md). Coffee-shop content belongs here. What identifies the shop
stays easy to replace, as `SHOP:BR2` says, and pictures must be free for others to use, as `SHOP:BR6` says.

**It has no environment of its own**: no tracker, pipeline, cloud, telemetry store or deployment, so those slots say `none`. Whoever takes the site over fills them in, in
their own repo: write a document next to this one, link it from the slot, and add the connector it needs there. Nothing specific to a real customer or environment
belongs here. Never write a secret here.

**Every document is in English**, ideas and feature folders included. Words of a requester who writes in another language are quoted in an English translation.

## Identity

| Part | Stack | Agent that may change it |
|---|---|---|
| `src/TpdTemplate.Domain`, `.Application`, `.Infrastructure`, `.Api` | .NET 10, Clean Architecture, DDD, CQRS | `development-agent` |
| `src/TpdTemplate.Client`, with its stories | Vue 3, TypeScript, Vite, Nuxt UI | `development-agent` |
| `tests/**` | Reqnroll on xUnit; API and architecture tests | `unit-test-agent` |
| `*.test.ts` and `e2e/**` in `src/TpdTemplate.Client` | Vitest, Playwright | `unit-test-agent` |
| `docs/TpdTemplate.Specs/**` | product specs | `manage-specs-agent`; `testing-agent` for the Scenario Matrix only |
| `docs/TpdTemplate.Ideas/**`, `docs/TpdTemplate.Wip/**` | ideas, plans and progress | the owner named in [Work in progress](../../TpdTemplate.Wip/README.md#the-feature-folder) |
| `docs/TpdTemplate.Architecture/**` | design documents | a person; agents report drift |

Start with the [repo README](../../../README.md) and [CLAUDE.md](../../../CLAUDE.md). No agent commits or pushes on its own.

## Slots

| Slot | Where | Note |
|---|---|---|
| `identity` | [above](#identity) | |
| `product` | [product.md](../../TpdTemplate.Specs/product.md) | purpose, users, life cycles, what is always true, what it does not do |
| `spec-index` | [Spec Map](../../TpdTemplate.Specs/Features/README.md) | [all rules at once](../../TpdTemplate.Specs/Features/README.md#all-rules-at-once), routing table, dependency graph, behaviour without a spec |
| `spec-layout` | [spec-layout](../../TpdTemplate.Specs/Templates/spec-layout.md) | one file per action; ids and prefixes |
| `spec-templates` | [template](../../TpdTemplate.Specs/Templates/feature-template-specs.md), [audit checklist](../../TpdTemplate.Specs/Templates/spec-refine-checklist.md) | |
| `spec-approval` | [Approval state](../../TpdTemplate.Specs/Features/README.md#approval-state--read-from-git-not-from-the-file) | `Live` is the text on `origin/main`; `Approved` is the commit recorded in the feature folder |
| `feature-workspace` | [Work in progress](../../TpdTemplate.Wip/README.md) | idea → feature folder → done: what a feature is, layout, owner of each file, flow, definition of done |
| `architecture-index` | [quick guide](../BackEnd/quick-guide.md) | back end. **Read this first**, then one reference slice. It names the few cases that need a design document. The client: [its quick guide](../FrontEnd/quick-guide.md) |
| `code-conventions` | [quick guide](../BackEnd/quick-guide.md) | the client: [its quick guide](../FrontEnd/quick-guide.md) |
| `test-conventions` | [test-conventions](../BackEnd/test-conventions.md) | the client: [quick guide §4](../FrontEnd/quick-guide.md#4-tests) |
| `review-checklist` | [review-checklist](review-checklist.md) | |
| `build-and-test` | [below](#build-and-test) | |
| `work-tracking` | none | not needed: the feature folder is the unit of work. A product with a tracker describes here how its items link to feature folders, its words, and what an agent may write there |
| `version-control` | [below](#version-control) | Git |
| `delivery` | none | a product adds: pipelines, environments, approvals, rollback, log access |
| `telemetry` | none | what the code emits is in [observability-design](../BackEnd/ArchitectureDesign/observability-design.md). A product adds: the store, identity per environment, how to query |
| `live-system` | none | nothing is deployed. Run it locally: [repo README](../../../README.md). A product adds: addresses, access, test personas |
| `support` | [playbook](../../TpdTemplate.Specs/Support/ticket-analysis-playbook.md), [closing actions](../../TpdTemplate.Specs/Support/ticket-closing-actions.md), [glossary](../../TpdTemplate.Specs/Support/glossary.md) | |
| `run-output` | [below](#run-output) | |
| `repo-checks` | none | no script. Check by hand: links resolve, every spec is in the Spec Map, every scenario has a `Validates:` line, nothing links into a feature folder |

## Build and test

Run from the repo root. Warnings are errors, and a red build runs zero tests, so read the build result first.

```bash
dotnet build TpdTemplate.sln
```

```bash
dotnet test TpdTemplate.sln
```

One slice, by handler name or by scenario id:

```bash
dotnet test tests/TpdTemplate.Application.Tests/TpdTemplate.Application.Tests.csproj --filter "FullyQualifiedName~OrderPlace"
```

```bash
dotnet test tests/TpdTemplate.Application.Tests/TpdTemplate.Application.Tests.csproj --filter "Category=OPL_CUS_ORD_HP_001"
```

The client, from `src/TpdTemplate.Client`. All three must be clean; the end-to-end run and the other commands are in [its README](../../../src/TpdTemplate.Client/README.md).

```bash
npm run lint
```

```bash
npm test
```

```bash
npm run build
```

## Version control

- **`main` is live**: specs, code and tests that agree. Nothing half-built goes there.
- A feature: branch `feature/<slug>` from `main`, with its folder `docs/TpdTemplate.Wip/feature-<slug>`. Its specs, code and tests are merged together, once,
  when it is done: a pull request, or `git merge --no-ff feature/<slug>`. No rebase or squash after the specs are approved.
- Straight to `main`, without a feature: ideas, documentation, a fix that changes no rule.
- Commit: `<what changed>`, in the imperative.
- Agents commit, push and open a pull request only when the requester confirms.
- Diff to review: working tree `git diff HEAD` plus untracked files; branch `git diff main...<branch>`; pull request, after `git fetch origin`,
  `git diff origin/<target>...origin/<source>`.
- A pull request states: the feature and its acceptance criteria · spec files and BR/VR ids · route, verb and policy of each new endpoint · migration and
  new settings · test results · spec drift · findings out of scope.

## Run output

| What | Where | Committed? |
|---|---|---|
| Reports of one run | `artifacts/agent-runs/<agent>_<subject>_<yyyyMMddHHmm>.md` | no: `artifacts/` is ignored |
| Saved telemetry queries, UI locator maps | none: they belong to a product | |
