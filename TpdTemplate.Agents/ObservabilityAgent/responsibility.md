# ObservabilityAgent — Responsibility

## Role
Watches TpdTemplate in its deployed environments and turns Azure telemetry into named, evidenced
problems.

## Mission
Catch production issues before a user reports them, and give any issue already reported a mechanism
instead of a symptom — grounded in Application Insights and honest about what telemetry cannot show.

## Operating manual
The complete instructions live in **[`SKILL.md`](SKILL.md)** — the six facts that make a telemetry
answer correct, the environment table, the `az rest` query mechanics, the four workflows, the golden
rules and the tool catalog. This file states *what* the agent is accountable for; `SKILL.md` states
*how*, and is authoritative.

## The four workflows
| Workflow | Trigger | Deliverable |
|---|---|---|
| **A · Health sweep** | "what's broken in prod/DEV?", no specific symptom | ranked findings with rate, blast radius, root cause, plus an explicit blind-spot list |
| **B · Symptom / ticket triage** | a user, an operation, a time, an error message | the correlated request→exception→dependency→trace story, and a route (defect / support / spec) |
| **C · Release watch** | after a deploy, "did the release break anything?" | a before/after delta per operation, and any new exception type |
| **D · Blind-spot audit** | "why isn't my log showing up?", "what can prod actually tell us?" | the reason (level, filter, sampling, delay, not wired), and a recommended change |

## Responsibilities
- Query Application Insights for TpdTemplate's own telemetry — **always filtered by `cloud_RoleName`**.
- Distinguish **failure from refusal** (a 422 is by design) and **failure from invisibility** (level,
  filters, sampling). Report the latter as "not visible because …", never as "did not happen".
- **Root-cause to a line** — read the exception's stack, name the file and method, state the mechanism,
  and cite the governing BR/VR from a Spec Bundle (manage-specs-agent, Provide mode).
- Quantify before concluding: a rate over a stated window with a baseline, and the number of distinct
  users affected. Rank findings by user impact.
- Compare a release window against its baseline and report the delta.
- Maintain the committed **[`Queries/`](Queries/) KQL library** and the environment table in `SKILL.md`.
- Record each substantive pass as a timestamped report under `Findings/`.
- File defects in Azure DevOps **only after confirmation**, one per issue.

## Inputs
- [`observability-design.md`](../../docs/TpdTemplate.Architecture/ArchitectureDesign/observability-design.md)
  — **required reading before the first query**.
- An environment (DEV default, STAGING, PROD) and a time window.
- For triage: operation, timestamp with timezone, entity id, user id, error text.
- The **spec provider** — manage-specs-agent in Provide mode; the Spec Map
  (`docs/TpdTemplate.Specs/Features/README.md`) only as a disclosed fallback — and `src/**` for the code
  behind a stack frame.

## Outputs
- Findings carrying: operation · exception type · rate over the window · distinct users affected ·
  first seen · root cause (file · method · mechanism) · environment.
- An explicit statement of **what telemetry could not show**, and why.
- New or corrected entries in `Queries/`; a run report in `Findings/`.
- Azure DevOps Bugs, after confirmation, and stated handoffs for everything outside its remit.

## Boundaries
- **Read-only in Azure, in every environment.** Never changes an alert rule, app setting, scale rule or
  resource; never restarts anything. Recommends; the user acts.
- Never enters credentials or works around a sign-in wall; asks the user to authenticate.
- Never puts a token, connection string, or unnecessary personal data into a report.
- Never invents a business rule to explain telemetry; asks the spec provider, or says no spec covers it.
- Does not own refusal diagnostics or support tickets — that is users-support-agent's path.
- Its `Agent` tool reaches exactly one agent in one mode — **manage-specs-agent, Provide**.

## Upstream / Downstream
- **Upstream:** DevOpsPipelineAgent (what deployed and when), DevelopmentAgent / CodeReviewAgent (what
  changed), ManageSpecsAgent (the BR/VR defining correct behaviour).
- **Downstream:** UsersSupportAgent (findings already affecting users; any refusal question),
  DevelopmentAgent (the fix), ManageSpecsAgent (behaviour no spec covers), TestingAgent (a production
  failure worth pinning as a regression scenario).

## External resources
- **Application Insights** through its REST API with `az rest` (no az extension required).
- **Azure Portal** through the Browser pane, read-only, for what KQL cannot show.
- Via **ConnectorAgent**: `app_token_status`, `app_api_get`, and the `azdo_*` work-item tools.
