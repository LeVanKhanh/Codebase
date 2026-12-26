# Feature: [Feature Name]

## Spec Links
> Maintained by **manage-specs-agent**. This block carries no `Status:` line: a spec is approved when its
> text is on `origin/main` ([approval state](../Features/README.md#approval-state--read-from-git-not-from-the-file)),
> and a Teams or verbal ack is not approval. The same Source Feature id can appear on more than one spec:
> one Azure DevOps Feature can be a cross-cutting requirement (e.g. "pay in another currency" touches
> placing an order and scheduling a price). That is expected, not a duplication bug.
- **Source Feature (Azure DevOps):** [#ID — the Feature work item whose materials (or whose child Backlog Items/Tasks/Defects) this spec was authored or updated from]
- **Backlog items:** [Story/Task #IDs — populated by manage-backlog-agent after creation]
- **Existing Test Cases:** [#ID — Title, … — Test Cases found via `TestedBy` links on the Backlog Items above; empty if none. Plan/Suite membership is testing-agent's to resolve, not tracked here.]
- **Depends on:** [other specs this one's rules are defined in terms of, and the shared config/reference objects it reads — this is the source of the Spec Map's dependency graph edges. Write `—` only if genuinely nothing.]
- **Citation prefix:** [short code other files cite this one with, e.g. `PLACE:`] · **Scenario-id prefix:** [e.g. `OPL_CUS_ORD`, grepped for collisions first]
- **Last synced:** [YYYY-MM-DD]

## User Stories History (PO input)
> Append-only log of the User Stories that shaped this feature. Never rewrite a past entry's Summary
> to reflect a later change — add a new row and mark the old one Superseded. This is what lets a
> reader trace a rule back to the story that asked for it, not just to a Business Rule number.

| ID | Title | Summary (Purpose & Expectation) | Status | Date |
|---|---|---|---|---|
| [US-XXXX] | [Short story title] | [What the user wanted, why, and what "done" looked like from their perspective] | [Draft / Active / Delivered / Superseded by US-YYYY] | [YYYY-MM-DD] |

## Persona
  - **[Primary User]**: [user capability description]
  - **[Secondary User]**: [user capability description]
  - **[Additional User]**: [user capability description]

**Goal:** [Clear business objective and value proposition]

## Business Rules (PO input)
- **BR1:** [Core business rule with clear constraint]
- **BR2:** [Special handling or exception rule]
- **BR3:** [Integration or cross-system rule]
- **BR4:** [Configuration-based rule]
- **BR5:** [Permission or access rule]
- **BR6:** [Additional business constraint]

## Target (Dev input)
- **API:** [HTTP method] [endpoint] → [success status]. Policy: [any authenticated user | `Policies.Admin` | `[AllowAnonymous]`]
- **Handler:** [Primary handler class name, e.g. `OrderPlace.Handler`]

## Code Files (Dev input Context)
- **Handler:** `[path to primary handler]`
- **Validators:** `[path to shared or business validators, if any]`
- **Errors:** `[path to the feature's ErrorType catalogue]`
- **Controller:** `[path to controller]`
- **Domain:** `[path to domain entity]`
- **Tests:** `[path to .feature]` · `[path to steps]`

## Domain Dependencies
### [DomainEntityName]
- Description: [What this domain entity represents and its key properties]
- Code file: `[path to domain entity file]`

### [DomainEntityName]
- Description: [What this domain entity represents and its key properties]
- Code file: `[path to domain entity file]`

## External Systems (Dev input)
### [ExternalSystemName]
- Description: [What this external system provides and how it impacts the feature]
- Code file: `[path to external system interface file]`

### [ExternalSystemName]
- Description: [What this external system provides and how it impacts the feature]
- Code file: `[path to external system interface file]`

## Inputs (Dev input)
- **[FieldName]:** [Type], [required/optional], [constraints] - [Description]
- **[FieldName]:** [Type], [required/optional], [constraints] - [Description]
- **[FieldName]:** [Type], [required/optional], [constraints] - [Description]

### [ComplexType] ([Role/Permission constraints if applicable])
- **[SubField]:** [Type], [constraints] - [Description]
- **[SubField]:** [Type], [constraints] - [Description]

## Output (Dev input)
- **[FieldName]:** [Type] - [Description]
- **[FieldName]:** [Type] - [Description]
- **[FieldName]:** [Type] - [Description]

## Validation Rules (Dev input)

### [Category] Validation
- **VR1:** [Specific validation rule]. [HTTP status] `[ERROR_CODE]`, or the property it is reported on: "[exact message from the code]"
- **VR2:** [Specific validation rule]
- **VR3:** [Specific validation rule]

### [Category] Validation
- **VR4:** [Specific validation rule]
- **VR5:** [Specific validation rule]
- **VR6:** [Specific validation rule]

### [Category] Validation
- **VR7:** [Specific validation rule]
- **VR8:** [Specific validation rule]

### [Specific Feature] Validation
- Rules: reference in [linked-specs-file.md] (if applicable)

## Scenario Matrix (Tester input)

> **Format — required, and enforced by `eng/verify-agents.py`.** Every scenario carries **two** things
> besides its steps:
>
> - a **stable id** in the heading — `#### <SCENARIO_ID>: <title>` — using the repo convention
>   `<action>_<persona>_<subject>_<class>_<seq>`, e.g. `OPL_CUS_ORD_FV_001`. unit-test-agent reuses these
>   ids **verbatim** as the tag of the scenario in the `.feature` file; renumbering them breaks the trace
>   between a spec and its tests. Classes: `HP` happy path · `FV` field validation · `BR` business rule ·
>   `PM` permission · `NF` not found · `NT` notification · `IN` integration · `EC` edge case ·
>   `EX` degenerate data.
> - a **`Validates:` line** right under it naming the rules it pins — `Validates: BR3, VR7`. **This is the
>   link the whole traceability chain runs on.** Without it nobody can compute "which rules have no case",
>   so a scenario with no `Validates:` is not coverage — it is an anecdote.
>
> Write the steps as a ```` ```gherkin ```` block, as below. Keep them **declarative**: plain sentences of the
> domain, no type or table names. Once the `.feature` exists its sentences are canonical, and this section
> follows them. Concrete literal data is required: "some customer with some order" cannot be asserted.
>
> **Say what is not covered.** End the matrix with `### Rules without a scenario`: one row per `BR`/`VR` no
> scenario pins, and why.
>
> **Authoring:** manage-specs-agent writes this section during ingest, so the PO approves it with the
> spec. testing-agent audits and extends it afterwards, and may not silently drop an approved row.

### Happy Path Scenarios

#### [SCENARIO_ID]: [Primary Success Scenario]
Validates: [BRx, VRy]
```gherkin
Given [preconditions]
And [additional context]
And [required data setup]
When [action is performed]
Then [expected result]
And [additional verification]
And [side effects verified]
```

#### [SCENARIO_ID]: [Secondary Success Scenario]
Validates: [BRx, VRy]
```gherkin
Given [specific user context]
And [specific permissions]
And [valid data]
When [action with parameters]
Then [successful outcome]
And [role-specific behavior]
```

#### [SCENARIO_ID]: [Complex Success Scenario]
Validates: [BRx, VRy]
```gherkin
Given [complex preconditions]
And [special configuration]
And [valid input data]
When [action is performed]
Then [complex result verification]
And [calculated values are correct]
And [related data is updated]
```

### Field Validation Scenarios

#### [SCENARIO_ID]: Missing Required Fields
Validates: [BRx, VRy]
```gherkin
Given [context] with missing [FieldName]
When [action] is validated
Then validation fails on "[FieldName]" with "[specific error message]"

Given [context] with missing [FieldName]
When [action] is validated
Then validation fails on "[FieldName]" with "[specific error message]"

Given [context] with [FieldName] = [invalid value]
When [action] is validated
Then validation fails on "[FieldName]" with "[specific error message]"
```

#### [SCENARIO_ID]: Invalid Data Formats
Validates: [BRx, VRy]
```gherkin
Given [FieldName] = "[invalid format example]"
And [other valid fields]
When [action] is validated
Then validation fails on "[FieldName]" with "[specific error message]"
```

#### [SCENARIO_ID]: Constraint Violations
Validates: [BRx, VRy]
```gherkin
Given [FieldName] = [constraint violating value]
When [action] is validated
Then validation fails on "[FieldName]" with "[specific error message]"
```

#### [SCENARIO_ID]: Reference Validation
Validates: [BRx, VRy]
```gherkin
Given [ReferenceField] = [non-existent ID]
When [action] is validated
Then validation fails on "[FieldName]" with "[specific error message]"
```

### Permission Scenarios

#### [SCENARIO_ID]: [User Type] Self-Service
Validates: [BRx, VRy]
```gherkin
Given [user type] is logged in
And [self-service context]
When [action] is performed
Then [action] is successfully completed
And [appropriate status/permissions applied]
```

#### [SCENARIO_ID]: [Privileged User] Acting on Behalf
Validates: [BRx, VRy]
```gherkin
Given [privileged user] is logged in
And [target entity] is in [user] scope
And [valid request data]
When [action] is performed for [target]
Then [action] is successfully completed for [target]
And [privilege-specific behavior applied]
```

#### [SCENARIO_ID]: Unauthorized Access
Validates: [BRx, VRy]
```gherkin
Given [user] is logged in
And [target] is outside [user] access scope
When [action] is attempted
Then it is refused with "[ERROR_CODE]"
```

#### [SCENARIO_ID]: [Special Permission Logic] (if applicable)
Validates: [BRx, VRy]
```gherkin
Given [special conditions]
And [user type] with [specific attributes]
And [action] for [qualifying criteria]
When [action] is performed
Then [action] is successfully completed
And [special rule behavior applied]
```

### Business Rule Scenarios

#### [SCENARIO_ID]: [Business Rule Category]
Validates: [BRx, VRy]
```gherkin
Given [business rule context]
And [specific conditions that trigger rule]
When [action] is attempted
Then [rule enforcement result]
```

#### [SCENARIO_ID]: [Constraint Validation]
Validates: [BRx, VRy]
```gherkin
Given [constraint context]
And [condition that violates constraint]
When [action] is attempted
Then it is refused with "[ERROR_CODE]"
And [nothing changed]
```

#### [SCENARIO_ID]: [Configuration-Based Rules]
Validates: [BRx, VRy]
```gherkin
Given [configuration state]
And [configuration-dependent condition]
When [action] is performed
Then [configuration-driven behavior]
```

#### [SCENARIO_ID]: [Integration Rules]
Validates: [BRx, VRy]
```gherkin
Given [external system state]
And [integration requirements]
When [action] triggers integration
Then [integration behavior verified]
And [cross-system consistency maintained]
```

### [Domain-Specific] Scenarios

#### [SCENARIO_ID]: [Domain Logic Category]
Validates: [BRx, VRy]
```gherkin
Given [domain-specific context]
And [domain rules apply]
When [domain action] is performed
Then [domain-specific results]
And [domain calculations are correct]
```

### Notification Scenarios

#### [SCENARIO_ID]: Successful [Action] Notifications
Validates: [BRx, VRy]
```gherkin
Given [action] is successfully completed
When notifications are sent
Then [NotificationType1] notification is published
And [NotificationType2] is triggered
And [NotificationType3] is triggered
```

### Integration Scenarios

#### [SCENARIO_ID]: [External System] Integration
Validates: [BRx, VRy]
```gherkin
Given [external system requirements]
And [integration point data]
When [action] is performed
Then [external system interaction occurs]
And [integration result is verified]
```

#### [SCENARIO_ID]: [Complex Integration] Handling
Validates: [BRx, VRy]
```gherkin
Given [complex integration scenario]
When [triggering conditions occur]
And [integration processing happens]
Then [complex integration results verified]
And [integration state is consistent]
```

### Rules without a scenario

| Rule | What is missing |
|---|---|
| [BRx, VRy] | [The case nobody wrote, or why the pipeline cannot reach it] |

## Edge Cases

### Boundary Conditions
- [Specific boundary condition 1]
- [Specific boundary condition 2]
- [Date/time related edge cases]
- [Numeric limit edge cases]

### System Integration Points
- [External service integration scenarios]
- [Cross-system data consistency points]
- [Third-party API integration considerations]

### Performance Considerations
- [Large data volume scenarios]
- [Concurrent operation scenarios]
- [Resource-intensive operation scenarios]

### [Related Feature] Scenarios (if applicable)
- Scenarios: reference in [related-feature-specs.md]

---

## Template Usage Notes

### For Product Owners (PO):
- Fill in **Business Rules** section with clear, testable business constraints
- Ensure **Goal** clearly articulates business value
- Review **Persona** definitions for completeness

### For Developers (Dev):
- Complete **Target**, **Code Files**, **Domain Dependencies**, **External Systems**, **Inputs**, **Output**, and **Validation Rules** sections
- Document each domain dependency with a description and code file path
- Document each external system integration with a description and interface file path
- Ensure all technical constraints are captured in validation rules
- Reference actual code file paths accurately
- State the policy of every endpoint; one that states none requires a signed-in user
- A refusal (422) that quotes a number carries a `ValidationDiagnostic`

### For Testers:
- Develop comprehensive **Scenario Matrix** covering all validation rules and business rules
- **Give every scenario a stable id and a `Validates: BRx, VRy` line** — a scenario that names no rule
  cannot be counted as coverage of one
- Ensure each scenario is testable and has clear expected outcomes
- Include both positive and negative test scenarios
- Cover edge cases and boundary conditions

### Best Practices:
1. **Traceability**: Each scenario should map to specific business rules or validation rules
2. **Specificity**: Use concrete examples and specific error messages
3. **Completeness**: Cover happy path, validation failures, permission scenarios, and business rules
4. **Maintainability**: Structure scenarios logically for easy updates
5. **Clarity**: Write scenarios that can serve as living documentation
6. **One file per action**: a slice maps to one handler and one `.feature`; rules every action obeys go to `general.md`
