# Feature: Register as a customer

## Spec Links
- **Source Feature (Azure DevOps):** none (template example)
- **Backlog items:** none (template example)
- **Existing Test Cases:** none (template example)
- **Depends on:** the identity in the access token (`ICurrentUser`)
- **Citation prefix:** `CUST:` · **Scenario-id prefixes:** `CRG_ANY_CUS` (`CustomerRegister`), `CGT_ANY_CUS` (`GetMyCustomer`)
- **Last synced:** 2026-12-26
- **Provenance:** every rule below is `[inferred-from-code]`: written from the example implementation, not from a PO decision.

## User Stories History (PO input)

| ID | Title | Summary (Purpose & Expectation) | Status | Date |
|---|---|---|---|---|
| none (template example) | Register as a customer | A signed-in person becomes a customer by giving their name, and can then order | Active | 2026-12-26 |

## Persona
- **Signed-in user**: registers once, whichever identity provider they signed in with, and reads their own customer record.

**Goal:** Link a sign-in identity to a customer, without ever trusting an identity typed by the caller.

## Business Rules (PO input)
- **BR1:** Any signed-in user can register, for themselves only. The identity and the e-mail address come from the access token, never from the request.
- **BR2:** An identity can register once.
- **BR3:** An identity is the provider plus the subject: the same person signing in through two providers is two customers, even with the same e-mail address.
- **BR4:** A person reads only their own customer record.

## Target (Dev input)

| API | Handler | Policy |
|---|---|---|
| `POST /api/v1/customers/me` → 201 with a `Location` header | `CustomerRegister.Handler` | any authenticated user (fallback policy) |
| `GET /api/v1/customers/me` | `GetMyCustomer.Handler` | any authenticated user (fallback policy) |

## Code Files (Dev input Context)
- **Handlers:** `src/TpdTemplate.Application/Features/Customers/Commands/CustomerRegister.cs` · `src/TpdTemplate.Application/Features/Customers/Queries/GetMyCustomer.cs`
- **Errors:** `src/TpdTemplate.Application/Features/Customers/Common/CustomerErrors.cs`
- **Identity:** `src/TpdTemplate.Application/Abstractions/Identity/ICurrentUser.cs` · `src/TpdTemplate.Infrastructure/Identity/CurrentUser.cs`
- **Controller:** `src/TpdTemplate.Api/Controllers/CustomersController.cs`
- **Tests:** `tests/TpdTemplate.Application.Tests/Features/Customers/CustomerRegister.feature` · `Steps/Customers/CustomerRegisterSteps.cs`

## Domain Dependencies
### Customer
- Description: aggregate root. `ExternalId` ("provider|subject") is unique.
- Code file: `src/TpdTemplate.Domain/Customers/Customer.cs`

## External Systems (Dev input)
### Identity provider
- Description: issues the access token. Not called by this feature: only the validated claims are read.
- Code file: `src/TpdTemplate.Infrastructure/Identity/JwtTokenValidator.cs`

## Inputs (Dev input)

### CustomerRegister
- **FullName:** string, required, at most 128 characters - Display name; trimmed when stored

### GetMyCustomer
None.

## Output (Dev input)
- **CustomerRegister:** `CustomerId`
- **GetMyCustomer:** `CustomerId`, `Email`, `FullName`

## Validation Rules (Dev input)

### Registration
- **VR1:** `FullName` is provided. 422 on `FullName`: "FullName must be provided."
- **VR2:** `FullName` is at most 128 characters. 422 on `FullName`: "FullName must be at most 128 characters long."
- **VR3:** The token carries an e-mail address. 422 `CUSTOMER_EMAIL_MISSING`: "Your account does not provide an e-mail address."
- **VR4:** The identity is not registered yet. 422 `CUSTOMER_ALREADY_REGISTERED`: "You are already registered."
- **VR5:** The same identity did not register in the meantime (unique index). Otherwise 409 `CONCURRENCY_CONFLICT`: "The data was changed by someone else. Reload it and try again."

### Reading
- **VR6:** The caller is registered. 404 `CUSTOMER_NOT_REGISTERED`: "Register as a customer first."

## Scenario Matrix (Tester input)

#### CRG_ANY_CUS_HP_001: Register with the identity of the token
Validates: BR1, BR2, BR4
```gherkin
Given Alice is signed in
When they register as " Alice Martin "
Then it succeeds
And their customer record shows "Alice Martin" and "alice@example.com"
```

#### CRG_ANY_CUS_BR_001: An identity registers once
Validates: BR2, VR4
```gherkin
Given Alice is a registered customer
When they register as "Alice Again"
Then it is refused with "CUSTOMER_ALREADY_REGISTERED"
```

#### CRG_ANY_CUS_BR_002: An account without a verified e-mail address cannot register
Validates: VR3
```gherkin
Given Alice is signed in
And their account has no verified e-mail address
When they register as "Alice"
Then it is refused with "CUSTOMER_EMAIL_MISSING"
```

#### CRG_ANY_CUS_FV_001: The name is mandatory
Validates: VR1
```gherkin
Given Alice is signed in
When they register as ""
Then validation fails on "FullName" with "FullName must be provided."
```

#### CRG_ANY_CUS_FV_002: The name has a maximum length
Validates: VR2
```gherkin
Given Alice is signed in
When they register with a name of 129 characters
Then validation fails on "FullName" with "FullName must be at most 128 characters long."
```

#### CGT_ANY_CUS_NF_001: Nobody sees the record of another person
Validates: BR4, VR6
```gherkin
Given Alice is a registered customer
And Bob is signed in
When their customer record is requested
Then the resource is not found
And it is refused with "CUSTOMER_NOT_REGISTERED"
```

### Rules without a scenario

| Rule | What is missing |
|---|---|
| BR3 | The `provider\|subject` identity is built from the token: `OidcProviderTests` (`tests/TpdTemplate.Api.Tests`) proves it. |
| VR5 | No scenario registers one identity twice at the same time. In-memory SQLite could not prove it either: the translation to 409 is specific to SQL Server. |

## Edge Cases

### Boundary Conditions
- `CUSTOMER_NOT_REGISTERED` is a 404 here and a 422 when placing an order (`PLACE:VR4`).
- The length of `FullName` is checked before trimming.
- The e-mail address is copied at registration. Changing it at the identity provider later does not update the customer, so confirmations keep going to the old one.

### Related Feature Scenarios
- Ordering without being registered: `OPL_ANY_ORD_PM_001` in [`order-place-specs.md`](../Orders/order-place-specs.md).
- There is no endpoint to change or delete a customer.
