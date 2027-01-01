# Specs: challenge result

Owner: `manage-specs-agent`. What was tried against the requirement, and what it brought up.

**Verdict:** ready. No question blocks a rule; the proposals P1 to P4 were approved with the text on 2027-01-01

## Findings

| # | Statement challenged | The case that breaks it | Became |
|---|---|---|---|
| 1 | A day starts at 0:00 | Where the clocks change at midnight, a day has no 0:00: Beirut, 29 March 2026. Tried in .NET 10: turning that time into UTC throws an error, so the export would fail | a day starts with its first moment: `SETTINGS:BR9`, `OEX_ADM_ORD_BR_001`, `PPS_ADM_PRC_HP_002` |
| 2 | The time zone is checked as that of a user: by its form only | The API has to work out the day with it. With a name that it does not know, no product would have a price | it has to know the name: `SETTINGS:VR5`. The time zone of a user stays as it is, because only the browser uses it |
| 3 | The API knows it, so it is good | On Windows .NET also knows `SE Asia Standard Time` and `UTC+12` (tried). No browser does, and First visit would fail on it | IANA names only: `SETTINGS:VR5`, `SSC_ADM_SET_FV_004` |
| 4 | The list of the browser and that of the API are the same | .NET 10 on this computer does not know `Europe/Kyiv`, only the earlier name (tried) | such a name is refused and nothing changes; an edge case of `SETTINGS:` |
| 5 | The browser shows what was set | Another browser may not know the name: working out the time then throws an error, and the page is gone | the hours without a time zone: `VISIT:BR14`; the name alone: `SETTINGS:BR5` |
| 6 | The time zone comes with the defaults of the site | Whoever has chosen a language and a brightness never asks for the defaults (`DEFAULTS:BR7`) | First visit asks for it itself: `VISIT:BR14` |
| 7 | The same | A browser remembers the last defaults, without a time zone. If they count as broken, the site starts in the wrong language | they still count: an edge case of `DEFAULTS:` |
| 8 | The setting counts "from the next time somebody loads the site", as the page says | Prices and the export change at once | the page says that of the two defaults only: `SETTINGS:BR5`, `BR10` |
| 9 | A change further west can take away the price of a new product (decided) | A change further east does the opposite: a price planned for tomorrow starts at once | the warning speaks of both: `SETTINGS:BR10`, proposal P2 |
| 10 | A price that has started stays (*Always true* 5) | After a change further west it waits again | follows from decision 14; named as the one exception, in the edge cases of `SETTINGS:` |
| 11 | The export counts days of the shop | The column Placed is in UTC: the export of 29 March would begin with rows of 28 March, 17:00 | the time at the shop: `QUERY:BR8`, proposal P1 |
| 12 | The order has the price and the year of its day | The price and the year are worked out one after the other, and midnight is in between | both go by one moment: edge case of `PLACE:` |
| 13 | The last day that can be exported is 9999-12-31 | In a time zone west of Greenwich its end is beyond the last date there is | `OEX_ADM_ORD_EC_001`, now with New York too |
| 14 | The time zone of the shop is in `shop.ts` | Two places could say different things | it leaves `shop.ts`: `SHOP:BR1`, `BR2` |
| 15 | The list has Ho Chi Minh | Chromium lists it as `Asia/Saigon`, so the page could take the saved one for a change | `SSC_ADM_SET_BR_012` |

## Proposals to approve with the text

Nobody asked for these, or they go further than what was agreed.

| # | Proposal | Why | Rule |
|---|---|---|---|
| P1 | The column Placed of the export has the time at the shop, not UTC | finding 11 | `QUERY:BR8` |
| P2 | The warning covers both directions, and is always next to the setting, not only after a choice | finding 9 | `SETTINGS:BR10` |
| P3 | "Visit us" says "Asia / Ho Chi Minh (GMT+7)" in Vietnamese too. "Giờ Việt Nam" goes away | follows from decision 11: browsers have no translated names of cities | `VISIT:BR10` |
| P4 | A time zone that the API does not know is refused, with a message in English | findings 2 to 4; rare, and nothing is changed by it | `SETTINGS:VR5` |

## Questions

None is open.

## For the development

- `IDateTimeProvider` is a singleton and its `Today` is the UTC day. The day of the shop needs the site settings, which are in the database. A cached time zone must not outlive a change, also with several instances of the API (`SETTINGS:BR10`).
- `Order.AssignNumber` takes the year from `PlacedDate`, and `OrderPlace` reads the clock twice.
- `DatabaseInitializer` seeds the first prices with `Today`.
- The row of the site settings exists already: the migration gives it `Asia/Ho_Chi_Minh`. The stored dates of prices stay as they are.
- `TimeZoneInfo.ConvertTimeToUtc` throws for a time that the clocks skip. `HasIanaId` tells an IANA name from one of Windows.
- `loadDefaults` keeps the whole answer in the browser, and checks it with the schema of `SiteSettings` (finding 7).
- Two architecture documents say that a day or a date is in UTC: `historical-data-design.md` §4 and `import-export-design.md`, rule 5. They belong to a person, who agreed on 2027-01-01 that they are corrected with this feature.
