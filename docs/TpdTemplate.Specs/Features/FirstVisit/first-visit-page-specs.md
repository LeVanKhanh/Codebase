# Feature: Learn how a visit to the shop works

## Spec Links
- **Source Feature:** `feature-shop-time-zone`
- **Depends on:** [`home-page-specs.md`](../Home/home-page-specs.md) (the button that leads here) · [`shop-identity-specs.md`](../Shop/shop-identity-specs.md) (pictures, corners, steps, address, hours, phone, map, colours) · [`site-settings-change-specs.md`](../Settings/site-settings-change-specs.md) (the time zone of the shop) · [`app-navigation-specs.md`](../Navigation/app-navigation-specs.md) (the menu and the top of the page) · [`site-language-specs.md`](../Languages/site-language-specs.md) (texts and times)
- **Citation prefix:** `VISIT:` · **Scenario-id prefix:** `VIS_ANY_PAG`
- **Last synced:** 2027-01-01

The texts quoted here are the English ones (`LANG:BR2`). "Visit us" with a capital is the name of a block and of the button that leads to it.

## User Stories History (PO input)

| ID | Title | Summary (Purpose & Expectation) | Status | Date |
|---|---|---|---|---|
| `feature-first-visit` | A page for a first visit | Somebody who does not know the shop yet gets a feeling for it, learns how a visit works, and finds the way there | Active | 2026-12-31 |
| `feature-shop-time-zone` | The time zone that was set | The opening hours go by the time zone that an administrator set, and name it | Active | 2027-01-01 |

## Persona
- **Visitor**, not signed in: wonders what the shop is like, and whether to come.
- **Signed-in user**, administrators included: sees the same page.

**Goal:** Make somebody who has never been there want to come, and know what to do on arrival.

## Business Rules (PO input)
- **BR1:** Everybody can open First visit, signed in or not, and sees the same content there. It has its own address, and the button "First visit" on Home leads to it. It has no item in the menu, so no item stands out while it is open.
- **BR2:** First visit has four blocks, in this order: "Watch the fish", "Choose a corner", "First time at the shop?" and "Visit us". "Watch the fish" is the heading of the page. On a screen of 980 pixels or more the corners are side by side, and so are the last two blocks. On a narrower one all are below each other; from 540 pixels each corner then has its picture on the left of its text, and below 540 pixels above it.
- **BR3:** "Watch the fish" is the picture of the pond with a shoal of fish that swims in it. A touch or a click anywhere in the pond drops food at that place, and the fish swim to it and eat it, until none is left. A line below the pond says so.
- **BR4:** The pond can be fed with the keyboard too: Enter or the space bar drops food in the middle. A screen reader says what the pond is and how to feed it.
- **BR5:** For somebody whose device asks for less motion, the fish are visible and stand still. They move only after somebody feeds them, until the food is eaten.
- **BR6:** Next to the heading are two buttons: "Corners" leads to "Choose a corner" and "Visit us" to the block with the address. The keyboard goes on from there.
- **BR7:** "Choose a corner" shows the corners that the shop sets, in its order, each with a picture, a name and a sentence. A screen reader gets the description of the picture that the shop sets. When a picture cannot be loaded, the name and the sentence stay, and no broken picture is shown.
- **BR8:** "First time at the shop?" shows the steps that the shop sets, numbered from 1 in its order, each with a title and a sentence.
- **BR9:** "Visit us" has the address, the opening hours, the phone number and a button "Open the map". On a device that can make calls, touching the number calls it. The button opens the place that the shop sets, on the map site, in a new tab.
- **BR10:** Under the opening hours the page says whether the shop is open now. It goes by the clock in the time zone of the shop (`SETTINGS:BR2`), not by that of the visitor: from the opening time until just before the closing time "Open now", otherwise "Closed now, opens at" with the opening time. While the page stays open, this is never more than a minute late. Next to the hours the page names that time zone with its region, its city and its present distance from Greenwich, as `MYSET:BR7` does: "Asia / Ho Chi Minh (GMT+7)". Everybody sees it, wherever they are.
- **BR11:** Until somebody uses the button "Open the map", the page asks no other site for anything.
- **BR12:** Every text is easy to read in light and in dark mode: its contrast is at least 4.5 to 1. No text lies on a picture.
- **BR13:** Everything on the page can be reached and used with the keyboard, and every button can be touched on an area of at least 44 × 44 pixels. On a screen that is 375 pixels wide or more, every text is shown whole and the page does not move sideways.
- **BR14:** Until the page has the time zone of the shop, it shows the opening hours, but neither a time zone nor whether the shop is open. So it does when the time zone cannot be loaded, and when this browser does not know it. It gives no message about it, and the rest of the page never waits for it.

## Target (Dev input)
- **API:** none of its own; the time zone of the shop comes from `GET /api/v1/site-settings` (`DEFAULTS:`)
- **Handler:** none. Page `/first-visit` of the web client, open to everybody

## Code Files (Dev input Context)
- **Page:** `src/TpdTemplate.Client/src/app/FirstVisitPage.vue`; whether the shop is open: `openingHours.ts` in the same folder; the distance from Greenwich (BR10): `src/TpdTemplate.Client/src/shared/timeZone.ts`
- **Pond:** `src/TpdTemplate.Client/src/app/FishPond.vue`; the fish and their food: `pond.ts` in the same folder
- **Address of the page:** `src/TpdTemplate.Client/src/app/router.ts`
- **The button that leads here:** `src/TpdTemplate.Client/src/app/HomePage.vue`
- **What the shop sets:** `src/TpdTemplate.Client/src/shared/shop/shop.ts`; the pictures in `first-visit/` in the same folder
- **Texts:** `src/TpdTemplate.Client/src/shared/language/texts/`
- **Tests:** `src/TpdTemplate.Client/src/app/FirstVisitPage.test.ts`, `src/TpdTemplate.Client/src/app/FishPond.test.ts`, `src/TpdTemplate.Client/e2e/first-visit.spec.ts`

## Domain Dependencies
### SiteSettings
- Description: holds the time zone of the shop.
- Code file: `src/TpdTemplate.Domain/Settings/SiteSettings.cs`

## External Systems (Dev input)
### Google Maps
- Description: opened in a new tab by the button "Open the map". The page works without it: the address is there as text.

## Inputs (Dev input)
Nothing is typed. What the shop sets is in `SHOP:`, *Inputs*; the time zone is in `SETTINGS:`, *Inputs*.

## Output (Dev input)
None.

## Validation Rules (Dev input)
None: the page sends nothing that could be refused.

## Scenario Matrix (Tester input)

Every scenario starts from the sample shop, with English as the language of the site. The shop is open from 7:00 to 21:00, and its time zone is that of Ho Chi Minh City, seven hours ahead of UTC, unless a scenario says otherwise. Alice is a customer and Root an administrator.

### Happy Path Scenarios

#### VIS_ANY_PAG_HP_001: First visit is open to everybody
Validates: BR1, BR2
```gherkin
Given <person> opens the address of First visit
Then they see, in this order, "Watch the fish", "Choose a corner", "First time at the shop?" and "Visit us"
And the browser tab says "First visit"
And no item of the menu stands out

Examples:
  | person                 |
  | somebody not signed in |
  | Alice                  |
  | Root                   |
```

#### VIS_ANY_PAG_HP_002: From Home and back
Validates: BR1
```gherkin
Given Alice is on Home
When she uses the button "First visit"
Then she sees First visit
When she goes back in the browser
Then she sees Home
```

#### VIS_ANY_PAG_HP_003: Feeding the fish
Validates: BR3
```gherkin
Given Alice opens First visit
When she touches the pond near its left edge
Then food appears at that place
And the fish swim to it, and after a while no food is left
```

#### VIS_ANY_PAG_HP_004: The corners and the steps
Validates: BR7, BR8
```gherkin
Given Alice opens First visit
Then "Choose a corner" has "A table by the pond, outdoors", "The reading room, air-conditioned" and "The corner with flowers of the season", each with its picture and its sentence
And "First time at the shop?" has 1 "Choose what you like", 2 "Pay at the counter" and 3 "Find a seat", each with its sentence
```

#### VIS_ANY_PAG_HP_005: Where the shop is
Validates: BR9, BR10
```gherkin
Given Alice opens First visit
Then "Visit us" has "12 Sample Street, Sample Ward", "7:00 AM to 9:00 PM, every day", "Asia / Ho Chi Minh (GMT+7)" and "0900 000 000"
And touching the number calls 0900000000
When she uses "Open the map"
Then the map that the shop set opens in a new tab, and First visit is still open in the first one
```

### Business Rule Scenarios

#### VIS_ANY_PAG_BR_001: Straight to a block
Validates: BR6
```gherkin
Given Alice opens First visit
When she uses the button "<button>"
Then the block "<block>" is in view, and the keyboard goes on from its heading

Examples:
  | button   | block           |
  | Corners  | Choose a corner |
  | Visit us | Visit us        |
```

#### VIS_ANY_PAG_BR_002: The clock at the shop counts
Validates: BR10
```gherkin
Given Alice is in <place>, where it is <her time>, and at the shop it is <shop time>
When she opens First visit
Then under the opening hours she sees "Asia / Ho Chi Minh (GMT+7)" and "<text>"

Examples:
  | place  | her time | shop time | text                           |
  | Hanoi  | 10:00    | 10:00     | Open now                       |
  | Paris  | 2:00     | 8:00      | Open now                       |
  | Paris  | 16:00    | 22:00     | Closed now, opens at 7:00 AM   |
```

#### VIS_ANY_PAG_BR_003: Less motion
Validates: BR5
```gherkin
Given the device of Alice asks for less motion
When she opens First visit
Then she sees the fish, and they stand still
When she feeds them
Then they swim to the food, and stand still again when it is eaten
```

#### VIS_ANY_PAG_BR_004: The times in the chosen language
Validates: BR9, BR10
```gherkin
Given Alice reads the site in Vietnamese, and at the shop it is 22:00
When she opens First visit
Then she sees "7:00 đến 21:00, mỗi ngày", "Asia / Ho Chi Minh (GMT+7)" and "Quán đang đóng cửa, mở lại lúc 7:00"
```

#### VIS_ANY_PAG_BR_005: Nothing from elsewhere
Validates: BR11
```gherkin
Given Alice, who is not signed in, opens First visit
When she feeds the fish and looks at every block
Then no other site was asked for anything
```

#### VIS_ANY_PAG_BR_006: The time zone that an administrator set
Validates: BR10
```gherkin
Given an administrator set the time zone of the shop to Europe / Paris
And it is <UTC> in UTC, on <day>
When Alice opens First visit
Then next to the opening hours she sees "<time zone>"
And under them "<text>"

Examples:
  | day             | UTC  | time zone              | text                         |
  | 15 January 2026 | 5:59 | Europe / Paris (GMT+1) | Closed now, opens at 7:00 AM |
  | 15 January 2026 | 6:00 | Europe / Paris (GMT+1) | Open now                     |
  | 15 July 2026    | 4:59 | Europe / Paris (GMT+2) | Closed now, opens at 7:00 AM |
  | 15 July 2026    | 5:00 | Europe / Paris (GMT+2) | Open now                     |
```

### Integration Scenarios

#### VIS_ANY_PAG_IN_001: Without the time zone of the shop
Validates: BR14
```gherkin
Given the time zone of the shop <problem>
When Alice opens First visit
Then she sees the address, "7:00 AM to 9:00 PM, every day" and the phone number at once
And neither a time zone nor whether the shop is open
And there is no message about it

Examples:
  | problem                        |
  | cannot be loaded               |
  | is one her browser does not know |
```

#### VIS_ANY_PAG_IN_002: The time zone comes late
Validates: BR14
```gherkin
Given at the shop it is 10:00, and the time zone of the shop comes after 3 seconds
When Alice opens First visit
Then she sees "7:00 AM to 9:00 PM, every day" at once
And after 3 seconds also "Asia / Ho Chi Minh (GMT+7)" and "Open now"
```

### Boundary Scenarios

#### VIS_ANY_PAG_EC_001: Opening and closing time
Validates: BR10
```gherkin
Given at the shop it is <time>
When Alice opens First visit
Then she sees "<text>"

Examples:
  | time  | text                         |
  | 6:59  | Closed now, opens at 7:00 AM |
  | 7:00  | Open now                     |
  | 20:59 | Open now                     |
  | 21:00 | Closed now, opens at 7:00 AM |
```

#### VIS_ANY_PAG_EC_002: The shop closes while the page is open
Validates: BR10
```gherkin
Given Alice opened First visit at 20:58 at the shop, and it says "Open now"
When it is 21:01 there
Then the page says "Closed now, opens at 7:00 AM", without being loaded again
```

#### VIS_ANY_PAG_EC_003: Side by side
Validates: BR2
```gherkin
Given Alice has a screen that is <width> pixels wide
When she opens First visit
Then the corners are <corners>, with each picture <picture> its text
And "First time at the shop?" and "Visit us" are <blocks>

Examples:
  | width | corners          | picture         | blocks           |
  | 539   | below each other | above           | below each other |
  | 540   | below each other | on the left of  | below each other |
  | 979   | below each other | on the left of  | below each other |
  | 980   | side by side     | above           | side by side     |
```

#### VIS_ANY_PAG_EC_004: With the keyboard only
Validates: BR4, BR6, BR13
```gherkin
Given Alice uses only the keyboard
When she goes through First visit
Then she reaches "Corners", "Visit us", the pond, the phone number and "Open the map", and always sees where she is
When she is on the pond and presses <key>
Then food appears in the middle of it, and the page does not move

Examples:
  | key           |
  | Enter         |
  | the space bar |
```

#### VIS_ANY_PAG_EC_005: A small phone
Validates: BR13
```gherkin
Given Alice reads the site in <language> on a screen that is 375 pixels wide
When she opens First visit
Then the page does not move sideways, and every text is shown whole
And every button can be touched on an area of at least 44 × 44 pixels
And she can scroll the page with a finger that starts on the pond

Examples:
  | language   |
  | English    |
  | Vietnamese |
```

#### VIS_ANY_PAG_EC_006: Easy to read in both modes
Validates: BR12
```gherkin
Given Alice opens First visit in <mode> mode
Then every text has a contrast of at least 4.5 to 1

Examples:
  | mode  |
  | light |
  | dark  |
```

#### VIS_ANY_PAG_EC_007: A picture is missing
Validates: BR7
```gherkin
Given the picture of the reading room cannot be loaded
When Alice opens First visit
Then she sees "The reading room, air-conditioned" with its sentence, and no broken picture
And the other two corners have their pictures
```

### Rules without a scenario

| Rule | What is missing |
|---|---|
| BR4 | What a screen reader really says: checked by hand. The tests see the name and the description of the pond. |

## Edge Cases
- The region and the city have their English names in every language, as in the list of time zones (`MYSET:BR7`).
- A new time zone is seen by whoever opens First visit after the change. A page that is already open may go on with the earlier one.
- Where the clocks change in summer, the distance from Greenwich changes with them: a shop in Paris has GMT+1 in winter and GMT+2 in summer. Its hours stay the same on its own clock.
- The opening hours are the same every day. A public holiday such as Tết is not known to the page: the shop changes its hours in the source, or lives with "Open now" on that day.
- The closing time is later on the same day than the opening time. A shop that closes after midnight cannot be described yet.
- Whether the shop is open changes nothing else on the site: an order can be placed at any time (`PLACE:`).
- The steps describe a visit to the shop. Ordering on the site is the other way, and has its own pages.
- The fish are a decoration: nobody counts what they eat, and nothing is remembered.
- The pond rests while nobody can see it, so that it does not use up the battery of a phone.
