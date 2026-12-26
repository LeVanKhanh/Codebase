# Red-build triage (Workflow B)

Open this when a run's verdict is `failed`, `partiallySucceeded` or `canceled`. The goal is one
classified cause, one quoted proof, one named owner. A triage that ends in "there are several
possible causes" is unfinished.

## 1. Read the failure, cheapest signal first

1. `azdo_get_pipeline_run {run_id}` — you already have this from Workflow A. Its **`errors`** array
   is Azure DevOps' own extraction and often names the cause. The separate `warnings` array is not
   the failure; do not report one as the cause.
2. `azdo_get_run_logs {run_id}` with **no `log_id`** — returns the tail of every failed record's log
   (up to 5 records, 120 lines each by default). This is the normal second call.
3. Only if the tail is not enough: `azdo_get_run_logs {run_id, log_id, tail_lines: 400}` on the one
   record that matters. The answer is almost always near the end of the failing task.

`failed_records` is ordered as the timeline is, so the **first** failed `Task` is the cause and the
`Job`/`Stage` failures around it are consequences. Report the task, not the stage.

`Bash exited with code '1'` is the *wrapper's* message, not the cause. It means "read the log above it":
the assertion or the `error CS****` is what you quote.

## 2. Classify — exactly one

| Class | What it looks like in the log | Owner |
|---|---|---|
| **Compile error** | `error CS****: ...` with a `file(line,col)` prefix; MSBuild summary `Build FAILED` | **development-agent** (`src/`) or **unit-test-agent** (`tests/`) |
| **Unit-test failure** | `Failed <FullyQualifiedName>` / `[xUnit.net] ... [FAIL]`; Reqnroll prints the scenario title and the failing step | **unit-test-agent** (assertion/step) or **development-agent** (the behaviour is genuinely wrong) — decide from the assertion, and say which you chose and why |
| **Pipeline / infrastructure** | NuGet restore failure; SDK install, agent-pool or checkout failure; missing service connection; YAML validation error | **you** if it is the YAML; otherwise whoever administers the Azure DevOps project — never a TpdTemplate commit |
| **Deployment** | A `DEV`/`STAGING`/`PROD` stage failed after `Build` passed | **you**. "Deployment to … is not configured" means the placeholder in `templates/deploy-stage.yaml` was never replaced: a setup gap |
| **Timeout** | The run is killed with a job still running and duration ≈ the job's `timeoutInMinutes` (20) | **you** — report which task was still running and whether it is a real slowdown |
| **Flake-suspected** | Same commit passed on a re-run, or the failure is a network/port/timing message with no code change | **you** to re-run once (with confirmation), then **unit-test-agent** if it recurs — a flake named twice is a defect |

Rules for this table:

- **`partiallySucceeded` is not green.** Name the partial failure explicitly.
- **`canceled`** — say who cancelled it (`requested_for`, plus the run's `reason`) rather than
  reporting a code failure.
- A NuGet **401/403** or an unreachable feed on restore is *never* a code failure. `NU1101`/`NU1102`
  (package or version not found) can be: check `Directory.Packages.props` in the diff.

## 3. Reproduce locally — read-only

For a compile or unit-test failure you may reproduce with `dotnet build` / `dotnet test`, which is
often faster than a second pipeline run. Two conditions: **change no file**, and report whether the
local result agrees with the pipeline. A local pass against a pipeline failure is itself a finding: SDK
version, restore source, or OS (the agent is Linux, so path case and line endings matter).

## 4. Report format

```
run        pr-20260115.2 (run id 1234) · <PR pipeline name> (<id>) · ref refs/pull/56/merge
verdict    failed
where      Job "Build & Tests" → Task "dotnet test" (log id 14)
class      unit-test failure
proof      Failed: Place an order for more units than are in stock
           Expected error code ORDER_STOCK_INSUFFICIENT but the order was accepted
           at OrderPlaceSteps.ThenTheRequestIsRefused()
owner      development-agent  —  the handler no longer runs the stock check
not proven the artifact was never published; no environment was touched
next       /tpd-develop <backlog item>, then re-run the PR pipeline
```

`not proven` is mandatory. A run that dies at one task has told you nothing about the tasks after it,
and a report that omits that reads as a full verdict.

## 5. Never

- Never edit `src/**` or `tests/**` to make the build pass — not even a one-character fix. Name it and
  hand it over.
- Never re-queue a failed run more than once to "see if it passes"; a second red run on the same
  commit is evidence, and a green one after a red on the same commit is a flake to file.
- Never report a green build of a different commit or ref as if it cleared this failure.
