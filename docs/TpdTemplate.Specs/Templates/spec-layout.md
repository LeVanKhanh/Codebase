# The spec layout — one folder per feature, one file per action

`profile:spec-layout`. Read this before creating or moving a spec file: the split between `general.md` and the action slices, the
numbering and prefix rules, and the matrix format.

**A feature is never one file.** TpdTemplate specs follow **vertical slices** and **single responsibility**:
the feature folder holds **one self-contained spec per action**, plus one shared context file
(`general.md`) once several actions share rules. An action is one handler in
`src/TpdTemplate.Application/Features/<Feature>/`. Slices are named `<entity>-<action>-specs.md`.

```
docs/TpdTemplate.Specs/Features/Orders/
├── general.md                      ← only once slices share context: personas, cross-cutting BR, domain
├── order-place-specs.md            ← OrderPlace.cs
├── order-change-status-specs.md    ← OrdersChangeStatus.cs
└── order-queries-specs.md          ← GetOrderById.cs / GetMyOrdersPaged.cs / ExportOrders.cs
```

Downstream this maps **1:1:1:1** — `order-place-specs.md` → `OrderPlace.cs` → `OrderPlace.feature` →
`OrderPlaceSteps.cs`. unit-test-agent authors one `.feature` per handler and cites the one action slice
(plus `general.md` if present); hand it a monolithic spec and it cannot tell which rules belong to which
feature file. Closely related reads may share one queries slice; writes never share.

## `<entity>-<action>-specs.md` — the self-contained half

Each action file must stand alone. A reader implementing or testing that one action should never need
to open a sibling slice:

`Spec Links` · `User Stories History` · `Persona` · `Goal` · its **`BR`** · `Target` (its one route + its
one handler) · `Code Files` (its handler, its validator, its DTOs) · `Domain Dependencies` · `External
Systems` · `Inputs` / `Output` · its **`VR`** · its **Scenario Matrix** · its `Edge Cases`.

**Duplication across slices is intended, not a defect.** If add and update share a length cap, **state it
in both files**: the copy in the update slice can change without touching add's scenarios, and a test
author reading one slice sees its complete rule set.

> **The cost you must pay for that, every time:** a rule that genuinely changes for *all* actions has to be
> edited in *every* slice that states it. So copy duplicated text **verbatim**, and when you change one,
> `grep` the feature folder for the others and say in your report which slices you touched and which you
> deliberately left. A paraphrased duplicate reads as agreement and behaves as a contradiction.

## `general.md` — the shared half, created when it is needed

Create it when a feature has a rule **every** action obeys, or context that several slices would otherwise
have to explain. A feature with one slice, or whose slices share nothing, does not need one — leaving
it out is not a gap. It holds what is true regardless of which action is invoked, and **nothing specific to one**:

`Spec Links` · shared `Persona` / `Goal` · the cross-cutting **`BR`** · shared `Domain Dependencies` and
`External Systems` · the notification pipeline · the feature's **Deferred scope** · the **slice index**, a
table listing each action file, its handler and its prefixes.

**`general.md` carries no Scenario Matrix and no per-action `VR`.** It is context, not a test source.

## Numbering and prefixes across slices

- **`BR` and `VR` are numbered per file.** `order-place-specs.md` has its own `BR1…BRn` and `VR1…VRn`, and
  so does every other slice; `general.md` numbers the cross-cutting `BR`.
- **Never renumber.** Append, or mark `[superseded by BRxx]`. A slice restating a cross-cutting rule quotes
  it with its origin, `GEN:BR2`, and the exact wording.
- **Cite across files with a prefix, always** — `GEN:` for `general.md`, and the slice's short code for its own
  rules (`PLACE:VR3`, `STATUS:BR2`). Inside its own file, and on its own `Validates:` lines, the bare id is
  enough. Record the short code in the slice's Spec Map row.
- **Each slice claims its own scenario-id prefix** and records it. The `<ACTION>` segment separates the
  slices of one subject — `OPL_CUS_ORD` (place), `OCS_ADM_ORD` (change status). **Grep
  `tests/TpdTemplate.Application.Tests/Features/**` and `Steps/**` before claiming one.** One prefix per
  slice, one slice per `.feature`, so ids never have to be redistributed by the test author.

## Scenario Matrix format

Per scenario: `#### <SCENARIO_ID>: <title>`, then a `Validates: BRx, VRy` line, then a plain ```` ```gherkin ```` block. The id grammar
and class codes are in
[test-conventions](../../TpdTemplate.Architecture/SolutionProfile/test-conventions.md#scenario-ids). Once the `.feature` file exists, its
sentences are canonical and the matrix copies them. A scenario without `Validates:` is unfinished.

## Where the facts come from

- Error texts and codes: `<Feature>Errors.cs` (part of `ErrorMessageTypes`). A refusal that quotes a number also has a
  `ValidationDiagnosticCatalog` entry.
- Handlers: `src/TpdTemplate.Application/Features/<Feature>/`. If that folder does not exist, the feature is new and code paths are
  *to be created*.
