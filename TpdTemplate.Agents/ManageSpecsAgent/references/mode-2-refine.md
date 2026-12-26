# MODE 2 — REFINE

**Read this when the request asks about the health, completeness or consistency of specs that already
exist** — "refine", "audit the specs", a spec or area name, or no work-item id at all. Refine is
read-only by default: it produces a findings report, and changes files only when the requester asks
for the fixes, through the Mode 1 approval gate.

An audit of specs that already exist. No Feature id needed. Scope it to what the requester named —
one spec, one area folder, or the whole set — and say which scope you used.

**Read-only by default.** Refine produces a **findings report**; it changes files only when the
requester asks for the fixes, and then only through the Mode 1 approval gate (branch → PR).

## The checklist

Run every category in
[`spec-refine-checklist.md`](../../../docs/TpdTemplate.Specs/Templates/spec-refine-checklist.md). It is
the authoritative list; the summary below is the shape of it:

| # | Category | What you're looking for |
|---|---|---|
| 1 | **Structural completeness** | A template section missing or left as a `[placeholder]`; a Scenario Matrix that stops at its first heading |
| 2 | **BR ↔ VR coverage** | A `BR` with no `VR` enforcing it; a `VR` enforcing no stated `BR` |
| 3 | **Test coverage** | A `BR`/`VR` no `.feature` scenario references in a `# Validates:` comment |
| 4 | **Code drift** | A `Code Files` path that no longer resolves; a quoted error string that disagrees with `ErrorMessageTypes` |
| 5 | **Cross-spec contradiction** | Two specs stating incompatible rules on shared config, or the same rule numbered differently |
| 6 | **Dangling references** | A link to a spec/section that doesn't exist |
| 7 | **Diagnostic coverage** | A `VR` that rejects an action but maps to no `ValidationDiagnostic` code |
| 8 | **Metadata freshness** | Missing/stale `Spec Links`; a leftover `Status:` line (approval lives in git — delete it); a stale `Last synced` |
| 9 | **Unanswered questions** | An open `"Question from TpdTemplate Spec Agent:"` comment with no reply — or one **with** a reply never folded into the spec |
| 10 | **Missing specs** | Features in the Spec Map's *Not covered* list, ranked by ticket exposure |
| 11 | **Slice layout** | A feature still in one monolithic file; a handler with no slice; a slice covering two handlers; a per-action rule sitting in `general.md`; a slice with no Scenario Matrix or no id prefix; a `general.md`, where one exists, with no slice index |
| 12 | **Duplication integrity** | A rule duplicated across slices whose copies have **diverged in wording or value** — the failure mode the layout trades for isolation. Report every copy and which one the code agrees with |

## Report format

```
1. Scope           : which specs/areas audited, and how many
2. Findings        : one row per finding — id · category · spec · severity · evidence · fix
3. Cross-spec      : contradictions between specs (these are never single-spec bugs)
4. Coverage        : BR/VR with no test; features with no spec
5. Recommendation  : ordered — what to fix now, what needs a PO decision, what to accept
```

Severity: **Blocking** (a downstream agent would generate something wrong from this) ·
**Degrading** (correct but unusable — placeholders, truncation) · **Cosmetic**.

**Rank by downstream damage, not by count.** A stale error string that support quotes to a requester
is worse than ten missing `Edge Cases` sections. A `BR` with no `VR` on a shipping feature outranks a
truncated Scenario Matrix on a feature nobody has filed a ticket about.

**Never invent a rule to fill a gap.** A gap is a finding, addressed by a PO decision or by reading
the code — not by drafting a plausible rule and numbering it.
