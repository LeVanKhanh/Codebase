# Idea: Texts and articles that are changed on the site

- **Status:** open; the direction is agreed, no feature has started
- **Date:** 2027-01-01

## Idea

> I am thinking about how to organise multi-language on the server, so that translating and changing a language needs no new deployment of the code, and users have an interface to do it.
>
> The database could have a table TextLanguage: Key, Language, Display. For example `home.message`, `en`, "Message of the morning".
>
> The messages are kept in a Pinia store and loaded on demand. Each page or component gathers the keys it needs and calls the API; keys that are already loaded are not asked for again.
>
> Later the articles are organised in a similar way, for example a table Article: Key, Language, Topic, Short, Content, with one row for `Art_001` in English and one in Vietnamese.

Everything outside *Decided* is a suggestion or a finding of the agent.

## For whom, and why

- **Administrator:** corrects a text or a translation, and writes and translates articles, without touching the source or building the site again.
- **Visitor:** reads an article in their own language when there is a translation.

## Decided

2027-01-01. The agent proposed the points below, with changes to the first version above, and the requester answered: "Write the idea file".

**Texts of the site**

1. **The files `en.ts` and `vi.ts` stay the originals; the database holds only what an administrator changed.** The site takes the changed text, then the one in the source, then the English one.
   A new feature brings its texts with it, the site has its texts when the API fails, the build still finds a wrong key, and "Back to the original" only deletes a row.
2. **All changed texts of a language are loaded in one call**, not by the keys of each component. They are read before the first page, as the site settings are.
3. **They are kept the way other server data is**, not in a Pinia store: see the rules in the [quick guide of the client](../TpdTemplate.Architecture/FrontEnd/quick-guide.md).
4. **One row per key and language.** The code of Vietnamese is `vi`, as everywhere in the site; `vn` is the code of the country.
5. **A changed text keeps its placeholders**, such as `{name}` or `{minutes}`. This is checked when it is saved.
6. **The texts of the shop belong to it too:** the slogan, the message of the morning, the address and others in `shop.ts`. An owner wants to change these first.
7. **Which languages the site offers stays in the source for now.** Changing an English or Vietnamese text needs no deployment; a third language still does.

**Articles**

8. **Two tables:** what is the same in every language is kept once, and each translation has a row of its own.
9. **The address stays readable**, such as `ca-phe-sua-da`, and is the same in every language, so that links people have go on working.
10. **An article without a translation is shown in its original language**, not hidden.

**Order:** finish `feature-site-settings`, then the texts, then the articles.

## What exists today

| | There is | What is in the way |
|---|---|---|
| Texts of the site | about 120 keys in `shared/language/texts/`, 2 to 3 KB per language when compressed | a change needs a new build |
| Texts of the shop | `shared/shop/shop.ts`, each with a value per language (`SHOP:BR2`) | they have no keys, and the corners and steps are lists |
| Start of a visit | `app/startVisit.ts` waits at most 1 second for the site settings, and falls back to the last ones (`DEFAULTS:BR7`) | whoever has chosen language and brightness does not wait at all today |
| Articles | one Markdown file each, in one language (`ART:BR2`, `ART:BR10`) | the build reads and checks them (`ART:BR15`), so a new one needs a build |
| Pictures of articles | files next to the articles | the API has no place to upload a file to |
| Change history | records what is modified, not what is added | the first change of a text adds a row, so it would be missing |

## How it could work

**Why one call per language, and not keys on demand.** Everything that was changed is smaller than one picture. Texts are also used outside components: the title of the tab, messages of forms and
refusals of the API. A key that somebody forgets to ask for would be an empty place on the page, and each component that waits for its texts could make the page flicker.

| Table | Columns |
|---|---|
| `SiteText` | Key, Language, Value; Key and Language together are unique |
| `Article` | Id, Address (unique), TopicId, Date, Original language, Picture or the title and author on a book cover, Published |
| `ArticleTranslation` | ArticleId, Language, Title, Opening, Text in Markdown, Description of the picture; ArticleId and Language together are unique |

- "Topic" and "Short" of the first version are *Title* and *Opening* here: in the site, a topic is already "Coffee" or "Books".
- The list of articles loads titles and openings only; the text comes when somebody opens the article.
- Everybody can read the texts and the published articles. Only an administrator changes them or sees what is not published.
- A changed text is shown as text, never carried out as HTML. The same holds for articles (`ART:BR11`).

## Rules that would change

| Rule | Today | Then |
|---|---|---|
| `ART:BR2`, `ART:BR10` | an article has one language | an article can have translations |
| `ART:BR15` | a mistake in an article stops the build | the API refuses it when it is saved |
| `SHOP:BR2` | each text of the shop is set in one place, in the source | the source has the original, an administrator can change it |
| `LANG:BR7` | a text without a translation is shown in English | the same, with the changed texts in front |

## Open questions

1. Which texts of the shop come first? Suggestion: the single ones, such as slogan, message and address. The corners and the steps are lists with pictures and can follow.
2. Somebody who has already chosen a language does not wait for the site settings today. Do they wait for the changed texts, or see the last ones that their browser got and the new ones at the next visit?
3. The original of a text changes in the source after an administrator changed it. Does the page tell them?
4. Who translates: only an administrator, or a role of its own?
5. Where are the pictures of articles kept, and how large may they be?
6. Does an article need a draft and a preview, or is "Published" enough?
7. The suggested book on Home names an article in `shop.ts`, and the build checks it (`HOME:BR13`). Where is it chosen once the articles are in the database?

## Features

In the order to build them.

| # | Feature | Outcome, in one sentence | Slices, new or changed | Depends on | Started as |
|---|---|---|---|---|---|
| 1 | Site texts | An administrator changes a text of the site or of the shop in each language, without a new build | read the changed texts, change a text, go back to the original: **new specs**; `LANG:BR7`, `SHOP:BR2`, and the group "Admin" of the menu: changed | `feature-site-settings` | |
| 2 | Articles on the server | An administrator writes, translates and publishes an article on the site | write, translate and publish an article: **new specs**; reading articles, Home with its two blocks, and the group "Admin" of the menu: changed | | |

- Feature 2 is part F3 of [coffee-shop-site.md](coffee-shop-site.md), made wider by the translations. It brings the four sample articles into the database.
- Feature 2 is large. It can be split: first reading from the server with the sample articles, then the page to write and translate, then uploading pictures.
