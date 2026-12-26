# Work in progress: one folder per feature

`profile:feature-workspace`. Where a feature is planned, challenged and followed from first request to finished.

```
docs/
├── TpdTemplate.Ideas/<idea>.md        on main: brainstorm, and how it is split. Nothing here is being built
├── TpdTemplate.Wip/feature-<slug>/    on branch feature/<slug> only: being worked on now
└── TpdTemplate.Done/feature-<slug>/   on main: finished or dropped. History only, may be deleted
```

**`main` is live.** Its [specs](../TpdTemplate.Specs/Features/README.md) hold the rules the product obeys now, with the code and tests that prove them. Everything
a feature changes (specs, code, tests and its folder) stays on its branch until it is done, and reaches `main` in one merge.

The branches are the board; on `main` this folder holds only the template. Ask `manage-specs-agent` for the status, or look yourself:

```bash
git branch -a --list '*feature/*'
git show feature/<slug>:docs/TpdTemplate.Wip/feature-<slug>/README.md
git diff --name-only main...feature/<slug> -- docs/TpdTemplate.Specs
```

The last command lists the specs a feature changes. Two features with the same file in that list collide: agree which goes first.

## A feature

One outcome a user would notice, said in one sentence without "and", which can be finished on its own: back end, client and tests together. It adds or
changes one or more [slices](../TpdTemplate.Specs/Templates/spec-layout.md), each with its own spec file. The feature ends; the specs stay.

Example: "customers can cancel an order themselves" is a feature. "The cancel endpoint" and "the cancel button" are not: neither is of use alone.

A small fix that changes no rule needs no folder.

## The feature folder

Create the branch `feature/<slug>` from `main`, and copy [`_template`](_template/README.md) to `feature-<slug>` there. That name is the feature's id.

| File | Holds | Owner |
|---|---|---|
| `README.md` | the request, acceptance criteria, progress, what a person must do | `manage-specs-agent`; each agent updates its own row |
| `specs/plan.md` | live rules touched, spec files to create or change | `manage-specs-agent` |
| `specs/challenge.md` | findings, questions, answers | `manage-specs-agent` |
| `development/plan.md` | rule → code, files, schema, settings | `development-agent` |
| `testing/plan.md` | rule → planned test cases, and how each is proven | `testing-agent`; `unit-test-agent` fills in the automated tests |

It holds **plans, questions, decisions and progress, never the result**. Rules and scenarios live in the
[specs](../TpdTemplate.Specs/Features/README.md), code and tests in `src/` and `tests/`, design in the
[architecture docs](../TpdTemplate.Architecture/BackEnd/ArchitectureDesign/README.md). A plan cites a rule by id (`PLACE:BR3`) and never copies it.

## The flow

| Step | Who | Leaves behind | Moves on when |
|---|---|---|---|
| 0 Idea (optional) | you, `manage-specs-agent` | a file in `TpdTemplate.Ideas` | **you** want to act on it |
| 1 Split and start | `manage-specs-agent` | the proposed features, checked against the live rules; a branch and a folder for the one that starts | **you** agree to the split and the acceptance criteria |
| 2 Challenge and plan | `manage-specs-agent` | `specs/challenge.md`, `specs/plan.md` | no open question blocks a rule |
| 3 Specs | `manage-specs-agent` | the specs and the Spec Map, changed on the branch | **you** [approve](../TpdTemplate.Specs/Features/README.md#approval-state--read-from-git-not-from-the-file) their text |
| 4 Plan the tests | `testing-agent` | `testing/plan.md` | every rule has a planned case or a named gap |
| 5 Develop | `development-agent` | `development/plan.md`, then code | the build is green |
| 6 Test | `unit-test-agent`, `testing-agent` | tests, results in `testing/plan.md` | all green, measured now |
| 7 Review | `code-review-agent` | a verdict, noted in `README.md` | `Approve` |
| 8 Done | `manage-specs-agent` | the folder in `TpdTemplate.Done`, and one merge into `main`: the rules are live | **you** confirm the feature is complete |

Steps 4 and 5 may run side by side. A changed requirement goes back to step 2.

## Done means

All of these, checked against the files and not against the ticks in the plans:

- [ ] the branch contains the latest `main`;
- [ ] every acceptance criterion in `README.md` is met;
- [ ] every row of `specs/plan.md` is written, approved, and listed in the Spec Map; [`product.md`](../TpdTemplate.Specs/product.md) is still true;
- [ ] no question in `specs/challenge.md` is open;
- [ ] every rule in scope has code, and `development/plan.md` has no step left;
- [ ] every rule in scope has a passing test or a gap you accepted, in `testing/plan.md`;
- [ ] build and all tests are green, measured now;
- [ ] the review says `Approve`;
- [ ] anything worth keeping (a design decision, a convention) is in the specs or the architecture docs.

Then you confirm: the folder moves with `git mv`, and the branch is merged as the
[solution profile](../TpdTemplate.Architecture/SolutionProfile/README.md#version-control) says. Of a feature you drop, nothing is merged; to remember why, copy its
folder to `TpdTemplate.Done` with `State: dropped` and the reason.

## Rules

- Link out of a feature folder freely; relative links still work after the move. **Nothing outside links into one**, so it can move and be deleted.
- No secrets, personal data or customer names: these files are committed like any other.
