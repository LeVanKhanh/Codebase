# TpdTemplate

.NET 10 API template: Clean Architecture, DDD, CQRS vertical slices, BDD tests, and a Vue 3 client.
`README.md` says how to run, test and extend it. `docs/TpdTemplate.Architecture` explains the design.

```bash
dotnet build TpdTemplate.sln
```

```bash
dotnet test TpdTemplate.sln
```

Warnings are errors. A red build runs zero tests, so read the build result before trusting a test count.

## Rules the compiler does not catch

- `Application` never references `Infrastructure`, HTTP or a vendor SDK. It declares a port in `Abstractions`; `Infrastructure` implements it.
  `ArchitectureTests` enforces this.
- An invariant belongs to its aggregate. A validator gives the caller a clear refusal; it does not replace the invariant.
- Only aggregate roots have a repository. Change a child through its root.
- One `SaveChangesAsync` per command. **Domain events** run inside that transaction; **notifications** run after the commit and may be lost.
- A read projects to a result with `Select`; it does not load aggregates.
- A refusal the user cannot understand from its message alone carries a `ValidationDiagnostic`: support diagnoses tickets from it.
- Every error is declared in its feature's `<Feature>Errors.cs` (part of `ErrorMessageTypes`), with a stable code. Clients depend on the codes.
- Every scenario has a stable tag, equal to its id in the spec's Scenario Matrix, and that entry has a `Validates: BRx, VRy` line.
- Packages are versioned only in `Directory.Packages.props`. Do not move FluentAssertions to 8 or later without checking its commercial licence.
- No secret in `appsettings*.json`. The key in `appsettings.Development.json` is public and signs nothing outside a developer's machine.

## Before you change code

Read one quick guide and the one slice it tells you to copy: [back end](docs/TpdTemplate.Architecture/BackEnd/quick-guide.md) or
[web client](docs/TpdTemplate.Architecture/FrontEnd/quick-guide.md). Do not read the design documents wholesale.

## Specs

- Reach specs through the [Spec Map](docs/TpdTemplate.Specs/Features/README.md). A spec missing from it is invisible to the agents.
- **The specs on `main` are live**: every rule the product obeys now, and [what it is for](docs/TpdTemplate.Specs/product.md). A changed rule reaches `main` only
  together with its code and tests.
- A new feature has its own branch `feature/<slug>`, and is planned and followed there in [`docs/TpdTemplate.Wip/feature-<slug>`](docs/TpdTemplate.Wip/README.md):
  plans and progress only, the rules go into the specs. One feature is one outcome a user would notice. Ideas in `docs/TpdTemplate.Ideas` are not decided: never build from them. `docs/TpdTemplate.Done` is history.

## Agents

This repo holds no agent instructions: the agents are generic and are kept outside it. What an agent must know about this solution
(commands, feature workspace, pipelines, telemetry, conventions) is indexed in the
[solution profile](docs/TpdTemplate.Architecture/SolutionProfile/README.md).

- No agent commits or pushes on its own initiative: a person reviews the diff.
- Report red as red, with the real output. "Not run" and "passing" are different answers.
- The web client is `src/TpdTemplate.Client` (Vue 3). Its [README](src/TpdTemplate.Client/README.md) holds its rules.
