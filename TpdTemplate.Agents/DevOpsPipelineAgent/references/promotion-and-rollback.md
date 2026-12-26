# Promotion, environments and rollback (Workflows D and E)

## Environments

TpdTemplate promotes **DEV → STAGING → PROD**. They are stages of the main pipeline
(`.azuredevops/tpdtemplate-api.yaml`), included as far as the `deployUpTo` parameter says and each
depending on the one before. PROD always has a hard human gate.

- **Read the run's stages** (`azdo_get_pipeline_run` → `stages`) to learn which environments a run
  actually reached. A stage absent from the timeline never ran, and never ran is not passed.
- With `deployUpTo: none`, the default, a green run deployed **nothing**.
- Until [`deploy-stage.yaml`](../../../.azuredevops/templates/deploy-stage.yaml) is configured, no
  environment is reachable through this pipeline. If something is running anyway, it was deployed some
  other way: say you cannot determine its version from here.
- Telemetry resources per environment are listed in
  [`ObservabilityAgent/SKILL.md`](../../ObservabilityAgent/SKILL.md).

## Workflow D — what is deployed, and what a promotion is waiting on

1. `azdo_get_pipeline_runs {pipeline_id: <main pipeline>, branch: "main", top: 10}`.
2. For each environment, the deployed version is the **newest run whose stage for that environment
   succeeded**. Read the stages; do not assume the newest run reached the furthest environment.
3. Report per environment: run name, run id, commit, finish time, and the work items in it if you
   were given them. An environment you could not determine is reported as **"not determined"** with
   the reason.
4. A stage sitting in `pending`/`notStarted` with the earlier stages complete is **waiting on an
   approval or a check**. Report it as waiting and name the stage. Approvals are not exposed by the tools
   you have, so *who* it is waiting on must be read in the Azure DevOps UI. Do not invent an approver.

**Promotion rules, in order of precedence:**

1. **You propose; a human approves.** You never self-approve a promotion, in any environment.
2. **PROD needs a named human approval you quote back** in the report — the person and the sentence.
3. **Refuse a promotion whose upstream environment is not green**, and give the failing run id as the
   reason.
4. **One promotion per confirmation.** An approval for STAGING is not an approval for PROD.
5. **Promote the same build.** The `api` artifact is built once per run and the later stages deploy that
   artifact. A new run rebuilds: say so when a promotion needs one.
6. Say what a promotion does **not** prove: a green deploy stage proves the artifact deployed, not
   that the feature works. Route the functional check to testing-agent and the error-rate check to
   observability-agent.

## Workflow E — rollback

1. **Establish the bad version first.** Run id, run name, commit, and the symptom that makes it bad
   (an observability-agent finding, a support ticket, a failing smoke check). A rollback with no
   named symptom is guesswork.
2. **Find the last known-good run** for that environment: walk `azdo_get_pipeline_runs` backwards to
   the newest run whose stage for that environment succeeded *before* the bad one. Report its run id,
   run name and commit.
3. **Name what rolls back with it.** Every commit between good and bad comes out too — list the work
   items if you can resolve them, and say explicitly which fixes are being withdrawn. Skipping this step
   is how a rollback causes a second incident.
4. **Check the database.** `git diff --name-only <good>..<bad> -- src/TpdTemplate.Infrastructure/DataAccessor/Migrations`.
   Redeploying old code does not undo a migration. If one is in range, state whether the good version can
   run against the current schema, and stop for a human decision if it cannot or you are not sure.
5. **Confirm.** Quote: environment, from-version, to-version, what is withdrawn, migrations in range. Wait
   for an explicit yes. For PROD, the yes must be a named person's.
6. **Execute.** Prefer re-running that environment's stage in the known-good run: it redeploys the stored
   artifact. The connector cannot re-run a stage, so this is a click in the Azure DevOps UI — give the
   human the run URL and the stage name, then follow the run. The alternative is queuing a new run on a
   ref that points at the good commit; that is a rebuild, not the same bits, and it passes through the
   earlier environments first.
7. **Verify and record.** Report before/after versions, post the record as a work-item comment
   (`azdo_update_work_item`, comment field only), hand a release watch to **observability-agent**, and
   tell **users-support-agent** that the environment moved.
8. **The rollback is not the fix.** End by saying the defect is still open and who owns it.

## Versioning and artifacts

- Run names are `api-<yyyyMMdd>.<rev>` — date-based, so **the run name does not tell you which commit is
  in it**. Always carry the `commit` alongside it.
- Artifact retention is an Azure DevOps setting. If a known-good run's artifact has been purged, a
  redeploy is impossible and a rebuild is the only path. Find that out before you promise a rollback.
