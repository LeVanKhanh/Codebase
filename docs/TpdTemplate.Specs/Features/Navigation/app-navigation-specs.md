# Feature: Find the way around the site

## Spec Links
- **Source Feature:** `feature-user-settings`
- **Depends on:** [`sign-in-specs.md`](../Auth/sign-in-specs.md) (which pages need a sign-in, and where it leads) · [`shop-identity-specs.md`](../Shop/shop-identity-specs.md) (name, words and colours) · [`user-current-specs.md`](../Users/user-current-specs.md) (who is an administrator) · [`site-language-specs.md`](../Languages/site-language-specs.md) (changing the language) · [`home-page-specs.md`](../Home/home-page-specs.md) (what Home shows) · [`article-read-specs.md`](../Articles/article-read-specs.md) (whether there is anything to read) · [`site-settings-change-specs.md`](../Settings/site-settings-change-specs.md) (must stay consistent: the page for administrators) · [`my-settings-change-specs.md`](../Settings/my-settings-change-specs.md) (must stay consistent: the page of one's own settings, and what the two switches save)
- **Citation prefix:** `NAV:` · **Scenario-id prefix:** `NAV_ANY_MNU`
- **Last synced:** 2027-01-01

## User Stories History (PO input)

| ID | Title | Summary (Purpose & Expectation) | Status | Date |
|---|---|---|---|---|
| `feature-coffee-sidebar` | A coffee sidebar | Customers and visitors find every page in a sidebar that fits the shop, on a computer and on a phone | Active | 2026-12-27 |
| | The account has its own line | The name or "Sign in" has the top of the menu to itself, and the button of the sidebar is next to the name of the shop | Active | 2026-12-30 |
| `feature-languages` | The language at the top of the page | Everybody finds the way to change the language on every page, next to the switch between light and dark | Active | 2026-12-30 |
| `feature-home` | Home has its content | The site still starts on Home, which now shows the shop. The menu stays as it is | Active | 2026-12-31 |
| `feature-first-visit` | Pages start at their top | Whoever goes to another page sees its beginning, also after a long page such as First visit, and finds their place again on the way back | Active | 2026-12-31 |
| `feature-articles` | A way to the articles | Everybody finds what there is to read from every page | Active | 2026-12-31 |
| `feature-site-settings` | A group for administrators | An administrator finds the site settings in the menu, and nobody else sees them there | Active | 2026-12-31 |
| `feature-user-settings` | A way to one's own settings | A signed-in user finds their settings in the menu on their name | Active | 2027-01-01 |

## Persona
- **Visitor**, not signed in: looks around, and signs in from the menu.
- **Signed-in user**: also reaches what is their own.
- **Administrator**: a signed-in user, shown as an administrator, who also reaches the pages for administrators.

**Goal:** Let everybody see where they are and reach any page with one or two clicks.

"The menu" in this file is the menu of the site. The list of products, which the sample shop calls "Menu", is written with a capital and in quotes.
The texts quoted here are the English ones (`LANG:BR2`).

## Business Rules (PO input)
- **BR1:** The site starts on Home. Everybody may open it, signed in or not. What it shows is in `HOME:`.
- **BR2:** Every page except the sign-in page has the menu, for visitors and for signed-in users.
- **BR3:** The menu has the group "Shop" for everybody: Home, "Menu", "My bag" and, when the shop has an article (`ART:BR14`), Articles. A signed-in user also has the group "My account": My orders. An administrator also has, below it, the group "Admin": Site settings. As long as the site does not know whether somebody is an administrator, this group is not there.
- **BR4:** For a visitor, the top of the menu has "Welcome!" and a button "Sign in".
- **BR5:** For a signed-in user, the top of the menu has their initials and their name. An administrator also sees "Administrator" there; as long as the site does not know whether somebody is one, it does not say so. A menu on the name has their e-mail address, when the sign-in gives one and it is not already there in place of the name, "My settings", which opens the page of that name (`MYSET:BR3`), and "Sign out".
- **BR6:** The top of the page, not the menu, has the name of the shop, the switch for the language when the shop offers more than one, and the switch between light and dark, for everybody.
- **BR7:** An item has the name of the page it opens. The item of the current page stands out; on the page of one order that is My orders, and on the page of one article it is Articles.
- **BR8:** On a wide screen the menu is a sidebar on the left that is always there. A button at the top of the page, next to the name of the shop, switches it between full and narrow; narrow, it shows icons only. "Wide" is 1024 pixels or more.
- **BR9:** The browser remembers whether the sidebar is full or narrow, whoever uses it and also after signing out. The first time it is full.
- **BR10:** In the narrow sidebar every icon still tells its name: when it is pointed at, when the keyboard reaches it, and to a screen reader.
- **BR11:** On a narrower screen the menu is hidden, and a button next to the name of the shop opens it. It comes in from the left, always full, and the page behind it cannot be used. It closes when an item is chosen, the one of the current page included, with a tap beside it, and with Escape.
- **BR12:** "My bag" shows how many units are in the bag. In the narrow sidebar it shows a dot instead. Without units it shows neither. A line whose quantity is empty has no units.
- **BR13:** Every item has its own icon in its own colour, and is at least 48 pixels high.
- **BR14:** The menu has the same dark background in light and in dark mode. Its icons have a contrast of at least 3 to 1 with what is behind them, the background of the current item included.
- **BR15:** Everything in the menu and at the top of the page can be reached and used with the keyboard. When the menu of a narrower screen opens, the keyboard is in it; when it closes without a choice, the keyboard is back on its button.
- **BR16:** For somebody whose device asks for less motion, the menu opens, closes and changes its width without moving.
- **BR17:** Whoever chooses "Sign out" is on Home afterwards, as a visitor, whatever page they were on. When a sign-in has expired, a page that everybody may open shows them as a visitor, and every other page asks them to sign in again (`SIGNIN:BR4`).
- **BR18:** Whoever goes to another page sees it from its top. Whoever goes back sees the earlier page at the place where they left it. In the list of products, choosing a category or searching does not move the page, unless it leads from a later page of the list back to the first: then the list is seen from its top, as after every change of its page (`MENU:BR8`).

## Target (Dev input)
- **API:** none of its own. Whether somebody is an administrator: `GET /api/v1/users/me`, for a signed-in user only.
- **Handler:** none. The menu is part of the web client, and Home is its page `/`. The other pages keep their addresses.

## Code Files (Dev input Context)
- **Menu and top of the page:** `src/TpdTemplate.Client/src/app/App.vue` · `src/TpdTemplate.Client/src/app/AppSwitches.vue` · `src/TpdTemplate.Client/src/app/AppMenu.vue` · `src/TpdTemplate.Client/src/app/AppMenuUser.vue`
- **Home:** `src/TpdTemplate.Client/src/app/HomePage.vue`
- **Pages and who may open them:** `src/TpdTemplate.Client/src/app/router.ts`
- **Name and sign-out:** `src/TpdTemplate.Client/src/features/auth/session.ts` · `src/TpdTemplate.Client/src/app/userChange.ts`
- **Administrator:** `src/TpdTemplate.Client/src/features/users/queries.ts`
- **Units in the bag:** `src/TpdTemplate.Client/src/features/cart/cart.ts`
- **Colours and words:** `src/TpdTemplate.Client/src/shared/shop/`
- **Expired sign-in:** `src/TpdTemplate.Client/src/app/router.ts` · `src/TpdTemplate.Client/src/app/expiredSignIn.ts`
- **Tests:** `src/TpdTemplate.Client/src/app/AppMenu.test.ts` · `src/TpdTemplate.Client/src/app/expiredSignIn.test.ts` · `src/TpdTemplate.Client/src/app/router.test.ts` · `src/TpdTemplate.Client/e2e/menu.spec.ts`

## Domain Dependencies
None.

## External Systems (Dev input)
None.

## Inputs (Dev input)
- **Name of the user:** text, from the sign-in; without one the e-mail address, and without that "Account"
- **Initials:** the first letters of the first and the last word of that name; one letter when it is a single word
- **Full or narrow:** kept in the browser, full when nothing is kept

## Output (Dev input)
None.

## Validation Rules (Dev input)
None: the menu refuses nothing. A page that needs a sign-in asks for it (`SIGNIN:BR2`), and the API checks every request (`USER:BR2`).

## Scenario Matrix (Tester input)

### Happy Path Scenarios

#### NAV_ANY_MNU_HP_001: The site starts on Home
Validates: BR1, BR2, BR7
```gherkin
Given Alice is not signed in
When she opens the address of the site
Then she sees Home
And the item Home stands out in the menu
```

#### NAV_ANY_MNU_HP_002: The menu of a visitor
Validates: BR3, BR4
```gherkin
Given Alice is not signed in
When she opens Home
Then the top of the menu has "Welcome!" and a button "Sign in"
And the menu has the items Home, "Menu", "My bag" and Articles, and no others
```

#### NAV_ANY_MNU_HP_003: The menu of a signed-in user
Validates: BR3, BR5
```gherkin
Given Alice Martin is signed in, and is not an administrator
When she opens Home
Then the top of the menu has "AM" and "Alice Martin"
And it has neither "Welcome!", "Sign in" nor "Administrator"
And the menu has the items Home, "Menu", "My bag", Articles and My orders, and no others
When she opens the menu on her name
Then it has her e-mail address, "My settings" and "Sign out", in this order
When she chooses "My settings"
Then she sees her settings
And no item of the menu stands out
```

#### NAV_ANY_MNU_HP_004: The current page stands out
Validates: BR7
```gherkin
Given Alice is signed in
When she opens <page>
Then only the item <item> stands out

Examples:
  | page                  | item      |
  | the list of products  | "Menu"    |
  | her bag               | "My bag"  |
  | her orders            | My orders |
  | one of her orders     | My orders |
  | Articles              | Articles  |
  | an article            | Articles  |
```

#### NAV_ANY_MNU_HP_005: Full and narrow
Validates: BR8, BR9
```gherkin
Given Alice's screen is 1440 pixels wide
And she opens the site for the first time
Then the sidebar is full
When she uses the button next to the name of the shop
Then the sidebar shows icons only
When she loads the page again
Then the sidebar still shows icons only
```

#### NAV_ANY_MNU_HP_006: The menu on a phone
Validates: BR11
```gherkin
Given Alice's screen is 375 × 667 pixels
When she opens Home
Then the menu is hidden
When she uses the menu button next to the name of the shop
Then the full menu comes in from the left
And the page behind it cannot be used
```

#### NAV_ANY_MNU_HP_007: Units in the bag
Validates: BR12
```gherkin
Given Alice has 2 cappuccinos and 1 mocha in her bag
Then "My bag" shows 3
When she makes the sidebar narrow
Then the icon of "My bag" has a dot
When she empties her bag
Then "My bag" shows neither a number nor a dot
```

### Business Rule Scenarios

#### NAV_ANY_MNU_BR_001: Every page but one
Validates: BR2
```gherkin
Given Alice is not signed in
When she opens <page>
Then the menu is <menu>

Examples:
  | page                       | menu      |
  | Home                       | there     |
  | an address that is unknown | there     |
  | the sign-in page           | not there |
```

#### NAV_ANY_MNU_BR_002: The top of the page
Validates: BR6
```gherkin
Given Alice is <state>
When she opens Home
Then the top of the page has the name of the shop, the switch for the language and the switch between light and dark
And the menu does not have the name of the shop

Examples:
  | state         |
  | signed in     |
  | not signed in |
```

#### NAV_ANY_MNU_BR_003: Where the sidebar starts
Validates: BR8, BR11
```gherkin
Given Alice's screen is <width> pixels wide
When she opens Home
Then the menu is <menu>

Examples:
  | width | menu                      |
  | 1024  | a sidebar                 |
  | 1023  | hidden, behind its button |
```

#### NAV_ANY_MNU_BR_004: Closing the menu on a phone
Validates: BR11
```gherkin
Given Alice's screen is 375 × 667 pixels
And she is on Home, with the menu open
When she <action>
Then the menu is hidden
And she is on Home

Examples:
  | action            |
  | chooses Home      |
  | taps beside it    |
  | presses Escape    |
```

#### NAV_ANY_MNU_BR_005: Choosing another page on a phone
Validates: BR11
```gherkin
Given Alice is signed in, and her screen is 375 × 667 pixels
And the menu is open
When she chooses My orders
Then she sees her orders
And the menu is hidden
```

#### NAV_ANY_MNU_BR_006: The choice outlives the sign-in
Validates: BR9
```gherkin
Given Alice made the sidebar narrow
When she signs out
And Bob signs in with the same browser
Then the sidebar is narrow
```

#### NAV_ANY_MNU_BR_007: An icon tells its name
Validates: BR10
```gherkin
Given the sidebar is narrow
When Alice <action> the icon of "My bag"
Then she sees "My bag"
And a screen reader reads "My bag"

Examples:
  | action                     |
  | points at                  |
  | reaches with the keyboard  |
```

#### NAV_ANY_MNU_BR_008: Icons that can be seen
Validates: BR13, BR14
```gherkin
Given the site shows the sample shop in <mode> mode
Then every item is at least 48 pixels high
And no two items have an icon of the same colour
And every icon has a contrast of at least 3 to 1, on the current item too
And the background of the menu is the same as in the other mode

Examples:
  | mode  |
  | light |
  | dark  |
```

#### NAV_ANY_MNU_BR_009: With the keyboard only
Validates: BR15
```gherkin
Given Alice's screen is 375 × 667 pixels, and she uses only the keyboard
When she opens the menu with its button
Then the keyboard is in the menu
When she presses Escape
Then the keyboard is on the menu button
```

#### NAV_ANY_MNU_BR_010: Less motion
Validates: BR16
```gherkin
Given Alice's device asks for less motion
When she opens and closes the menu, or changes its width
Then it is there, gone or changed at once
```

#### NAV_ANY_MNU_BR_011: From the top, and back to the place
Validates: BR18
```gherkin
Given Alice has gone down to the address on First visit
When she chooses "Menu" in the menu
Then she sees the list of products from its top
When she goes back in the browser
Then she sees the address on First visit again
```

#### NAV_ANY_MNU_BR_012: Choosing a category further down
Validates: BR18, MENU:BR8
```gherkin
Given Alice is on <page> of the list of products, and has gone down a little
When she chooses a category
Then <result>

Examples:
  | page            | result                               |
  | the first page  | the page has not moved               |
  | the second page | she sees the first page from its top |
```

### Permission Scenarios

#### NAV_ANY_MNU_PM_001: An administrator is shown as one
Validates: BR5
```gherkin
Given Test User is signed in as an administrator
When they open Home
Then the top of the menu has "Test User" and "Administrator"
```

#### NAV_ANY_MNU_PM_002: Not known whether somebody is an administrator
Validates: BR5
```gherkin
Given Test User is signed in as an administrator
And the site cannot find out whether they are one
When they open Home
Then the top of the menu has "Test User"
And it does not have "Administrator"
```

#### NAV_ANY_MNU_PM_003: A visitor chooses a page that needs a sign-in
Validates: BR3, SIGNIN:BR2
```gherkin
Given Alice is not signed in
When she chooses "My bag" in the menu
Then she sees the sign-in page
When she signs in with Google
Then she sees her bag
```

#### NAV_ANY_MNU_PM_004: Signing out
Validates: BR4, BR5, BR17
```gherkin
Given Alice is signed in, and looks at her orders
When she chooses "Sign out" in the menu on her name
Then she sees Home
And the top of the menu has "Welcome!" and a button "Sign in"
And the menu does not have My orders
```

#### NAV_ANY_MNU_PM_005: A sign-in that has expired
Validates: BR1, BR17, SIGNIN:BR4
```gherkin
Given Alice signed in, and her sign-in has expired
When she opens <page>
Then she sees <result>

Examples:
  | page                       | result                                      |
  | Home                       | Home, with "Welcome!" and without her name  |
  | an address that is unknown | that page, with "Welcome!" and without her name |
  | her orders                 | the sign-in page                            |
```

#### NAV_ANY_MNU_PM_006: The group for administrators
Validates: BR3, BR7
```gherkin
Given Test User is signed in as an administrator
When they open Home
Then the menu has the groups "Shop", "My account" and "Admin", in this order
And the group "Admin" has the item Site settings, and no others
When they choose Site settings
Then they see the site settings
And only the item Site settings stands out
```

#### NAV_ANY_MNU_PM_007: No group without knowing
Validates: BR3
```gherkin
Given Test User is signed in as an administrator
And the site cannot find out whether they are one
When they open Home
Then the menu has the groups "Shop" and "My account", and no others
```

### Boundary Scenarios

#### NAV_ANY_MNU_EC_001: A quantity that is empty
Validates: BR12
```gherkin
Given Alice has <bag> in her bag
When she empties the field with the quantity of the mocha
Then "My bag" shows <shown>

Examples:
  | bag                       | shown                      |
  | 1 mocha and 2 cappuccinos | 2                          |
  | 1 mocha                   | neither a number nor a dot |
```

### Rules without a scenario
None.

## Edge Cases
- Hiding the group "Admin" is only a help. The page itself (`SETTINGS:BR7`) and the API (`SETTINGS:BR1`) keep everybody else out.
- "My settings" is only in the menu on the name, so on that page no item of the menu stands out.
- "Menu" and "My bag" are shown to visitors. "Menu" is open to them (`MENU:BR1`); the page of the bag still needs a sign-in.
- A long name is cut off in the menu. It never makes the menu wider.
- Signing out also empties the bag (`MENU:BR11`).
- Going back from another site, or loading a page again, returns to the place only as far as the page is long at that moment. The list of products is still loading then, so somebody who was far down can be a whole screen higher than before. Within the site the place is exact.
