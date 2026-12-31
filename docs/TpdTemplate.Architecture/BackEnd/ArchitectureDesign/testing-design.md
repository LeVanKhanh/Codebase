# Testing Design

**Scope:** the two test projects, what each one proves, and what neither can.

**To write a test, read [test-conventions](../test-conventions.md) instead**: it is short and usually enough. Come here for how the test host
works and why, for API tests, and for what the suite cannot prove.

---

## 1. The estate

| Project | Style | Proves |
|---|---|---|
| [`tests/TpdTemplate.Application.Tests`](../../../../tests/TpdTemplate.Application.Tests) | BDD: Reqnroll `.feature` + steps | the behaviour the specs describe: rules, refusals, calculations, side effects |
| [`tests/TpdTemplate.Api.Tests`](../../../../tests/TpdTemplate.Api.Tests) | xUnit + `WebApplicationFactory` | what only HTTP shows: tokens, policies, status codes, JSON; and the layering rules |

Both use FluentAssertions (kept on 7.x, whose licence is free) and need nothing installed: no database server, no network.

```bash
dotnet test TpdTemplate.sln
```

---

## 2. Which style

| You are proving… | Write |
|---|---|
| a business rule (BR/VR) of a spec | a scenario |
| who may see or change a row | a scenario |
| an endpoint's policy, route or status code | an API test |
| that a token is refused | an API test |
| an infrastructure class, or a calculation that no BR or VR names | a plain xUnit test |
| that layers point inwards | already in [`ArchitectureTests`](../../../../tests/TpdTemplate.Api.Tests/ArchitectureTests.cs); add a rule there |

Default to a scenario. Do not write a second test that mocks `IUnitOfWork` to prove what a scenario already proves.

---

## 3. Scenarios

### 3.1 The real application, with fake edges

[`ScenarioContextBase`](../../../../tests/TpdTemplate.Application.Tests/Support/ScenarioContextBase.cs) builds the application with its own `AddApplication` and
`AddInfrastructure`. Mediator, validators, domain events, unit of work, interceptor and EF mapping are real, over a private in-memory SQLite database. Only the
edges are replaced ([`Fakes.cs`](../../../../tests/TpdTemplate.Application.Tests/Support/Fakes.cs)):

| Property | Replaces | Used to |
|---|---|---|
| `CurrentUser` | `ICurrentUser` | sign someone in |
| `Clock` | `IDateTimeProvider` | choose today |
| `Notifications` | `INotificationService` | see what was published; `RunPublishedNotifications()` runs the real handlers |
| `Emails` | `IEmailSender` | see what was sent |
| `External` | `IExternalServiceProvider`, `IStorageServiceProvider` | set rates and currencies, count calls, be down |

Reqnroll creates one instance per scenario and disposes of it, so scenarios share nothing.

### 3.2 Sending

`Send` is for the givens, and lets a failure break the scenario. `TrySend` is for the `When`: it keeps the exception in `Error`, for the `Then` to assert. Each call
gets its own scope, like one HTTP request, so that nothing tracked by EF Core leaks from the arrangement into the test.

### 3.3 Feature and steps

`Features/<Feature>/<UseCase>.feature` goes with `Steps/<Feature>/<UseCase>Steps.cs`:

```gherkin
@OPL_CUS_ORD_BR_001
Scenario Outline: The stock is the limit
  Given Alice is a registered customer
  When the customer orders in "EUR"
    | Sku  | Quantity   |
    | KEYB | <Quantity> |
  Then the outcome is "<Outcome>"
  And the stock of "KEYB" is <Stock>
```

```csharp
[Binding, Scope(Feature = "OrderPlace")]
public sealed class OrderPlaceSteps(ScenarioContextBase context)
```

- The tag is the id of the entry in the spec's Scenario Matrix. The `.feature` names its spec.
- Steps are **scoped to their feature**. Sentences every feature may use are in
  [`CommonSteps`](../../../../tests/TpdTemplate.Application.Tests/Steps/CommonSteps.cs): `today is`, `the products`, `is signed in`, `it is refused with`…
- A sentence speaks the language of the spec. No class name, id or JSON in Gherkin.
- Assert the **error code**, and the state left behind: after a refusal, the stock is unchanged.
- For a limit, test both sides of it (3 of 3 accepted, 4 of 3 refused).

---

## 4. API tests

[`ApiFactory`](../../../../tests/TpdTemplate.Api.Tests/Support/ApiFactory.cs) runs the real `Program` over SQLite, in the environment `Testing`: not Development, so there is
no seed and no `/dev/token`. [`TestTokens`](../../../../tests/TpdTemplate.Api.Tests/Support/TestTokens.cs) issues tokens, valid or not:

```csharp
(await factory.CreateClientWith(TestTokens.Local(isAdmin: isAdmin))
    .PostAsJsonAsync("/api/v1/categories", new { name = "Category" })).StatusCode.Should().Be(expected);
```

Each request and the background service have their own connection to that database, as on a server: on one shared connection they disturb each other. The factory, and so the database, is
shared by the tests of one class: use distinct names. Prove each status mapping once; do not repeat business rules here.

---

## 5. What the suite cannot prove

| Not proven | Why | Where instead |
|---|---|---|
| the migrations | the schema comes from `EnsureCreated` | apply them to a SQL Server |
| that a unique index violation becomes 409 | `UnitOfWork` recognises SQL Server's error numbers | SQL Server |
| locking, isolation, collation, case-insensitive search | SQLite differs | SQL Server |
| the real exchange-rate provider, retries, FusionCache | faked above them | a deployed environment |
| the background queue | the fake records instead of queueing | a deployed environment |
| real sign-in with Google | the provider is a stub | a deployed environment |

If the product comes to depend on SQL Server behaviour, run the same scenarios on a SQL Server container: only `ScenarioContextBase` changes.

---

## 6. Writing tests for a change — the checklist

1. One scenario per entry of the spec's Scenario Matrix, tagged with its id.
2. The happy path, each refusal with its code, and both sides of each limit.
3. Another user's data, when the use case touches owned rows.
4. After a refusal: nothing saved, nothing published.
5. A new port: its fake in `Fakes.cs`, replaced in `ScenarioContextBase`.
6. A new endpoint that is not for every signed-in user: an API test of its policy.
7. Run the suite, and see each new test **fail** when the rule is removed.

---

## 7. Traps

- A red build runs **no** test. Read the build result before the test count.
- A step that matches no binding makes the scenario fail as undefined. A `Then` whose binding asserts nothing passes: check the binding.
- A property of a table row is text. Parse numbers with the invariant culture.
- `Error` is only filled by `TrySend`. A `Then it succeeds` after a `Send` proves nothing.
- Read the state through `context.Query(...)`, which uses a new `DbContext`, not through the objects the command returned.

---

## 8. Anti-patterns

| Don't | Do |
|---|---|
| assert the text of a business refusal | its code |
| `DateTime.UtcNow` in a scenario | `Given today is "2026-03-10"` |
| share state between scenarios | arrange in each, or in the `Background` |
| seed by SQL what a factory method or a command can create | `Product.Create`, `CustomerRegister` |
| weaken an assertion to get to green | fix the code, or question the spec |

---

## 9. Registration

None. Reqnroll finds bindings and features; the code it generates goes to `obj/`. `TpdTemplate.Infrastructure` opens its internals to both projects.
