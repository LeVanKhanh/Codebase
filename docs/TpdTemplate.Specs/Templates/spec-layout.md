# The spec layout: one folder per area, one file per action

`profile:spec-layout`. Read this before creating or moving a spec file.

```
docs/TpdTemplate.Specs/Features/Orders/
├── general.md                      only once slices share rules or context
├── order-place-specs.md            ← OrderPlace.cs → OrderPlace.feature → OrderPlaceSteps.cs
├── order-change-status-specs.md    ← OrdersChangeStatus.cs
└── order-queries-specs.md          ← GetOrderById.cs / GetMyOrdersPaged.cs / ExportOrders.cs
```

## One slice, one file

- An action is one handler in `src/TpdTemplate.Application/Features/<Area>/`. Its spec is `<entity>-<action>-specs.md`, and it has one `.feature`. Closely
  related reads may share a file; **writes never do**.
- A file **stands alone**: whoever builds or tests the action needs no sibling. Sections: the [template](feature-template-specs.md).
- **Repeating a rule in two slices is intended**, so that one can change without the other. The price: copy it **word for word**, and when you change one, search
  the folder for the copies and report which you changed and which you left.

## `general.md`

Create it when every action obeys a rule, or several slices would explain the same context. Without that need, leaving it out is not a gap. It holds the shared persona
and goal, the cross-cutting `BR`, shared domain and external systems, deferred scope, and the index of its slices (file, handler, prefixes). **It has no
Scenario Matrix, no `VR` and no rule of a single action.**

## Numbers and prefixes

- `BR` and `VR` are numbered per file and **never renumbered**: append, or mark `[superseded by BRxx]`.
- From another file, always cite with the prefix: `PLACE:VR3`, or `GEN:BR2` for `general.md`. A slice that restates a general rule quotes it with that origin.
- Each slice has its own scenario-id prefix, such as `OPL_CUS_ORD`. Search `tests/TpdTemplate.Application.Tests` before you claim one. Record both prefixes in the
  slice and in its Spec Map row.

## Scenario Matrix

`#### <SCENARIO_ID>: <title>`, then `Validates: BRx, VRy`, then a plain `gherkin` block. Id grammar and classes:
[test-conventions](../../TpdTemplate.Architecture/BackEnd/test-conventions.md#scenario-ids). Once the `.feature` exists, its sentences are canonical and the matrix
copies them. A scenario without `Validates:` is unfinished. End with *Rules without a scenario*.

## Where the facts come from

- Error texts and codes: `<Area>Errors.cs`. A refusal that quotes a number also has a `ValidationDiagnosticCatalog` entry.
- If the area has no folder in the code yet, it is new and its code paths are *to be created*.
