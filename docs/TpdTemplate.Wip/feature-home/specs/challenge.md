# Specs: challenge result

Owner: `manage-specs-agent`. What was tried against the requirement, and what it brought up.

**Verdict:** ready, no question blocks a rule. Findings marked **to see** are choices the requester confirms by approving.

## Findings

| # | Statement challenged | The case that breaks it | Became |
|---|---|---|---|
| 1 | The shop names the coffee of today | The product is deleted later, or the SKU has a typing error: Home would show an error to every visitor | the block is left out: `HOME:BR7`. **To see** |
| 2 | The shop names it by its SKU | The catalogue finds a part of a SKU too: "CF-SALT" also finds "A-CF-SALT" | only the product with exactly this SKU: scenarios `HOM_ANY_PAG_BR_004` and `BR_005` |
| 3 | The coffee of today has a price | Sold out, or no price today | it stays and says so, like on the menu: `HOME:BR5` |
| 4 | Home shows a product | The server cannot be reached: the first page of the shop would be an error | only that block fails: `HOME:BR8` |
| 5 | The button says "View menu" | Another shop calls its list "Our books", and no other text may use the word "menu" (`SHOP:BR2`) | the button uses the shop's word: `HOME:BR4` |
| 6 | "Coffee of today" | The site also suits a shop that sells no coffee | the title belongs to the identity of the shop: `SHOP:BR1` |
| 7 | Light text on the picture | A new owner has a bright picture | a contrast of 4.5 to 1 with any picture: `HOME:BR10`. **To see** |
| 8 | A quote by an African proverb | It is not one: the story was found no earlier than 1985, in The Economist | the sample has two lines of "Nhàn" by Nguyễn Bỉnh Khiêm; a message always names its author and its work: `HOME:BR9` |
| 9 | The message in English | The poem is Vietnamese, and a visitor who reads English would not understand it | an English translation, made for this site: `SHOP:`, *Inputs*. **To see** |
| 10 | The slogan in English | The design has it in Vietnamese only | "The shop without a name, without sorrow, / The shop with you, with love". **To see** |
| 11 | Side by side on a wide screen | The design changes it three times between 680 and 960 pixels, because its sidebar starts at 768; ours starts at 1024 | one limit, 680 pixels: `HOME:BR2`. **To see** |
| 12 | The headings have a font of the device | `SHOP:BR8` | the font of the shop, as on every page |
| 13 | The buttons "Read articles" and "First visit" | They would lead nowhere | not on Home until those pages exist |
| 14 | Not drawn in the design | dark mode of the opening, sold out, no price, loading, failure | `HOME:BR5`, `BR8`, `BR10` |

## Questions

None is open.

| # | Question | Options and recommendation | Blocks | Answer (who, date) |
|---|---|---|---|---|
| Q1 | Who chooses the coffee of today, and what is shown when it is sold out? | a) the shop names one product, and it stays with "Out of stock" (recommended); b) another one each day | `HOME:BR4`, `BR5` | a) (requester, 2026-12-31) |
| Q2 | One message, or a list by date? | a) one, with its right source (recommended); b) a list for each day or week | `HOME:BR9` | a) (requester, 2026-12-31) |

An answer becomes a rule in the main spec. This table keeps who decided and why.
