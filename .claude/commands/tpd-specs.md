---
description: Serve the TpdTemplate specs to whoever needs them (`provide`), turn an Azure DevOps Feature or Backlog Item into spec .md updates, or refine/audit the existing specs — via the manage-specs-agent
argument-hint: ["provide" <subject> | Feature id | Backlog Item id | "refine" [spec or area] ] [optional extra context]
---

Use the **manage-specs-agent** subagent to handle the following TpdTemplate spec request.

Request: $ARGUMENTS

Guidance:
- **The id I give you sets the scope — resolve its `work_item_type` first (SKILL.md STEP 0) and stay
  inside it.** Tell me the resolved scope before writing anything.
  - A **Feature id** → **full-feature Ingest**: created/updated specs under
    `docs/TpdTemplate.Specs/Features/**`, laid out in **vertical slices** — one folder per feature,
    **one self-contained file per action** (`order-place-specs.md` for `OrderPlace`, and so on) plus
    `general.md` when several slices share context, each slice with its own `BR`/`VR`, Scenario Matrix and
    id prefix. No size threshold, no monolithic spec. A per-action rule must never land in
    `general.md`; a shared rule duplicated across slices is intended — verbatim, so it greps.
  - A **Backlog Item id** (User Story, Bug, Defect, Task) → **scoped Ingest**: implement **only that
    item**, updating **only the spec files it actually changes**.
    - Find its parent Feature from its `relations`, then check whether that feature's spec exists.
    - **Spec exists** → update just the relevant slice(s). **Do not re-run the full ingest**, do not
      re-read the Feature's raw materials, and do not list the parent Feature's other children.
    - **No spec yet** → say so and build the full feature spec from the **parent Feature id** first,
      then fold this item into it. If you cannot determine that Feature id, stop and ask me for it.
    - `general.md` only if the change is genuinely cross-cutting for every action.
  - **"provide" <subject>** — or any request phrased as *what governs X*, *which BR/VR apply to X*,
    *give me the spec for X* → **Provide**: the agent is the suite's **spec provider**, and this is the
    mode the other agents live on. It routes the subject to the governing slice(s), establishes the approval state
    from git, walks the dependency graph for the ripple set, and returns **one Spec Bundle** —
    coverage verdict, governing specs, `BR`/`VR` **quoted verbatim** with their prefixes, Target,
    Scenario Matrix, gaps, and what it deliberately excluded.
    - **It is read-only.** Nothing is written, no PR, no status flip, no work-item comment. A work-item
      id here is a *subject to route on*, never an ingest trigger.
    - **`Coverage: NONE` is a valid answer** — I would rather hear that no spec governs it than read a
      rule the agent inferred to fill the gap.
    - Say `depth: routing` if I only want paths, slices, approval state and rule ids.
  - **"refine"** / "audit the specs" / a spec or area name with no work-item id → **Refine**: audit
    what already exists and report findings. Read-only unless I ask for the fixes.
  - "update the spec map" → **Map**: refresh
    `docs/TpdTemplate.Specs/Features/README.md` (index rows **and** the dependency graph).
  - If the request is genuinely ambiguous between Ingest and Refine, ask me before touching files —
    they write to different places. Provide touches none, so when in doubt between *reading* and
    *writing* the specs, Provide is the safe read.
- **Ingest — let the agent choose its own flow**, per its SKILL.md. It checks the Feature for
  `AttachedFile` relations itself:
  - **From Raw** — the Feature has real attached documents/images/notes/emails.
  - **From Backlog Items** — the common case: little or no attachments, so it reconstructs the
    requirement from the Feature's child Backlog Items, Tasks and linked Defects. If it uses this
    flow it must state plainly that the spec was *"reconstructed from delivered work items, not an
    original requirement doc."*
  - Under **both** flows it must fetch any **wiki page** linked in the description
    (`azdo_get_wiki_page`) and check the **Discussion thread** (`azdo_get_work_item_comments`) — a PO
    reply there routinely supersedes the Description field, and any earlier
    *"Question from TpdTemplate Spec Agent:"* comment may already be answered.
- **Scope, not first-match:** one Feature can impact **more than one** spec. It must start from the
  Spec Map's dependency graph, enumerate every impacted spec with a one-line reason, and **ask me** if
  the set is genuinely unclear rather than guessing. Never silently include or exclude a candidate.
- **Never renumber `BR`/`VR`** — append (`BR11`), or mark `[superseded by BRxx]`. Those numbers are
  cited by the `.feature` tests (`# Validates:`), the Spec Map, and the support playbook.
- **The code wins over a stale spec.** Error strings must match
  the `ErrorMessageTypes` catalogue; `Code Files` paths must resolve today.
  Report any drift it fixes.
- If the feature is in the Spec Map's **Not covered** list, it's writing the *first* spec for shipping
  behaviour: ground it in the real handler/validator + `ValidationDiagnosticCatalog`, and mark every
  code-inferred rule `[inferred-from-code]` so I know what to confirm.
- **Ambiguity goes on the work item, not in the spec** — posted as a Discussion comment prefixed
  *"Question from TpdTemplate Spec Agent:"*, and indexed in the PR description.
- **Confirm with me before pushing a branch or opening the Azure DevOps PR** — same rule every other
  agent in this suite follows. The PR merge is the approval gate; a Teams "looks good" is not.
- Every touched spec gets its `## Spec Links` block (source Feature id, backlog items,
  existing test cases, depends-on, last synced) **and** its Spec Map row + graph edges updated in the
  same commit.
- End with a summary: which mode ran, which spec file(s) were created/updated — **naming the slice each
  one is** (or the findings, for refine) — which flow was used, any shared rule it duplicated across
  slices and which slices now state it, any open questions left for the PO, and the PR link once opened.
