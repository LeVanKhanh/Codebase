# Spec audit checklist

For the **Audit** mode of `manage-specs-agent`, or a review by hand. The audit reports; fixes come only when asked, and go through approval like any change.
A gap is a finding for the PO, never a reason to invent a rule.

| Severity | Meaning |
|---|---|
| **Blocking** | someone would build, test or answer something *wrong* from this |
| **Degrading** | correct, but hard to use: placeholders, a cut-off section, a dead link |
| **Cosmetic** | neither |

Rank by damage, not by count: one stale error text that support quotes outranks ten missing *Edge Cases*.

## 1 · Drift from the code (most valuable)

- [ ] Every path in *Code Files*, the route and the handler name exist.
- [ ] Every quoted error text **and its code** match `src/TpdTemplate.Application/Features/**/Common/*Errors.cs`, `Common/Errors/CommonErrors.cs`, or the
      `DomainException` in `src/TpdTemplate.Domain`. List error types that are never thrown.
- [ ] Enum values and numeric limits match the code (10000 units per line, 366 days per export).
- [ ] Every 422 that quotes a number has its entry in `ValidationDiagnosticCatalog.cs`. List diagnostics that no `VR` mentions.
- [ ] Every error code has its row in the [playbook](../Support/ticket-analysis-playbook.md) §5.

Audit the text on `main`, against the code on `main`. The code shows what happens today. Report the difference; the PO decides which one is right.

## 2 · Rules

- [ ] Every `BR` that limits an action has a `VR`, or a note on where it is enforced. Every `VR` traces to a `BR`.
- [ ] Numbers are continuous and never reused; a withdrawn rule is marked `[superseded by …]`.
- [ ] A conditional rule says where its condition comes from (role, status, date, currency, setting).
- [ ] Rules still marked `[inferred-from-code]` or `[undetermined]` are listed for the PO.

## 3 · Scenarios

- [ ] Every `BR` and `VR` is on a `Validates:` line, or under *Rules without a scenario* with the reason.
- [ ] Ids in the matrix and tags in the `.feature` are the same set, and follow the id grammar.
- [ ] Scenarios call the real handler through the mediator. Rules on the endpoint (policy, status) have a test in `tests/TpdTemplate.Api.Tests`.
- [ ] A spec without any scenario says so.

## 4 · Between specs (report as pairs)

- [ ] No two specs contradict each other on a shared object: stock, dated prices, order status, who may see what. Walk the Spec Map's dependency graph.
- [ ] A rule repeated in several slices is identical, word and value. Where copies differ, name every copy with file and line, and which one the code follows. A
      difference that was decided says so in both files.
- [ ] A repeated scenario carries its own slice's id prefix.
- [ ] Every link resolves, and every cited rule exists in the file it points to.

## 5 · Layout (blocking, unless the Spec Map records the exception)

- [ ] The [layout](spec-layout.md) is followed: one file per write, each stands alone, own prefixes, citations with a prefix, nothing in `general.md` that belongs to
      one action.
- [ ] Every handler has exactly one slice, and every slice has a handler.
- [ ] All template sections that apply are there; no `[placeholder]`, no pasted leftovers.

## 6 · Upkeep

- [ ] *Spec Links* is there, *Depends on* matches the graph, and *Last synced* is not older than the last real change. No `Status:` line: approval is
      [read from git](../Features/README.md#approval-state--read-from-git-not-from-the-file).
- [ ] [`product.md`](../product.md) agrees with the rules it cites, and no rule contradicts what it calls always true.
- [ ] No past row of *User Stories History* was rewritten.
- [ ] Answers given in the `challenge.md` of a feature in progress reached the spec. Questions still open are listed with their age.
- [ ] Behaviour without a spec: the Spec Map's *Not covered* list, most asked-about first, plus anything shipped that is on neither list.

## Report

```
1 Scope          : specs audited
2 Findings       : id · category · spec · severity · evidence · fix
3 Between specs  : in pairs
4 Coverage       : rules without a test; features without a spec
5 Recommendation : fix now / PO decides / accept and record
```

Evidence is a file and line or a quoted text, never a judgement alone.
