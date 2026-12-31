# Testing: action plan

Owner: `testing-agent` plans; `unit-test-agent` fills in the automated tests. The steps of a scenario live in the Scenario Matrix of its spec. This plan only
says how each one is proven.

## Planned test cases

*Web*: Vitest with the whole client mounted, in `src/app/articles.test.ts` unless another file is named. *Build*: Vitest that really builds a small page, in `build/articles.test.ts`. *Browser*: Playwright, in `e2e/articles.spec.ts` unless another file is named.

| Scenario id | Title | Validates | Proven by | State |
|---|---|---|---|---|
| `ART_ANY_PAG_HP_001` | Articles is open to everybody | `ART:BR1`, `BR4`, `BR5` | web | passed |
| `ART_ANY_PAG_HP_002` | Reading an article | `ART:BR1`, `BR2`, `BR5`, `BR9` | web | passed |
| `ART_ANY_PAG_HP_003` | Only one topic | `ART:BR6` | web | passed |
| `ART_ANY_PAG_HP_004` | A link that somebody sent | `ART:BR1`, `BR3` | web | passed |
| `ART_ANY_PAG_BR_001` | The topic is in the address | `ART:BR7` | web | passed |
| `ART_ANY_PAG_BR_002` | Choosing a topic does not move the page | `ART:BR7` | browser, on a phone and on a wide screen | passed |
| `ART_ANY_PAG_BR_003` | The language of the site and that of the article | `ART:BR10` | web | passed |
| `ART_ANY_PAG_BR_004` | The order of the articles | `ART:BR4` | web | passed |
| `ART_ANY_PAG_BR_005` | What a text can have | `ART:BR11` | web | passed |
| `ART_ANY_PAG_BR_006` | HTML is not carried out | `ART:BR11` | web, with a script, a picture and a link that runs something too | passed |
| `ART_ANY_PAG_BR_007` | Nothing from elsewhere | `ART:BR12` | browser. The other site itself is replaced | passed |
| `ART_ANY_PAG_BR_008` | The cover of a book | `ART:BR13` | web | passed |
| `ART_ANY_PAG_BR_009` | No article yet | `ART:BR14` | web | passed |
| `ART_ANY_PAG_BR_010` | An article that is not complete | `ART:BR15` | build, for each thing that can be missing or wrong | passed |
| `ART_ANY_PAG_BR_011` | Two articles with one address | `ART:BR3`, `BR15` | build | passed |
| `ART_ANY_PAG_EC_001` | The reading time | `ART:BR8` | web | passed |
| `ART_ANY_PAG_EC_002` | Addresses that lead to nothing | `ART:BR3`, `BR7` | web | passed |
| `ART_ANY_PAG_EC_003` | A topic without an article | `ART:BR6`, `BR7` | web | passed |
| `ART_ANY_PAG_EC_004` | The place of the picture | `ART:BR5` | browser | passed |
| `ART_ANY_PAG_EC_005` | A picture is missing | `ART:BR13` | web | passed |
| `ART_ANY_PAG_EC_006` | A small phone | `ART:BR16` | browser | passed |
| `ART_ANY_PAG_EC_007` | Easy to read in both modes | `ART:BR16` | browser: the contrast of every text | passed |
| `ART_ANY_PAG_EC_008` | With the keyboard only | `ART:BR16` | browser | passed |
| `HOM_ANY_PAG_HP_001` | Home shows the shop to everybody | `HOME:BR1`, `BR2`, `BR3`, `BR9` | web, `home.test.ts`: existed, with the two blocks added | passed |
| `HOM_ANY_PAG_HP_005` | On to Articles | `HOME:BR3` | web, `home.test.ts` | passed |
| `HOM_ANY_PAG_HP_006` | The new articles | `HOME:BR12` | web, `home.test.ts`; browser, `e2e/home.spec.ts`, that the page does not move | passed |
| `HOM_ANY_PAG_HP_007` | The suggested book | `HOME:BR13` | web, `home.test.ts` | passed |
| `HOM_ANY_PAG_BR_004` | No product of today | `HOME:BR7` | web and browser: existed, with the two blocks added | passed |
| `HOM_ANY_PAG_BR_006` | No more than four articles | `HOME:BR12` | web, `home.test.ts` | passed |
| `HOM_ANY_PAG_BR_007` | The newest of a topic | `HOME:BR12` | web, `home.test.ts` | passed |
| `HOM_ANY_PAG_BR_008` | Nothing to read, or no book | `HOME:BR3`, `BR12`, `BR13` | web, `home.test.ts` | passed |
| `HOM_ANY_PAG_BR_009` | A suggested book without its article | `HOME:BR13` | build | passed |
| `HOM_ANY_PAG_EC_005` | A small phone | `HOME:BR11` | browser, `e2e/home.spec.ts`: existed, with everything new added | passed |
| `HOM_ANY_PAG_EC_006` | With the keyboard only | `HOME:BR11` | browser, `e2e/home.spec.ts`: existed, with everything new added | passed |
| `NAV_ANY_MNU_HP_002` | The menu of a visitor | `NAV:BR3` | web and browser: existed, with the item added | passed |
| `NAV_ANY_MNU_HP_003` | The menu of a signed-in user | `NAV:BR3` | web: existed, with the item added | passed |
| `NAV_ANY_MNU_HP_004` | The current page stands out | `NAV:BR7` | web: existed, with Articles and an article added | passed |
| `SHP_ANY_SIT_HP_012` | The topics, the articles and the book of the shop | `SHOP:BR1`, `BR2` | web | passed |
| `SHP_ANY_SIT_EC_001` | Text is easy to read in both modes | `SHOP:BR4` | browser, `e2e/sign-in.spec.ts`: existed, with Articles and an article added | passed |

State: `planned`, `written`, `passed` or `failed: <cause>`.

These have no scenario, and a test of their own:

- the article keeps its language when the site changes to another (`ART:BR10`): `articles.test.ts`
- everything the site itself writes on Articles and on an article is translated (`LANG:BR2`): `languages.test.ts`; whether it fits on a phone: `e2e/languages.spec.ts`
- Back from a link in an article to an address without an article returns to that article (`NAV:BR18`): `articles.test.ts`, and in a browser with Forward as well: `e2e/articles.spec.ts`
- which links in a text are links, and that one that only looks like a page of the site is shown as typed (`ART:BR11`, `ART:BR12`), and that "&amp;" in an address is "&": `articles.test.ts`
- a file without the lines at its top, and an address that cannot be one (`ART:BR15`): `build/articles.test.ts`

**Tests adapted:** those that count or name the items of the menu, the buttons of Home or its blocks, as there are more now: `App.test.ts`, `AppMenu.test.ts`, `home.test.ts`, `languages.test.ts`, `e2e/home.spec.ts`, `e2e/menu.spec.ts`, `e2e/sign-in.spec.ts`. No other expectation was changed.

## Rules without a test case

| Rule | Why | Who can close it | Accepted by |
|---|---|---|---|
| `ART:BR3`, that an address stays when the title changes | the two are set apart from each other | review | requester, with the spec |
| `SHOP:BR6` | source and licence are words in a guide | review | requester, with the spec |

## Steps

- [x] Every rule in scope has a case above or a named gap
- [x] The Scenario Matrix in the spec is complete
- [x] Automated tests written and green
- [x] Live or manual checks done

## Result

2026-12-31, before the review:

- Vitest: 328 passed, 63 more than before.
- Playwright, in Edge, on a copy of the client, as the dev server of the requester was running: 132 passed, 20 more than before.
- The real site was built twice in that copy: as it is, and with an article without a title and with an unknown topic, and a suggested book without its article. The second build stopped, and named all three.
- Each of 19 changes that break a rule, made in the copy one at a time, was caught by a test of Vitest.
- The browser tests found two defects, both corrected: on a phone the cover on the page of an article lost the name of its author, and a screen reader heard a space before the colon in the name of "Read on".
- .NET was not run: nothing there is changed.
- Not tried: a real phone, a screen reader, Safari or Firefox, and the new story in Storybook, which is done below.

2026-12-31, after the corrections of the first review:

- Vitest: 342 passed. Playwright, in Edge, on a copy of the client: 133 passed. Type check, lint and build are clean.
- F1 and F2 were first shown by tests that failed on the reviewed code. The test of Back in a browser was run on the old route as well, and failed there.
- Each of 10 changes that undo a part of the corrections, made in the copy one at a time, was caught by a test of Vitest. Three of them are those that the review had found without a test (F3).

2026-12-31, after the second review:

- The four stories of the card of an article showed an error, as Storybook has no route `article`. The card now links by its path. Storybook was built, and all four stories were opened in Edge and show the card.
- With that change: Vitest 342 passed, Playwright 133 passed; type check, lint, build and the build of Storybook are clean.
