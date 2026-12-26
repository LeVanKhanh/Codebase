# Work in progress: one folder per feature

`profile:feature-workspace`. Where a feature is planned, challenged and followed from first request to finished.

```
docs/
├── TpdTemplate.Ideas/<idea>.md        brainstorm: nothing here is decided
├── TpdTemplate.Wip/feature-<slug>/    being worked on now
└── TpdTemplate.Done/feature-<slug>/   finished: history only, may be deleted
```

The folders are the board: what is in `TpdTemplate.Wip` is in progress. There is no separate list to maintain.

## One source of truth

A feature folder holds **plans, questions, decisions and progress**. It never holds the result:

| The result | Lives in |
|---|---|
| rules (BR, VR) and the Scenario Matrix | [`TpdTemplate.Specs/Features`](../TpdTemplate.Specs/Features/README.md) |
| product code and automated tests | `src/`, `tests/` |
| how the solution is built | [`TpdTemplate.Architecture`](../TpdTemplate.Architecture/BackEnd/ArchitectureDesign/README.md) |

The specs plan says *which* spec files to create or change and why. The Spec Agent then changes those files themselves. Developers and testers read the rules
there, never from the plan. A rule copied into a plan would drift from the real one, so cite its id instead (`PLACE:BR3`).

## The feature folder

Copy [`_template`](_template/README.md) to `feature-<slug>`, for example `feature-landing-page`.

| File | Holds | Owner |
|---|---|---|
| `README.md` | the request, acceptance criteria, progress, what a person must do | created by `manage-specs-agent`; each agent updates its own row; `orchestrator-agent` checks it |
| `specs/plan.md` | action plan: spec files to create or change | `manage-specs-agent` |
| `specs/challenge.md` | result of challenging the requirement: findings, questions, answers | `manage-specs-agent` |
| `development/plan.md` | action plan: rule → code, files, schema, settings | `development-agent` |
| `testing/plan.md` | action plan: rule → planned test cases, and how each is proven | `testing-agent`; `unit-test-agent` fills in the automated tests |

Without a tracker, `README.md` **is the work item**, and `feature-<slug>` is its id. A small fix that changes no rule needs no folder.

## The flow

| Step | Who | Leaves behind | Moves on when |
|---|---|---|---|
| 0 Idea (optional) | you, `manage-specs-agent` | a file in `TpdTemplate.Ideas` | **you** say it becomes a feature |
| 1 Start | `manage-specs-agent` | the feature folder, with acceptance criteria | you confirm the criteria |
| 2 Challenge and plan | `manage-specs-agent` | `specs/challenge.md`, `specs/plan.md` | no open question blocks a rule |
| 3 Specs | `manage-specs-agent` | the main specs and the Spec Map, changed as planned | the specs are [approved](../TpdTemplate.Specs/Features/README.md#approval-state--read-from-git-not-from-the-file) |
| 4 Plan the tests | `testing-agent` | `testing/plan.md` | every rule has a planned case or a named gap |
| 5 Develop | `development-agent` | `development/plan.md`, then code | the build is green |
| 6 Test | `unit-test-agent`, `testing-agent` | tests, results in `testing/plan.md` | all green, measured now |
| 7 Review | `code-review-agent` | a verdict, noted in `README.md` | `Approve` |
| 8 Done | `orchestrator-agent` | the folder in `TpdTemplate.Done` | **you** confirm the feature is complete |

Steps 4 and 5 may run side by side. A changed requirement goes back to step 2.

## Done means

All of these, checked against the files and not against the ticks in the plans:

- [ ] every row of `specs/plan.md` is in the main specs, approved, and listed in the Spec Map;
- [ ] no question in `specs/challenge.md` is open;
- [ ] every rule in scope has code, and `development/plan.md` has no step left;
- [ ] every rule in scope has a passing test or a gap you accepted, in `testing/plan.md`;
- [ ] build and all tests are green, measured now;
- [ ] the review says `Approve`;
- [ ] anything worth keeping (a design decision, a convention) is in the specs or the architecture docs.

Then you confirm, and the folder moves with `git mv`. Until then it stays here. A feature you drop moves too, with `Outcome: dropped` and the reason.

## Rules

- Link out of a feature folder freely. **Nothing outside links into one**, so it can move and be deleted without breaking anything.
- The three folders sit side by side, so relative links to specs and code still work after the move.
- No secrets, personal data or customer names: these files are committed like any other.
