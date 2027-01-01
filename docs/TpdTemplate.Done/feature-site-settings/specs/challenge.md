# Specs: challenge result

Owner: `manage-specs-agent`. What was tried against the requirement, and what it brought up.

**Verdict:** ready. No question blocks a rule; the four proposals were approved with the text on 2026-12-31

## Findings

| # | Statement challenged | The case that breaks it | Became |
|---|---|---|---|
| 1 | The administrator sets the language of the site | A browser always has a language, so with `LANG:BR5` as it is the default would hardly ever count | the default comes before the browser, unless it is "By device": `LANG:BR5`, `DEFAULTS:BR1` |
| 2 | A default is for everybody | Somebody chose dark yesterday, and the default becomes light today | a choice always wins: `DEFAULTS:BR2` |
| 3 | The administrator changes the default and looks at the site | They chose a language themselves long ago, so nothing changes for them and it looks broken | the page says for whom the settings count and from when: `SETTINGS:BR5` |
| 4 | A new default counts at once | Somebody is filling in a form while the page changes its language or turns dark | it counts from the next time the site is loaded: `DEFAULTS:BR6` |
| 5 | The defaults come from the API | The page is drawn before the answer is there: it starts in English and light, then jumps | the site waits, but not long: `DEFAULTS:BR7`, proposal P1 |
| 6 | The same | The API cannot be reached. Home and First visit work without it today | the last known defaults, else the device, and no message: `DEFAULTS:BR7` |
| 7 | The default is one of the languages offered | The owner takes Vietnamese out of `shop.ts` after it became the default. The API does not know that list | counts as "By device": `DEFAULTS:BR8`; the API checks only the form of the code: `SETTINGS:VR1` |
| 8 | The page has a list of languages | The shop offers one language only | no setting for the language: `SETTINGS:BR5` |
| 9 | Two administrators change settings | One changes the language, the other, with the page open since before, light or dark. Sending both settings would undo the first change unseen (*Always true* 6) | only what was changed is sent: `SETTINGS:BR3` |
| 10 | The same | Both change the same setting | the later one counts, and both are in the history. At the very same moment the later one is refused: `SETTINGS:VR3` |
| 11 | Each change is recorded | The very first change: the history is written when something that exists changes, not when it is added | `SETTINGS:BR4` names the first change, with its scenario. **For development: see below** |
| 12 | Only an administrator changes the settings | A signed-in user types the address of the page | the page says so and shows no setting: `SETTINGS:BR7`. The API refuses with 403 |
| 13 | Everybody gets the defaults | So the API must answer visitors, who must not learn who the administrators are | open to everybody, and nothing but the two settings: `DEFAULTS:BR5` |
| 14 | The browser remembers light or dark | True today, and no rule says it | `DEFAULTS:BR3`, `[inferred-from-code]`: confirmed when the text is approved |
| 15 | The settings belong to the identity of the shop, set in one place in the source (`SHOP:BR1`, `BR2`) | The proposal of 2026-12-31 said that these two rules change | they do not have to: the main language stays in the source as the last resort, and a default is not part of the identity |
| 16 | The group "Admin" is there for administrators | The site cannot find out whether somebody is one | no group then, like the word "Administrator": `NAV:BR3` |

## Proposals to approve with the text

Nobody asked for these. Each has a value or a wording that the requester may change.

| # | Proposal | Why | Rule |
|---|---|---|---|
| P1 | The site waits **at most 1 second** for the defaults, and only for somebody who has not chosen both | long enough for a normal answer, short enough not to look broken. Without waiting, a first visit could jump from one language to another | `DEFAULTS:BR7` |
| P2 | A new default counts from the next time the site is loaded, not on pages that are open | nobody is interrupted | `DEFAULTS:BR6` |
| P3 | A button "Save", not saving with each choice | a setting for everybody deserves a second look | `SETTINGS:BR6` |
| P4 | The words "Admin" and "Site settings", in Vietnamese "Quản trị" and "Cài đặt trang" | "Admin" was the word of the sidebar idea | `NAV:BR3` |

## Questions

None is open.

## For the development

- The change history is written for an entity that is modified, not for one that is added (`AuditSaveChangesInterceptor`). For finding 11 the settings must exist before the first change.
- The browsers of today's visitors may already hold `auto` for light or dark. That is not a choice (`DEFAULTS:BR2`): only `light` and `dark` are.
- `LanguageSwitch.vue` and the switch for light and dark write the choice of the user. A default must never be written there, or it becomes a choice.
