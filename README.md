# TpdTemplate

A .NET 10 code base to start a product from: Clean Architecture, domain-driven design, vertical slices with CQRS, and behaviour-driven
tests. A small shop (categories, products, customers, orders) shows every pattern in use.

## Run it

You need an SDK that can build `net10.0` (10.0.100 or later) and SQL Server LocalDB (or change `ConnectionStrings:Default`).

```powershell
dotnet run --project src/TpdTemplate.Api
```

In Development the API creates and seeds its database, then opens Swagger on <https://localhost:7180/swagger>. Get a token from
`POST /dev/token` (an endpoint that exists only in Development) and paste it into **Authorize**:

```json
{ "email": "admin@example.com", "name": "Admin", "isAdmin": true }
```

Then follow the example flow: `POST /customers/me` → `POST /orders` with `"currency": "VND"` (try a huge quantity for the refusal diagnostic)
→ `PATCH /orders/status`. To see the external service at work, add a product priced in `EUR` and order it in `USD`: the service has no rates for VND.

To use the web client, keep the API running and follow [its README](src/TpdTemplate.Client/README.md).

## Test it

```powershell
dotnet test TpdTemplate.sln
```

| Project | What it proves |
|---|---|
| `tests/TpdTemplate.Application.Tests` | Business rules, as Reqnroll `.feature` files run through the real mediator, validators and EF on in-memory SQLite |
| `tests/TpdTemplate.Api.Tests` | JWT rules, HTTP status mapping, and the architecture rules (who may depend on whom) |

## Layout

| Path | Role | May reference |
|---|---|---|
| `src/TpdTemplate.Domain` | Aggregates, value objects, domain events, repository contracts | nothing |
| `src/TpdTemplate.Application` | Use cases: one file per slice (command/query, validator, handler), and the ports they need | Domain |
| `src/TpdTemplate.Infrastructure` | EF Core, mediator, JWT, external services, cache, notifications | Application, Domain |
| `src/TpdTemplate.Api` | Controllers, error mapping, composition root | all |
| `src/TpdTemplate.Client` | The [web client](src/TpdTemplate.Client/README.md): Vue 3, TypeScript, Nuxt UI. Not part of the .NET solution: it builds with npm | the API, over HTTP |
| `docs/TpdTemplate.Architecture` | How and why it is built this way: start with the quick guide for the [back end](docs/TpdTemplate.Architecture/BackEnd/quick-guide.md) or the [web client](docs/TpdTemplate.Architecture/FrontEnd/quick-guide.md), then [ArchitectureDesign](docs/TpdTemplate.Architecture/BackEnd/ArchitectureDesign/README.md) for the reasons | |
| `docs/TpdTemplate.Architecture/SolutionProfile` | What an AI agent needs to know about this solution: start with the [solution profile](docs/TpdTemplate.Architecture/SolutionProfile/README.md) | |
| `docs/TpdTemplate.Specs` | The business knowledge: [what the product is for](docs/TpdTemplate.Specs/product.md), and every rule it obeys now, through the [Spec Map](docs/TpdTemplate.Specs/Features/README.md) | |
| `docs/TpdTemplate.Ideas`, `.Wip`, `.Done` | Features on their way: from idea, through [work in progress](docs/TpdTemplate.Wip/README.md), to finished | |

The complete example to copy is
[`OrderPlace`](src/TpdTemplate.Application/Features/Orders/Commands/OrderPlace.cs): validation, a refusal with a diagnostic, an external
service, two aggregates in one transaction, and a notification after the commit.

## Add a slice

1. On the branch of the [feature](docs/TpdTemplate.Wip/README.md), write or update the spec, with numbered rules and a scenario matrix.
2. Put the rule that must always hold in the aggregate, in `Domain`.
3. Add `Application/Features/<Area>/Commands|Queries/<UseCase>.cs`. Handlers and validators are registered by scanning.
4. Add the controller action: it only calls the mediator.
5. Write the `.feature` file; its tags are the spec's scenario ids.
6. If the model changed:

```powershell
dotnet tool restore
```

```powershell
dotnet ef migrations add <Name> -p src/TpdTemplate.Infrastructure -s src/TpdTemplate.Api -o DataAccessor/Migrations -- --environment Development
```

## Configure it

| Setting | Meaning |
|---|---|
| `ConnectionStrings:Default` | SQL Server. Outside Development, nothing is migrated at startup: apply migrations from your deployment |
| `Authentication:Providers:<Name>` | One accepted token issuer. A wrong setup stops the application at startup |
| `Authentication:AdminEmails` | Verified e-mail addresses that get the Admin role |
| `Cors:AllowedOrigins` | Origins of the web client |

### Sign in with Google

The API checks tokens itself; no Google package is needed. Create an OAuth client id in Google Cloud, have the web client obtain an
**ID token** for it, and send that as the bearer token:

```json
"Authentication": {
  "AdminEmails": [ "you@example.com" ],
  "Providers": { "Google": { "Enabled": true, "Audiences": [ "<client-id>.apps.googleusercontent.com" ] } }
}
```

Another OpenID Connect provider is another entry with its own `Authority`, `Issuers` and `Audiences`.
Never enable the `Local` provider outside Development: whoever holds its key can sign any identity.

## Before the first release

- Replace `LoggingEmailSender`, which only logs. Post-commit notifications live in memory and are lost if the process stops: add an outbox if
  one must never be missed.
- Choose a monitoring tool and register it in `Program.cs`: the template only logs to the console. See
  [observability-design](docs/TpdTemplate.Architecture/BackEnd/ArchitectureDesign/observability-design.md).
- Add the build and deployment pipeline for your platform, and apply the migrations there. The template has none. Then fill in the empty slots of the
  [solution profile](docs/TpdTemplate.Architecture/SolutionProfile/README.md).
- Connect the web client to your sign-in provider (Google is ready, see its [README](src/TpdTemplate.Client/README.md)): its form works in development only.
- Replace the shop: write your own [product page](docs/TpdTemplate.Specs/product.md) and specs.
- Rename: replace `TpdTemplate` in file names and contents, and `tpdtemplate` in the settings.
