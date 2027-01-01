# Feature: User settings

- **Outcome for the user:** a signed-in user has their own language, light or dark, and time zone on every device
- **From idea:** `site-and-user-settings.md`, feature 2 · **Depends on:** `feature-site-settings`, done
- **Branch:** `feature/user-settings` · **Specs approved:** `efad703`, 2027-01-01: "Approved, write the code"; the changes of `5647f60`, 2027-01-01: "Agreed, fix all of it"; all of it as in `a1a5e49`, with `MYSET:VR5` and `SETTINGS:VR4`, 2027-01-01: "Approved, use 422 in both places and fix it all"
- **Started:** 2027-01-01 · **State:** done, 2027-01-01

## Request

> What I want to do next is the site settings of the coffee shop.
> Admin: the default settings of the app.
> Users: the personal settings.
>
> For example: language, currency, dark mode, time zone

On 2027-01-01:

> Start the feature for the settings of the user.

To the four decisions, the page, the criteria and the scope below:

> Agreed, write the specs.

## Acceptance criteria

Agreed by the requester on 2027-01-01.

- [x] Every signed-in user can use the settings, also one who is not registered as a customer. Nobody reads or changes those of somebody else, administrators included.
- [x] What is set on one device is there after signing in, or loading the site, on another.
- [x] Whoever used a switch at the top of the page can go back to "Default of the site" or "By device".
- [x] Visitors, and users who set nothing, see the site as before.
- [x] A signed-in user who loads the site waits at most 1 second for their settings. When the API is slow or cannot be reached, the site opens all the same, and does not change its language or brightness midway.
- [x] After a change of the time zone, the times of orders are shown in it.
- [x] A change that could not be saved is always reported, also when the user has gone to another page.
- [x] The page is in English and Vietnamese, works with the keyboard, and fits a phone of 375 pixels.

**Done along with it:** the open findings 9, 10 and 11 of the review of [the site settings](../../TpdTemplate.Done/feature-site-settings/development/plan.md#findings-of-the-review).

**Out of scope:** the time zone of the shop (feature 3 of the idea); currencies (4); the language of the confirmation e-mail; a change of one's own settings in the change history.

## Progress

| Part | Owner | State | Evidence |
|---|---|---|---|
| [Specs](specs/plan.md) | `manage-specs-agent` | done | approved, 2027-01-01 |
| [Development](development/plan.md) | `development-agent` | done | builds without warnings, 2027-01-01 |
| [Testing](testing/plan.md) | `testing-agent`, `unit-test-agent` | done | on the code of `36ed67a`, 2027-01-01: .NET 234, Vitest 492 and Playwright 149 passed; the requester read the Vietnamese texts |
| Review | `code-review-agent` | done | **Approve** of `a1a5e49`, 2027-01-01, the third review. [Findings](development/plan.md#findings-of-the-review) 1 to 11 and 13 to 15 are fixed, the last three after the approval; 12 is older and open |

State: `not started`, `in progress`, `blocked: <why>` or `done`. Evidence: a commit, a real test result, a verdict.

## You must do

- [x] Approve the text of the specs, with the proposals in [specs/challenge.md](specs/challenge.md#proposals-to-approve-with-the-text).
- [x] Read the Vietnamese texts of the page before the feature is done.
- [ ] After the merge: update the database, which gets a new table.

## Decisions

| Date | Decision | By |
|---|---|---|
| 2027-01-01 | Signing in on a browser with another choice: the account counts. A setting that the account does not have stays as the browser has it, and is not copied into the account by itself | requester: "Agreed, write the specs" |
| 2027-01-01 | After signing out the browser keeps the language and the brightness that are on the screen | requester: "Agreed, write the specs" |
| 2027-01-01 | The two switches change the site at once, and save to the account of a signed-in user | requester: "Agreed, write the specs" |
| 2027-01-01 | The time zone of a user counts only for the time an order was placed | requester: "Agreed, write the specs" |
| 2027-01-01 | The specs are approved, the proposals P1 to P6 included | requester: "Approved, write the code" |
| 2027-01-01 | A message about a change that was not saved goes away when somebody signs in or out: the next one may be somebody else (`MYSET:BR6`, `SETTINGS:BR6`) | requester: "Agreed, fix all of it" |
| 2027-01-01 | The other open tabs of a browser take on a new brightness at once, also from a late answer of the account (`FOLLOW:BR3`) | requester: "Agreed, fix all of it" |
| 2027-01-01 | A change that names no setting is refused with 422, for one's own settings and for those of the site (`MYSET:VR5`, `SETTINGS:VR4`). Before, it succeeded and changed nothing | requester: "I think it is a bad request with an invalid body", "Approved, use 422 in both places and fix it all" |
| 2027-01-01 | Finding 12, a page that does not load after signing in, is written down for later: [idea](../../TpdTemplate.Ideas/page-that-does-not-load.md) | requester, to the question "… and only write down point 12 for later?": "Approved, use 422 in both places and fix it all" |
| 2027-01-01 | The Vietnamese texts are right, and the feature is merged into `main`. Nobody but the author reviewed the fix of finding 13, as the requester was told | requester, shown the texts: "The texts are fine, merge it" |
