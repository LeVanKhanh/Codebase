# Spec Refine Checklist (TpdTemplate)

The authoritative list for **manage-specs-agent's Refine mode** — an audit of specs that already
exist, run without ingesting a Feature. Also usable by hand in a spec review.

**Refine reports; it doesn't rewrite.** Produce findings first. Apply fixes only when asked, and then
through the normal gate (branch → one PR → PO approval).

**Never invent a rule to close a gap.** A gap is a finding, resolved by a PO decision or by reading
the real handler/validator — not by drafting a plausible rule and giving it a number.

## Severity

| Severity | Meaning |
|---|---|
| **Blocking** | A downstream agent would generate something *wrong* from this — bad code, a bad test, a wrong answer to a requester |
| **Degrading** | Correct but unusable: placeholders left in, a truncated section, a dangling link |
| **Cosmetic** | Neither — stray text, formatting, ordering |

Rank findings by **downstream damage, not by count**. One stale error string that support quotes to a
requester outranks ten missing `Edge Cases` sections.

---

## 1 · Structural completeness

- [ ] Every template section present: Persona + Goal · Business Rules · Target · Code Files · Domain
      Dependencies · External Systems · Inputs/Output · Validation Rules · Scenario Matrix · Edge Cases.
- [ ] No `[bracketed placeholder]` left from the template.
- [ ] **Scenario Matrix actually has scenarios** — not just its first heading. A slice without any must say
      so in the matrix ("None authored: coverage gap").
- [ ] No stray non-spec content (pasted code, chat fragments).

## 2 · BR ↔ VR coverage

- [ ] Every **BR** that constrains an action has a **VR** enforcing it — or an explicit note saying
      it's enforced elsewhere (another spec, the DB, a source system).
- [ ] Every **VR** traces to a stated **BR**. A validation with no business rule behind it is either
      an undocumented rule or dead code — both are findings.
- [ ] `BR`/`VR` numbering is **continuous and never reused**. A withdrawn rule keeps its number and is
      marked `[superseded by BRxx]`.
- [ ] Conditional rules state their condition's source (role, order status, effective date, currency,
      setting) — not just "if configured."

## 3 · Test coverage

- [ ] Every `BR`/`VR` is named by at least one `Validates:` line in the Scenario Matrix, or listed under
      `### Rules without a scenario` with the reason.
- [ ] Every scenario id in the matrix exists as a tag in the slice's `.feature` under
      `tests/TpdTemplate.Application.Tests/Features/**`, and every tag there exists in a matrix.
- [ ] Scenario ids follow the stable convention (`OPL_CUS_ORD_FV_001` = action · persona · subject ·
      class · seq).
- [ ] Scenarios call the **real** handler/validator through the mediator, not a reimplementation.
- [ ] Specs with **no** acceptance test at all are listed.
- [ ] Rules that live on the endpoint (policies, status codes) have a test in
      `tests/TpdTemplate.Api.Tests`: a scenario cannot reach them.

## 4 · Code drift  — *highest-value category*

- [ ] Every `Code Files` path resolves in the repo today.
- [ ] Every **quoted error string** matches the real message in
      `src/TpdTemplate.Application/Features/**/Common/*Errors.cs`, `Common/Errors/CommonErrors.cs` or, for an
      invariant, the `DomainException` in `src/TpdTemplate.Domain`. A message may be right while the
      **error code** cited beside it is wrong: check both.
- [ ] Error types that exist in a catalogue but are **never thrown** — quoting one to a requester is a
      wrong answer that looks authoritative.
- [ ] The `Target` API route + handler name match the real endpoint and class.
- [ ] Enum ids cited in prose match `src/TpdTemplate.Domain/Enums`.
- [ ] Numeric limits cited in a rule match the constant/config the code actually reads (e.g. at most
      10000 units per line, 366 days per export).

**When a spec and the code disagree, the code is canonical.** Fix the spec, keep citing the `BR`/`VR`
as the rule, and record the drift as a finding.

## 5 · Cross-spec contradiction

*These are never single-spec bugs — always report them as a pair.*

- [ ] Two specs stating incompatible rules over the same shared object (a product's
      stock, its dated prices, an order's status, permission scope).
- [ ] The same behaviour numbered differently in two specs with no cross-reference.
- [ ] A shared dependency changed in one spec but not in the others that read it — walk the Spec Map's
      **dependency graph** to find them; that's what the edges are for.
- [ ] Cross-cutting rules whose wording drifted apart until they read as two different rules.

## 6 · Dangling references

- [ ] Every link to another spec resolves (`python eng/verify-agents.py` checks this).
- [ ] Every referenced `BR`/`VR` number exists in the spec it points at.
- [ ] Every `.feature` path in the Spec Map resolves.

## 7 · Diagnostic coverage

- [ ] Every refusal that **quotes a number** (422) carries a `ValidationDiagnostic` whose code is in
      `src/TpdTemplate.Application/Common/Exceptions/ValidationDiagnosticCatalog.cs`.
- [ ] Diagnostics emitted by the code but tied to no `VR` are listed — that's an undocumented
      rejection path, exactly what leaves support guessing.
- [ ] Every error code the code can return has its row in
      [`ticket-analysis-playbook.md`](../Support/ticket-analysis-playbook.md) §5.

## 8 · Metadata freshness

- [ ] Every spec has a `## Spec Links` block.
- [ ] No `Status:` line in `Spec Links` — approval is computed from git
      ([approval state](../Features/README.md#approval-state--read-from-git-not-from-the-file)); delete any that reappears.
- [ ] `Last synced` isn't stale relative to the spec's last real content change.
- [ ] `Depends on` is populated and matches the graph's edges — a spec with no edges is claiming
      nothing depends on it.
- [ ] `User Stories History` is append-only: no past row rewritten to reflect a later change.

## 9 · Unanswered questions

- [ ] Open `"Question from TpdTemplate Spec Agent:"` Discussion comments with **no reply** — list them with
      their work item id and age, so someone can chase the PO.
- [ ] Comments **with** a reply that was never folded back into the spec. *This is the more damaging
      case:* the answer exists and the spec still says the unresolved thing.
- [ ] Rules marked `[inferred-from-code]` that a PO has never confirmed.

## 10 · Missing specs

- [ ] Everything in the Spec Map's **Not covered** list, **ranked by ticket exposure** — a feature
      support gets tickets about every week outranks one nobody has ever filed against.
- [ ] Any feature that has shipped since the Spec Map was last updated and isn't in either list.

---

## 11 · Slice layout

The vertical-slice layout is what makes a spec map 1:1 onto a handler and onto the one `.feature` that
pins it. A layout defect breaks that chain for every downstream agent at once, so treat it as **Blocking**
unless the Spec Map records it as a deliberate exception.

- [ ] The feature is a **folder**, not a single `*-specs.md`.
- [ ] `general.md` exists once several slices share rules or context, and carries the shared half only: personas, goal, cross-cutting `BR`, domain
      dependencies, external systems, the `[undetermined]` table, deferred scope, and the **slice index**.
- [ ] **`general.md` carries no Scenario Matrix and no per-action `VR`.**
- [ ] **No per-action rule sits in `general.md`.** A rule that constrains one route must live in that
      route's slice — in `general.md` it silently governs actions it was never written for.
- [ ] Every handler under `src/TpdTemplate.Application/Features/<Feature>/` has **exactly one** slice, and
      no slice covers two writes (closely related reads may share one). List any handler with no slice, and any slice with no handler (a
      slice for a route that was never built, or was removed).
- [ ] Each slice is **self-contained**: its own `Spec Links` (with a link up to `general.md` when there is one), `Target`,
      `Code Files`, `Inputs`/`Output`, `VR`, **Scenario Matrix** and `Edge Cases`.
- [ ] Each slice **claims and records its own scenario-id prefix**, and no two slices share one.
- [ ] Citation prefixes (`GEN:`, `PLACE:`, `STATUS:`, …) are declared in the slice and its Spec Map row, and
      used in every `BR`/`VR` citation from another file — a bare `VR3` is ambiguous once several files each define one.

## 12 · Duplication integrity  — *the cost of the slice layout*

Duplicating a shared rule across slices is **intended**: it is what lets one action's rule change without
touching another's scenarios. The price is that the copies can silently diverge, and a diverged copy reads
as agreement while behaving as a contradiction. This category is how that price gets paid.

- [ ] For every rule stated in more than one slice, the copies are **verbatim identical** in wording and
      in every value (length caps, thresholds, day boundaries, quoted error strings).
- [ ] Where copies disagree, report **every** copy with its file and line, and say **which one the code
      agrees with** — that one is canonical, per the code-is-canonical rule.
- [ ] A duplicated rule that has legitimately diverged *by decision* (the update path really does allow
      what the add path refuses) says so explicitly in both slices, rather than leaving a reader to guess
      whether it is drift.
- [ ] Duplicated Scenario Matrix rows keep their **own** slice's id prefix — a copied row must not carry
      the sibling slice's ids.

---

## Report format

```
1. Scope           : which specs/areas audited, and how many
2. Findings        : one row per finding — id · category · spec · severity · evidence · fix
3. Cross-spec      : contradictions between specs (report as pairs)
4. Coverage        : BR/VR with no test; features with no spec
5. Recommendation  : ordered — fix now / needs a PO decision / accept and record
```

Each finding cites its evidence — a file and line, a quoted string, a work item id — never a summary
judgement on its own. A finding nobody can verify from the report isn't actionable.
