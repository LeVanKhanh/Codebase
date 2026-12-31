# Specs: challenge result

Owner: `manage-specs-agent`. What was tried against the requirement, and what it brought up.

**Verdict:** ready, no question blocks a rule. Findings marked **to see** are choices the requester confirms by approving.

## Findings

| # | Statement challenged | The case that breaks it | Became |
|---|---|---|---|
| 1 | "Open now" | The design takes the clock of the visitor: from Paris at 2:00 the shop would be closed, although it is 8:00 there | the clock at the shop counts, so the shop sets its time zone: `VISIT:BR10`, `SHOP:BR1`. On approval the requester added that the page names the time zone |
| 2 | "Open now" is worked out once, when the page opens | A page that stays open in a tab says "Open now" all night | at most a minute late: `VISIT:BR10` |
| 3 | The button "Visit us" at the pond | In the design it leads to the three steps; on a phone the address is only further down | it leads to the block with the address: `VISIT:BR6`. **To see** |
| 4 | "Open the map" | In the design it shows a message only | a link to Google Maps that the shop sets, in a new tab. Nothing is loaded from Google before: `VISIT:BR9`, `BR11` |
| 5 | The phone number is a text | On a phone, people want to touch it to call | touching it calls: `VISIT:BR9`. Not in the design. **To see** |
| 6 | The hours are the same every day | A shop with a day off, a holiday, or one that closes after midnight | as in the design: one opening and one closing time for every day; the rest is in *Edge Cases*. **To see** |
| 7 | The texts are in Vietnamese only | The main language of the sample is English (`SHOP:`, *Inputs*) | an English version of each, in `SHOP:`, *Inputs*, and `VISIT:`. **To see** |
| 8 | Another shop takes the site over | It has other corners, other steps, perhaps no pond | corners, steps and the picture of the pond belong to the identity of the shop: `SHOP:BR1`, `BR2`. The fish stay: a shop without a pond changes the page itself. **To see** |
| 9 | The new pictures | Others get a copy of this repository, which is public | the four pictures are to be noted as made by the requester and free to use again, like the earlier ones (`SHOP:BR6`). **To see** |
| 10 | The new pictures weigh 3.3 MB together | A phone on a mobile network waits for them, and pays | for the development: smaller files that look the same, and the corners loaded when they come near |
| 11 | The corners change their layout at 540, 767 and 980 pixels | Three limits, two of which overlap | two limits, 540 and 980: `VISIT:BR2` |
| 12 | The pond takes every touch | On a phone it is nearly half the screen: somebody who wants to scroll must not be caught in it | scrolling with a finger on the pond works: `VIS_ANY_PAG_EC_005` |
| 13 | The design draws a sidebar, a search and a bar at the bottom | The requester: the design does not affect the sidebar | not part of it. First visit has no item in the menu: `VISIT:BR1` |
| 14 | The block "Visit us" has a green of its own | `SHOP:BR3`: the secondary colour of the shop is a green already | the page uses the colours and the font of the shop |
| 15 | The page says "pay at the counter" | The site takes orders too, without payment | no conflict: the steps describe a visit. In *Edge Cases* |

## Questions

None is open.

Not blocking, still open in the idea: does the shop need a page "About us" as well, now that First visit has the address and the hours?
