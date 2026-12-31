# Specs: challenge result

Owner: `manage-specs-agent`. What was tried against the requirement, and what it brought up.

**Verdict:** ready, no question blocks a rule. Findings marked **to see** are choices the requester confirms by approving.

## Findings

| # | Statement challenged | The case that breaks it | Became |
|---|---|---|---|
| 1 | "A link in the sidebar, following the new design" | The design has no item "Articles" there. It has one for each of the four topics, in two groups | one item "Articles" in the group "Shop", after "My bag"; the topics are on the page: `NAV:BR3`. Its icon has the blue that the design gives to books. **To see** |
| 2 | An article opens in a window over the page | It cannot be sent to anybody, and Back leaves the page | an address for each article: `ART:BR3`. Agreed |
| 3 | "New articles" shows all | With thirty articles Home never ends | the four newest of the chosen topic, and "See all": `HOME:BR12`. Agreed |
| 4 | "New" | The design has no dates, so nothing says which one is new | each article has a date, shown on its page. The four of the sample get 28 to 31 December 2026, in the order of the design. **To see** |
| 5 | "1 minute" of reading on every card | It is typed, and wrong for a longer article | worked out at 200 words a minute. The number is a suggestion, not measured; all four articles still get 1 minute: `ART:BR8`. **To see** |
| 6 | The main language of the sample is English | Somebody who reads English meets four Vietnamese articles | agreed: articles are not translated. The browser and screen readers are told the language: `ART:BR10` |
| 7 | Another shop takes the site over | It has other topics, or does not want to write | topics, articles and book belong to the shop: `SHOP:BR1`. Without an article nothing leads to the page: `ART:BR14`. **To see** |
| 8 | Whoever takes the site over may use the sample pictures (`SHOP:BR6`) | Nothing said that about texts | the four articles are free to use and change, like the pictures. **To see** |
| 9 | The picture of a real book cover | It belongs to its publisher | the cover is drawn, as in the design: `ART:BR13` |
| 10 | An article is a file that the owner writes | A forgotten title or a typing error in the topic is seen only by a visitor | the build stops and names it: `ART:BR15` |
| 11 | An article is Markdown | HTML in it would run in the browser of every visitor | shown as text: `ART:BR11` |
| 12 | The buttons of the topics on Home | A topic whose only article is older than the four newest would show nothing | the four newest **of the topic**: `HOME:BR12` |
| 13 | The item of the menu stands out on its page | An article has a page of its own | Articles stands out there too: `NAV:BR7` |
| 14 | "Article" | The glossary had it as another word for a product | the glossary keeps the two apart |
| 15 | The design has a button to save an article, a list of saved ones and a search | They start from the sidebar and the top of the page, which stay | out of scope. Agreed |
| 16 | The pictures of three articles | Are they free to use? | they are the pictures of three sample products, already on the site: compared, the files are the same. `SHOP:BR6` holds |

## Questions

None is open.
