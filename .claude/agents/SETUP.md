# Running the TpdTemplate SDD agents

This wires the agent specs into runnable **Claude Code subagents** backed by a single, self-contained MCP
server — **`connector`** — that lives in this repo
(`TpdTemplate.Agents/ConnectorAgent/connector_server.py`).

## What is here

For what each agent does, read [`TpdTemplate.Agents/README.md`](../../TpdTemplate.Agents/README.md): the
catalog, the Runtime status table (registration · manual · command · orchestrated phase), the phase map and
the scope boundaries. This file covers only what you need to *run* them, and must not restate the catalog.

- **`.mcp.json`** (repo root) — one server, **`connector`**: Azure DevOps, the deployed TpdTemplate API
  (GET only) and Teams. Holds **no secrets**.
- **`TpdTemplate.Agents/ConnectorAgent/`** — the server, its `requirements.txt`, an isolated `./.venv` and
  `./.env`. The only runnable code in the suite.
- **`.claude/agents/*.md`** — the subagent registrations: frontmatter and `connector` tool grants **only**,
  each delegating to its `SKILL.md`. The orchestrator is deliberately absent: a subagent cannot spawn a
  subagent, so `/tpd-orchestrate` runs in the **main session**, where it can dispatch the specialists.
- **`.claude/commands/*.md`** — one slash command per agent, orchestrator included.
- **`TpdTemplate.Agents/*/SKILL.md`** (+ `references/`) — the operating manuals, the **single source of every
  agent's instructions**.
- **Grounding the agents open per request** — `docs/TpdTemplate.Architecture/**` (code map, decision tree,
  technical designs), `docs/TpdTemplate.Specs/Features/README.md` (the **Spec Map**),
  `docs/TpdTemplate.Specs/Support/` and `docs/TpdTemplate.Specs/Templates/`.
- **`eng/verify-agents.py`** — read-only drift checks over all of the above. `.azuredevops/agents-verify.yaml`
  runs it in CI once its pipeline definition has been created (its header says how).

## 1. Configure and authenticate

Install the connector and create its `.env` as described in
[`ConnectorAgent/SETUP.md`](../../TpdTemplate.Agents/ConnectorAgent/SETUP.md), then:

- **Azure DevOps** — set `AZDO_ORG`, `AZDO_PROJECT` and `AZDO_REPO` (no defaults), and run `az login`
  (or `az login --use-device-code`).
- **The deployed TpdTemplate API** (optional; for live checks) — set `APP_BASE_URL` to the environment to read
  from, and supply `APP_API_TOKEN`, a bearer token, through the environment.

Never commit a token, and never put one in `.mcp.json`.

## 2. Launch Claude Code from the repo root

```powershell
cd <path-to-your-clone>
claude
```

Approve the project `.mcp.json` on first launch, then:

```
/mcp        # should show `connector` connected
/agents     # should list every registration in .claude/agents/
```

## 3. Try it

The ids below are placeholders; use work items from your own project.

### orchestrator-agent — the whole loop in one run
```
> /tpd-orchestrate 12000          # a Feature: spec it, then implement its backlog items
> /tpd-orchestrate 12345          # a Backlog Item: spec via its parent Feature, then implement it
```
Expected: it **anchors only on a Feature or a Backlog Item** — an Epic, a Task or a prose goal is refused
with a request for the right anchor, and a **Defect** is classified into one of the two first. It shows the
scope, what a Provide-mode bundle says already exists, **how far it proposes to run** and the plan, then
waits for your go-ahead.

Then the phases, behind five gates:

```
0 Intake → 1 Spec [GATE A] → 1A Decompose* → 1B Provide → 1C Board → 2 Develop [GATE B]
        → 3 Review [GATE C] → 4 Coverage → 5 Build [GATE D] → 6 Deploy [GATE E] → 7 Board → 8 Record
                              * only when the Feature has no Backlog Items yet
```

It dispatches the specialists, writes nothing itself, and ends with a run record: a row per phase and per
gate, every override in your own words, open findings by owner, named coverage gaps, and what you still owe
(environment configuration, migrations to apply, PO answers, any UI work). **Stopping at a gate is a
successful run.**

> **Expect a run to stop at GATE A while its spec is unmerged.** A spec is `Approved` when the text the run
> reads is the text on `main` — see
> [approval state](../../docs/TpdTemplate.Specs/Features/README.md#approval-state--read-from-git-not-from-the-file).
> development-agent enforces the same requirement independently. To get past it deliberately, merge the spec
> — or tell the orchestrator to proceed, which it passes down as an auditable `spec-gate: override`.

### development-agent
```
> /tpd-develop 12345
```
Expected: it reads the Backlog Item, its Tasks and its Discussion, restates the acceptance criteria, gets the
governing spec — **stopping if none is `Approved`** — runs the `docs/TpdTemplate.Architecture` decision tree,
studies a matching use case such as `OrderPlace`, implements it, and runs `dotnet build`. It **writes no
tests**: it names which BR/VR a scenario must pin, for `/tpd-unit-test`. It states the policy of any new
endpoint, flags a migration or setting an environment will need, and asks before pushing a branch or opening
a PR.

### unit-test-agent
```
> /tpd-unit-test OrderPlace
```
Expected: one Reqnroll `.feature` plus its step definitions for that handler, every scenario carrying an id
from the spec's Scenario Matrix, and the real `dotnet test` output. It never edits `src/`.

### code-review-agent — the quality gate
```
> /tpd-review                              # the uncommitted working tree
> /tpd-review feature/order-status         # every commit on a branch vs main
> /tpd-review PR 101 12345                 # a PR, judged against work item 12345
```
Expected: it states the target and the `git` range **before** reviewing, gets the spec from
**manage-specs-agent** (saying which tier fed it), maps every BR/VR in scope to the diff, runs
`dotnet build` + `dotnet test` itself, and ends with **Approve** or **Request changes** — findings as
`[severity] file:line — problem — concrete failure — fix — BR/VR`. It **changes no code**, and a red build or
red test is an automatic Request changes.

🚩 Not working if it reviews without a diff, reports a finding with no file/line, patches anything itself, or
approves a change over a red build.

### manage-specs-agent
```
> /tpd-specs provide order placement
> /tpd-specs 12000
> /tpd-specs refine Orders
```
Expected for `provide`: one read-only Spec Bundle quoting the BR/VR verbatim. For a Feature id: it reads the
work item, picks its flow (**From Raw** if the Feature has attachments, **From Backlog Items** otherwise),
enumerates **every** impacted spec with a reason, drafts against the template, and asks before pushing or
opening a PR. For `refine`: a findings report — no files changed unless you ask.

### users-support-agent
```
> /tpd-support 12500
> /tpd-support why was my order refused when the product page showed stock?
```
A question about a rule needs no credentials. Expected: it grounds the answer in
`docs/TpdTemplate.Specs/Features/Orders/order-place-specs.md`, **cites the governing BR/VR**, explains the
`ORDER_STOCK_INSUFFICIENT` diagnostic, and — for a work item — reproduces with `app_api_get`, root-causes, and
offers to file a defect if it is a real bug.

## Is the SDD flow working? (quick check)

1. **Self-check** — `python eng/verify-agents.py --verbose` exits 0. Run it before blaming an agent.
2. **Wiring** — `/mcp` shows `connector` **connected** and `/agents` lists every registration.
3. **Data layer** — `TpdTemplate.Agents\ConnectorAgent\verify.cmd` reports its critical checks as passed.
4. **Grounding** — `/tpd-support can a customer order more than the available stock?` answers with a BR/VR
   citation and points at a file under `docs/TpdTemplate.Specs`.
5. **Full loop** — `/tpd-support <work-item-id>` reads the ticket, reproduces with live data, lands on **one
   outcome** (working-as-designed / need-info / escalate), and **asks before** filing a defect.

🚩 Not working if an agent answers **without a spec citation**, **invents numbers** without a tool call, or
**files a defect without confirming**.

## Troubleshooting
- **Server won't connect** → run it from the repo root to see the error:
  `& "TpdTemplate.Agents\ConnectorAgent\.venv\Scripts\python.exe" TpdTemplate.Agents\ConnectorAgent\connector_server.py`
- **Azure DevOps errors or 401** → run `az login`; confirm `AZDO_ORG`, `AZDO_PROJECT` and `AZDO_REPO`.
- **401 from `app_api_get`** → run `app_token_status` and supply a fresh `APP_API_TOKEN`.
- **Deps missing** →
  `TpdTemplate.Agents\ConnectorAgent\.venv\Scripts\python -m pip install -r TpdTemplate.Agents\ConnectorAgent\requirements.txt`

## Adding an agent

Keep the two-file split, which stops a workflow existing in two places: (1) write
`TpdTemplate.Agents/<Folder>Agent/SKILL.md`, the complete manual, from that folder's `responsibility.md`;
(2) add a thin `.claude/agents/<name>.md` with **frontmatter and tool grants only**, pointing at that
`SKILL.md`. Extend `connector_server.py` when it needs a new tool, then run `python eng/verify-agents.py`.
