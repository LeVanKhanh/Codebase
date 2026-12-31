# Specs: action plan

Owner: `manage-specs-agent`. Lists what changes in the [specs](../../../TpdTemplate.Specs/Features/README.md). The rules are written there, on this branch, not here.

## Live rules touched

**Rules read:** 224, all of `main` at `db9ba88`, 2026-12-31

| Rule | Effect | Why |
|---|---|---|
| `ART:BR1` to `BR16` | new | the articles, their page and their topics |
| `HOME:BR12`, `BR13` | new | the new articles and the suggested book |
| `HOME:BR2`, `BR3`, `BR8` | change | five blocks, a third button, and none of the others waits for the product of today |
| `NAV:BR3`, `BR7` | change | one more item, which also stands out on the page of an article |
| `SHOP:BR1`, `BR2`, `BR6` | change | topics, articles and book belong to the shop; the sample articles may be used again |
| `LANG:BR2` | change | articles stay as they were written, like the names of products |
| `NAV:BR18` | keep | another page starts at its top, and Back finds the place again. Choosing a topic is not another page |
| `NAV:BR6`, `BR8` to `BR16` | keep | nothing new at the top of the page; the new item obeys the rules for items |
| `HOME:BR7`, `VISIT:BR1` | keep | the message still gets the whole width; First visit has no item |
| `SHOP:BR3`, `BR4`, `BR8`, `BR9` | keep | colours, contrast, font, nothing from another site |
| `LANG:BR12` | keep | the page has the language of the site; the article in it tells its own |

No conflict. Nothing under *Always true* in `product.md` is broken.

## Spec files

| # | File under `TpdTemplate.Specs` | New or change | What and why | Rules added or superseded | State |
|---|---|---|---|---|---|
| 1 | `Features/Articles/article-read-specs.md` | new | the list and the page of an article, two reads that share their rules | `ART:BR1`–`BR16` | approved |
| 2 | `Features/Home/home-page-specs.md` | change | two blocks and a button | `HOME:BR2`, `BR3`, `BR8`, `BR12`, `BR13`; seven scenarios new, four changed | approved |
| 3 | `Features/Navigation/app-navigation-specs.md` | change | the item | `NAV:BR3`, `BR7`; three scenarios changed | approved |
| 4 | `Features/Shop/shop-identity-specs.md` | change | what the shop sets | `SHOP:BR1`, `BR2`, `BR6`; a scenario new, one changed | approved |
| 5 | `Features/Languages/site-language-specs.md` | change | what is not translated | `LANG:BR2` | approved |
| 6 | `Features/README.md` | change | row 17, graph, gaps | | approved |
| 7 | `product.md`, `Support/glossary.md` | change | who reads, who writes; the word "article" | | approved |

**Collision:** none, no other feature is in progress.

State: `to do`, `drafted` or `approved`.

## Steps

- [x] Read the product page and all live rules
- [x] Challenge the request: [challenge.md](challenge.md)
- [x] The requester confirmed this list of files, with the approval, 2026-12-31
- [x] Write or change each file above
- [x] Update the Spec Map
- [x] Challenge the drafts again, as the developer and as the tester
- [x] Approval, recorded in [README.md](../README.md)

## For the development and the tests

- The design is an interactive page of the requester, not stored here. The four texts are to be taken over from it word for word.
- The guide of the shop (`src/shared/shop/README.md`) needs how to write an article, the topics and the book, and the four articles in its table of sources.
- The text of an article must not reach the page through `v-html`.
- Tests that count the buttons of Home or the items of the menu change with `HOME:BR3` and `NAV:BR3`.
