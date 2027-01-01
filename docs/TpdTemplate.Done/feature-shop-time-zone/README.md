# Feature: Time zone of the shop

- **Outcome for the user:** the day of the shop starts at midnight at the shop
- **From idea:** `site-and-user-settings.md`, feature 3 · **Depends on:** `feature-site-settings` and `feature-user-settings`, both done
- **Branch:** `feature/shop-time-zone` · **Specs approved:** `8a37170`, 2027-01-01: "Agreed, run it"
- **Started:** 2027-01-01 · **State:** done, 2027-01-01

## Request

On 2027-01-01, written down in the idea:

> An administrator can save the time zone of the shop in Site settings. Visit us shows the opening hours with the time zone that was set. When a new day starts, or something takes effect, goes by the
> time zone that was set.

To the proposals 9 to 14 of the idea:

> Agreed, correct it.

To start, on 2027-01-01:

> CodeBase: the time zone of the shop.

## Acceptance criteria

Agreed by the requester on 2027-01-01, together with the specs.

- [x] An administrator sets the time zone of the shop on "Site settings", from the same list as in "My settings". It starts as Asia / Ho Chi Minh, and every change is in the change history.
- [x] A new price starts at 0:00 at the shop. In Vietnam that is no longer 7:00 in the morning.
- [x] An order has the price and the year of the day it is at the shop. A later change of the time zone changes no order.
- [x] The export of a day has the orders of that day at the shop.
- [x] "Visit us" names the time zone that was set, and says rightly whether the shop is open. Without the time zone it still shows the opening hours.
- [x] The page warns that a change can move today by a day.
- [x] The page is in English and Vietnamese, works with the keyboard, and fits a phone of 375 pixels.

**Out of scope:** currencies (feature 4 of the idea); opening hours on a screen, or different ones per day; a screen for prices or for the export, which are in the API only; repairing prices after a change
of the time zone.

## Progress

| Part | Owner | State | Evidence |
|---|---|---|---|
| [Specs](specs/plan.md) | `manage-specs-agent` | done | approved, 2027-01-01, `8a37170` |
| [Development](development/plan.md) | `development-agent` | done | `30702cf` and `d7f21bb`; builds without warnings, 2027-01-01 |
| [Testing](testing/plan.md) | `testing-agent`, `unit-test-agent` | done | on `fdf604b`, 2027-01-01: 271 .NET, 503 Vitest and 152 Playwright passed; the requester tried it |
| Review | `code-review-agent` | done | **Approve** of `72ba2ca`, 2027-01-01, the first review; nothing to fix before the merge. [Findings](development/plan.md#findings-of-the-review) 1 to 4 are open and noted in the idea; 5 is corrected |

State: `not started`, `in progress`, `blocked: <why>` or `done`. Evidence: a commit, a real test result, a verdict.

## You must do

- [x] Approve the text of the specs, with the proposals in [specs/challenge.md](specs/challenge.md#proposals-to-approve-with-the-text).
- [x] Try it out, and read the Vietnamese texts of the page.
- [ ] In each environment, before this version runs: update the database, whose site settings get a new column. In Development the API does it when it starts; done on the requester's computer, 2027-01-01.

## Decisions

| Date | Decision | By |
|---|---|---|
| 2027-01-01 | Points 9 to 14 of the idea: one feature; it starts as `Asia/Ho_Chi_Minh`; "Visit us" names it as "My settings" does; hours without a time zone when it cannot be loaded; the year of an order number too; a warning and nothing more for a change further west | requester: "Agreed, correct it" |
| 2027-01-01 | The specs are approved, with the proposals P1 to P4 and the acceptance criteria | requester: "Agreed, run it" |
| 2027-01-01 | The go covers: committing on `feature/shop-time-zone`; starting `development-agent`, `unit-test-agent` and `code-review-agent`; fixing what the review lists under "Fix before merge"; correcting what `historical-data-design.md` and `import-export-design.md` say about UTC. It does not cover a merge or a push | requester: "Agreed, run it" |
| 2027-01-01 | The try-out is fine, and so are the Vietnamese texts | requester: "Fine, all three agreed" |
| 2027-01-01 | `data-accessor-design.md` and `general-handler-design.md`, which still named `clock.Today`, are corrected too | requester: "Fine, all three agreed" |
| 2027-01-01 | The time zones that browsers list and .NET here does not know (America/Ciudad_Juarez, America/Coyhaique, Antarctica/Troll, Asia/Urumqi) stay refused, with a message in English | requester: "Fine, all three agreed" |
| 2027-01-01 | A day on which it is 0:00 twice starts the first time. The rule does not say so and no test proves it: an accepted gap | requester: "Fine, all three agreed" |
| 2027-01-01 | The feature is complete, with findings 1 to 4 of the review left for later: close it, merge it into `main` and push `main` | requester: "Agreed, merge and push" |
