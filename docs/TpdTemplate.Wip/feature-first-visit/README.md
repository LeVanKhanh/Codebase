# Feature: First visit

- **Outcome for the user:** somebody who does not know the shop yet learns how a visit works
- **From idea:** `coffee-shop-site.md` (A2) · **Depends on:** none in progress; `feature-home` is done
- **Branch:** `feature/first-visit` · **Specs approved:** `b5605e3`, 2026-12-31: "Approved, with something more: 1 -> add the time zone as well, so that people understand"
- **Started:** 2026-12-31 · **State:** in progress

## Request

The requester brought their own design of the page, interactive, with new pictures of the pond and of the three corners. It is not stored here: what counts is written below and in the
specs.

> Start the page "First visit". I have redesigned the pictures.

Said earlier about the same design:

> Note: my design of Home and First visit does not affect the sidebar.

## Acceptance criteria

Confirmed by the requester on 2026-12-31, together with the specs: "Approved, with something more: 1 -> add the time zone as well, so that people understand".

- [x] Home has a button "First visit" beside "Menu". It leads to a page of its own, open to everybody. The sidebar and the top of the page are as before.
- [x] In the pond a shoal of fish swims. A touch anywhere drops food, and the fish come and eat it. It works with the keyboard too, and stands still for somebody who wants less motion.
- [x] Three corners of the shop, each with its picture, its name and a sentence.
- [x] Three numbered steps say how a visit works.
- [x] "Visit us" has the address, the hours, the phone number and a button that opens the map.
- [x] The page says whether the shop is open now, right also for somebody in another time zone, and names the time zone of the shop.
- [x] Pictures, corners, steps, address, hours, phone and map are set in one place, next to the name of the shop, for each language.
- [x] It looks like the design on a wide screen. On a phone of 375 pixels nothing is cut off, and all is easy to read in light and in dark mode.

**Out of scope:** an item in the menu; other hours for single days or holidays; a map inside the page; a page "About us"; articles and the button "Read articles"; the further items of the
menu, the search and the bar at the bottom of a phone that the design draws.

## Progress

| Part | Owner | State | Evidence |
|---|---|---|---|
| [Specs](specs/plan.md) | `manage-specs-agent` | done | approved with `b5605e3`, 2026-12-31; `NAV:BR18`, added after the review, approved on the same day |
| [Development](development/plan.md) | `development-agent` | done | build, type check and lint clean, 2026-12-31; `137004f`; the corrections are in the commit "Correct the findings of the First visit review" |
| [Testing](testing/plan.md) | `testing-agent`, `unit-test-agent` | done | 2026-12-31: Vitest 265 and Playwright 110 passed; .NET not run, nothing there is changed |
| Review | `code-review-agent` | in progress | Approve for `137004f`, 2026-12-31, by an agent that did not write the code: 5 findings that should be fixed, 4 nits. Second review of the corrections: all nine closed, no defect in the code; Request changes for a sentence of `NAV:BR18` that was untrue. It is corrected |

State: `not started`, `in progress`, `blocked: <why>` or `done`. Evidence: a commit, a real test result, a verdict.

## You must do

- [x] Confirm the acceptance criteria and approve the specs in [specs/plan.md](specs/plan.md), with the findings marked **to see** in [specs/challenge.md](specs/challenge.md).

## Decisions

| Date | Decision | By |
|---|---|---|
| 2026-12-31 | The split: Home first, then "First visit", then articles | requester: "Agreed, write it down" |
| 2026-12-31 | The design does not change the sidebar | requester |
| 2026-12-31 | The pond and the corners have the new pictures, in place of the drawings | requester: "I have redesigned the pictures" |
| 2026-12-31 | The specs and the acceptance criteria are approved, the findings marked **to see** included. The four pictures may be used again by others | requester: "Approved", to the list of these findings |
| 2026-12-31 | The page names the time zone of the opening hours | requester: "add the time zone as well, so that people understand" |
| 2026-12-31 | All nine findings of the review are corrected before the merge. The way the whole site scrolls is to become a rule, `NAV:BR18` | requester: "Correct all 9 points" |
| 2026-12-31 | The text of `NAV:BR18` is approved, with its limit for going back from another site | requester: "Approved" |
