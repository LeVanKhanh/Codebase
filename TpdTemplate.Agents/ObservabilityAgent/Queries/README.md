# KQL library — ObservabilityAgent

Committed, reusable Application Insights queries for TpdTemplate. **Check here before writing a query
from scratch**, and add any query you had to invent.

| File | Answers |
|---|---|
| [`health-sweep.kql`](health-sweep.kql) | "what's broken in `<env>`?" — Workflow A, in run order |
| [`user-triage.kql`](user-triage.kql) | "what did this person or order hit, and what failed?" — Workflow B |
| [`release-compare.kql`](release-compare.kql) | "did the deploy make anything worse?" — Workflow C |
| [`blind-spots.kql`](blind-spots.kql) | "why isn't my log showing up?" — Workflow D |

The queries are written against the standard Application Insights schema and ship **untested against a
live resource**. The first time you run one, fix what does not hold and commit the correction.

## Non-negotiable conventions

1. **Every query filters `cloud_RoleName`.** Replace `<role-name>` with the value from the environment
   table in [`SKILL.md`](../SKILL.md).
2. **Bound the time window explicitly** — `ago(1h)` / `ago(24h)` / `between (datetime() .. datetime())`.
3. **Count with `sum(itemCount)`**, not `count()`, so sampling does not shrink the numbers.
4. **Keep 422 out of failure rates.** It is a business refusal, not a fault.
5. **`summarize` first, drill second.** Never open with a row dump.
6. **Record blind spots with the query**, so an empty result is not mistaken for a clean one.

Each file holds several queries separated by comments: run **one at a time**, together with any `let`
lines at the top of the file. The `az rest` call is in [`SKILL.md`](../SKILL.md).
