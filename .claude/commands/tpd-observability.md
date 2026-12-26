---
description: Catch and diagnose TpdTemplate issues in Azure — sweep Application Insights for failures, triage a symptom or ticket, watch a release window, or audit telemetry blind spots — via the observability-agent
argument-hint: '["what is broken in prod" | user/operation/error + when | "release watch <deploy time>" | "why is <log> not showing up"]'
---

Use the **observability-agent** subagent to handle the following TpdTemplate observability request.

Request: $ARGUMENTS

First decide **which of the agent's four workflows applies** — its
`TpdTemplate.Agents/ObservabilityAgent/SKILL.md` documents all four — and say which one you picked
before querying:

- **A · Health sweep** — the default when no specific symptom is named.
- **B · Symptom / ticket triage** — a user, an operation, a timestamp, or an error message.
- **C · Release watch** — after a deploy, "did the release break anything?".
- **D · Blind-spot audit** — "why isn't my log showing up?", "what can prod actually tell us?".

### Always
- **Read `docs/TpdTemplate.Architecture/ArchitectureDesign/observability-design.md` before the first
  query** — it is the contract for what is emitted, filtered and sampled.
- **Filter `cloud_RoleName` in every query**, and state the environment and the time window on every
  finding. Default DEV. If that environment's resource is not in the agent's table, ask me.
- **Treat every Azure resource as read-only, in every environment.** Describe what should change and let
  me do it. Never enter credentials; at a sign-in wall, ask me.
- **A 422 is a refusal, not a fault.** Keep it out of failure rates.
- **Never report missing telemetry as proof that nothing happened.** Write "not visible" and name the reason:
  level, filter, sampling or ingestion delay.
- **Count before concluding, and root-cause to a line.** A rate over a window with a baseline, the number
  of users affected, then stack → file → method → mechanism.
- **Cite the spec for what *should* happen** — ask **manage-specs-agent** in **Provide** mode. If no spec
  covers it, say so and recommend `/tpd-specs`; never invent a rule to explain telemetry.
- **Never put a token, connection string, or unnecessary personal data in the report.**
- **Confirm with me before filing anything in Azure DevOps.** One defect per item, never bundled.

### Always end with
the environment and window, each finding with its rate · blast radius · first seen · root cause
(file · method · mechanism), an explicit "what telemetry could not show" list, anything needing my
confirmation, the handoffs you recommend, and any query you added to `Queries/`.
