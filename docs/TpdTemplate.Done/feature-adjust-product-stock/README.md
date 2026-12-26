# Feature: Adjust the stock of a product

- **Outcome for the user:** an administrator corrects the stock of a product in the web client
- **From idea:** none · **Depends on:** none
- **Branch:** `feature/adjust-product-stock` · **Specs approved:** `267cd16`, 2026-12-26, "Duyệt và commit" (first approved at `8d22e71`; two scenarios and one row added since)
- **Started:** 2026-12-26 · **State:** done, 2026-12-26

## Request

"cho phép admin chỉnh tồn kho của sản phẩm" (let an administrator adjust the stock of a product)

## Acceptance criteria

Confirmed by the requester on 2026-12-26:

- [x] In the product list, an administrator adds units to a product or takes units away, and then sees the new stock.
- [x] Taking away more than there is gets refused with a clear message, and the stock does not change. Taking away exactly what is left gives 0.
- [x] An order placed while the administrator has the screen open is not undone: 10 in stock, 3 sold meanwhile, `+5` gives 12.
- [x] Someone who is not an administrator does not see the action, and the API refuses them.
- [x] Each adjustment is in the change history: old stock, new stock, who and when.
- [x] A deleted product cannot be adjusted.

**Out of scope:** showing the stock history; adjusting several products at once; importing from a file; the other administrator tasks in the web client.

## Progress

| Part | Owner | State | Evidence |
|---|---|---|---|
| [Specs](specs/plan.md) | `manage-specs-agent` | done | approved at `267cd16`; 101 live rules read at `067b524` |
| [Development](development/plan.md) | `development-agent` | done | API and web client, in `main` since `f8ea325` |
| [Testing](testing/plan.md) | `testing-agent`, `unit-test-agent` | done | every rule has a passing test; one older browser test is slow, see the result there |
| Review | `code-review-agent` | **not done**: gap accepted by the requester | "merge main, commit push main" and "complete the work move to done, commit then push", after hearing that no review was made |

State: `not started`, `in progress`, `blocked: <why>` or `done`. Evidence: a commit, a real test result, a verdict.

## You must do

- [x] Approve the text of the specs, with [Q4 and Q5](specs/challenge.md#questions)
- [x] Approve the scenarios that the [testing plan](testing/plan.md) added: `PSA_ADM_STK_BR_004`, `PSA_ADM_STK_EC_003`, and one row in `PSA_ADM_STK_FV_001`

## Decisions

| Date | Decision | By |
|---|---|---|
| 2026-12-26 | One feature, API and web client together | requester |
| 2026-12-26 | An adjustment adds or takes away units; it does not set a new total | requester |
| 2026-12-26 | No reason is asked; at most 10000 units at once; the web client locks the action while it sends | requester |
| 2026-12-26 | An adjustment of 0 is refused; adding units stops at 1000000000 | requester |
| 2026-12-26 | Merge into `main` before the review | requester |
| 2026-12-26 | Close the feature without a code review | requester |
