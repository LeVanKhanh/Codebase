# TpdTemplate Glossary

Vocabulary bridge between what users write and what the specs say. Users ask in their own words —
"my basket", "out of stock", "article" for a product — while the specs use domain names such as `Order` or
`StockQuantity`. Look a word up here before searching the specs, and search for the **Term** too.

## How to edit

- One row per concept. **Also known as** is a comma-separated list; each value may be several words.
- Keep a value **specific**. A bare word such as `number` or `date` would match every question.
- **Source** says where the meaning was verified: `spec` = stated in a spec or in code;
  `user wording` = how users are expected to phrase it, still to be confirmed by the PO.
- A glossary row is not a business rule. Rules stay in the specs' `BR`/`VR` lines.

## Terms

| Term | Also known as | Meaning | Source |
|---|---|---|---|
| Order | purchase, basket | What a customer bought: lines, a total in one currency and a status | spec (other wordings: user wording) |
| Order number | order reference, `ORD-…` | Human-readable reference, `ORD-<year>-<order id on 6 digits>` | spec (order reference: user wording) |
| Order line | item, order item | A snapshot of one product as sold: name, quantity, unit price | spec (other wordings: user wording) |
| Pending | awaiting confirmation, not confirmed yet | `OrderStatus.Pending` = 1, the status of a new order | spec (other wordings: user wording) |
| Confirmed | approved, accepted | `OrderStatus.Confirmed` = 2, set by an administrator | spec (other wordings: user wording) |
| Cancelled | cancellation, canceled, revoked | `OrderStatus.Cancelled` = 3, final; the stock is given back | spec (other wordings: user wording) |
| Batch | bulk change, several orders at once | A status change of several orders, all or nothing | spec (bulk change: user wording) |
| Product | item in the catalogue, "article" when somebody orders one | Something that can be ordered, identified by its SKU | spec (other wordings: user wording) |
| Catalogue | menu, list of products | All products that can be ordered. The sample shop calls it "Menu", a word the owner can replace (`SHOP:BR1`) | spec (list of products: user wording) |
| Bag | "My bag", cart, basket | What somebody intends to order; not an order yet. The owner can replace the words (`SHOP:BR1`) | spec (cart, basket: user wording) |
| Menu of the site | sidebar, navigation | The way to every page (`NAV:BR3`). Not the list of products, which the sample shop calls "Menu" | spec (sidebar: user wording) |
| Home | start page | The first page of the site, open to everybody (`NAV:BR1`, `HOME:BR1`) | spec |
| First visit | how it works, opening hours, address, the page with the fish | The page for somebody who does not know the shop yet, open to everybody (`VISIT:BR1`) | spec (other wordings: user wording) |
| Article | post, blog, story, something to read | A text of the shop about one of its topics, open to everybody (`ART:BR2`). Never a product here, although users may call one so | spec (other wordings: user wording) |
| Main language | fallback language | The language of the site when the default is "By device" and the shop offers none that the user's browser prefers (`LANG:BR5`). English in the sample; set in the source | spec (fallback language: user wording) |
| Default of the site | site settings, default language, default theme | The language, or light or dark, for somebody who has not chosen (`DEFAULTS:BR1`). An administrator sets it (`SETTINGS:BR2`) | spec (other wordings: user wording) |
| Day of the shop | today, business day, midnight | The day it is in the time zone that an administrator set for the shop (`SETTINGS:BR9`). Prices, the export and the year in the number of an order go by it. Not the time zone of a user, which is only for the time of their orders (`FOLLOW:BR6`) | spec (other wordings: user wording) |
| My settings | preferences, profile, personal settings, user settings | The language, light or dark, and time zone that a signed-in user set for themselves (`MYSET:BR2`). They follow the user to every device (`FOLLOW:BR1`) | spec (other wordings: user wording) |
| By device | automatic, system | A default, or a choice of one's own, that leaves the language to the browser, and light or dark (`DEFAULTS:BR4`) and the time zone (`FOLLOW:BR6`) to the device | spec (automatic, system: user wording) |
| Visitor | guest, anonymous | Somebody who is not signed in | spec (guest, anonymous: user wording) |
| SKU | reference, product code, article number | Stock keeping unit: unique product code, upper case | spec (other wordings: user wording) |
| Stock | `StockQuantity`, availability, out of stock, units left | Units that can still be ordered; reserved when the order is placed | spec (other wordings: user wording) |
| Stock adjustment | stock correction, stock in, stock out | Units an administrator adds to the stock or takes away | spec (other wordings: user wording) |
| Price version | `ProductPrice`, scheduled price, future price | One price of a product with the date it starts | spec |
| Effective date | `EffectiveFrom`, start date of the price | First day of the shop on which a price version applies | spec |
| Price in force | current price, today's price | The latest price version already started on a given date | spec |
| Soft delete | `Disabled`, removed product, deleted product | A deleted product is hidden but kept, and its SKU stays reserved | spec |
| Category | `Category`, product family | Group a product belongs to | spec (product family: user wording) |
| Customer | client, buyer, `CustomerRegister` | A signed-in person who registered and can order | spec (client, buyer: user wording) |
| Administrator | admin, `Policies.Admin`, role `Admin` | Maintains the catalogue, confirms orders, exports | spec |
| Exchange rate | FX rate, conversion | Latest rate of the external provider, used when a product is priced in another currency than the order | spec |
| Change history | `EntityChangeHistory`, audit trail | Who changed which field of an order or a product, and when | spec |
| Diagnostic | `ValidationDiagnostic` | The numbers a rule compared when it refused a request | spec |
| BR | business rule, business rules | Rule lines `BRn` in a spec: why the product behaves this way | spec |
| VR | validation rule, validation rules | Rule lines `VRn` in a spec: why a request was rejected | spec |
| Spec Map | routing index, Features README | [`Features/README.md`](../Features/README.md), the index of all specs | spec |
