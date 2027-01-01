# Specs: challenge result

Owner: `manage-specs-agent`. What was tried against the requirement, and what it brought up.

**Verdict:** ready. No question blocks a rule; the proposals P1 to P6 were approved with the text on 2027-01-01

## Findings

| # | Statement challenged | The case that breaks it | Became |
|---|---|---|---|
| 1 | The account counts when somebody signs in | The account was never used for settings. Is that "Default of the site"? Then signing in would take away what the browser remembers | "not set" and "Default of the site" are two different things: `FOLLOW:BR2`, `BR4`, and the *Output* of `FOLLOW:` |
| 2 | The browser's choice is not copied into the account by itself | The user opens My settings, sees "Dark", which only this browser has, and believes that it is saved | the page says so, and "Save" can be used: `MYSET:BR3`, `BR4`, proposal P2 |
| 3 | After signing out the browser keeps what is on the screen | The user chose "By device" while the default of the site is dark. The browser can only remember light or dark today | the browser remembers "By device" too: `FOLLOW:BR4`, `DEFAULTS:BR1`, `LANG:BR6` |
| 4 | When a switch cannot save, the choice is "only saved in this browser" (agreed text) | The account has "Light", the switch to dark fails, the user loads the site again: the account counts, and the site is light. The message was not true | the message says that the choice may be gone the next time: `MYSET:BR5`, proposal P1 |
| 5 | The switches save at once | Dark, light, dark within a second: the answers arrive in any order, and the account ends with "Light" | the last choice counts, in the account too: `MYSET:BR5` |
| 6 | The same | My settings is open, with another choice that is not saved yet | the switch wins on the page too: `MYSET:BR5` |
| 7 | At most 1 second, and no change midway | The settings come after 3 seconds, and every time so: the user would never get them | a late answer counts the next time: `FOLLOW:BR3`, as `DEFAULTS:BR7` does |
| 8 | The same | The user has used a switch, or has signed out, when the late answer arrives | it changes neither the new choice nor anything for the next user: `MSF_ANY_SET_IN_003` |
| 9 | The same | `DEFAULTS:BR7` already waits 1 second for the defaults | one second for both together: `FOLLOW:BR3`, `DEFAULTS:BR7` |
| 10 | The settings count "on loading" | Signing in loads nothing: the sign-in page would lead to the wanted page in the old language | they are asked for on signing in too: `FOLLOW:BR3` |
| 11 | The time zone comes late too | The times of orders would be wrong for the rest of the visit, and nothing would show it | only these times follow at once: `FOLLOW:BR6`, proposal P4 |
| 12 | The browser keeps everything after signing out | The next user would see their orders in the time zone of the first one | the time zone is not kept: `FOLLOW:BR6` |
| 13 | The list of time zones comes from the browser | In Chromium it has Asia/Saigon and Asia/Calcutta, and neither Ho Chi Minh nor Kolkata (tried on 2027-01-01 in Node, which has the same engine). Somebody in Vietnam types "Hồ Chí Minh" and finds nothing | today's names, found with and without accents: `MYSET:BR7`, proposal P3 |
| 14 | The API refuses a time zone that does not exist | Its list and that of a browser differ, so it could refuse one that the page offers | it checks the form only, as for a language: `MYSET:VR3`; an unknown one counts as "By device": `FOLLOW:BR7` |
| 15 | Two devices change settings | One the language, the other light or dark, with the page open since before | only what was changed is sent: `MYSET:BR4`. At the very same moment the later one is refused: `MYSET:VR4` |
| 16 | Every signed-in user has settings | The account does not exist anywhere until somebody registers as a customer | they belong to the identity, not to the customer: `MYSET:BR1` |
| 17 | A failure is always reported | The page was left: today nobody hears of it. That is finding 10 of the site settings | `MYSET:BR6`, and the same for administrators: `SETTINGS:BR6` |
| 18 | The same | The user has signed out, and the next one signs in: the message would be about somebody else | no message then: `MYSET:BR6`, `SETTINGS:BR6` |
| 19 | The page "Site settings" shows what is saved | The administrator leaves and comes back before the answer, and the settings read before it arrive after it. That is finding 9 of the site settings | the rule holds; it gets a scenario: `SSC_ADM_SET_BR_011` |

## Proposals to approve with the text

Nobody asked for these, or they differ from what was agreed.

| # | Proposal | Why | Rule |
|---|---|---|---|
| P1 | When a switch cannot save, the message says "not in your account, and may be gone the next time you load the site". **Agreed was:** "only saved in this browser" | finding 4: the agreed text is not true when the account has another value | `MYSET:BR5` |
| P2 | A setting that only this browser has is marked on the page, and "Save" can be used for it at once | finding 2 | `MYSET:BR3`, `BR4` |
| P3 | A time zone is listed as "Asia / Ho Chi Minh (GMT+7)", with names in English in every language, and is found by typing | about 400 entries; browsers have no translated names of cities | `MYSET:BR7` |
| P4 | Settings that come after more than 1 second count from the next time the site is loaded. Only the times of orders follow at once | findings 7 and 11 | `FOLLOW:BR3`, `BR6` |
| P5 | The account also wins over a language chosen on the sign-in page just before signing in | follows from the first decision, and can surprise | `FOLLOW:BR1` |
| P6 | The words "My settings" and "Default of the site", in Vietnamese "Cài đặt của tôi" and "Mặc định của trang" | close to "Site settings", "Cài đặt trang" | `NAV:BR5`, `MYSET:BR2` |

## Questions

None is open.

## For the development

- The switches write the choice of the browser in `language.ts` and `appearance.ts`. Both know a fixed value only; "By device" as a choice is new there, and in `hasChosenLanguage` and `hasChosenAppearance`.
- The brightness that the browser remembers reaches other open tabs through the `storage` event. A late answer of the account does not change the tab that asked; the other tabs follow it, as decided on 2027-01-01 after the review (`FOLLOW:BR3`).
- `shared` must not import from `features`: the switches are in `shared/ui`, and saving to the account belongs to `features/settings`.
- A save must not end up in the account of the next user when somebody signs out and another one signs in meanwhile: the token is read when the request is sent.
- The first change creates the settings. Nothing is recorded in the change history (`MYSET:BR10`), so they do not have to exist before, unlike the site settings.
