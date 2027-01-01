# The product

`profile:product`. One page: what the product is for and what is always true about it. The rules themselves are in the [specs](Features/README.md); this page cites
them and never adds one. When the two disagree, the spec wins. It changes in the same merge as the feature that makes it change.

> **Sample shop.** The purpose, the shop owner and the look were confirmed on 2026-12-26. The rest is written from the code: `[inferred-from-code]`, and nobody has
> confirmed it as a business decision. If you turn the site into something other than a shop, replace the page.

## Purpose

The website of a coffee shop, nearly finished and ready to take over: a shop owner replaces the details of the shop with their own, and the site is theirs. It also
suits a business that sells in a similar way.

Customers order products from a catalogue, in a currency the shop offers (`SHOP:BR7`); administrators keep the catalogue and handle the orders.

What the business wants to reach with it, and how that is measured: `[undetermined]`.

## Who uses it

| Who | Does | Never |
|---|---|---|
| **Shop owner**, who takes the site over | sets the name, the welcome text, the picture, the colours, two words, the languages, the currencies and the font of the shop, what Home and First visit say, the address and the opening hours, and writes the articles, in the source (`SHOP:BR1`, `SHOP:BR2`) | has to search the site for them |
| **Visitor**, not signed in | opens Home, learns how a visit to the shop works, sees what it sells, reads articles and fills the bag (`HOME:BR1`, `VISIT:BR1`, `MENU:BR1`, `ART:BR1`) | sees an order, or places one, before signing in |
| **Signed-in user** | reads the detail of a product, sets their own language, light or dark, and time zone (`MYSET:BR2`), registers as a customer | orders before registering |
| **Customer** | places, follows and cancels their own orders | sees or touches another customer's order |
| **Administrator** | keeps products, prices, stock and categories; confirms, cancels and exports orders; sets the default language, the default for light or dark, and the time zone of the shop (`SETTINGS:BR2`) | orders for someone else |

Everybody reads the site in English or Vietnamese, or in the languages the shop offers instead (`LANG:BR1`). What somebody chose comes first, then the default of the site, then their device
(`DEFAULTS:BR1`). The choice of a signed-in user follows them to every device (`FOLLOW:BR1`).

Everything needs a sign-in, except Home, First visit, the articles (`ART:BR1`), the list of products (`MENU:BR1`), the sign-in page, the "page not found" page and the health check. People sign in with Google (`SIGNIN:BR1`).

## Life cycles

| Object | From start to end | Rules |
|---|---|---|
| **Order** | `Pending` → `Confirmed` or `Cancelled`; `Confirmed` → `Cancelled`; `Cancelled` is final | `STATUS:BR1` |
| **Stock** | set when the product is added → taken when an order is placed → given back when it is cancelled; an administrator adds or takes away units | `ADD:BR5`, `PLACE:BR3`, `STATUS:BR5`, `STOCK:BR2` |
| **Price** | scheduled → in force on its date → replaced by the next one, and kept | `PRICE:BR2`, `PRICE:BR5` |
| **Product** | added → name, category, description and picture may change → hidden when deleted, never removed | `MAINT:BR2`, `MAINT:BR3` |
| **Customer** | registered once per identity | `CUST:BR2`, `CUST:BR3` |

## Always true

A request that breaks one of these is challenged first, whatever else it brings.

1. **Who you are comes from your sign-in**, never from what a request says. `CUST:BR1`, `PLACE:BR1`
2. **The shop never sells what it does not have**, even when two people order at once. `PLACE:BR2`, `PLACE:BR9`, `STOCK:BR3`
3. **All or nothing.** A refused order or batch changes nothing. `PLACE:BR3`, `STATUS:BR2`
4. **What was sold stays as it was sold.** Later changes of a name or price do not touch an order. `PLACE:BR4`
5. **The past is not edited.** A price that has started stays; a new one starts tomorrow at the earliest. `PRICE:BR2`
6. **Nobody overwrites someone else's change unseen.** `MAINT:BR11`, `PLACE:VR9`, `STATUS:VR6`, `PRICE:VR7`, `STOCK:BR2`
7. **Someone else's order does not exist for you**: "not found", not "forbidden". `QUERY:BR1`, `STATUS:BR4`
8. **A SKU means one product for ever**, deleted ones included. `ADD:BR2`, `MAINT:BR3`
9. **A day is a day of the shop.** It starts at midnight in the time zone that an administrator set. `SETTINGS:BR9`, `PLACE:BR4`, `PRICE:BR2`, `QUERY:BR7`

## What it does not do

Not in the product today; whether it should be is `[undetermined]`:

- payment, invoices, delivery and refunds: after `Confirmed` an order can only be cancelled;
- changing an order after it was placed: cancel it and order again;
- showing who changed a stock, a status or a product, although it is recorded;
- changing or deleting a category;
- writing an article on a screen, saving one for later, or searching the articles;
- e-mails and exported files in another language than English; names of products and categories in several languages;
- accounts with a password, sign-up, or another way to sign in than Google.
