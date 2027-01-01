# Idea: Settings of the site and of each user

- **Status:** split into features; feature 1 (`feature-site-settings`) is done, and feature 2 (`feature-user-settings`) is in progress, 2027-01-01
- **Date:** 2026-12-31

## Idea

> What I want to do next is the site settings of the coffee shop.
> Admin: the default settings of the app.
> Users: the personal settings.
>
> For example: language, currency, dark mode, time zone

Everything outside *Decided* is a suggestion or a finding of the agent.

## Decided

2026-12-31, the requester's answer to the split below and to these four points: "Agreed, start".

**The principle:** the choice of a person comes first, then the default that an administrator set, then what the device says. A default never replaces what somebody chose.

1. **Values of a default.** Language: "By device", English or Vietnamese. Light or dark: "By device", light or dark. The site starts with "By device" for both, so it behaves as before.
2. **Where it is kept.** In the database: a change needs no new build of the site. Which languages the site offers stays in the source (`shop.ts`), because a language needs its texts.
3. **Where to find it.** The site settings open the group "Admin" in the menu of the site, as decided for its first page in [coffee-sidebar.md](coffee-sidebar.md). The personal settings are in the
   menu on the name of the user and add no item to the sidebar.
4. **Visitors** go on using the two switches at the top of the page, and their browser remembers the choice, as today.

2027-01-01, the requester's answer to the proposals for feature 2: "Agreed, write the specs".

5. **Signing in on a browser with another choice:** the account counts. A setting that the account does not have stays as the browser has it, and is not copied into the account by itself.
6. **After signing out** the browser keeps the language and the brightness that are on the screen.
7. **The two switches at the top** change the site at once, and for a signed-in user they also save to the account.
8. **The time zone** of a user counts only for the time an order was placed.

## What exists today

| | There is | What is in the way |
|---|---|---|
| Language | a switch at the top of every page; the browser remembers it (`LANG:BR3`, `BR6`) | the first visit follows the browser (`LANG:BR5`), so a default of the shop would hardly ever count |
| Light or dark | a switch at the top of every page; the first visit follows the device | whoever used the switch cannot go back to "by device" |
| Time zone | times of orders are shown in that of the device; that of the shop is in `shop.ts`, for the opening hours only (`VISIT:BR10`) | the API takes a day as a UTC day (*Always true* 9 in [product.md](../TpdTemplate.Specs/product.md)): in Vietnam a new price starts at 7:00 in the morning |
| Currency | VND only (`SHOP:BR7`) | the source of exchange rates does not know VND (checked on 2026-12-30, see the README of the shop), and all prices of a product keep one currency (`PRICE:BR4`). An order in USD would be refused |

## Open questions

1. Feature 2: answered, see 5 and 6 under *Decided*.
2. Feature 3: the day of an order that was placed before the time zone changed. And does the export count days of the shop, too (`QUERY:BR7`)?
3. Feature 4: is an amount in another currency only shown for information, or can somebody order in it? Where does a rate for VND come from?

## Features

| # | Feature | Outcome, in one sentence | Slices, new or changed | Depends on | Started as |
|---|---|---|---|---|---|
| 1 | Site settings | An administrator sets which language and which of light and dark somebody gets who has not chosen | read the site settings, change the site settings: **new specs**; language of the site, menu of the site: changed | | `feature-site-settings` |
| 2 | User settings | A signed-in user has their own language, light or dark, and time zone on every device | read and change one's own settings: **new specs**; `LANG:BR6`, `DEFAULTS:BR1` to `BR3` and `BR7`, `NAV:BR5`, `SETTINGS:BR6` | 1 | `feature-user-settings` |
| 3 | Time zone of the shop | The day of the shop starts at midnight at the shop | the site settings: changed; `PRICE:BR2`, `PLACE:BR4`, `QUERY:BR7`, `VISIT:BR10`, and *Always true* 9 | 1 | |
| 4 | Currency, later | Somebody sees prices, or orders, in another currency | `SHOP:BR7`, `PLACE:BR5` | a source of rates that knows VND | |

- Feature 1 goes first: it brings the page and the storage that 2 and 3 build on.
- Four features and not one: the currency and the time zone wait for answers that the language and dark mode do not need, and they change rules about money.
