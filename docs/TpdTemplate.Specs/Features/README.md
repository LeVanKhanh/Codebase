# Spec Map

**The specs on `main` are the business knowledge of the product: every rule it obeys now.** What the product is for is in
[`product.md`](../product.md). A change that is still being built is not here: it is on the branch of its [feature](../../TpdTemplate.Wip/README.md).

The routing index of the product specifications. Every agent reaches a spec **through this file**: a spec
that is not listed here is invisible to them. manage-specs-agent maintains it, in the same pass as the specs.

- **How** the code is built is documented in
  [`TpdTemplate.Architecture`](../../TpdTemplate.Architecture/BackEnd/ArchitectureDesign/README.md); this folder says **what**
  the product does.
- To write a spec, start from the [template](../Templates/feature-template-specs.md). To audit one, use the
  [audit checklist](../Templates/spec-refine-checklist.md).
- To work on a ticket, start from the [playbook](../Support/ticket-analysis-playbook.md); the
  [glossary](../Support/glossary.md) translates users' words.

## All rules at once

About 3,000 tokens. Read this before you plan or question a change; it shows conflicts that no link shows. Run it from the repo root:

```bash
for f in docs/TpdTemplate.Specs/Features/*/*.md; do echo "## $f"; grep -E '^- \*\*(BR|VR)[0-9]+:' "$f"; done
```

## How to read a spec

1. Find the row in the [routing table](#routing-table) by symptom, route or handler. Open that file only.
2. Read the **Business Rules** (`BR`: why the product behaves this way), then the **Validation Rules** (`VR`: why a request
   is refused, with the status, the error code and the exact message).
3. The **Scenario Matrix** shows the rules at work. A scenario id is the tag of the scenario in the `.feature` file, and its
   `Validates:` line names the rules it pins. **Rules without a scenario** lists what no test proves.
4. Follow the [dependency graph](#dependency-graph) when you change a rule: it shows who else relies on it.

Conventions:

- `BR` and `VR` are numbered **per file** and never renumbered. From another file, cite them with the prefix of the row:
  `PLACE:BR3`.
- **If this map and a spec disagree, the spec wins.** If a spec and the code disagree on `main`, the code tells you what happens:
  report it, and the PO decides which is wrong.
- `[inferred-from-code]` marks a rule no PO has confirmed; `[undetermined]` marks one nobody has decided.
  `grep -rn 'inferred-from-code\|undetermined' docs/TpdTemplate.Specs/` lists them.

## Approval state — read from git, not from the file

Spec files carry no `Status:` line, and neither does this map. The state of a spec is computed when it is needed:

| State | Meaning |
|---|---|
| **Live** | The text is the text on `origin/main`: the product does this now |
| **Approved** | Changed on the branch of a feature, and equal to the commit the requester approved |
| **Draft** | Anything else |

An approval is recorded in the `README.md` of the feature folder, on the line *Specs approved*: the commit, the date and the requester's words. To check one
file, with that commit as `<approved>`:

```bash
SPEC=docs/TpdTemplate.Specs/Features/Orders/order-place-specs.md
git fetch -q origin main
git cat-file -e origin/main:$SPEC && git diff --quiet origin/main -- $SPEC && echo Live
git cat-file -e <approved>:$SPEC && git diff --quiet <approved> -- $SPEC && echo Approved
```

- Quote the evidence with the state: the commit.
- To approve, the requester sees the difference with `main` and says yes to that text. The agent commits exactly that on the feature's branch and records it.
- A later change to a rule or a scenario makes the spec a **Draft** again. A change to a path, a link or a date does not: show that nothing else changed.
- Do not rebase or squash a branch after an approval: the recorded commit would be lost.
- **A changed rule never goes to `main` without its code and tests.** A correction that makes a spec say what the product already does may, once the PO
  confirms it.
- Without a remote, use `main` instead of `origin/main`. Once the product is deployed, users have the deployed commit: read the spec there, with
  `git show <commit>:<path>`.

## Routing table

| # | Subject · symptom | Spec | Key rules | API · handler | `.feature` |
|---|---|---|---|---|---|
| 1 | **Place an order** · "not enough stock" · currency, exchange rate · order number · confirmation e-mail | [`order-place-specs.md`](Orders/order-place-specs.md) — `PLACE:` | BR2 stock is the limit · BR3 stock reserved at once · BR4 price of the day at the shop, frozen · BR5 conversion · VR6 `ORDER_STOCK_INSUFFICIENT` · VR7 `ORDER_CURRENCY_NOT_SUPPORTED` | `POST /api/v1/orders` · `OrderPlace` | [`OrderPlace.feature`](../../../tests/TpdTemplate.Application.Tests/Features/Orders/OrderPlace.feature) (`OPL_`) |
| 2 | **Confirm or cancel orders** · "can't cancel" · a batch refused · stock given back | [`order-change-status-specs.md`](Orders/order-change-status-specs.md) — `STATUS:` | BR1 transitions · BR2 all or nothing · BR3 admin confirms · BR5 restock · VR3 `ORDER_CONFIRM_FORBIDDEN` · VR4 `ORDER_NOT_FOUND` · VR5 `ORDER_NOT_ELIGIBLE` | `PATCH /api/v1/orders/status` · `OrdersChangeStatus` | [`OrdersChangeStatus.feature`](../../../tests/TpdTemplate.Application.Tests/Features/Orders/OrdersChangeStatus.feature) (`OCS_`) |
| 3 | **Read, list and export orders** · "order not found" · empty list · export period | [`order-queries-specs.md`](Orders/order-queries-specs.md) — `QUERY:` | BR1 own orders, else 404 · BR3 "my orders" · BR5 paging · BR6 admin exports · BR7 dates included, days of the shop · VR2 366 days · VR3 `from` required | `GET /api/v1/orders/{id}` · `GetOrderById`<br>`GET /api/v1/orders` · `GetMyOrdersPaged`<br>`GET /api/v1/orders/export` · `ExportOrders` | [`OrderQueries.feature`](../../../tests/TpdTemplate.Application.Tests/Features/Orders/OrderQueries.feature) (`OGT_`, `OLS_`, `OEX_`) |
| 4 | **Add a product** · "SKU already exists" · first price, initial stock | [`product-add-specs.md`](Products/product-add-specs.md) — `ADD:` | BR2 SKU unique, deleted ones included · BR3 first price from today · BR7 picture is a file name · VR3 SKU taken · VR6 unknown category | `POST /api/v1/products` · `ProductAdd` | [`ProductAdd.feature`](../../../tests/TpdTemplate.Application.Tests/Features/Products/ProductAdd.feature) (`PAD_`) |
| 5 | **Schedule a price** · price not applied yet · price change refused | [`product-price-schedule-specs.md`](Products/product-price-schedule-specs.md) — `PRICE:` | BR2 from tomorrow, by the day at the shop · BR4 one currency · BR5 price in force · VR4 `PRODUCT_PRICE_NOT_FUTURE` · VR5 `PRODUCT_PRICE_DUPLICATE` · VR6 `PRODUCT_PRICE_CURRENCY_CHANGED` | `POST /api/v1/products/{id}/prices` · `ProductPriceSchedule` | [`ProductPriceSchedule.feature`](../../../tests/TpdTemplate.Application.Tests/Features/Products/ProductPriceSchedule.feature) (`PPS_`) |
| 6 | **Maintain and browse the catalogue, categories** · product missing · can't delete · search and sorting · "changed by someone else" | [`product-maintenance-specs.md`](Products/product-maintenance-specs.md) — `MAINT:` | BR3 soft delete · BR1 visitors read too · BR4 pending order blocks · BR7 sorting · BR11 no overwrite · BR13 search without accents · BR14 stock for administrators only · VR4 `PRODUCT_NOT_FOUND` · VR5 `PRODUCT_HAS_PENDING_ORDERS` · VR9 category name taken · VR11 `CONCURRENCY_CONFLICT` | `PUT /api/v1/products/{id}` · `ProductUpdate`<br>`DELETE /api/v1/products/{id}` · `ProductDelete`<br>`GET /api/v1/products/{id}` · `GetProductById`<br>`GET /api/v1/products` · `GetProductsPaged`<br>`POST /api/v1/categories` · `CategoryAdd`<br>`GET /api/v1/categories` · `GetCategories` | [`ProductMaintenance.feature`](../../../tests/TpdTemplate.Application.Tests/Features/Products/ProductMaintenance.feature) (`PUP_`, `PDL_`, `PLS_`, `CAD_`, `PRD_`) |
| 7 | **Register as a customer** · "register first" · no e-mail in the account · two accounts for one person | [`customer-register-specs.md`](Customers/customer-register-specs.md) — `CUST:` | BR1 identity from the token · BR2 once · BR3 one customer per provider · VR3 `CUSTOMER_EMAIL_MISSING` · VR4 `CUSTOMER_ALREADY_REGISTERED` · VR6 `CUSTOMER_NOT_REGISTERED` | `POST /api/v1/customers/me` · `CustomerRegister`<br>`GET /api/v1/customers/me` · `GetMyCustomer` | [`CustomerRegister.feature`](../../../tests/TpdTemplate.Application.Tests/Features/Customers/CustomerRegister.feature) (`CRG_`, `CGT_`) |
| 8 | **Adjust the stock** · goods arrived, broken or counted wrong · "only … in stock" for an administrator | [`product-stock-adjust-specs.md`](Products/product-stock-adjust-specs.md) — `STOCK:` | BR1 admin only · BR2 adds or takes away, never a new total · BR3 never below 0 · BR4 at most 10000 at once · BR5 recorded · VR3 `PRODUCT_ADJUSTMENT_EXCEEDS_STOCK` · VR4 `PRODUCT_STOCK_TOO_HIGH` | `POST /api/v1/products/{id}/stock-adjustments` · `ProductStockAdjust` | [`ProductStockAdjust.feature`](../../../tests/TpdTemplate.Application.Tests/Features/Products/ProductStockAdjust.feature) (`PSA_`) |
| 9 | **Know who is signed in** · an administrator does not see an action | [`user-current-specs.md`](Users/user-current-specs.md) — `USER:` | BR1 about themselves only · BR2 same answer as the API uses · BR3 no need to be a customer | `GET /api/v1/users/me` · `GetCurrentUser` | [`GetCurrentUser.feature`](../../../tests/TpdTemplate.Application.Tests/Features/Users/GetCurrentUser.feature) (`UGT_`) |
| 10 | **Sign in** · back on the sign-in page · "Google sign-in could not be loaded" · asked to sign in again | [`sign-in-specs.md`](Auth/sign-in-specs.md) — `SIGNIN:` | BR1 Google only · BR2 back to the wanted page · BR3 never to another site · BR4 one tab, until the token expires · BR5 no development form in production · BR7 the page · VR1 Google blocked · VR2 not connected | none: page `/sign-in` of the web client | none: tests of the web client (`SIN_`) |
| 11 | **The identity of the shop** · name, welcome text, picture, colours, the words "Menu" and "My bag", the languages offered, the currencies of the bag, the font of the headings, what Home and First visit say, address and opening hours, topics of the articles · taking the site over | [`shop-identity-specs.md`](Shop/shop-identity-specs.md) — `SHOP:` | BR2 set in one place · BR3 wood and green on every page · BR4 easy to read · BR6 pictures others may use · BR7 currencies, VND in the sample · BR8 headings with every accent | none: web client | none: tests of the web client (`SHP_`) |
| 12 | **Find the way around the site** · Home, sidebar, menu on a phone · "My orders is not in the menu" · where to sign in and out, and where one's own settings are | [`app-navigation-specs.md`](Navigation/app-navigation-specs.md) — `NAV:` | BR1 starts on Home, open to everybody · BR3 a visitor sees Home, "Menu", "My bag", Articles; an administrator also the group "Admin" · BR5 name, administrator, My settings, sign out · BR8 full or narrow from 1024 pixels · BR11 behind a button below that · BR17 Home after signing out · BR18 another page starts at its top, and back returns to the place | none: web client, start page `/` | none: tests of the web client (`NAV_`) |
| 13 | **Use the site in one's own language** · English or Vietnamese · a text or a refusal still in English · how dates and amounts are written | [`site-language-specs.md`](Languages/site-language-specs.md) — `LANG:` | BR2 what is translated and what is not · BR5 the first visit, after the default of the site · BR6 the browser remembers, and the account of a signed-in user · BR7 English when a translation is missing · BR9 refusals by their code · BR15 adding a language | none: web client | none: tests of the web client (`LNG_`) |
| 14 | **Choose from the menu** · cards with pictures · categories and search · "Out of stock" · "No price yet" · the bag is empty after signing out | [`product-menu-specs.md`](Products/product-menu-specs.md) — `MENU:` | BR1 open to everybody · BR3 a drawing without a picture · BR6 category and search together · BR10 cannot be ordered · BR11 the bag survives signing in · BR12 what only an administrator sees | none of its own: page `/products` of the web client, on `GET /api/v1/products` | none: tests of the web client (`MEN_`) |
| 15 | **See the first page of the shop** · Home · slogan · "Coffee of today" is missing or sold out · the message | [`home-page-specs.md`](Home/home-page-specs.md) — `HOME:` | BR1 open to everybody · BR3 the buttons to the list of products, to Articles and to First visit · BR4 the product that the shop names by its SKU, as on the menu · BR5 cannot be ordered · BR7 left out when it is not in the catalogue · BR8 the rest never waits · BR10 text on the picture · BR12 the newest articles · BR13 the suggested book | none of its own: page `/` of the web client, on `GET /api/v1/products` | none: tests of the web client (`HOM_`) |
| 16 | **Learn how a visit works** · First visit · the pond with the fish · address, opening hours, phone, map · "it says closed, but the shop is open" | [`first-visit-page-specs.md`](FirstVisit/first-visit-page-specs.md) — `VISIT:` | BR1 open to everybody, not in the menu · BR3 food for the fish · BR5 less motion · BR9 address, phone and map · BR10 open now, by the clock at the shop · BR14 without the time zone · BR11 nothing from another site before the map is opened | none: page `/first-visit` of the web client | none: tests of the web client (`VIS_`) |
| 17 | **Read articles by topic** · Articles, a post · a link to one article · a new article is not there, or the build stops on it · "the article is not in English" | [`article-read-specs.md`](Articles/article-read-specs.md) — `ART:` | BR1 open to everybody · BR3 an address of its own · BR4 newest first · BR6 topics · BR10 the language it was written in · BR11 HTML is never carried out · BR14 nothing leads there without an article · BR15 an incomplete one stops the build | none: pages `/articles` and `/articles/…` of the web client | none: tests of the web client (`ART_`) |
| 18 | **Change the site settings** · default language, default for light or dark, time zone of the shop · when a day starts · "new products have no price since the time zone was changed" · "Site settings is not in the menu" · an administrator saved it and sees no difference | [`site-settings-change-specs.md`](Settings/site-settings-change-specs.md) — `SETTINGS:` | BR1 admin only · BR2 three settings · BR3 only what was changed · BR4 recorded · BR5 says for whom and from when · BR6 "Save", sent once, a failure is always reported · BR9 the day of the shop · BR10 a new time zone counts at once · VR1 form of a language code · VR3 `CONCURRENCY_CONFLICT` · VR4 names at least one setting · VR5 time zone | `PATCH /api/v1/site-settings` · `SiteSettingsChange`; page `/site-settings` of the web client | [`SiteSettingsChange.feature`](../../../tests/TpdTemplate.Application.Tests/Features/Settings/SiteSettingsChange.feature) (`SSC_`), and tests of the web client |
| 19 | **Start with the defaults of the site** · the site opens in the wrong language, or dark · a new default does not show · "it was in English yesterday" | [`site-settings-defaults-specs.md`](Settings/site-settings-defaults-specs.md) — `DEFAULTS:` | BR1 own choice, then the default, then the device · BR2 a default never replaces a choice · BR6 from the next time the site is loaded · BR7 waits at most 1 second · BR8 a language that is not offered | `GET /api/v1/site-settings` · `GetSiteSettings` | [`GetSiteSettings.feature`](../../../tests/TpdTemplate.Application.Tests/Features/Settings/GetSiteSettings.feature) (`SDF_`), and tests of the web client |
| 20 | **Change one's own settings** · My settings · language, light or dark, time zone of one user · back to "Default of the site" or "By device" · "it says my choice is not in my account" · a city is not in the list | [`my-settings-change-specs.md`](Settings/my-settings-change-specs.md) — `MYSET:` | BR1 every signed-in user, their own only · BR2 three settings · BR3 "in this browser only" · BR4 "Save", only what was changed · BR5 the switches save too · BR6 a failure is always reported · BR7 list of time zones · VR1 language · VR3 time zone · VR4 `CONCURRENCY_CONFLICT` · VR5 names at least one setting | `PATCH /api/v1/users/me/settings` · `MySettingsChange`; page `/my-settings` of the web client | `MySettingsChange.feature` (`MSC_`), and tests of the web client |
| 21 | **Have one's own settings on every device** · the site changes its language when somebody signs in · a setting does not follow to another device · the time of an order is hours off | [`my-settings-follow-specs.md`](Settings/my-settings-follow-specs.md) — `FOLLOW:` | BR1 the account comes first · BR2 nothing gets into it by itself · BR3 waits at most 1 second · BR4 stays after signing out · BR5 from the next load on another device · BR6 time zone of orders | `GET /api/v1/users/me/settings` · `GetMySettings` | `GetMySettings.feature` (`MSF_`), and tests of the web client |

No feature has a `general.md` yet: the slices share too little to need one.

### Not covered

Behaviour that exists in the code and has no spec of its own:

- **How the API checks a sign-in, and the default access policy** (which tokens are accepted, 401 and 403) — described in
  [`authorization-design.md`](../../TpdTemplate.Architecture/BackEnd/ArchitectureDesign/authorization-design.md) and pinned by
  `tests/TpdTemplate.Api.Tests`.
- **The change history** as a feature: it is written (`STATUS:BR6`, `MAINT:BR12`), and nothing reads it.

### Known gaps

- **Every rule is `[inferred-from-code]`, except those of `STOCK:`, `USER:`, `SHOP:`, `NAV:`, `LANG:`, `HOME:`, `VISIT:`, `ART:`, `SETTINGS:`, `DEFAULTS:`, `MYSET:` and `FOLLOW:`, most of `SIGNIN:` and `MENU:`, and what `ADD:` and `MAINT:` name under *Provenance*.** The others describe the example implementation; no PO has confirmed them.
- Each spec lists its own gaps under *Rules without a scenario*.
- **Layout exception:** `product-maintenance-specs.md` groups three writes (update, delete, add a category) and three reads, because
  they share one `.feature`. The rule is one slice per write: split it when one of them grows.
- **Layout exception:** `SIGNIN:`, `SHOP:`, `NAV:`, `LANG:`, `MENU:`, `HOME:`, `VISIT:` and `ART:` have no handler and no `.feature`. They live in the web client, and its tests prove them.

## Dependency graph

Derived from the `Depends on` line of each spec.

```mermaid
graph LR
    PLACE["PLACE: place an order"]
    STATUS["STATUS: change status"]
    QUERY["QUERY: read and export"]
    ADD["ADD: add a product"]
    PRICE["PRICE: schedule a price"]
    MAINT["MAINT: maintain and browse"]
    CUST["CUST: register"]
    STOCK["STOCK: adjust the stock"]
    USER["USER: who is signed in"]
    SIGNIN["SIGNIN: sign in"]
    SHOP["SHOP: identity of the shop"]
    NAV["NAV: find the way around"]
    LANG["LANG: use one's own language"]
    MENU["MENU: choose from the menu"]
    HOME["HOME: see the first page"]
    VISIT["VISIT: learn how a visit works"]
    ART["ART: read articles"]
    SETTINGS["SETTINGS: change the site settings"]
    DEFAULTS["DEFAULTS: start with the defaults"]
    MYSET["MYSET: change one's own settings"]
    FOLLOW["FOLLOW: own settings on every device"]
    FX[("Exchange rates and currencies")]
    IDENTITY[("Identity in the access token")]

    PLACE --> PRICE
    PLACE --> ADD
    PLACE --> CUST
    PLACE -.-> FX
    STATUS ==> PLACE
    QUERY --> PLACE
    QUERY --> CUST
    ADD ==> MAINT
    PRICE --> ADD
    MAINT --> PRICE
    MAINT --> PLACE
    CUST -.-> IDENTITY
    STOCK ==> PLACE
    STOCK ==> STATUS
    STOCK --> ADD
    STOCK --> MAINT
    STOCK --> USER
    USER -.-> IDENTITY
    SIGNIN --> SHOP
    SIGNIN -.-> IDENTITY
    NAV ==> SIGNIN
    NAV --> SHOP
    NAV --> USER
    NAV --> LANG
    SIGNIN --> LANG
    LANG ==> SHOP
    MENU --> MAINT
    MENU --> STOCK
    MENU --> SHOP
    MENU --> NAV
    MENU --> LANG
    HOME ==> MENU
    HOME --> MAINT
    HOME --> SHOP
    HOME ==> NAV
    HOME --> LANG
    HOME ==> VISIT
    VISIT --> SHOP
    VISIT --> NAV
    VISIT --> LANG
    HOME ==> ART
    NAV ==> ART
    ART --> SHOP
    ART --> LANG
    ART --> MENU
    SETTINGS ==> DEFAULTS
    SETTINGS --> SHOP
    SETTINGS --> LANG
    SETTINGS --> USER
    SETTINGS --> MYSET
    PLACE --> SETTINGS
    QUERY --> SETTINGS
    ADD --> SETTINGS
    PRICE --> SETTINGS
    MAINT --> SETTINGS
    VISIT --> SETTINGS
    NAV ==> SETTINGS
    DEFAULTS ==> LANG
    DEFAULTS --> SHOP
    MYSET ==> FOLLOW
    MYSET --> DEFAULTS
    MYSET ==> LANG
    MYSET --> SHOP
    NAV ==> MYSET
    FOLLOW ==> DEFAULTS
    FOLLOW ==> LANG
    FOLLOW --> SIGNIN
    FOLLOW --> QUERY
```

| Edge | Meaning |
|---|---|
| `A --> B` | A's rules are defined in terms of B's: change B, re-read A |
| `A -.-> C` | A reads the shared object C |
| `A ==> D` | A and D must stay consistent: a change in one is a change in both |

## Stable ids

Stored in the database: extend, never renumber. The API sends and accepts the names.

| Enum | Values | Declared in |
|---|---|---|
| `OrderStatus` | `Pending` = 1 · `Confirmed` = 2 · `Cancelled` = 3 | `src/TpdTemplate.Domain/Enums/OrderStatus.cs` |
| `Appearance` | `ByDevice` = 1 · `Light` = 2 · `Dark` = 3 | `src/TpdTemplate.Domain/Enums/Appearance.cs` |
| `UserAppearance` | `BySite` = 1 · `ByDevice` = 2 · `Light` = 3 · `Dark` = 4 | `src/TpdTemplate.Domain/Enums/UserAppearance.cs` |

Error codes are stable too: clients and support match on them, and the site translates refusals by them (`LANG:BR9`). They are all listed in the
[playbook](../Support/ticket-analysis-playbook.md#5-decode-the-refusal--the-fastest-root-cause).
