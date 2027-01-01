# Feature: Site settings

- **Outcome for the user:** an administrator sets which language and which of light and dark somebody gets who has not chosen
- **From idea:** `site-and-user-settings.md`, feature 1 · **Depends on:** none
- **Branch:** `feature/site-settings` · **Specs approved:** `74e147b`, 2026-12-31: "Approved, write the code"; the new sentence of `DEFAULTS:BR7` in `3f66a5e`, 2027-01-01: "commit", to a question that named it
- **Started:** 2026-12-31 · **State:** done, 2027-01-01

## Request

> What I want to do next is the site settings of the coffee shop.
> Admin: the default settings of the app.
> Users: the personal settings.
>
> For example: language, currency, dark mode, time zone

To the split into four features, the four points under *Decided* in the idea, and starting with this one:

> Agreed, start.

## Acceptance criteria

Confirmed by the requester on 2026-12-31, together with the specs: "Approved, write the code".

- [x] An administrator finds "Site settings" in a new group "Admin" of the menu. Nobody else sees the group or the settings, and the API refuses a change by anybody else.
- [x] The page has the default language ("By device", English, Tiếng Việt) and the default for light or dark ("By device", Light, Dark), and says for whom they count and from when.
- [x] Until an administrator changes something, the site behaves as before.
- [x] After a change, whoever has not chosen gets the new default the next time they load the site, on the sign-in page too, without a new build of the site.
- [x] Whoever used one of the two switches at the top of the page keeps their choice, whatever the default is.
- [x] A first visit never starts in one language or brightness and then changes to another. When the API is slow or cannot be reached, the site opens all the same.
- [x] Each change is in the change history: which setting, old value, new value, who and when.
- [x] Two administrators who change different settings do not undo each other.
- [x] The page is in English and Vietnamese, works with the keyboard, and fits a phone of 375 pixels.

**Out of scope:** settings of a user that follow them to other devices, and "By device" as a choice of a user (feature 2 of the idea); the time zone of the shop (3); currencies (4); setting on a screen
which languages the site offers, or the name, texts and colours of the shop; showing the change history.

## Progress

| Part | Owner | State | Evidence |
|---|---|---|---|
| [Specs](specs/plan.md) | `manage-specs-agent` | done | approved, 2026-12-31 |
| [Development](development/plan.md) | `development-agent` | done | built and tried on SQL Server, 2026-12-31 |
| [Testing](testing/plan.md) | `testing-agent`, `unit-test-agent` | done | on the code of `66d1120`, 2027-01-01: .NET 197, Vitest 387 and Playwright 141 passed; the requester read the Vietnamese texts |
| Review | `code-review-agent` | done | **Approve** of `66d1120`, 2027-01-01, the third review. [Findings](development/plan.md#findings-of-the-review) 1 to 8 are fixed; 9 to 11 are minor and open |

State: `not started`, `in progress`, `blocked: <why>` or `done`. Evidence: a commit, a real test result, a verdict.

## You must do

- [x] Confirm the acceptance criteria, and approve the text of the specs, with the proposals in [specs/challenge.md](specs/challenge.md#proposals-to-approve-with-the-text).
- [x] Read the Vietnamese texts of the page before the feature is done.
- [ ] After the merge: update the database, which gets a new table.

## Decisions

| Date | Decision | By |
|---|---|---|
| 2026-12-31 | Four features; the site settings first | requester: "Agreed, start" |
| 2026-12-31 | One's own choice, then the default of the administrator, then the device. "By device" is a value of a default, and the first one | requester: "Agreed, start" |
| 2026-12-31 | The defaults are in the database; the languages offered stay in the source | requester: "Agreed, start" |
| 2026-12-31 | The page opens the group "Admin" of the menu; visitors go on using the two switches | requester: "Agreed, start" |
| 2026-12-31 | The specs are approved, the proposals P1 to P4 included | requester: "Approved, write the code" |
| 2027-01-01 | The five findings of the review are fixed. `DEFAULTS:BR7` says that with one language, whoever has chosen light or dark does not wait | requester: "Fix all five" |
| 2027-01-01 | The minor findings 9 to 11 stay open and do not hold the merge | requester: "Write it in the documents and commit" |
| 2027-01-01 | The Vietnamese texts are right, and the feature is merged into `main`. Not tried: a real phone, a screen reader, Safari and Firefox | requester, shown the texts: "Fine, merge it" |
