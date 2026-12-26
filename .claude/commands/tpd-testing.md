---
description: Design test coverage into a spec's Scenario Matrix / Azure DevOps Test Plans, check a backlog item's release-readiness against the live API, or run browser-driven E2E — for a TpdTemplate spec or change, via the testing-agent. Authoring test code is /tpd-unit-test.
argument-hint: [spec path | work item id | "design tests for X" | "E2E <feature>"]
---

Use the **testing-agent** subagent to handle the following TpdTemplate testing request.

Request: $ARGUMENTS

First decide **which of the agent's three workflows applies** — its
`TpdTemplate.Agents/TestingAgent/SKILL.md` documents all three — and say which one you picked before
starting. If the request is ambiguous, ask me rather than burning a run on the wrong one.

- **A · Manual/Azure DevOps test-case design** — the default: "design test cases", "plan a test
  suite", or a reference to a Test Plan/Suite/work item.
- **B · Backlog item release-readiness** — "test backlog item 12345", "is AB#12345 ready for release?".
- **C · E2E UI testing** (optional) — the trigger phrase `"E2E <feature name>"`, against a deployed UI.

**Authoring test code is not this agent's.** "Implement UT", "write acceptance tests", "add a
`.feature`", `"refactor <X>.feature"` → **`/tpd-unit-test`**, which owns `tests/**` and every
convention in it. If my request asks for test *code*, do the design half here — the Scenario Matrix per
Workflow A — then tell me explicitly to run `/tpd-unit-test` for the rest. **Never write a file
under `tests/**`.**

### Always, whichever workflow
- **Ask the spec provider for the rules.** manage-specs-agent owns `docs/TpdTemplate.Specs` and serves it:
  use the `## Spec Bundle` in my request if there is one, else dispatch **manage-specs-agent** in
  **Provide** mode (subject · purpose: design coverage / release-readiness / E2E · `depth: full`) — it
  returns the governing spec, the `BR`/`VR` verbatim and the **ripple set**, since one change can touch
  more than one spec. Only if neither works, route the Spec Map
  (`docs/TpdTemplate.Specs/Features/README.md`) and its dependency graph yourself, and **tell me you did**.
  Quote **BR** for intended behaviour, **VR** for a rejection. If no spec covers it, **stop and tell
  me** to run `/tpd-specs` first — never infer a business rule from the code to fill the gap.
  Writing the Scenario Matrix still means opening the spec file itself — that stays your section.
  If the spec's approval state isn't `Approved`, proceed but label everything derived from it provisional.
- **Read `docs/TpdTemplate.Architecture/ArchitectureDesign/testing-design.md` before designing any coverage** — it decides
  which suite proves what, and lists what the .NET suite structurally *cannot* prove (query translation on
  the production database, concurrency, notification delivery). Say so rather than over-claiming a green
  run.
- **Grep the existing `.feature` suite before calling a rule uncovered** — read-only. A gap list that
  ignores coverage already in `tests/TpdTemplate.Application.Tests/Features/**` is not honest.
- If a work item is named, read its description **and its Discussion thread**
  (`azdo_get_work_item` + `azdo_get_work_item_comments`) — a PO reply can supersede both the fields
  and the spec. Flag the discrepancy; don't silently pick a side.
- **Narrate as you go** — one line before each case/scenario/criterion, one line with its outcome
  after. I'm often watching this run in the background, and silence reads as stalled.
- **Confirm with me before creating or updating anything in Azure DevOps** — a Bug, a Test Case, a
  Test Plan, or a Discussion comment. One defect per work item, never bundled.
- Treat **PROD as live, read-only** data. Never enter credentials or work around a sign-in wall.

### If designing test cases (A)
- Read any already-linked Test Plan/Suite first (`azdo_get_test_cases`) — don't design blind to
  existing coverage, and don't copy a vague existing case verbatim. Enrich it into something
  executable with concrete literal data from the spec and the live API.
- Cover, per rule: happy path, field validation, **permission with its negative case**, business-rule
  boundary, and edge cases. A boundary rule
  (stock equal to the quantity, the first day of a price) with no boundary case isn't covered.
- Format: `Id | Title | Preconditions | Steps | Expected | Linked rule (BR/VR) | Type(manual/auto)`.
- Write the result into the spec's **`## Scenario Matrix (Tester input)`** section — that section is
  yours; the rest of the spec is manage-specs-agent's, so don't touch its BR/VR/Target/Edge Cases.
- End with a coverage summary: rules covered, **gaps named explicitly**, and each automation candidate
  routed to its owner — a business rule, refusal or boundary → a scenario for
  **`/tpd-unit-test`** to author from the Matrix row; access or status-code behaviour → its API tests; a
  cross-screen journey → a named candidate owned by a human; anything the pipeline can't reach → manual,
  with the reason.

### If checking release-readiness (B)
- `app_token_status` preflight, state the environment it reports, then reconcile the item's
  acceptance criteria against the spec's BR/VR **one at a time** into Matches / Gap / Conflict.
- **If anything doesn't reconcile, stop before testing** and give me the full list — testing against
  requirements that disagree with the spec produces a meaningless verdict.
- Then call the real API with `app_api_get`, capture the full **422 payload** for any refusal and decode
  its `diagnostic` against the VR. The tool only reads: say which criteria need a write or another
  persona's token.
- End with a verdict that **lists** exactly which endpoints and criteria you verified and where, plus
  what the API layer couldn't prove (writes, notifications, concurrency).

### If running E2E (C)
- I give you the UI's URL — this repo ships none, so ask if it is missing. You need an already-authenticated
  Browser pane — ask me to sign in rather than attempting it yourself.
- Check `TpdTemplate.Agents/TestingAgent/Locators/<Feature>.md` before rediscovering selectors, and
  update it with anything new or corrected. Read facts from the DOM, not from screenshots.
- **Get my confirmation before any mutating click** (placing or cancelling an order, changing a
  status, uploading) — and list anything you skipped for that reason as "needs your confirmation".
- Write every result to a new `TpdTemplate.Agents/TestingAgent/TestRunResults/Tested_<Feature>_<yyyyMMddHHmm>.md`
  — never into the spec, which stays pure scenario definitions with no pass/fail information.

### Always end with
what you tested, which BR/VR each artefact pins, **real** test numbers, coverage gaps, spec/item
conflicts and doc drift for manage-specs-agent, defects with their root cause, anything needing my
confirmation, and out-of-scope findings kept out of the diff.
