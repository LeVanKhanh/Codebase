# Feature: First visit

- **Outcome for the user:** somebody who does not know the shop yet learns how a visit works
- **From idea:** `coffee-shop-site.md` (A2) · **Depends on:** none in progress; `feature-home` is done
- **Branch:** `feature/first-visit` · **Specs approved:** `b5605e3`, 2026-12-31: "Approved, with something more: 1 -> add the time zone as well, so that people understand" · `NAV:BR18` with `d3d8785`, 2026-12-31: "Approved", and "Agreed" to the exact words of its limit
- **Started:** 2026-12-31 · **State:** done, 2026-12-31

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
| [Development](development/plan.md) | `development-agent` | done | build, type check and lint clean, 2026-12-31; `137004f`, `af33224` |
| [Testing](testing/plan.md) | `testing-agent`, `unit-test-agent` | done | on `af33224`, 2026-12-31: .NET 179, Vitest 265 and Playwright 112 passed |
| Review | `code-review-agent` | done | Approve for `137004f`, and for everything up to `af33224`, 2026-12-31, by an agent that did not write the code |

State: `not started`, `in progress`, `blocked: <why>` or `done`. Evidence: a commit, a real test result, a verdict.

## Review

Verdict for `137004f`: **Approve**, with 5 findings that should be fixed and 4 nits. All nine were corrected in `af33224`:

| # | Finding | Result |
|---|---|---|
| 1 | A screen reader did not hear the numbers of the steps | corrected |
| 2 | A click without a place, as assistive technology sends it, dropped the food in a corner | corrected: in the middle |
| 3 | The scrolling of the whole site had changed without a rule, and tests saw only a part of it | `NAV:BR18`, with tests |
| 4 | The guide and the code disagreed on the part of the pond that a phone shows; the step for a new language left most texts out | the code was wrong and is corrected; the guide names all texts |
| 5 | No test saw whether the pond rests, stops, and ignores a held key | tests added |
| 6 | nit: a phone number with "(0)" gives a wrong link | the guide says how to write it |
| 7 | nit: the fish were blurred after a move to a sharper screen | corrected |
| 8 | nit: a typing error in the opening hours broke the page | the build refuses it |
| 9 | nit: the README of the client did not name First visit | corrected |

The second review found the nine closed and no defect in the code, but asked for changes: a sentence of `NAV:BR18` was untrue from the second page of the list on. It was corrected, with a
scenario and tests, and the requester approved the rule. The third review: **Approve**, with two remarks on the documents. They are corrected in `d3d8785` and with the closing, and were not reviewed again.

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
| 2026-12-31 | A word that was twice in the Vietnamese slogan is corrected in the shop and in its spec, `1b335a1` | requester |
| 2026-12-31 | The feature is complete. Not tried, and left so: a real phone, a real screen reader, Safari and Firefox. The address, the phone number and the map of the sample are invented | requester: "Agreed, close the feature and merge it into main" |
