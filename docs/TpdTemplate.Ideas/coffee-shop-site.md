# Idea: The whole coffee-shop site, in parts

- **Status:** being split; L1, the menu with pictures (`feature-menu-cards`), Home (`feature-home`), First visit (`feature-first-visit`) and Articles (`feature-articles`) are done, 2026-12-31
- **Date:** 2026-12-30

## Idea

> I want ideas for the website of a small business, a coffee shop. Lay out the ideas, so that later I can take one part at a time into WIP and build it.
>
> * About (introduction, mission, values, slogan, Google Map)
> * Products (management, stock, price, suppliers, properties, listing, shopping/order)
> * Simple supplier management (name, address, products, price, notes)
> * Work out the bill, print the invoice
> * Simple employee management (profile)
> * Simple salary calculation
> * Simple time and attendance management (worked days)
> * Articles about healthy living, coffee, drinks, books, knowledge...
> * Daily or weekly quote on display
> * Music playlist for 365 days with different topics

Everything outside *Decided* is a suggestion or a finding of the agent.

## Decided

2026-12-30, the requester's answers to the first version of this file:

> 1. Time zone: save UTC, show the local time zone. I think the front end can do this with localization.
> 2. Language: the main language is English, with multi-language support to translate into others; for my own shop that is Vietnamese.
> 3. Wage: there are wages per hour, per day and per month.
> 4. Music: only a list, possibly with links, that we share for the day so that guests can see it. The shop also plays its music from this list.
> 5. Limit on quantity: none yet. It can be built first, without setting a limit.
>
> Drinks made to order: I think we need a BOM, so that each cup takes away its standard quantities.
>
> Selling at the counter is the heaviest part: I note that later we look at shared, available processes. There are QR, pay online and banking.
>
> I agree with the order you propose. Look at whether it is enough to run a small business.

Later that day, to the review below and its three questions:

> 1. (a missing ingredient) Warn.
> 2. (online orders) An online order is one that has been paid online. It has an order code, so that the guest can come and pick it up; an ETA would be even better.
> 3. (standard days of a month) Look at the standard for a monthly wage in Vietnam. It can be configured. I seem to remember 20 days.
>
> Do the languages first.

## Is it enough to run a small business?

**Not yet.** The first list shows the shop and sells, but a working day has more in it. What was missing:

| Moment | Covered by the first list | Missing | Now |
|---|---|---|---|
| Opening the counter | | the cash that is in the drawer | D3, wider |
| Selling | D1, D2 | correcting a sale that was wrong | **D4** |
| An online order | placing it, confirming it | paying it and picking it up: nothing comes after `Confirmed` | **D8**, **D5** |
| | | telling the shop that an order came in: only the customer gets an e-mail | **D6** |
| Closing the counter | D3 | counting the cash and seeing the difference | D3, wider |
| Stock | counted products | ingredients, what a cup uses, what was spoilt, counting what is really there | **B6**, **B7**, **B8** |
| Prices in the money of the shop | | the bag offers only EUR, USD and GBP | **B10** |
| End of the month | E4 | rent, electricity and other costs; what is left as profit | **G1**, **G2** |
| Tax | | a list of all sales for the accountant | **G2** |
| Everybody who reads Vietnamese | | the language | **L1** |

With these, it is enough for **one shop where guests order and pay at the counter**, or pay online and pick up. Steps 1 to 3 below are the least to open with when the owner sells; an employee at the
counter also needs E1 and E2.

Not needed to run a small shop, so left out until somebody misses it: table plan and table service, delivery, vouchers and loyalty points, shift planning, several branches,
official payroll and accounting.

**Not features of this site, but the shop cannot open without them.** They belong to whoever takes the site over:

- hosting, a daily backup, and one test that the backup can be restored;
- what to do when the internet or the power is down: a paper pad, entered afterwards;
- a receipt printer that prints from the browser;
- e-invoices, see D2;
- duties of a site that takes orders and keeps personal data: a privacy notice, and perhaps a notification to the authorities. Not checked: ask before going live.

## The parts

Each row is meant to become one feature. The ids are only for talking about them here. **S** is small, **M** medium, **L** probably has to be split again.
Parts marked *sidebar* are already in the table of [coffee-sidebar.md](coffee-sidebar.md), which stays their home. **new** was added after the review above.

### L. Languages

| Id | Part | Outcome, in one sentence | Size | Depends on |
|---|---|---|---|---|
| L1 | Languages, **new** | A visitor uses the site in English or in another language that the shop offers | M | |

- English is the main language and the fallback for a missing text. Vietnamese comes with it as the first translation and as the example for others.
- **It should be the first part.** The whole client is about 960 lines of Vue today. Every page built before L1 has to be opened again.
- Amounts and dates follow the language too: they are fixed to English in `format.ts`. `50,000 ₫` and `50.000 ₫` are the same price.
- Messages of the API are English. Business errors carry a code (`ORDER_STOCK_INSUFFICIENT`) that the client can translate; messages about a field carry only text, so the client checks
  those itself or the API adds a code. To settle in the specs.
- The texts of the shop (name, welcome text, slogan, "Menu", "My bag") need one value per language. That changes `SHOP:BR2` a little.
- Product names, descriptions and articles are not translated: the owner writes them in the language of their guests.

### A. About the shop

| Id | Part | Outcome, in one sentence | Size | Depends on |
|---|---|---|---|---|
| A1 | About | A visitor reads who the shop is: introduction, mission, values, slogan | S | |
| A2 | Find us | A visitor finds the way to the shop: address, opening hours, phone, map | S | |
| A3 | Home (*sidebar 6*) | The first page shows the shop | M | best after A1, B1, F1 |

- The texts, the address and the hours belong to the identity of the shop: set in one place, as `SHOP:BR2` asks.
- Map: a link "Open in Google Maps" is enough to start. An embedded map loads Google's content for every visitor; add it if the link is not enough.

### B. Products and stock

| Id | Part | Outcome, in one sentence | Size | Depends on |
|---|---|---|---|---|
| B1 | Visitors see products (*sidebar 4*) | A visitor sees what the shop sells without signing in | M | |
| B2 | Manage products (*sidebar 3*) | An administrator maintains the catalogue on the site | L | |
| B3 | Product picture and description | A customer sees what a product looks like and what is in it | M | B2 |
| B4 | Made to order | The shop sells a drink that has no stock count, until somebody marks it sold out | M | B2 |
| B5 | Options | A customer chooses size, sugar, ice or topping | L | B7, D1 |
| B6 | Ingredients, **new** | An administrator sees how much coffee, milk or how many cups are left | M | |
| B7 | Recipes (BOM), **new** | Each drink sold takes its standard quantities from the ingredients | L | B4, B6, D1 |
| B8 | Stocktake, **new** | An administrator corrects the stock to what is really there, with the reason | M | B6 |
| B9 | Limit per day, **new** | An administrator can limit how many of a product are sold in a day | S | B4 |
| B10 | Money of the shop, **new** | A customer pays in the currency of the shop | S | |

- **A product is one of three kinds:** *counted* (a bottle, a cake: as today), *by recipe* (a latte), or *not counted* (hot tea). B4 brings the third kind and B7 the second.
- **B4 comes before the counter, B7 after it.** Without B4 every drink needs an invented stock number (`PLACE:BR2`). A recipe is useful only once ingredients are received
  (C3) and sold (D1); before that every stock runs to zero.
- How B7 could work:

  | One latte | Takes away | Costs, at the last purchase price |
  |---|---|---|
  | coffee beans | 18 g | |
  | fresh milk | 150 ml | |
  | cup and lid | 1 piece | |

  - Whole grams, millilitres and pieces: no fractions, and bought units are converted (a bag of 1 kg is 1000 g).
  - A sale keeps what it took. A recipe changed later does not touch it, the same idea as `PLACE:BR4`.
  - **The standard is never exactly what was used:** milk is spilt, a cup is remade. So a missing ingredient *warns* and does not stop the sale (decided), and its stock may go
    below zero. This differs from "the shop never sells what it does not have" in [product.md](../TpdTemplate.Specs/product.md), which stays true for counted products.
  - Cancelling before the drink is made gives the ingredients back; afterwards they are waste.
  - The gain besides stock: the cost of a cup, so the margin of every drink.
- B8 makes the BOM honest: count once a week, and the difference shows waste, wrong recipes or loss. `STOCK:BR5` asks for no reason today.
- B9: empty means no limit, and it ships empty.
- B10: today the customer chooses the currency of an order (`PLACE:BR5`) from EUR, USD and GBP, a list in the source of the bag. A shop in Vietnam cannot sell in VND on the site.
  Suggestion: the currency is part of the identity of the shop. Whether customers may still choose another one is to be settled there.
- B5 changes price, recipe, order line and bag. Until then, "Latte M" and "Latte L" can be two products.

### C. Suppliers

| Id | Part | Outcome, in one sentence | Size | Depends on |
|---|---|---|---|---|
| C1 | Suppliers | An administrator keeps the suppliers: name, address, phone, notes | S | |
| C2 | What a supplier sells | An administrator sees who supplies a product or an ingredient, at which purchase price | M | C1, B2, B6 |
| C3 | Receive goods | A delivery adds to the stock, with its supplier and its purchase price | M | C2 |

- Purchase prices are for administrators only. They must never be in an answer that a customer can read.
- C3 was a suggestion; with a BOM it is needed, because it is the way ingredients come in.

### D. Selling

| Id | Part | Outcome, in one sentence | Size | Depends on |
|---|---|---|---|---|
| D0 | Manage orders (*sidebar 2*) | An administrator handles the orders of every customer on the site | M | |
| D1 | Counter sale | The person at the counter works out the bill of a guest and records it as paid | L | B4 |
| D2 | Print the bill | The person at the counter prints the bill of a sale | S | D1 |
| D3 | Close the day | The owner sees what was sold and paid on a day, and whether the cash in the drawer matches | M | D1 |
| D4 | Correct a sale, **new** | An administrator takes back a wrong sale, and the money and the stock are right again | M | D1 |
| D5 | Pick up an online order, **new** | A customer picks up a paid order with its code, at the time the shop told them | M | D0, D8 |
| D6 | New order alert, **new** | The shop notices at once that an online order came in | S | D0 |
| D7 | QR with the amount, **new**, later | A guest scans a code that already holds the amount and the number of the bill | S | D1 |
| D8 | Pay online, **new** | An online order reaches the shop once it is paid | L | B10 |

- **D1 changes the core.** An order needs a registered customer who places it for themselves (`PLACE:BR1`), an administrator never orders for somebody else, and there is no
  payment or status "paid" at all. Suggestion: a counter sale is its own kind of sale, paid at once, that uses the same products, prices and stock; the online order stays as it is.
- **Payment: use what exists, build nothing of it.** To look at when D7 and D8 start; none was compared or tried yet:

  | Way | What the site does | Needs |
  |---|---|---|
  | Cash | works out the change | nothing. In D1 |
  | Transfer, checked by eye | records "transfer" | the bank app of the shop. In D1 |
  | QR with the amount (VietQR) | shows the code; somebody still checks that the money came | the account number of the shop |
  | Notice from the bank | marks the bill as paid by itself | a service that reports incoming transfers |
  | Payment gateway: card, wallet | sends the customer there, waits for the confirmation | a contract, fees, a careful design against paying twice |

  D1 records the way of payment from the start, so that the others only add a way.
- **D2 prints a bill, not a tax invoice.** In Vietnam, according to press and tax advice sites, a household business above a yearly turnover (1 billion VND is named) has
  to issue e-invoices from a cash register connected to the tax office since 2026-07-01, under Decree 254/2026/NĐ-CP. The decree itself was not read: not verified. Such a connection
  goes through a certified provider and belongs to the shop that takes the site over, not to this sample.
- D4: the sale stays and a second record takes it back, with who, when and why. Nothing is deleted.
- **Online orders are paid online, then picked up** (decided). No delivery. What follows from it:
  - D8 is no longer "later": without it there are no online orders. Until then the site takes unpaid orders, as it does today; a real shop should not offer that.
  - The life of an order changes: waiting for payment → paid → being prepared → ready → picked up. `STATUS:BR1` has `Pending`, `Confirmed` and `Cancelled` today.
  - Stock is taken when the order is placed (`PLACE:BR3`). An order that is never paid has to give it back by itself, for example after 15 minutes.
  - Cancelling a paid order means giving money back. Who may do it, until when, and how, is to be settled in D8.
  - **Code:** every order has a number already, `ORD-2026-000123` (`PLACE:BR7`). For calling it out at the counter, a short code of the day, such as `A27`, is easier.
  - **ETA:** start simple. The shop sets the usual minutes once, and may change them for one order when it starts preparing. Working it out from the queue and the time each drink takes
    can come later.

### E. Employees

| Id | Part | Outcome, in one sentence | Size | Depends on |
|---|---|---|---|---|
| E1 | Employees | An administrator keeps a simple profile of each employee, with the wage | S | |
| E2 | Employee access | An employee sells at the counter without being an administrator | M | E1, D1 |
| E3 | Worked time | An administrator records who worked on which day, and for how long | M | E1 |
| E4 | Pay of the month | An administrator sees what each employee earned in a month | M | E3 |

- E1: name, phone, job, start date, end date, notes, wage. No identity card or bank account number: "simple" does not need them, and they are a risk to keep. Sample employees are invented.
- An employee who leaves is hidden, not deleted: the past months need them.
- The three kinds of wage:

  | Wage | E3 records | E4 works out |
  |---|---|---|
  | per hour | hours of each day | hours × wage |
  | per day | full or half day | days × wage |
  | per month | days off without pay | wage − wage ÷ standard days × days off |

  Then + bonus − advance.
- **Standard days of a month:** a setting of the shop. The sample ships with **26**: a week of six working days, usual in shops. According to Vietnamese legal and payroll sites, 24 and 26
  are the common values, each employer chooses one and applies it to everybody (Decree 145/2020/NĐ-CP, article 54, is named); the decree itself was not read: not verified. A week of five days
  gives about 22. 20 was not found as a standard. A smaller number makes each day off cost the employee more, so this is worth asking an accountant.
- A closed month does not change any more, and a new wage starts on a date, the way a price does (`PRICE:BR2`). Insurance and income tax are left out: the result is a help, not an
  official payroll.
- E3: a month table that the owner fills in. Checking in and out by the employee can come later.

### F. Reading and listening

| Id | Part | Outcome, in one sentence | Size | Depends on |
|---|---|---|---|---|
| F1 | Quote | A visitor sees the quote of the day or of the week | S | |
| F2 | Articles | A visitor reads articles by topic | M | |
| F3 | Write articles on the site | An administrator publishes an article without touching the source | L | F2 |
| F4 | Music of the day | A visitor finds the list of the day, with its topic and links | S | |

- F1: a list in one file; the date chooses the quote, the same for everybody; after the last one it starts again. Each quote has its author and a source, so that no invented quote ships.
- F2: Markdown files in the source are enough to start, like the texts of the shop. Topics: healthy living, coffee, drinks, books, knowledge. A health claim names its source.
- F4: not 365 separate lists. About 12 to 20 topics with a list each, a calendar that gives every day a topic, and special days (New Year, Tết, Mid-Autumn) that win over it:

  | Day | Topic, as an example |
  |---|---|
  | Monday | a quiet start: piano |
  | Tuesday | focus: lo-fi |
  | Wednesday | Vietnamese acoustic |
  | Thursday | jazz and bossa nova |
  | Friday | film music |
  | Saturday | rain, garden, nature |
  | Sunday | classical, for reading |

- The site links to the music and holds no music files. **The shop plays from the same list, so the list should hold music it may play:** according to Vietnamese press, a café owes
  royalties for music it plays, and a personal Spotify or YouTube Premium account does not cover that. Not verified in the law itself.

### G. Money, all **new**

| Id | Part | Outcome, in one sentence | Size | Depends on |
|---|---|---|---|---|
| G1 | Expenses | An administrator records what the shop spends: rent, electricity, repairs | S | |
| G2 | Result of the month | The owner sees sales, costs and what is left of a month, as a page and as a file | M | D3, G1; better with C3, E4 |

- The file is what an accountant needs first. The export of today has online orders only (`QUERY:BR7`).

## The day of the shop

Decided on 2027-01-01, with the requester's "Agreed, correct it":

- **A moment**, such as when an order was placed, is kept and sent in UTC. The client shows it in the time zone of whoever looks at it (`FOLLOW:BR6`).
- **A day**, such as the one on which a new price starts, is a day of the shop. It starts at 0:00 in the time zone that an administrator set for the shop. The server decides which day it is.
- **A date that is only a date**, such as a birthday, is never converted.

| Case | Goes by |
|---|---|
| showing when an order was placed | the viewer's time zone. Built: `formatDateTime` |
| quote and music of the day (F1, F4) | the client |
| worked days (E3) | a date that the owner picks |
| opening hours, and whether the shop is open now (`VISIT:BR10`) | the shop. Its time zone is in `shop.ts` today and moves to the site settings |
| when a new price starts (`PRICE:BR2`, `PLACE:BR4`) | the shop. Today it is the UTC day, so in Vietnam a new price starts at 7:00 |
| export between two dates (`QUERY:BR7`) | the shop. Today these are UTC days |
| takings of a day (D3), limit per day (B9) | the shop |

The time zone of the shop, and the rows that say "today", are feature 3 in [site-and-user-settings.md](site-and-user-settings.md). Until it is done the rules stand as they are, *Always true* 9 in
[product.md](../TpdTemplate.Specs/product.md) included.

Turned down:

- **A header with the time zone and one filter on the server that converts every request.** No request carries a time of day today. A filter cannot tell a start, a whole day and a birthday
  apart, and a missing header or a second conversion moves a time without any error.
- **Sending moments instead of days**, for prices and periods. The day would follow whoever types it, two people could see different takings for "today", and B9 would still need the day of the shop.

## Order

The order of the first list was agreed on 2026-12-30, and L1 goes first (decided). **New** parts are placed where they are needed. One change is a suggestion that waits for a yes: the
parts of online orders, D0 among them, move together into step 4, because paying online changes what an order goes through. Building D0 before D8 means building its actions twice.

| Step | Parts | Afterwards |
|---|---|---|
| 1. The shop is on the web | **L1**, A1, A2, B1, F1 | a visitor sees a real shop, in their language |
| 2. The menu is real | B2, **B10**, B4, **B9**, B3, A3 | the owner keeps the menu without a developer |
| 3. The counter works | D1, D2, **D4**, D3 | a guest pays and gets a bill; **the shop can open** |
| 4. Orders from the web | **D8**, D0, **D6**, **D5** | a customer pays online and picks up with a code |
| 5. The team | E1, E2, E3, E4 | employees sell; worked time and pay come from one place |
| 6. Ingredients and costs | C1, **B6**, C2, C3, **B7**, **B8**, **G1**, **G2** | the owner knows what a cup costs and what is left of a month |
| 7. More to enjoy | F2, F4, F3, B5, **D7** | reasons to come back, and an easier way to pay |

- Steps 4 to 7 can change places. If an employee sells from the first day, E1 and E2 come right after step 3.
- F4 is small and depends on nothing: it can fill a gap at any time.

## Where the parts of step 1 go

Agreed on 2026-12-30:

| Part | Place | In the menu |
|---|---|---|
| B1 Visitors see products | the page "Menu" that exists, without signing in | the item that exists |
| A1 About, A2 Find us | one new page "About us": who the shop is, then address, opening hours, phone and a link to the map | one new item in the group "Shop" |
| F1 Quote | Home, until A3 designs that page | none |

Changed on 2026-12-31 by the design of the requester, see *The look of Home and First visit*: A2 goes to the page "First visit", which has no item in the menu, and F1 is part of Home.
Whether A1 still gets the page "About us" is open.

A visitor sees the name, the category and the price of today, and whether a product is available: not the exact stock, and no price of the future (`MAINT:BR5`).

## How it looks

> Not only functional: I want the page to be fancy, so its UI needs a design too. Help me with ideas.

Three directions, drawn for the page "Menu" (suggestions; none was chosen, see *The chosen look* below). All keep the wood, the green and the dark sidebar, work without photos of the products, and fit a phone.

| | Direction | What stays in mind | Needs |
|---|---|---|---|
| 1 | The glass, cut open | A large glass shows the layers of the chosen drink: condensed milk, coffee, foam, ice. It pours again with each choice, and each line of the list has its own small glass | layers for each drink (name, share, colour), which could come from the recipe (B7) later; a photo or a plain shape for what is not a drink |
| 2 | The painted sign | The menu as a hand-painted Vietnamese shop sign: very large letters, one painted board for each category | nothing: names and prices are enough |
| 3 | In the coffee garden | The picture of the shop fills the page, and the menu lies on it as a sheet of paper | a good picture of the shop; the sample has one |

- Direction 1 is the suggestion: it tells a visitor what is in the drink, and it needs no photos. It costs the most to build.
- Each direction needs a font with Vietnamese letters, served by the site itself: a font from Google would tell Google about every visitor.
- Dark mode and the action of an administrator on the stock are not drawn yet.

### The chosen look

On 2026-12-30 the requester brought a design of their own, an interactive page "Garden Coffee": the menu as cards with a photo of each drink in a garden, rounded
buttons for the categories and a search field. It is not stored here. Their words, to the proposal to build it in parts:

> Agreed, start.
>
> * Currency of the shop: it can be configured; now add VND and design it for me.
> * Green for the + button and the chosen category: it should follow the tone of the page. As a secondary colour, a green like the garden can be added.
> * Sample prices: change to VND.

- So wood stays the colour of the main action (`SHOP:BR3`), and green stays the second one.
- The nine photos of the design were made by the requester with an image generator. They agreed that others may use them again (`SHOP:BR6`).
- The heading font of the design breaks Vietnamese letters ("muối"), so another one is needed, served by the site itself.

### The look of Home and First visit

On 2026-12-31 the requester brought their own design of Home, and then of a second page, "First visit" ("Lần đầu"). It is an interactive page and is not stored here. Their words:

> Home is settled. And here is the page First visit, which I have designed again.
>
> Note: my design of Home and First visit does not affect the sidebar.

To the proposal to build it as the three features 5 to 7 below: "Agreed, write it down."

**Home**, from top to bottom:

| Block | Shows | Feature |
|---|---|---|
| Opening | the picture of the shop, the slogan in two lines, and the buttons "Menu", "Read articles" and "First visit" | 5; "First visit" comes with 6, "Read articles" with 7 |
| Coffee of today | one product with its picture, name, description and price, and a button to the menu | 5 |
| Message of the morning | a quote with its author (F1) | 5 |
| New articles | the articles as cards, with a button for each topic | 7 |
| Suggested book | a book with its cover, and a link to what somebody thought of it | 7 |

**First visit**, from top to bottom:

| Block | Shows |
|---|---|
| Watch the fish | a drawn pond with plants and a shoal of fish. A touch anywhere drops food there, and the fish come to it. Two buttons lead to the blocks below |
| Choose a corner | three corners of the shop, each with a drawing and a sentence: a table by the pond, the reading room, the corner with the flowers of the season |
| First time at the shop? | three steps: choose, pay at the counter, find a seat |
| Visit us | address, opening hours and whether the shop is open now, phone, and a button to the map (A2) |

What follows from it, findings and suggestions of the agent:

- **Only the content of the two pages is new.** The sidebar and the top of the page stay as `NAV:BR3` and `NAV:BR6` say. Further items of the menu, the search and the bag at the top, and the
  bar at the bottom of a phone are drawn in the design and are not part of it.
- **Without articles, Home does not promise any:** the blocks and the button of feature 7 are left out until it is built.
- **Colours and font are those of the shop** (`SHOP:BR3`, `SHOP:BR8`). The design uses a font of the device for its headings.
- **The pictures of Home are on the site already:** the opening has the picture of the shop, the coffee of today that of a sample product. So `SHOP:BR6` is met. The pond and the corners are drawn
  in code; their source and licence have to be noted.
- **The quote in the design is not an African proverb.** The story of the lion and the gazelle was found no earlier than 1985, in The Economist, which credits Dan Montano, a securities analyst
  (<https://quoteinvestigator.com/2011/08/05/lion-gazelle/>). F1 asks for the right author and source: correct it, or take another quote.
- **"Open now" needs the time zone of the shop**, not that of the visitor. See *The day of the shop*.
- **The button "Visit us" at the pond should lead to the address.** In the design it leads to the three steps; on a phone the address is only further down.
- The pond works with the keyboard too, and stands still for somebody whose device asks for less motion, until they feed the fish.
- **The pictures of First visit are new**, by the requester, later on 2026-12-31: "Start the page First visit. I have redesigned the pictures." The pond and the three corners now have a picture
  each in place of the drawings; only the fish, the food and the bubbles are drawn in code.
- The address, the hours, the phone number and the flower of the season in the design are invented, as the sample needs.

## Open questions

1. Does D0 move from step 1 to step 4, as suggested in *Order*?
2. What happens to the money when a paid online order is cancelled (D8)?
3. ~~May customers still choose another currency than the one of the shop (B10)?~~ Settled in `feature-menu-cards`: they choose among the currencies that the shop offers (`SHOP:BR7`).
4. ~~Do Home and About us follow the look of the menu?~~ Home and First visit have a design of their own, see *The look of Home and First visit*.
5. "Best seller", a label in the design: does the shop set it, or does it follow from the orders?
6. The dialog to adjust the stock has buttons of 32 pixels. Should they be 44 × 44 pixels to touch, like those of the menu (`MENU:BR14`)?
7. ~~Who chooses the coffee of today, and how?~~ The shop names one product with its identity. Sold out, or without a price today, it stays and says so. Agreed on 2026-12-31.
8. ~~Is one quote enough to start?~~ Yes, one, with its right author and work, in place of the one in the design. Agreed on 2026-12-31. The list of F1 can come later.
9. Does the shop still need a page "About us" (A1), now that First visit has the address and the hours? If so, does it get an item in the menu?

## Features

[A part gets a row here when it starts, with its outcome and slices worked out against the live rules.]

| # | Feature | Outcome, in one sentence | Slices, new or changed | Depends on | Started as |
|---|---|---|---|---|---|
| 1 | Languages (L1) | A visitor uses the site in English or in Vietnamese | the language of the site: **new spec**; the identity of the shop, the menu, the sign-in: changed | | `feature-languages` |
| 2 | Menu with pictures (B1, B10, and the picture and description of B3) | Everybody chooses from a menu with pictures, priced in the money of the shop | the menu page: **new spec**; add a product, maintain and browse, the identity of the shop: changed | | `feature-menu-cards` |
| 3 | Favourites | A visitor finds the drinks they like again | favourites: new; the menu of the site: changed | 2 | |
| 4 | Options (B5) | A customer chooses size and ice | price, bag, order line: changed | 2, B7, D1 | |
| 5 | Home (A3, F1) | The first page shows the shop | Home: **new spec**; the menu of the site, `NAV:BR1`: changed; the identity of the shop, `SHOP:BR1` and `SHOP:BR2`, with the slogan: changed | 2 | `feature-home` |
| 6 | First visit (A2) | Somebody who does not know the shop yet learns how a visit works | First visit: **new spec**; Home, with the button to it: changed; the identity of the shop, with address, hours, phone and map: changed | 5 | `feature-first-visit` |
| 7 | Articles (F2) | A visitor reads articles by topic | articles: **new spec**; Home, with its two blocks and its button: changed; the menu of the site, with an item: changed; the identity of the shop, with topics, articles and book: changed | 5 | `feature-articles` |

The design brought features 2 to 4. B10 comes with feature 2 and not before it: a price in VND that the bag cannot order in VND would mislead. The screen on which an
administrator edits the picture and the description stays in B2 and B3.

Features 5 to 7 come from the design of Home and First visit; the split was agreed on 2026-12-31. Home goes first: it is useful alone, and the way to the other two starts there.
Feature 7 stays one: the suggested book is not an article, but its button leads to one, so it is of no use alone.
