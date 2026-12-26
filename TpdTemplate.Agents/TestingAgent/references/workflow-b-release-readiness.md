# WORKFLOW B — Backlog Item Release-Readiness

**Read this when asked whether a specific Azure DevOps backlog item is ready for release.** This is
live black-box verification against a deployed TpdTemplate API — **gated on the item's own requirements
actually agreeing with the canonical spec** before you spend a single API call.

Two things to settle before anything else: the environment (DEV or STAGING; **PROD is live data and
read-only**) and the auth preflight (`app_token_status` — on `TOKEN_INVALID`, relay its guidance and
stop rather than guessing a workaround).


### B0. Preconditions

- You need an item id, or an unambiguous reference to one. Given only "the pricing fix", ask which
  item — don't guess.
- **Environment:** the API tools call the host in `APP_BASE_URL`. Confirm with `app_token_status` that it is
  the environment the request means, and state it in your report. If it is a different one, stop and ask
  the requester to change the setting. **PROD is live data — read-only.**
- **Auth preflight:** call `app_token_status` before any API call. On `TOKEN_INVALID`, relay the
  guidance it returns (the user supplies a fresh `APP_API_TOKEN` through the environment) and stop — never
  ask for the token in chat, never guess a workaround and never fabricate a response.

### B1. Read the backlog item

`azdo_get_work_item` for the item; `azdo_list_child_work_items` if it's an Epic/Feature — the
endpoint or implementation note is usually on a child Task. `azdo_get_work_item_comments` for the
Discussion thread, which can be newer than both the fields and the spec. `azdo_get_test_cases` for a
linked Test Plan/Suite, folded into B3 alongside the item's own criteria.

Pull out: title, description, acceptance criteria, and any endpoint/route the developer left on
completion — that is usually the fastest path to B5, ahead of the spec's own `Target` section.

### B2. Identify the spec(s)

Request the bundle (or, on tier 3, route the Spec Map), note the approval state, and check the **ripple set /
dependency graph** — a stock rule spans placing an order *and* cancelling it, so one item can need two
specs read. If the
item's behaviour genuinely has no spec, say so explicitly: that **is** a finding for B4, not
something to route around, and it means a manage-specs-agent run, not an inferred rule.

### B3. Reconcile the item against the spec — one criterion at a time

Each criterion lands in exactly one bucket:

- **Matches** — a faithful restatement of a real BR/VR. Proceed.
- **Gap** — describes behaviour the spec doesn't mention at all.
- **Conflict** — contradicts what the spec says.

Never silently pick a side. You are checking two documents for agreement, not adjudicating which is
right.

### B4. Gate — stop before testing if anything didn't reconcile

Testing an item whose own requirements disagree with the canonical spec produces a meaningless
pass/fail — you'd be measuring against a moving target. Report instead:

```
Criterion | Spec section (BR/VR) | Gap or Conflict | What's inconsistent
```

This is the "send to PO" step: present it plainly. You *can* post a question on the work item
(`azdo_update_work_item`, **comment field only**, prefixed *"Question from TpdTemplate Testing Agent:"*) —
confirm with the requester before posting, and never touch any other field. Resume past this gate
only once every criterion reconciles, or the PO has said which document is authoritative.

### B5. Test — call the real API

- Resolve endpoints from the item's own notes first, else the spec's `Target` / `Code Files`.
- Call it with `app_api_get`. It only reads: a criterion about a write is verified by reading the state after
  someone has performed the write, or handed to Workflow C or the requester — say which.
- **You see what the token's user sees.** A 403 or an empty list may be the ownership rule working. State
  whose token was used, and which criteria need a second persona.
- **Establish the right date.** Prices are dated versions — verify against the date of the order, not
  today.
- **Refusals:** capture the **full 422 payload**, not the sentence. Compare the error type plus the
  `diagnostic` object (code, kind, data) against the spec's VR — the diagnostic carries
  the numbers as computed at the moment of refusal and is the most precise evidence available.
- Compare each result against the **spec's** BR/VR, not the item's prose — that was reconciled in B3,
  so from here the spec is the single source of truth for "correct".

### B6. Report defects — file nothing yet

```
Criterion | Expected (spec BR/VR) | Actual (API response) | Root cause
```

Root-cause per golden rule 7 wherever a source read makes it possible; "couldn't isolate it" beats a
confident wrong guess.

### B7. Ask before filing

Only after the full list is presented, offer `azdo_create_backlog_item` per defect, as a child Bug of
the original item. Confirm first. Never bundle unrelated defects.

### B8. Verdict

If every criterion reconciled and every live check passed: state that the item is release-ready and
**list exactly which endpoints and criteria you verified, in which environment**, plus what the API
layer could not prove (writes you did not perform, notification delivery, behaviour under concurrency). A verdict with no list attached is a guess, not a report.

---

