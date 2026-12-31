# Feature: Articles

- **Outcome for the user:** a visitor reads articles by topic
- **From idea:** `coffee-shop-site.md` (F2) · **Depends on:** none in progress; `feature-home` and `feature-first-visit` are done
- **Branch:** `feature/articles` · **Specs approved:** `7e4c112`, 2026-12-31: "Approved, start the code"; the change of `ART:BR15` in `1931f52`, 2026-12-31: "Do all three"
- **Started:** 2026-12-31 · **State:** in progress

## Request

The requester's own design of Home, an interactive page that is not stored here, has the button "Read articles", the block of new articles with its topics, and the suggested book. Asked
which page comes next, they chose the articles.

To the proposal of six points (an address for each article; "Read articles" opens a page of its own, and Home has the four newest with "See all"; nothing new in the sidebar; articles stay
in the language they were written in; the four topics of the design; no saving and no search), and to putting the four articles of the design into this public repository:

> Agreed, it can wait until the page First visit is finished.
> 3 -> a link to the page "Articles" can be added, following the new design

Then: "Start the page Articles".

## Acceptance criteria

Confirmed by the requester on 2026-12-31, together with the specs: "Approved, start the code".

- [x] The sidebar has one new item, "Articles". It leads to a page with all articles as cards, the newest first, open to everybody. The rest of the sidebar and the top of the page are as before.
- [x] A button for each topic shows only its articles.
- [x] Each article has an address of its own that can be sent to somebody else.
- [x] Home has the button "Read articles", the four newest articles with the buttons of the topics and "See all", and the suggested book with a button to its article.
- [x] The four articles of the design are there, in Vietnamese in both languages of the site. Topics, dates and buttons follow the language of the site.
- [x] A new article is one file and its picture. When something is missing in it, the build says what.
- [x] Home looks like the design on a wide screen. On a phone of 375 pixels nothing is cut off, and all is easy to read in light and in dark mode.

**Out of scope:** writing articles on a screen (F3); saving an article for later; search; comments; a second language for one article; the further items of the menu, the search and the bar at
the bottom of a phone that the design draws.

## Progress

| Part | Owner | State | Evidence |
|---|---|---|---|
| [Specs](specs/plan.md) | `manage-specs-agent` | done | approved, 2026-12-31 |
| [Development](development/plan.md) | `development-agent` | done | type check, lint and build clean, 2026-12-31 |
| [Testing](testing/plan.md) | `testing-agent`, `unit-test-agent` | done | Vitest 342 passed, Playwright 133 passed, 2026-12-31 |
| Review | `code-review-agent` | in progress | first review of `87f9c3c`, 2026-12-31: **Request changes**. F1 to F5 are corrected. Second review, of `1931f52`, on the same day: **Approve**, F1 to F5 closed, F6 and F7 minor. Both are corrected, and that change waits for a last look |

State: `not started`, `in progress`, `blocked: <why>` or `done`. Evidence: a commit, a real test result, a verdict.

## You must do

- [x] Confirm the acceptance criteria and approve the specs in [specs/plan.md](specs/plan.md), with the findings marked **to see** in [specs/challenge.md](specs/challenge.md).

## Decisions

| Date | Decision | By |
|---|---|---|
| 2026-12-31 | The six points of the proposal, with a link in the sidebar | requester: "Agreed", "a link to the page can be added" |
| 2026-12-31 | The four articles of the design go into this public repository | requester: "Agreed" |
| 2026-12-31 | The suggested book stays in this feature, although the idea thought of a split: its button leads to an article, so it is of no use without them | proposed as one feature; requester: "Agreed" |
| 2026-12-31 | The specs and the acceptance criteria are approved, the findings marked **to see** included, after a mockup of the three pages. The sample articles may be used again by others | requester: "I want to see the design of the page", then "Approved, start the code" |
| 2026-12-31 | The page of an article looks as in that mockup: one narrow column, a large picture, the opening in larger letters. It is not stored here | requester: "Approved" |
| 2026-12-31 | All five findings of the first review are corrected before the merge | requester: "Pass it on to be corrected" (F1 to F3), "Do all three" (F4, F5 and the next row) |
| 2026-12-31 | `ART:BR15` also names what the build already refused: a picture together with the cover of a book, and a line at the top that is not known | requester: "Do all three" |
