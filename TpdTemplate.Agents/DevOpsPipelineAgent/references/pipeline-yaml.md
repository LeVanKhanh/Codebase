# Pipeline YAML maintenance (Workflow F)

The files you own:

- [`tpdtemplate-api.yaml`](../../../.azuredevops/tpdtemplate-api.yaml) — main pipeline: build, test, publish, deploy
- [`tpdtemplate-api-pullrequest.yaml`](../../../.azuredevops/tpdtemplate-api-pullrequest.yaml) — PR validation
- [`templates/build-and-test.yaml`](../../../.azuredevops/templates/build-and-test.yaml) — the steps both share
- [`templates/deploy-stage.yaml`](../../../.azuredevops/templates/deploy-stage.yaml) — one deploy stage, used three times
- [`agents-verify.yaml`](../../../.azuredevops/agents-verify.yaml) — the agent-suite drift check

## How a change is delivered

1. **Feature branch, always** — never a direct commit to `main`, and never a commit or push without
   being asked.
2. **One reviewable diff** with the rationale: what breaks today, what the change does, what it does not
   touch.
3. **Prove it on the PR pipeline first.** A PR into `main` runs the YAML from the *merge ref*, so a change
   to the PR pipeline or to `build-and-test.yaml` validates itself. A change to `tpdtemplate-api.yaml` or
   `deploy-stage.yaml` does **not** get exercised by the PR run — say so, and propose a manual queue on
   the feature branch as the proof step.
4. **Report what you could not prove.** Deploy stages, service connections and approvals are outside
   what a PR run demonstrates.

## Configuring a deployment

`deploy-stage.yaml` ships as a placeholder that **fails on purpose**: a stage that does nothing and turns
green would report a deployment that never happened. To make it real:

1. **Ask for the facts you cannot read**: the hosting target, the service connection per environment,
   where settings live (variable group, Key Vault), and who approves PROD.
2. Replace the TODO step with the deploy task, the EF Core migration step and a smoke check. Never keep a
   step that swallows its own failure.
3. **Approvals and branch control go on the Azure DevOps environment** (`tpdtemplate-DEV`, `-STAGING`,
   `-PROD`), not in YAML. PROD needs an approver before its first deployment. You cannot set that; name it
   as a manual step.
4. Settings an environment needs at minimum: the database connection string, `Authentication:Providers`,
   `ApplicationInsights:ConnectionString`. Reference secrets, never write them in YAML.
5. Prove DEV end to end before configuring STAGING. Leave the `deployUpTo` default at `none` until
   someone decides that every merge to `main` should deploy.

## Changing a value — check the claim against the repo

| Value | Verify with |
|---|---|
| `solution` (`TpdTemplate.sln`) | every test project is **in the solution** — one that is missing is silently never run; report it as a coverage hole |
| `apiProject` | the file exists at that path |
| SDK version (`10.0.x`) | satisfies `global.json` and every project's target framework |
| `timeoutInMinutes` (20) | raise it only with a measured duration from a real run, quoted. "It timed out once" is not a measurement |
| `vmImage` | nothing in the build is OS-specific; a Windows image changes path-case behaviour |
| `environment:` name | changing it detaches the stage from its approvals and history. Treat it as a deployment change |

## Never

- Never commit a YAML change straight to `main`, and never push without asking.
- Never drop or skip a test step to make a run pass.
- Never make a deploy stage succeed without deploying.
- Never edit a file outside `.azuredevops/` in this workflow. Build config is yours; the product is not.
