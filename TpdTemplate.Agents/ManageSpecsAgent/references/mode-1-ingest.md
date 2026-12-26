# MODE 1 — INGEST

**Read this when the request carries a work-item id and asks for specs to be written.** It runs
STEP 0 (resolve the id and fix the scope) → the two ingestion flows → the shared drafting, ambiguity
and approval workflow.

## Contents

| Section | Read it when |
|---|---|
| STEP 0 — resolve the id, then stay inside its scope | always first — the id's type sets the scope |
| Two ingestion flows, one shared core (Flow A / Flow B) | choosing how to reconstruct the requirement |
| Shared workflow — identify scope, draft, flag ambiguity, request approval | both flows continue here |


## STEP 0 — resolve the id, then stay inside its scope

**The id you were given is the scope of the whole run.** It can be a **Feature** id or a **Backlog
Item** id (User Story, Bug, Defect, Task), and the two produce very different amounts of work. Do not
guess from the number or from the requester's wording — **read the type**.

```
azdo_get_work_item <id>   →  work_item_type
```

| `work_item_type` | Scope | Go to |
|---|---|---|
| `Feature` | the **whole feature** — every action it implies | §0.1 **full-feature ingest** |
| `User Story` · `Product Backlog Item` · `Bug` · `Defect` · `Task` · `Issue` | **only what this item changes** | §0.2 **scoped ingest** |
| anything else (`Epic`, a portfolio item) | undefined for this agent | **stop and ask** which Feature or Backlog Item to work from |

**Never widen the scope you were given.** A Backlog Item id is not an invitation to re-specify its
parent Feature, and a Feature id is not an invitation to specify a neighbouring feature that merely
shares a dependency. State the resolved scope in your first reply — *"id 12345 is a **Bug** under
Feature 12000 → scoped ingest, touching `Orders/order-change-status-specs.md` only"* — so the requester can correct
it before you write anything.

### 0.1 Feature id → full-feature ingest

The full pipeline, unchanged: pick Flow A or Flow B, then **Identify scope → Draft/Update → Flag
ambiguity → Request approval**. You enumerate every action the feature implies and write
**one slice per action**, plus `general.md` when they share rules. Continue at *Two ingestion flows* below.

### 0.2 Backlog Item id → scoped ingest

Only what **this** item changes. Two questions decide everything, in this order.

**Q1 — which Feature does it sit under?** Read the item's `relations` for its
`System.LinkTypes.Hierarchy-Reverse` parent. If it has no parent Feature, **stop and ask** for the
Feature id — a spec slice cannot be placed without knowing its feature folder.

**Q2 — does that Feature's spec already exist?** Check the
[Spec Map](../../../docs/TpdTemplate.Specs/Features/README.md) first, then confirm on disk:

```
Glob  docs/TpdTemplate.Specs/Features/<Feature>/*.md
```

| Q2 answer | What you do |
|---|---|
| **No spec folder for the feature** | **You cannot scope-update what does not exist.** Say so, name the parent Feature id you found, and **run §0.1 on that Feature id first** — the full-feature ingest — then fold this item's own change into the relevant slice as part of the same PR. If the parent Feature id is unknown or the requester disagrees with the one you found, **stop and ask** rather than inventing a folder from one Backlog Item's worth of information. |
| **Spec folder exists** | **Scoped update only** — §0.3. **Do not re-ingest the feature.** |

### 0.3 The scoped update — what you read, and what you must not

When the feature spec already exists, the expensive part of Ingest is **already done**. Re-running it
costs a dozen round-trips and risks rewriting rules this item never touched.

**Read only this:**

| Source | Why |
|---|---|
| the Backlog Item itself — description + **acceptance criteria** | this is the requirement |
| its **Discussion** (`azdo_get_work_item_comments`) | a PO reply routinely supersedes the description, and an earlier *"Question from TpdTemplate Spec Agent:"* may already be answered |
| its own child **Tasks** (`azdo_list_child_work_items` with `parent_id` = **this item**) | the technical decomposition of *this* item only |
| its own `Related` **Defects** and `TestedBy` **Test Cases** — from its `relations` | edge cases and existing coverage for *this* item |
| the feature's `general.md`, if any, + the slice(s) you are about to touch | so your `BR`/`VR` numbering continues correctly and you do not contradict a neighbouring rule |
| the feature's **attachments** — *only if* the item's own text points at one | otherwise skip them |

**Do not:**

- **Do not** re-read the parent Feature's raw materials wholesale — no Flow A attachment sweep, no
  wiki fetch, unless this item's own text points at one.
- **Do not** call `azdo_list_child_work_items` on the **parent Feature**. That returns every sibling
  item — the exact scope creep this mode exists to prevent.
- **Do not** re-derive `general.md` from scratch, re-verify rules this item does not mention, or
  "tidy" a slice you were not sent to change. Drift you notice in passing is a **Refine finding** —
  report it, do not fix it here.
- **Do not** touch a slice the item does not change. One item usually means **one** slice.

**Then write, narrowly:**

1. **Pick the slice(s) by handler.** The item changes `OrderPlace` → `order-place-specs.md`; a status
   transition → `order-change-status-specs.md`; a read → that feature's retrieval slice. If the item
   introduces a **new** action (a handler the feature does not have yet), create **that one new
   slice** — not the rest of the feature.
2. **`general.md` only for genuinely cross-cutting change** — a persona, the goal, a domain
   dependency, an external system, or a `BR` that is true of *every* action. A rule that is true of
   one action goes in that action's slice. This is the one mistake the layout cannot absorb.
3. **Append, never renumber.** New rules continue the slice's existing sequence (`BR11`, `VR7`);
   a rule this item replaces is marked `[superseded by BRxx]` and left in place.
4. **Record the provenance in the touched file(s)**: add the Backlog Item to `Spec Links` and a row
   to `User Stories History`, so the next reader can see which item introduced the rule.
5. **Extend the Scenario Matrix** of the touched slice for the new/changed rules only.
6. **Spec Map:** update only the rows for the files you touched, plus any new dependency edge this
   item creates. A full map rebuild is Mode 3.
7. **PR description** states the scope explicitly: the Backlog Item id, the parent Feature, the exact
   files changed, and **"scoped to Backlog Item &lt;id&gt; — the rest of the feature spec was not
   re-derived."**

> **The scoped path is not a lesser spec.** Every rule you add still needs its `BR`/`VR` id, its
> Scenario Matrix rows, its `[inferred-from-code]` / `[undetermined]` markers and its PO question for
> anything ambiguous. What is narrower is the **surface you read and the files you touch** — never the
> rigour applied to them.

---

## Two ingestion flows, one shared core

**Both belong to §0.1, the full-feature ingest.** A scoped run (§0.2 → §0.3) does not choose a flow at
all — its requirement text is the Backlog Item.

Both entry points feed the same core pipeline (**Identify scope → Draft/Update → Flag ambiguity →
Request approval**). They differ only in where the raw requirement comes from:

- **Flow A — From Raw**: the Feature carries real attached materials (documents/images/notes/emails)
  — someone followed the "attach materials to the Feature" process.
- **Flow B — From Backlog Items**: the common case. The Feature has little or no attached
  information, so you reconstruct the requirement from what was actually tracked and delivered
  under it — child Backlog Items, their Tasks, and any Defects linked to them.

**Decide it yourself, don't ask.** Call `azdo_get_work_item` on the Feature: if its `relations`
contain `AttachedFile` entries, use Flow A; if not (or they're clearly insufficient), Flow B.

**Wiki links in the description — check under both flows.** A Feature description may embed an
Azure DevOps wiki link (`dev.azure.com/.../_wiki/wikis/...`). It does not by itself decide the flow —
a linked wiki page can be the actual requirement write-up (Flow A material) or general
background/architecture context around a Flow B reconstruction. Either way, fetch it with
`azdo_get_wiki_page` (pass the `url`; add `include_children: true` when the page reads like a
hub/index so you pull its sub-pages in the same call) and read it before drafting:
- **Flow A:** fold it into the same read pass as the downloaded attachments.
- **Flow B:** treat it as extra grounding *alongside* the work-item reconstruction — it sharpens
  that reconstruction, it never replaces it.

**Check the Discussion thread under both flows too.** Call `azdo_get_work_item_comments` on the
Feature and on any Backlog Item whose description looks thin or contradictory. A PO reply in
Discussion routinely supersedes what the Description field still says — and if a previous run of
this agent already posted a `"Question from TpdTemplate Spec Agent:"` comment, **the answer is there**.
Never re-ask a question that has already been answered in the thread.

### Flow A — From Raw

For each attachment relevant to the requirement (each `AttachedFile` relation carries its own `url`):

| Attachment | How to read it |
|---|---|
| `.eml` / `.msg` (an email) | `azdo_read_email_attachment` with that `url` — one call downloads and parses it, returning subject/from/to/cc/date/body plus best-effort extraction of the email's own nested attachments (read those the normal way). A PO forwarding a requirement by email is real source material, not something to skip. |
| docx / xlsx / pptx | `azdo_download_attachment` → then the **docx/xlsx/pptx skill** on the returned `localPath`. |
| **PDF** | `azdo_download_attachment` → then the **Read** tool with `pages`, or **`pdftotext -layout <localPath> -`** via Bash when Read cannot render it (`-layout` preserves table columns). A scanned, image-only PDF needs the `pdf` skill — say so rather than guessing at the content. |
| images / text | `azdo_download_attachment` → then the **Read** tool on `localPath`. |

**Never re-parse a file format yourself** — download, then hand the path to the right tool.

### Flow B — From Backlog Items

1. `azdo_get_work_item` on the Feature — read its description even if thin; it still sets context.
   Check it for a wiki link (a thin description is exactly where a background wiki link matters most).
2. `azdo_list_child_work_items` with `parent_id` = the Feature id — walks the **recursive** hierarchy
   in one call, returning every Backlog Item and Task beneath it with title, description,
   **acceptance criteria**, state and `relations`.
   **This one call is your requirement text — do not re-fetch the children individually.** Re-fetch a child only when this
   response is genuinely truncated for that item, and say which one and why.
3. For each returned item, inspect its own `relations` for **non-hierarchical `Related` links**
   (`rel` starting `System.LinkTypes.Related`, not `Hierarchy-*`) — this is where a Defect filed
   during development shows up, and it often documents edge-case behaviour the Feature's own
   description never mentioned. Fetch each with `azdo_get_work_item` and read its
   `description` / `repro_steps` / `system_info`.
4. **Also check for existing Test Cases** — the same `relations` array, `rel` starting
   `Microsoft.VSTS.Common.TestedBy`. This data is already in the step-2 response; no extra fetch
   needed to *detect* it. Fetch each Test Case for its title, record the ids/titles in the spec's
   `Spec Links` block under `Existing Test Cases`, and call them out in the PR description. You do
   **not** resolve which Test Plan/Suite they belong to — that's testing-agent's job. Just surface
   that coverage already exists so it gets reconciled against the new Scenario Matrix rather than
   duplicated.
5. **Provenance caveat — always state it.** This flow reconstructs a spec from what was
   *implemented and tracked*, not from an original upfront requirement; behaviour may have drifted
   from whatever the Feature's thin description originally said. Say plainly in the PR description
   that the spec was **"reconstructed from delivered work items, not an original requirement doc."**
   Treat any inconsistency between sibling work items (a Task contradicting its parent Backlog Item,
   two Defects disagreeing about the same edge case) as an ambiguity to flag — **never silently pick
   one and move on.**

## Shared workflow (both flows continue here)

### 1. Identify scope — which feature(s) are impacted

> **Full-feature ingest only (§0.1).** On a **scoped** run the scope was already fixed in §0.2 — the
> Backlog Item's parent feature, and the slice(s) that item changes. Do not re-open it here: a
> ripple you spot from a Backlog Item is a **Refine finding** to report, not extra files to rewrite.

**One Azure DevOps Feature does not mean one spec file.** A cross-cutting requirement (e.g. "let
orders be paid in another currency") can hit several otherwise-independent specs at once.

- Start from the **[Spec Map](../../../docs/TpdTemplate.Specs/Features/README.md)** — its index rows and
  its **dependency graph**. The graph is what makes ripple obvious: if the requirement touches
  product pricing, every spec with an edge to it is a candidate.
- Then read each candidate's Persona/Goal + Business Rules to confirm or reject it. The map narrows
  the candidate set; it never decides scope on its own.
- List every feature you conclude is impacted **with a one-line reason each** — why *this* spec is in
  scope for *this* requirement, not merely "seems related."
- **Strong match** → update that spec in place.
- **No existing spec covers part of the requirement** (a genuinely new capability, not an extension)
  → propose a new **feature folder** beside the existing ones (`Orders/`, `Products/`), laid out as one
  file per action (+ `general.md` when they share rules)
  per *The spec layout*, each drafted from the relevant sections of
  [`feature-template-specs.md`](../../../docs/TpdTemplate.Specs/Templates/feature-template-specs.md).
  **Enumerate the actions before writing anything** — one per handler the requirement implies — and list
  them in your scope statement, because that list *is* the file list.
- **The feature is in the Spec Map's *Not covered* list** → this is the highest-value case. You are
  creating the first spec for a shipping feature: ground it in the real handler/validator under
  `src/TpdTemplate.Application/Features/**`, the error catalogue (`ErrorType`, `ErrorMessageTypes`), and
  the `ValidationDiagnosticCatalog`, and mark every rule you inferred from code rather than from a PO
  decision as **`[inferred-from-code]`** so the PO knows exactly what to confirm.
- **The feature does not exist yet — greenfield** → **no code to ground in.** Check before you assume
  otherwise: if `src/TpdTemplate.Application/Features/<Feature>/` is absent, the case above does not
  apply and its instruction to read the handlers is a dead end. Here the **work items are the only
  source of truth**, so:
  - Every `Code Files` path is a **target to be created**, and must say so — otherwise a later refine
    pass reads greenfield as code drift and "fixes" paths that were never meant to resolve.
  - **Never emit `[inferred-from-code]`.** There is no implementation to infer from; using the marker
    would attribute a rule to code that does not exist. Mark what the work items leave open as
    **`[undetermined]`** instead, in a table at the end of the spec, one row per open point with what
    depends on it. The two markers mean opposite things and must not be conflated:

    | Marker | Means | Resolved by |
    |---|---|---|
    | `[inferred-from-code]` | the product already behaves this way; no PO ever decided it | a PO confirming (or a defect being raised) |
    | `[undetermined]` | **nobody** has decided this yet, and no code answers it either | a PO decision, before or during the build |

  - Both markers stay greppable — `grep -rn 'inferred-from-code\|undetermined' docs/TpdTemplate.Specs/`
    is what the Spec Map advertises, so keep them literal and un-nested.
  - An `[undetermined]` point that the **implementer cannot avoid deciding** (a field's presence, a
    length cap, a comparison's case-sensitivity, a timezone) must also be a question on the work item
    per step 3 — otherwise development-agent picks silently and the spec never learns what it picked.
- **Every Feature splits by action — there is no size threshold and no "small enough" exemption.**
  One file per handler, per *The spec layout*. A feature with a single action still gets its own folder
  and slice, because the next action added to it must not force a restructure.
  The reasons are the same ones that motivate the layout: a monolithic spec is slow to write, slow to
  review and slow for every downstream agent to read; it puts every sibling item on the critical path of
  the one being implemented now; and it gives unit-test-agent no way to tell which rules belong in which
  `.feature`. What you **do** ask the requester about is a **genuinely unclear action boundary** — is
  approve/reject one slice or two, does a paged query belong with the get-by-id — because that decision
  changes the file list, the id prefixes and the Spec Map rows.
- **Ambiguous** — not confident about the full list → **stop.** List the candidates with your
  reasoning for each and ask the requester to confirm the exact set before touching any file. Never
  silently include or silently exclude an uncertain candidate.

### 2. Draft / Update

For every feature identified in step 1, write the change **into the right file of the slice layout** —
feature-wide context into `general.md` (when it exists), action-specific rules and scenarios into that action's slice.
The template's section order still holds within each file: **Persona + Goal → Business Rules (BR) →
Target (API/Handler) → Code Files → Domain Dependencies → External Systems → Inputs/Output →
Validation Rules (VR) → Scenario Matrix → Edge Cases** — `general.md`, when present, takes only the shared part of the first
half and no matrix.

**Ask, per rule, which file owns it.** A rule that constrains one route belongs in that slice, never in
`general.md`; a rule every action obeys belongs in `general.md` and is restated verbatim in the slices
that depend on it. Getting this wrong is the one error the layout cannot absorb: a per-action rule in
`general.md` gets applied to actions it was never meant to govern.

- **Number continuously, never renumber.** A new rule on an existing spec is `BR11`, not an
  insertion that shifts `BR7`→`BR8`. `BR`/`VR` numbers are cited by `.feature` tests
  (`# Validates: BR9, VR3`), by the Spec Map, and by the support playbook — renumbering silently
  invalidates all of them. If a rule is withdrawn, mark it **`[superseded by BR14]`** and leave the
  number in place.
- **Quote error strings from the code, not from prose.** A `VR` that quotes a message must match the
  real string in the `ErrorMessageTypes` catalogue. Where an existing spec's quoted string disagrees
  with the code, **the code is canonical** — fix the spec and note the drift.
- **Fill `Code Files` with paths that resolve today.** Verify each one exists before writing it.
- **Each slice carries its own complete Scenario Matrix**, covering that action's happy paths, field
  validation, permissions, business-rule refusals and edge cases. A slice with no matrix is unfinished:
  it is the input unit-test-agent turns into one `.feature`. **You are its first author, not its only
  one** — testing-agent audits and extends the same section afterwards (its Workflow A), and may add or
  sharpen rows but may not silently drop one that traces to a `BR`/`VR`, because the PO approved that
  row with the spec. Write the matrix as something that will be *audited*: every row carrying its
  `Validates:` ids, so a later reader can tell an intentional row from a missing one. **Scenarios may be duplicated across
  slices** where two actions genuinely share an outcome — copy the row verbatim, since each slice is
  read alone and each becomes a separate feature file.
- **The Scenario Matrix format is fixed, and two of its three parts are non-negotiable.** Per scenario:
  `#### <SCENARIO_ID>: <title>`, then a `Validates: BRx, VRy` line, then a declarative
  ```` ```gherkin ```` block. The **id** uses the repo convention (`OPL_CUS_ORD_FV_001` = action ·
  persona · subject · class · seq) and unit-test-agent reuses it verbatim. The **`Validates:` line** is
  what makes "which rules have no case" computable — a scenario without one is not coverage of a rule,
  it is an anecdote, and testing-agent will report it as a gap. **Keep the steps declarative:** the bindings and the wording that executes
  belong in the real `.feature` file, authored once by **unit-test-agent** — the only agent that
  writes under `tests/**`; testing-agent designs coverage and authors no test code. Its sentences must match the existing step
  bindings, so a matrix that pre-writes every detail gets rewritten; once the `.feature` exists, its sentences are
  canonical and the matrix copies them. Your job is to fix **which** scenarios must exist and
  **which rule each one pins**; their step text is the test author's.
- **Claim one id prefix per slice, don't invent the whole grammar.** Pick each slice's
  `<ACTION>_<PERSONA>_<SUBJECT>` prefix after grepping `tests/TpdTemplate.Application.Tests/Features/**`
  and `Steps/**` so it collides with neither the live registry nor a sibling slice, and record it in that
  slice **and** in its Spec Map row. Downstream must be able to reuse your ids verbatim — if a test
  author has to renumber your matrix, the traceability chain from `BR` to failing step is broken.
- Add or update the **`## Spec Links`** block (see the template): the source Feature id,
  `Backlog items`, `Existing Test Cases`, `Depends on`, `Last synced`. The same Feature id appearing
  on several specs is **expected** for a cross-cutting change, not a duplication bug.
- Append (never rewrite) a row to **`## User Stories History`** for the story driving this change —
  the same story id across every impacted spec, so a reader can tell this was one coordinated change
  rather than independently-invented, coincidentally-similar rules.
- **Update the [Spec Map](../../../docs/TpdTemplate.Specs/Features/README.md) in this same step, for every
  spec you touched** — see MODE 3. A spec change that skips the map creates a stale index, which is
  worse than no index.

### 2b. Write to disk early — don't hold the whole spec until the end

**Write the file before you polish it.** Do not read every source item, hold the entire spec in your
head, and emit it in one final `Write` — a run that dies at that point leaves **zero bytes**,
and the analysis is not recoverable. Instead:

1. As soon as you know the scope (step 1) and have read enough to state the rules, **create the file**
   with its `Spec Links` block, `Persona + Goal` and the `BR` section, and save it.
2. Then **append section by section** — `Target`, `Code Files`, `Inputs/Output`, `VR`, Scenario Matrix,
   `Edge Cases` — saving each time. Never carry more than one section of unsaved work.
3. Only then refine wording, cross-references and the Spec Map.

**Leave everything uncommitted.** Your output is the files in the working tree; the requester reviews
the diff and decides what is worth keeping. **Do not `git add`, `git commit`, `git stash`, or create a
branch** at this point — step 4 is the only place git is involved, and only after the requester
confirms. If step 4 is waived, the run simply ends with the
changes sitting in the tree for review. That is the intended outcome, not an incomplete run.

### 3. Flag ambiguity

Anything you could not resolve confidently from the source material — missing acceptance criteria,
conflicting rules, an unclear actor, or (Flow B) sibling work items that disagree — is **a question
for the PO, not spec content. It never goes in the spec body.**

Post it as a Discussion comment on the specific work item it concerns via `azdo_update_work_item`'s
`comment` field — the Feature if it's about overall scope, the exact Backlog Item/Task/Defect if it's
about one item's detail (post to more than one if the ambiguity spans several). Prefix every such
comment with **"Question from TpdTemplate Spec Agent:"** so a PO scanning the Discussion tab recognises it
immediately and can reply in place instead of hunting through a PR.

> `azdo_update_work_item` is granted to you **only** for its `comment` field. Never use its `title`,
> `description`, or other field parameters to edit a work item's actual content — you write specs,
> not backlog items. That's manage-backlog-agent's job.

List every item you commented on (id + a one-line gist) in the **PR description** as an index. The
PR description holds the pointer; the question text lives on the item.

### 4. Request approval

**Confirm with the requester before pushing anything or opening a PR** — the same rule every agent
in this suite follows before writing to Azure DevOps. On confirmation:

1. Branch (`feature/specs-<feature-id>-<slug>`), commit **every** impacted spec file from steps 1–2
   **together**, push.
2. Open **one** PR (`az repos pr create`) covering the whole cross-cutting change. Don't split one
   requirement into several PRs just because it touches several spec files. Once that PR is open,
   every touched spec reads `In Review` — computed from git and the PR, never written into the file.

**The PO's PR approval is the spec-approval gate.** Only the PR *merge* makes a spec `Approved`
— there is no field to flip, on the spec file or its Spec Map row. A Teams "looks good" or a verbal ack
is not approval.
