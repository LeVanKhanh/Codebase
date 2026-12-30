# Idea: A coffee sidebar as the menu of the app

- **Status:** split into features; feature 1 is done, 2026-12-27
- **Date:** 2026-12-27

## Idea

> A coffee sidebar with an espresso-brown background, caramel accents and icons in several soft colours, in line with the sign-in page.
>
> * Mobile: the menu slides in from the left and closes by itself when an item is chosen.
> * Desktop: a toggle between the full menu and a narrow bar of icons, like Google.
> * Menu item: an icon with its own colour, and spacing that is easy to use, like Facebook.
> * Permissions: separate groups for customers and administrators.

One picture came with it, not stored here: a desktop page in dark brown.

- **Sidebar:** the name of the shop and a toggle on top. Group *Shop*: Menu, My bag, My orders. Group *Admin*: Products, Manage orders. At the bottom: initials, name
  and "Administrator". The current item has a lighter brown background, a caramel edge and caramel text.
- **Page "Menu":** a list of drinks, each with a round picture, a name, a short description and a price.

Everything outside *Decided* is a suggestion or a finding of the agent.

## Decided

2026-12-27, the requester's answer to the four questions, each with a recommendation:

> Agreed to all four

1. The sidebar is espresso in light mode too (A1).
2. The rules of the shop are extended: the colours of the sidebar and its icons are set in the same place as the colours of the shop, and can be replaced there (B1).
3. The group *Admin* appears only when its first page exists (C1).
4. "Menu" replaces "Products" and "My bag" replaces "Cart", everywhere on the customer's side.

Later that day, to the split below and to starting with the sidebar:

> Agreed, start

## For whom, and why

Everybody who is signed in. What it should achieve beyond looking better: not said yet. One gain is clear: administrators get a place for their work, which the header of
today does not offer.

## What exists today

- `App.vue` has a header with the name of the shop, three links (Products, My orders, Cart with the number of items), the light/dark switch, the name of the user and
  "Sign out". On a phone the links are behind a button.
- **The two items of the group *Admin* have no page.**

  | Item | In the web client | In the API |
  |---|---|---|
  | Products | an administrator can only adjust the stock, in the product list that everybody sees | add, change, delete, schedule a price, add a category: all there |
  | Manage orders | nothing: "My orders" shows only one's own (`QUERY:BR3`), and no page can confirm an order | reading one order, confirming, cancelling and exporting are there. **A list of everybody's orders is not** |

- The client already knows who is an administrator (`USER:BR1`), so the groups need nothing new from the API.
- Nuxt UI, already installed, has a sidebar that collapses and becomes a slide-over on a phone. Not tried yet.

## Live rules it touches

All 137 BR and VR lines on `main` were read. Nothing under *Always true* in `product.md` is broken.

| Rule | Effect | Why |
|---|---|---|
| `SHOP:BR3` | **conflict** | the secondary colour, green, marks links and small accents, and the menu uses it today. The idea marks the current item in caramel, the primary colour, and gives icons colours that are neither |
| `SHOP:BR1`, `SHOP:BR2` | **conflict**, if the brown and the icon colours are fixed | a shop has two colours, each set in one place. An owner who chooses blue would keep a brown sidebar; `SHP_ANY_SIT_HP_003` says "wood is used nowhere" |
| `SHOP:BR5` | **change** | the name of the shop is "in the header of every other page". It moves to the sidebar, and a collapsed sidebar has no room for it |
| who sees which group | **new** | only an administrator sees the group *Admin* |
| toggle, slide-over, closing on a choice | **new** | no spec covers the menu |
| `SHOP:BR4` | keep | text needs a contrast of 4.5; see *Colours* |
| `USER:BR2` | keep | hiding a group is a help, not a protection: the API still checks every request |
| `SIGNIN:BR7` | keep | the sign-in page has no app menu, so no sidebar either |
| `QUERY:BR3` | keep | "My orders" stays one's own orders, for administrators too. "Manage orders" is another list |
| `STOCK:BR7` | keep for now | the stock is adjusted "in the product list"; it changes if that moves to a page for administrators |

## Colours

Measured in the picture. All text and icons pass, on dark brown:

| Part | Colour | On | Contrast |
|---|---|---|---|
| current item, text | `#DAA975` | `#513825` | 5.1 |
| group titles, role | `#C6AF97` | `#211911` | 8.2 |
| icon My bag | `#E99678` | `#211911` | 7.5 |
| icon My orders | `#B6CE91` | `#211911` | 10.1 |
| icon Products | `#EFBD65` | `#211911` | 10.0 |
| icon Manage orders | `#8EC7BD` | `#211911` | 9.1 |

- The sign-in page already has almost these colours in dark mode: background `#1F140D`, wood `#D2A679` (contrast 8.1). Suggestion: use those two instead of new ones, so
  that both screens really match.
- **The sign-in page is dark brown in dark mode only.** In light mode it is cream, and the idea does not say what the sidebar does there: see option A.
- The background of the current item differs little from the sidebar (1.6), so the caramel edge and text must stay: they are what shows where you are.

## Options

**A. The sidebar in light mode**

1. *Espresso in both modes.* The strongest coffee look, and the one described. Next to a cream page it is a clear frame. **Chosen.**
2. *Cream in light mode, espresso in dark mode.* Quieter, but the idea is lost for everybody who uses light mode. The soft icon colours are also too pale on cream, so each
   needs a second, darker value.

**B. The colours and the rules of the shop**

1. *The sidebar colours belong to the identity of the shop.* Background and icon colours are set in `colors.css`, next to the two colours; `SHOP:BR1` and `BR3` are extended:
   the primary colour also marks the current item, and icons of the menu may have their own colour. **Chosen:** the look stays and an owner can still replace all of it.
2. *Only the two colours.* No rule changes except the current item, but the icons lose their own colours.
3. *Fixed colours.* Least work, and it breaks the promise that a shop is rebranded in one place.

**C. The items without a page**

1. *Show an item only when its page exists.* The group *Admin* appears with its first page. **Chosen.**
2. *Show them now, leading to "coming soon".* It looks like the picture, but a site to take over would ship dead links.

## Details that the picture leaves open (suggestions)

- **Sign out and the light/dark switch** are missing. Both go into a small menu on the user at the bottom.
- **The number of items in the bag** stays visible: a badge on the item, and a dot on the icon when collapsed.
- **Collapsed:** icons only, with the name as a tooltip and for screen readers. The browser remembers the choice.
- **From which width:** 1024 pixels, what `SIGNIN:BR7` calls wide. Below it, a narrow bar on top with the menu button and the name of the shop.
- **On a phone** the menu also closes with a tap beside it and with Escape. Everything works with the keyboard, as on the sign-in page (`SIGNIN:BR9`).
- **Size of an item:** 48 pixels high, as in the picture. Comfortable for a thumb.
- **"Page not found"** can be seen without signing in: then no items, only the name of the shop.
- **Administrators see both groups**, because they may also order for themselves. The group *Admin* appears once the API has answered, and stays hidden if it does not.
- **Words:** "Menu" instead of "Products" keeps the customer's list apart from the administrator's. "My bag" instead of "Cart" has to change everywhere at once: page title,
  messages, tests. "Menu" suits a café and not every shop, so the labels should be as easy to replace as the name.

## Features

| # | Feature | Outcome, in one sentence | Slices, new or changed | Depends on | Started as |
|---|---|---|---|---|---|
| 1 | Coffee sidebar | A signed-in user finds every page in a sidebar that fits the shop | the menu of the app: **new spec**; the identity of the shop: changed | | `feature-coffee-sidebar` |
| 2 | Manage orders | An administrator handles the orders of every customer on the site | read orders: changed, with a new list; confirm or cancel: used as it is; the menu: changed | 1 | |
| 3 | Manage products | An administrator maintains the catalogue on the site | add a product, schedule a price, maintain the catalogue, perhaps adjust the stock | 1 | |
| 4 | Visitors see products | A visitor sees what the shop sells without signing in | read the catalogue: changed, `MAINT:BR1`; the menu | 1 | |
| 5 | Visitors buy | A visitor chooses products, sees the total and pays at the counter or with a member of the staff | to be split; perhaps `PLACE:BR1` | 4 | |
| 6 | Home | The first page shows the shop | Home: changed, `NAV:BR1` | 1 | |

- The sidebar goes first: it changes the web client only, and the others need a place for their items.
- The group *Admin*, and the rule who sees it, come with feature 2, the first page for administrators. Until then an administrator sees the same items as a customer.
- Feature 2 is worth most: today nobody can confirm an order on the site.
- Feature 3 is probably more than one. Split it when its turn comes.
- Left out: the page "Menu" in the picture. A product has no picture and no description today, so that page is a separate idea that starts in the API.

## Visitors: what was said while the sidebar was built

Features 4 to 6 come from these answers of 2026-12-27. They are not split or agreed as features yet.

> Create an empty home page, I will design it later. Visitors can still see products and articles, buy things....

> Customers can choose to pay at the counter, or have a member of the staff help them pay, without signing in. So a customer can choose items, get the total and then
> contact the staff. When signed in, they also have the choice to pay online. But this does not have to be done now; this session is about the sidebar

To settle when their turn comes (findings and suggestions of the agent):

- **What a visitor sees of a product.** The list gives the exact stock and the detail the future prices (`MAINT:BR5`). Suggestion: name, category, price of today,
  available or not.
- **Is a visitor's choice an order?** Then `PLACE:BR1` changes, and the first line of *Always true* in `product.md`. Or it is only shown to the staff with its total; then
  neither changes.
- The bag shows no total today, it is emptied whenever the sign-in changes, and the product has no payment of any kind.
- The welcome text "Sign in to see the menu and place your order." is wrong as soon as visitors see the products.
- Articles do not exist in the product: a separate idea.
