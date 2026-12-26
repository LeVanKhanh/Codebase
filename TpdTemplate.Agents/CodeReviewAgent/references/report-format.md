# Review report — finding grammar, severity ladder, verdict

Open this at **STEP 8** of [`../SKILL.md`](../SKILL.md).

## Finding grammar

One line per finding, in this order — nothing optional except the rule citation when no document covers
the rule:

```
[severity] <file>:<line> — <what is wrong> — <the concrete failure it causes> — fix: <the change> — <BR/VR id | architecture doc>
```

Good:

```
[blocker] src/TpdTemplate.Application/Features/Products/Commands/ProductAdd.cs:74 —
  the duplicate-SKU guard reads then writes with no DB constraint behind it — two concurrent
  requests with the same SKU both pass the pre-read and create two rows, and VR4 then holds for
  neither — fix: add the unique index in the Product EF configuration with its migration, and map
  the violation to the existing ErrorType — VR4 · data-accessor-design.md
```

Not a finding: *"validation could be more robust"*, *"consider extracting this"*, *"naming is unclear"*
with no name proposed. **If you cannot name the failing input or the rule, it is not a finding** — it is
a question, and questions go in their own section.

## Severity ladder

Severity is a promise about consequence, not about how strongly you feel:

| Severity | Means | Examples |
|---|---|---|
| **blocker** | Will break production, violate a spec rule, or leak data. **Cannot ship.** | missing ownership check, secret in the diff, a BR with no implementation, red build, missing diagnostic on a 422 that quotes a number, Application referencing Infrastructure, schema change without a migration |
| **major** | Wrong or unmaintainable, but not immediately breaking. **Fix before merge.** | scope creep, rule in the wrong layer, N+1, a use case with no `.feature`, a concrete client injected instead of its port |
| **minor** | Real but small; safe to fix in a follow-up if the requester chooses. | missing `AsNoTracking()` on a read, interpolated log message, a Command returning too much |
| **nit** | Preference. **Never blocks, and never inflated.** | a name, an ordering, a redundant comment |

Inflating a nit to look thorough costs the ladder its meaning as surely as hiding a blocker.

## Verdict rule

| Any finding at | Verdict |
|---|---|
| `blocker` or `major`, or a red build / red test | **Request changes** |
| `minor` / `nit` only | **Approve** — with the list, non-blocking |
| nothing | **Approve** |

**Approve means you would ship it.** Do not soften a blocker to unblock someone; do not withhold an
Approve over a nit.

## Report skeleton

```markdown
# Code review — <target> (<work item id>: <title>)

**Verdict: Request changes** (2 blockers, 3 majors, 1 minor)

## What I reviewed
- Target: <branch | PR id | working tree> · range `<git range>` · <n> files, +<a>/-<b>
- Spec: <bundle | Provide-mode request | self-routed Spec Map — say which> → <spec files, BR/VR in scope>
- Work item: <id> — acceptance criteria restated:
  1. …
- Build: `dotnet build` <green/red> · `dotnet test` <passed>/<failed>/<skipped> (real numbers)

## Spec fidelity
| Rule | Implemented in | Verdict |
|---|---|---|
| BR3 | ProductAdd.cs:41 | ✅ |
| VR4 | — | ❌ blocker #1 |
| — | GetProductsPaged.cs:12 | ⚠ scope creep — no rule asked for it |

## Findings
### Blockers
1. [blocker] …
### Majors
### Minors / nits

## Delivery gaps the requester owes (outside the repo)
- Migration `<name>` must be applied to STAGING and PROD.
- New setting `<Section:Key>` — each environment must supply it.

## Out of scope (pre-existing — not blocking this change)
- …

## Spec drift / gaps → manage-specs-agent
- …

## Could not verify
- Runtime behaviour of the notification path — needs a deployed environment (testing-agent).

## Routing
- `src/` findings → development-agent (`/tpd-develop <id>`): #1, #2, #4
- `tests/` findings → unit-test-agent (`/tpd-unit-test <use case>`): #3
- spec gaps → manage-specs-agent (`/tpd-specs <feature-id>`)
```

**Keep the routing section.** A finding with no owner does not get fixed, and the two implementer agents
own disjoint trees: development-agent cannot write a test, unit-test-agent cannot touch `src/`.

## Re-review after a fix

Review **the new diff**, not the whole change again: confirm each finding is closed (cite the new line),
say which are still open, and check the fix introduced nothing new. Keep the original numbering so the
conversation stays traceable. A finding "closed" by deleting the test that caught it is still open.
