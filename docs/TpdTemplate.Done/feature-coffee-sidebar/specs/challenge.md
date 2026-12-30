# Specs: challenge result

Owner: `manage-specs-agent`. What was tried against the requirement, and what it brought up.

**Verdict:** ready, no question is open. Q8 to Q10 came up in the review of the code

## Findings

| # | Statement challenged | The case that breaks it | Became |
|---|---|---|---|
| 1 | The name of the shop is on every page (`SHOP:BR5`) | A narrow sidebar has no room for it | Q1: it moves out of the sidebar |
| 2 | "Menu" and "My bag" | The site also has to suit a shop that sells something else, and "Menu" does not | Q2 |
| 3 | Every page has the sidebar | "Page not found" can be opened without a sign-in: no items, no user | Q3: visitors have the sidebar too |
| 4 | Green marks links (`SHOP:BR3`) | The current item is caramel, the primary colour | `SHOP:BR3` is extended, as decided. Links inside a page stay green |
| 5 | A shop has two colours (`SHOP:BR1`) | An owner who chooses blue keeps an espresso sidebar and soft icon colours, and `SHP_ANY_SIT_HP_003` says "wood is used nowhere" | they join the identity in `SHOP:BR1`, as decided; the scenario then replaces them too |
| 6 | Caramel on espresso, in light mode too | The primary colour of light mode, `#7A4A2B`, has a contrast of only 2.4 on `#1F140D` | the sidebar uses the values of dark mode always: `#D2A679`, contrast 7.3 on `#2B1D14` |
| 7 | Text is easy to read (`SHOP:BR4`) | The rule is about text; a narrow sidebar has icons only | new rule: icons at least 3 to 1. The icons in the picture have 7.5 or more |
| 8 | The menu closes after a choice | The user chooses the page they are already on | it closes too |
| 9 | The item of the current page stands out | The page of one order has no item | "My orders" stands out |
| 10 | The browser remembers the choice | First visit; another user of the same browser | first visit: full. The choice belongs to the browser, not to the person, and outlives signing out |
| 11 | An administrator is shown as such | The API has not answered, or fails | no "Administrator", as `USER:BR2` and the client treat it today |
| 12 | "Products" becomes "Menu" | The addresses `/products` and `/cart`, and "the products" in `SIGNIN:BR2` and `BR6` | they stay: bookmarks keep working, and the rules mean the same page |
| 13 | "The name of the shop is on the main page" | It could mean the home page only, which does not exist yet | read as the main part of **every** page, as in the design on a phone: so `SHOP:BR5` stays as it is |
| 14 | "The name of the customer" | A signed-in user need not be registered as a customer | the name from the sign-in, as today: `CUST:BR1`, `USER:BR3` |
| 15 | Visitors see public information | Nothing is public today: the API refuses every request without a sign-in, and `MAINT:BR1` says "any signed-in user can read" | Q4 |
| 16 | Visitors may see the products | The list gives the exact stock, and the detail also the **future prices** (`MAINT:BR5`) | Q4: not simply "open what there is" |
| 17 | A visitor fills the bag, then signs in | The bag is emptied whenever the sign-in changes (`main.ts`), so that one user never sees the bag of another | goes with Q4: today a visitor cannot fill a bag |
| 18 | "Sign in to see the menu and place your order." | Wrong as soon as visitors see the products | goes with Q4 |
| 19 | After signing out | The user lands on the sign-in page, although visitors have a menu now | Q6 |
| 20 | The design changes at 680 pixels, the criteria at 1024 | On a tablet of 768 pixels the full sidebar of 248 leaves 520 for the product table | 1024 stays, as agreed before and as in `SIGNIN:BR7` |
| 21 | The design has a brown page too, `#35271C` | The pages of today have the neutral colours of Nuxt UI, next to an espresso sidebar | Q5: the pages get the background that the shop already has on its sign-in page |
| 22 | The design puts names and titles in Georgia | It is a font of Windows and macOS, not of every phone | the name of the shop gets a serif font with a fallback; titles of pages stay |
| 23 | The sidebar is espresso and the page dark roast `#1F140D` | In dark mode the brown of the design, `#211911`, cannot be told from it | the sample sidebar is `#2B1D14`, a little lighter, with a line beside it. A sample value, easy to change |
| 24 | The site starts on Home | `SIGNIN:BR2` and `BR6` lead to the products | both are changed; `/products` keeps its address |
| 25 | Signing in shows "the profile menu of the customer" | There is no profile page: the name comes from Google, and nothing on the site changes a customer | a group "My account" with "My orders". A profile page would be a feature of its own |
| 26 | "or the admin menu" | An administrator may order too, and has orders of their own (`QUERY:BR3`) | they get the group "Admin" **as well**, not instead, once it has a page |
| 27 | A visitor sees "Menu" and "My bag" | Both pages still need a sign-in | they lead through the sign-in page (`SIGNIN:BR2`) until the features for visitors are there |
| 28 | Visitors read articles | The product has none: nothing to write, keep or show them | a separate idea |
| 29 | Visitors buy | `PLACE:BR1`: only a registered customer orders, and only for themselves. The first line of *Always true* in `product.md` says that who you are comes from your sign-in | Q7 |

From the design, taken over: sidebar 248 pixels wide, 72 when narrow; the icons coffee, shopping-bag and receipt-text; the page behind an open menu on a phone cannot be
used; the keyboard focus goes into the menu when it opens and back to its button when it closes.

## Questions

| # | Question | Options and recommendation | Blocks | Answer (who, date) |
|---|---|---|---|---|
| Q1 | Where is the name of the shop when the sidebar is narrow? | **a. Only in the browser tab** (recommended: one click brings it back) · b. its first letter on top | `SHOP:BR5` | neither: the name is in the main part of the page, and the top of the sidebar has the name of the user, or "Welcome!" (requester, 2026-12-27) |
| Q2 | Can an owner replace "Menu" and "My bag" in the same place as the name of the shop? | **a. Yes, and messages avoid the two words, as in "Cappuccino added"** (recommended: one place, for any kind of shop) · b. no, they are ordinary texts in the source | `SHOP:BR1` | a (requester, 2026-12-27) |
| Q3 | What does somebody who is not signed in see on "Page not found"? | **a. The bar on top with the name of the shop, no sidebar** (recommended) · b. an empty sidebar | the rule which pages have the sidebar | neither: visitors have the menu too (requester, 2026-12-27) |
| Q4 | What is the public information, and when does it open? | **a. The list of products (name, category, price of today, available or not, but no exact stock and no future prices), as a feature of its own right after this one** (recommended: it changes `MAINT:BR1` and the API, and the sidebar is useful without it) · b. together with the home page, later · c. in this feature | the next feature, not this one | an empty Home in this feature; visitors see products and articles and buy, later (requester, 2026-12-27). What a visitor sees of a product is still to be settled there: the recommendation stands |
| Q5 | Do the pages next to the sidebar get the colours of the shop too? | **a. Yes: brown `#35271C` in dark mode, as in the design, and the cream of the sign-in page in light mode** (recommended: caramel 6.5, green 6.8 on the brown; 6.4 and 5.4 on the cream, so `SHOP:BR4` holds) · b. no, only the sidebar | `SHOP:BR1` | yes, with the colours of the shop instead of those of the design, in both modes (requester, 2026-12-27) |
| Q6 | Where is somebody after signing out? | **a. On Home** (recommended: it is open to everybody now) · b. on the sign-in page, as today | `NAV:BR17` | a: "To Home" (requester, 2026-12-27) |
| Q7 | How does a visitor buy? | **a. They fill the bag without signing in, keep it when they sign in, and sign in to place the order** (recommended: no live rule about orders changes) · b. they order without an account: changes `PLACE:BR1`, `BR8`, `QUERY:BR1`, `STATUS:BR4` and what is always true, because an order then has no owner who can see or cancel it | the feature "visitors buy", not this one | in the requester's words below (2026-12-27). Not now |
| Q8 | Somebody whose sign-in has expired opens Home. `NAV:BR1` says that everybody may open it; `NAV:BR17` and `SIGNIN:BR4` say that they sign in again. What happens? | **a. Home opens, as for a visitor** (recommended: nobody is kept out of an open page; the other pages still ask) · b. the sign-in page, as built at first | `NAV:BR17`, `SIGNIN:BR4` | a: "Agreed, go ahead" (requester, 2026-12-27) |
| Q9 | Does `SHOP:BR4` hold for a button that cannot be used, such as "Add" when nothing is in stock? Its contrast is 3.45 | **a. No, such a button is exempt** (recommended: looking pale says that it cannot be used) · b. yes: it gets a darker style | `SHOP:BR4` | a: "Agreed, go ahead" (requester, 2026-12-27) |
| Q10 | The only line in the bag has an empty quantity. What does the menu show? | **a. Nothing, as built now: there are no units** (recommended) · b. a dot, because the bag has a line | `NAV:BR12` | a: "Agreed, go ahead" (requester, 2026-12-27) |

**Q7, for a later feature:**

> Customers can choose to pay at the counter, or have a member of the staff help them pay, without signing in. So a customer can choose items, get the total and then
> contact the staff. When signed in, they also have the choice to pay online. But this does not have to be done now; this session is about the sidebar

To settle there: is the visitor's choice kept as an order (then `PLACE:BR1` and what is always true change), or only shown to the staff with its total (then they do not)?
The bag shows no total today, and the product has no payment of any kind.

An answer becomes a rule in the main spec. This table keeps who decided and why.
