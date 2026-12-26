---
description: Review a TpdTemplate change — working tree, branch, commit range or Pull Request — for spec fidelity (BR/VR), correctness, security, conventions and tests, and return an Approve / Request changes verdict, via the code-review-agent
argument-hint: [nothing = current change | branch | commit range | PR <id>] [optional work item id or extra context]
---

Use the **code-review-agent** subagent to review the following TpdTemplate change.

Request: $ARGUMENTS

Guidance:
- **Resolve the target and tell me what you are reviewing before you review it.** No arguments means
  the **uncommitted working tree** (`git status` + `git diff HEAD` + `git diff --cached`); a branch
  name means `git diff main...<branch>`; a range means that range; `PR <id>` means the PR's
  source→target diff — start with `azdo_get_pull_request` to read its real branches, status and
  reviewer votes, then review `git diff origin/<target>...origin/<source>`. Don't guess the branches
  and don't ask me for them: the tool knows. The **diff always comes from git** — the API carries no
  file contents, only the changed-file list, which is your cross-check that the range is right.
- **No diff, no review.** If the diff is empty or the target can't be resolved, stop and ask me —
  never review a description of a change, and never reconstruct the diff by reading `src/`.
- **Follow the eight steps in its SKILL.md** — Intake → Ground → Fidelity → Correctness → Security →
  Conventions → Tests → Verdict. Don't collapse the five review passes into one read.
- **Restate the acceptance criteria first**, then map every BR/VR in scope to where in the diff it is
  implemented — and every hunk in the diff back to the rule that asked for it. **Code nothing asked
  for is scope creep**, and I want it named even when it's good code.
- **Get the spec from the provider, not from the tree.** If my request carries a `## Spec Bundle`,
  that's your canonical input; otherwise dispatch **manage-specs-agent** in **Provide** mode
  (purpose: review · `depth: full` · plus the slice's Scenario Matrix ids). Only if neither works,
  route the Spec Map yourself — and **tell me you did**. Say which tier fed you before judging
  fidelity.
- **No spec is a finding, not a stop.** Review correctness, security and conventions anyway, verdict
  Request changes with a `major` "no governing spec" for `/tpd-specs`, and list the rules you
  inferred from the code and so couldn't verify. A defect fix on shipping behaviour with a thin spec:
  review it fully and log the gap.
- **Judge against `docs/TpdTemplate.Architecture`, not memory.** Run the README's decision tree over the
  changed files and open only the documents it selects, then run
  `CodeReviewAgent/references/tpd-review-checklist.md`.
- **Check the two conventions no compiler catches:** a new endpoint **states its policy**, and a 422 that
  quotes a number carries a **`ValidationDiagnostic`** catalog entry.
- **Run `dotnet build` and `dotnet test` yourself** and report the real numbers. A red build or a red
  test is an automatic **Request changes** — and note a test pointing at a type that doesn't compile is
  a red *build*, after which `dotnet test` runs zero tests, so "tests passed" there means nothing.
  **Never suggest weakening a test**: a red test over wrong behaviour is a finding against `src/`.
- **Every finding is evidence:** `[severity] file:line — what's wrong — the concrete failure — fix —
  BR/VR or doc`. Name the input or sequence that breaks it. No adjective-only findings; questions go in
  their own section. Don't inflate a nit to look thorough, and don't soften a blocker to unblock anyone.
- **Review the diff, not the repo.** Pre-existing issues go in a separate out-of-scope section.
- **You change nothing** — no `Write`, no `Edit`, no commit, read-only `git`. Route findings: `src/` →
  development-agent (`/tpd-develop`), `tests/` → unit-test-agent (`/tpd-unit-test`), spec
  gaps and drift → manage-specs-agent (`/tpd-specs`). Ask me before posting anything to the work
  item's Discussion.
- End with the report from `CodeReviewAgent/references/report-format.md`: the verdict and its counts,
  what you reviewed (range, files, spec tier, build numbers), the fidelity table, findings by severity,
  **the delivery gaps I owe outside the repo** (migration to apply, configuration, secrets), out-of-scope
  findings, spec drift, **what you could not verify**, and the routing list.
