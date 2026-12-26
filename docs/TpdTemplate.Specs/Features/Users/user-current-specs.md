# Feature: Know who is signed in

## Spec Links
- **Source Feature:** `feature-adjust-product-stock`
- **Depends on:** the identity in the access token (`ICurrentUser`)
- **Citation prefix:** `USER:` · **Scenario-id prefixes:** `UGT_ADM_USR`, `UGT_ANY_USR`
- **Last synced:** 2026-12-26

## User Stories History (PO input)

| ID | Title | Summary (Purpose & Expectation) | Status | Date |
|---|---|---|---|---|
| `feature-adjust-product-stock` | Show administrators their actions | The web client learns whether the signed-in user is an administrator, so that it shows the actions of an administrator to nobody else | Active | 2026-12-26 |

## Persona
- **Signed-in user**: learns what the product takes them for, whichever identity provider they signed in with.

**Goal:** Let the web client show each person the actions they may use, without deciding it itself.

## Business Rules (PO input)
- **BR1:** A signed-in user can ask whether they are an administrator, about themselves only. The request names nobody: who asks comes from the sign-in.
- **BR2:** The answer is the one the API uses when it allows or refuses an action. It only helps to show or hide actions: the API still checks every request.
- **BR3:** The answer does not depend on being registered as a customer.

## Target (Dev input)
- **API:** `GET /api/v1/users/me` → 200. Policy: any authenticated user (fallback policy).
- **Handler:** `GetCurrentUser.Handler`

## Code Files (Dev input Context)
- **Handler:** `src/TpdTemplate.Application/Features/Users/Queries/GetCurrentUser.cs`
- **Controller:** `src/TpdTemplate.Api/Controllers/UsersController.cs`
- **Identity:** `src/TpdTemplate.Application/Abstractions/Identity/ICurrentUser.cs`
- **Tests:** `tests/TpdTemplate.Application.Tests/Features/Users/GetCurrentUser.feature` · `tests/TpdTemplate.Application.Tests/Steps/Users/GetCurrentUserSteps.cs`

## Domain Dependencies
None: the answer comes from the sign-in, not from stored data.

## External Systems (Dev input)
None.

## Inputs (Dev input)
None.

## Output (Dev input)
- **IsAdmin:** bool - The user has the role of administrator

## Validation Rules (Dev input)
None of its own. A request without a valid sign-in is refused with 401 before it gets here.

## Scenario Matrix (Tester input)

### Happy Path Scenarios

#### UGT_ADM_USR_HP_001: An administrator who is not a customer is recognised
Validates: BR1, BR3
```gherkin
Given Root is signed in as administrator
When the signed-in user asks who they are
Then they are an administrator
```

#### UGT_ANY_USR_HP_001: Anyone else is not an administrator
Validates: BR1
```gherkin
Given Bob is signed in
When the signed-in user asks who they are
Then they are not an administrator
```

### Rules without a scenario

| Rule | What is missing |
|---|---|
| BR2 | A scenario signs in without a token. `AuthenticationTests` (`tests/TpdTemplate.Api.Tests`) proves that the answer agrees with the policy of an administrator endpoint. |

## Edge Cases
- A person who becomes or stops being an administrator while signed in may see the wrong actions until the web client asks again. The API refuses what they may not do.
