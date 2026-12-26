# Feature: [the action, in a few words]

<!-- One slice per file. A filled-in example: ../Features/Orders/order-place-specs.md. Delete these comments, and the sections that do not apply. -->

## Spec Links
- **Source Feature:** [`feature-<slug>` that last changed this spec, or none]
- **Depends on:** [each spec or shared object whose rules this one uses, and why; `—` only if there is none. These are the edges of the Spec Map]
- **Citation prefix:** [`PLACE:`] · **Scenario-id prefix:** [`OPL_CUS_ORD`; search the tests for it first]
- **Last synced:** [YYYY-MM-DD]

## User Stories History (PO input)

<!-- Append only. A later change is a new row; the old one becomes "Superseded by …". -->

| ID | Title | Summary (Purpose & Expectation) | Status | Date |
|---|---|---|---|---|
| [`feature-<slug>`] | [title] | [what the user wanted, and why] | [Active / Superseded by …] | [YYYY-MM-DD] |

## Persona
- **[Who]**: [what they may do here]

**Goal:** [one sentence]

## Business Rules (PO input)
- **BR1:** [one rule that a test can break]

## Target (Dev input)
- **API:** [method] [route] → [success status]. Policy: [any authenticated user | `Policies.Admin` | `[AllowAnonymous]`; none stated means signed-in]
- **Handler:** [`OrderPlace.Handler`]

## Code Files (Dev input Context)
- **[Handler, validators, errors, controller, domain, tests]:** `[path]`, or *to be created*

## Domain Dependencies
### [Entity]
- Description: [what it holds or enforces for this action]
- Code file: `[path]`

## External Systems (Dev input)
### [System]
- Description: [what it gives; what happens when it is down]
- Code file: `[path to its interface]`

## Inputs (Dev input)
- **[Field]:** [type], [required/optional], [limits] - [meaning]

## Output (Dev input)
- **[Field]:** [type] - [meaning]

## Validation Rules (Dev input)
[The order in which the stages run.]

### Field Validation (422, reported by property)
- **VR1:** [rule]. Message: "[exact text]"

### Business Validation
- **VR2:** [rule]. [status] `[ERROR_CODE]`: "[exact text]" [A 422 that quotes a number also names its `ValidationDiagnostic`]

## Scenario Matrix (Tester input)

<!-- Group by class, in this order where they apply: happy path, notification, business rule, permission, field validation, integration.
     Plain sentences with real data. Id grammar: test-conventions, "Scenario ids". -->

### Happy Path Scenarios

#### [OPL_CUS_ORD_HP_001]: [title]
Validates: [BR1, VR2]
```gherkin
Given [a named person and concrete data]
When [the action]
Then [the result]
And [what else changed, or did not]
```

### Rules without a scenario

| Rule | What is missing |
|---|---|
| [BRx] | [the case nobody wrote, or why a scenario cannot reach it] |

## Edge Cases
- [boundary, concurrency or outside-system behaviour that is not a rule but surprises people]
