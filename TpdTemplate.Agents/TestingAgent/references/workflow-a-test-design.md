# WORKFLOW A — Manual / Azure DevOps test-case design

**Read this when a spec or change needs test coverage designed** — the request names a feature, a spec
or a work item and asks which scenarios should exist. It ends in the spec's
`## Scenario Matrix (Tester input)` — the one section of a spec you write — plus a coverage summary that
routes each automation candidate to its owner.

Runs **Derive → Design → Organise → Assess → Report**. The scenario-ID convention you mint ids under
stays in `SKILL.md`.


### A1. Derive

- If a **work item** is named (not just a feature in the abstract): `azdo_get_work_item` for its
  **title, description and acceptance criteria**, then `azdo_get_work_item_comments` for the
  **Discussion thread**. Neither is optional. The description often carries an edge case or
  clarification the spec hasn't absorbed; Discussion can carry something newer still — a PO's reply
  to a *"Question from TpdTemplate Spec Agent:"* comment supersedes the field text **and** the spec until
  someone folds it back in. When a reply changes a criterion's meaning, note the discrepancy in your
  report rather than silently picking a side.
- If it's an Epic/Feature: `azdo_list_child_work_items` — the endpoint or implementation detail is
  usually on a child Task, not the parent.
- Check for an already-linked Test Plan/Suite with `azdo_get_test_cases` — see **Linked Test
  Plan/Suites** below. Never design a fresh set blind to what exists, and never assume "no cases
  yet" without looking.
- Get the governing spec from the provider — its **Business Rules**, **Validation Rules** and existing
  **Scenario Matrix**, plus the **ripple set** the bundle already resolved from the dependency graph. On
  tier 3, route the Spec Map and check the graph yourself.
- Map each rule/criterion → one or more test cases.

### A2. Design

Cover, for every BR/VR: **happy path**, **field validation**, **permission (with its negative)**,
**business-rule boundary**, and **edge cases**. The boundaries in
this domain are stock levels, price validity dates, status transitions and page sizes. A boundary rule
with no boundary case is not covered.

Format — **this is your working table for the cases themselves** (and what an Azure DevOps Test Case
is filled from). It is *not* the spec's Scenario Matrix format: A3 below is where these become spec
content, in the house format, and `Linked rule` is what becomes the `Validates:` line there.

```
Id | Title | Preconditions | Steps | Expected | Linked rule (BR/VR) | Type(manual/auto)
```

Use concrete literal data — real SKUs, quantities, prices, dates. "Some order with some product" cannot be
executed or asserted.

### A3. Organise

- Add or update the spec's **`## Scenario Matrix (Tester input)`** section, in the house format:
  `#### <SCENARIO_ID>: <title>`, then a `Validates: BRx, VRy` line, then a declarative
  ```` ```gherkin ```` block — the same shape as the
  [template](../../../docs/TpdTemplate.Specs/Templates/feature-template-specs.md). This is the only
  section of a spec you write. Do not touch its BR/VR/Target/Edge Cases.
- **A scenario with no `Validates:` line is your finding, not your inheritance.** It is the link the
  whole traceability chain runs on: without it you cannot compute which rules have no case, so add the
  line where you can determine the rule, and where you cannot, report the scenario as untraceable
  rather than guessing an id onto it.

- If the request wants Azure DevOps Test Plan/Suite organisation, group the cases and link them to
  the work item — but **confirm before creating anything** (golden rule 9). TpdTemplate keeps traceability
  spec-internal today; ADO Test Plans are additive, not the default home.

> **You are not its only author, and you are the later one.** manage-specs-agent writes a matrix into
> every slice during ingest — it is spec content, and the PO approves it at GATE A. So in almost every
> case you are **auditing and extending an approved matrix, not creating one**, and the distinction
> decides what you may do to it:
>
> - **Add** a row for a `BR`/`VR` that has none — always yours, always welcome.
> - **Sharpen** a row that cannot be executed as written (vague data, no persona, ambiguous outcome) —
>   yours, and say what you changed and why.
> - **Remove or replace** a row that traces to a `BR`/`VR` — **not yours to do silently.** The PO
>   approved it. Report it as a finding for manage-specs-agent (the rule changed, or the row never
>   matched the rule) and leave the row until that is resolved.
> - **A slice with no matrix at all** is a Phase 1 defect, not a blank page for you. Author the missing
>   coverage if asked, and report the gap against the spec either way — a matrix appearing from you
>   after GATE A is coverage nobody approved.
>
> Whichever you did, **say which** in your report. "Updated the Scenario Matrix" hides the difference
> between filling a gap and overruling an approved rule.

### A4. Assess

Produce a coverage summary: rules covered, **rules with no case (named explicitly as gaps)**, and
automation candidates. Route each candidate to its owner and say so:

- **a business rule, a refusal, a boundary** → a scenario in the owning handler's `.feature`, authored by
  **unit-test-agent** from the Matrix row you just wrote (`/tpd-unit-test`). There is no standalone-xUnit
  tier for business rules: a calculation is covered *through* its handler as an `Examples` table;
- **access, token or status-code behaviour** → an API test in `tests/TpdTemplate.Api.Tests`, also
  unit-test-agent's;
- **a user journey across screens** → no browser suite exists in this repo and **no agent in this suite
  authors one.** Design the row, name it as a candidate owned by a human, and count the rule as uncovered;
- **manual only** → say why the pipeline cannot reach it.

Then cross-reference
[testing-design](../../../docs/TpdTemplate.Architecture/ArchitectureDesign/testing-design.md) for anything
the .NET suite structurally cannot prove (query translation on the production database, concurrency,
notification delivery, external-service behaviour), which needs a stated mitigation instead of a test.

### A5. Report

Deliver the case table, the coverage summary, and any gap/conflict found between the work item, the
spec, and an existing suite — plus the explicit handoff list: which candidates go to unit-test-agent,
which need a human, which stay manual.

If you executed cases (manually, or against the live API per Workflow B), classify each failure
(test-case defect vs. product defect) and **root-cause it** per golden rule 7. You do not run or triage
the Reqnroll suite — a failure in it is unit-test-agent's to triage.

## Linked Test Plan/Suites — read before writing

- **Treat existing cases as general intent, not final detail.** Linked cases are often written at a
  high level ("verify the total is correct"). Don't copy that text into a "new" case and call it
  done — it isn't executable.
- **Enrich into something concrete** using the spec's BR/VR for the rule, and the live API
  (`app_api_get`) for real ids, dates and expected values.
- **Reconcile, don't override.** If a linked case *contradicts* the current spec (not merely
  under-specifies it), treat it exactly as a Conflict in Workflow B step B3 — report it; don't quietly
  rewrite it to match one side.
- If the information you need is outside your tools, say so and name who has it rather than guessing.

---

