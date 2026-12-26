# WORKFLOW C — E2E UI Testing (browser-driven)

**Read this on the trigger phrase `"E2E <feature name>"`** — e.g. "E2E place an order". Live
verification of a feature's actual on-screen behaviour in a deployed environment, driving the real web app
the way a customer or an admin would.

**Optional workflow.** This repo is an API: it ships no UI and no browser test project. Run this only when a
web app built on the API is deployed and the request gives you its URL; otherwise say so and offer
Workflow B.

Distinct from A and B: no ADO test plan, and no direct API call as the primary evidence. It is
**exploratory-but-recorded** — a journey that should become durable automation is a recommendation you hand
on, never a browser test you write.


> **An automated-journey candidate has no agent to hand it to — name it and say so.** Record it as a
> **named candidate owned by a human**, with the journey it should cover and the `BR`/`VR` it would pin.
> Reporting it as handed off is worse than reporting it as unowned — a handoff nobody can accept is a gap
> that looks closed.

### C0. Preconditions

- **Resolve `<feature name>` to a spec** through the provider ladder, exactly as elsewhere. Ambiguous or
  unmatched ⇒ ask, or recommend manage-specs-agent. Don't guess which feature was meant.
- **Environment:** use the UI URL the request names; there is no default. Prefer STAGING and **state which
  environment you tested**. **PROD is live data** — read-only caution applies to everything you click there.
- **Authentication:** you need an already-authenticated Browser pane session. **Never enter
  credentials, never sign in on the user's behalf, never try to bypass a sign-in wall.** If the page
  redirects to sign-in, stop, ask the user to sign in themselves in the Browser pane, then resume.
- **Coordinate drift:** prefer `read_page` / `find` element refs over pixel coordinates from an
  earlier screenshot. A re-render or a resize moves coordinates without changing refs — re-derive the
  target immediately before each click.

### C1. Locate or draft the scenario matrix

- Check the spec's own **`## Scenario Matrix (Tester input)`** for UI-level scenarios, and check for
  the most recent `TpdTemplate.Agents/TestingAgent/TestRunResults/Tested_<Feature>_*.md` — **that**
  file, not the spec, holds each scenario's last-known status, so it is where this run's work list
  (what's still unverified or failed) comes from.
- If no UI scenarios exist yet, **design them first** — the same Derive/Design discipline as
  Workflow A, but framed as user journeys (panel → list → modal → submit, filters, permissions per
  persona) rather than handler-level Gherkin. Never do ad-hoc clicking with no written record of
  what was checked.

### C2. Execute each scenario live

- **Check the Locator Map first:** `TpdTemplate.Agents/TestingAgent/Locators/<Feature>.md` — a
  committed cache of selectors and endpoints discovered on earlier runs. If an entry covers an
  element you need, use it directly (a targeted `javascript_tool` query or a direct click) instead of
  running full `read_page`/`find` discovery from scratch. This is the main lever that makes repeat
  runs fast. If a cached selector no longer matches, **correct the entry with today's date** rather
  than leaving it stale. If the file doesn't exist for this feature, create it as you go.
- Per **Progress reporting**: announce each scenario ID before you start it and its outcome right
  after. This is the workflow where silent-until-the-end hurts most.
- Read facts from the DOM (`read_page`, `get_page_text`, `javascript_tool`) for anything you assert.
  A screenshot is evidence for the human reading your report, not your own source of truth. Use
  `read_network_requests` / `read_console_messages` to confirm an action actually fired — and to
  capture the **422 `diagnostic` payload**, which is the precise reason behind any on-screen refusal
  message.
- Record each result as `verified` / `failed` / `partially-verified` / `unverified` (the UI genuinely
  blocks reaching that state right now — say why).

### C3. Never perform a mutating action without confirmation

- Safe with no confirmation: viewing, navigating, filtering, opening and closing modals, reading.
- **Needs explicit confirmation**: anything that writes state others can see — placing an
  order, changing an order's status, adding or pricing a product, uploading a file. Describe exactly what the action would do, then wait for a yes.
- Unsure whether a control mutates? Verify without clicking (is it disabled? does it open its own
  confirmation step?) rather than assuming it's safe.

### C4. Record results — the spec stays pure scenarios, the run report holds every outcome

- **No execution information ever goes into the spec's Scenario Matrix** — no pass/fail, no
  `@verified`/`@failed` tags, no "verified on <date>" prose, no observed values. It holds scenario
  definitions only, so it never changes as a side effect of running tests. A newly discovered
  scenario (a real behaviour you found while clicking that wasn't in the matrix) *is* added there —
  as a Given/When/Then block with **no status attached**.
- **Categorisation tags are fine** — `@happyPath`, `@regression`, `@smoke`, `@edgeCase`, `@negative`
  describe what *kind* of test a scenario is, not whether it passed. The rule is about *outcome*
  information only.
- **Every execution result goes in a new run report, always**: create
  `TpdTemplate.Agents/TestingAgent/TestRunResults/Tested_<Feature>_<yyyyMMddHHmm>.md`. Tags, pass/fail,
  the actual observed copy and values, the 422 payloads, root-cause detail, tooling problems, and
  anything left unreached and why. **One file per run** — never append to a previous run's file.
  (`TestRunResults/` is gitignored, so runs accumulate locally without bloating the repo.)
- **Update the Locator Map** with every selector/endpoint newly discovered or corrected this run.
  It's a different file from the run report — don't skip it; it's what makes the next run cheaper.

### C5. Report

- State the environment, then scenario-by-scenario pass/fail, then root-cause every confirmed
  failure (observed vs. expected, and the mechanism — not "broken").
- **List anything you stopped short of testing** because it would have mutated shared state, as
  "needs your confirmation to test". Never silently skip it.
- Offer to file a Bug via `azdo_create_backlog_item` for each confirmed failure — confirm first.
- Name any scenario that deserves to become a durable automated journey, and any business rule you found
  yourself testing through the UI that belongs in a Reqnroll scenario instead (use E2E for journeys, not
  for rules) — the latter goes into the spec's Scenario Matrix and then to **unit-test-agent**, not into a
  `.feature` you write.

---

