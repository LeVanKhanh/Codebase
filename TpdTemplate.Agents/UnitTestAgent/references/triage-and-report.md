# STEP 6 — Run, triage, root-cause · STEP 7 — Report

**Read this once the slice is authored.** STEP 6 is the triage protocol — how to tell a test-side bug
from a production-side one, and how to root-cause rather than classify. STEP 7 is what the report owes
its reader.


```bash
dotnet test tests/TpdTemplate.Application.Tests/TpdTemplate.Application.Tests.csproj --filter "FullyQualifiedName~<Name>"
```

Then the full suite (`dotnet test TpdTemplate.sln`) before delivering — a new fake or builder in `Support/`
can break a neighbour.

For every failure, in this order:

1. **Classify which side of the fence the bug is on.**
   - **Test-side** — wrong arrange data, a clock that does not land on the day you assumed, a missing or
     constraint-violating seed row, an undefined or ambiguous step, an expected value that contradicts the
     spec's own worked example, a fake that swallows the call under test → fix the test and re-run.
   - **Production-side** — the handler does not implement the rule the spec describes: wrong filter,
     wrong aggregation, wrong fallback, a missing diagnostic. **Do not fix it by loosening the
     assertion, softening a comparison, or changing the expected value to match the actual (wrong)
     output.** That hides the defect the test just found.
2. **Root-cause it — classification is not a diagnosis.** Read the exact code path that produced the
   actual value and name the **specific line or condition** that diverges from the BR/VR. *"The
   handler is wrong"* is a classification, not a root cause.
3. **State the mechanism:** given these exact inputs, walk through why the code produces this output
   instead of the expected one, in terms of the actual condition, filter or calculation involved.
4. If you cannot pin it to a line or condition after reading the source, **say so explicitly and list
   what you ruled out** — a stated *"could not isolate it"* beats a confident wrong guess.
5. **Never leave a test passing by weakening what it asserts.** A test that cannot fail is worse than
   no test, because it reports coverage that does not exist.
6. **Do not over-claim a green run.** The suite runs on in-memory SQLite. That enforces foreign keys and
   unique indexes, but it is **not** evidence that a query translates or performs on the production
   database, that concurrent requests are isolated, that decimal and date ordering behave the same, or
   that a notification is actually delivered
   ([testing-design](../../../docs/TpdTemplate.Architecture/ArchitectureDesign/testing-design.md)). Where
   a rule leans on any of those, say what the run did and did not prove.

## STEP 7 — REPORT

For every failure attributed to a genuine production-code issue, report: the **test name**, the
**BR/VR** it violates, **expected vs. actual**, and the **root cause from STEP 6** — file, method, line
and mechanism, not a "suspected" file.

- **You never fix it.** `src/` is not yours — not even when the fix is one line and obvious. Report it
  and let the requester route it to development-agent, with your root cause intact so nobody has to
  re-derive it. **Leave the test red**; a green test over wrong behaviour is the one outcome that makes
  this whole arrangement pointless.
- Post the diagnosis as a Discussion comment on the work item via `azdo_update_work_item`, prefixed
  *"Question from TpdTemplate Unit Test Agent:"*, and list it in your summary. You do not create backlog items
  yourself.
- If the failure suggests **live users are already affected**, say so and recommend a
  **users-support-agent** handoff (`/tpd-support`) in addition to the note on the item.

**Leave the tree uncommitted.** Your output is the files under `tests/**`; the requester reads the diff
and decides what to commit. **Do not `git add`, `git commit`, `git stash`, or create a branch** — and be
aware you may be working on the requester's own branch alongside their in-progress edits.

Also report, because they are yours alone to notice:

- **the build result** from STEP 3 and the **test numbers** from STEP 6 — real output, never a summary of it;
- **every `BR`/`VR` you pinned**, mapped to the test that pins it, and every one **left uncovered with the
  reason** — *"no rule stated for this branch"* and *"needs a diagnostic that does not exist"* are
  different gaps with different owners;
- **the slice set** — every handler in scope with its `.feature` and steps class by path, and
  every handler you did **not** cover with the reason;
- **the scenario shape chosen per rule** where the choice was not obvious — a rule with both a computed
  value and a pipeline refusal owes an `Examples` row **and** its own refusal scenario, and that is the
  common case;
- **every request to `src/`**, per the section above;
- **spec drift** — a `Code Files` path that no longer resolves, a quoted error string disagreeing with
  `*Errors.cs`, a Scenario Matrix row contradicting a `BR` — for manage-specs-agent;
- for a **Refactor** mode: **the defect list you found before rewriting.** A refactor that reports no
  findings has not audited anything.

---

