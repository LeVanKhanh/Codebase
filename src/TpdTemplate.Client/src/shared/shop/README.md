# The identity of the shop

Everything that says whose shop this is. Change it here, and it changes everywhere on the site.

| To change | Edit | Good to know |
|---|---|---|
| the name | `name` in `shop.ts` | shown on the sign-in page, at the top of every other page and in the browser tab |
| the welcome text | `welcomeText` in `shop.ts`, once for each language | one short sentence |
| the words "Menu" and "My bag" | `productsName` and `bagName` in `shop.ts`, once for each language | what you call the list of products and the bag, such as "Our books" and "My basket". On Home the first becomes "View our books": a first word with one capital gets a small letter, also when it is a name |
| the languages | `languages` in `shop.ts` | the first is the main one. With only one, there is nothing to choose on the page. See *Another language* |
| the currencies | `currencies` in `shop.ts` | in what a customer can order. The first is the main one. With only one, there is nothing to choose in the bag. See *Another currency* |
| the picture of the sign-in page and of Home | replace `picture.webp`. For another file name or type, such as `picture.jpg`, change `picture` in `shop.ts` too | tall, at least about 1000 × 1300 pixels. On a phone the sign-in page shows only the middle. Home shows a wide part, a little below the middle, with the slogan on its left side |
| the slogan on Home, and the line above it | `slogan` and `sloganIntro` in `shop.ts`, once for each language | the slogan has two lines. A long one breaks on a phone |
| the coffee of today on Home | `productOfToday` in `shop.ts` | see *The product of today* |
| the message on Home | `message` in `shop.ts`: text, author and work, once for each language | `\n` starts a new line. Name the right author and work, and use only a text that you may use |
| the pond on First visit | replace `first-visit/pond.webp`, or change `pondPicture` in `shop.ts` | wide, about 2000 × 800 pixels, without fish: they are drawn on top. A phone shows only a part a little left of the middle |
| the corners on First visit | `corners` in `shop.ts`: picture, what is on it, name and a sentence, the texts once for each language | pictures 3 wide to 2 high, about 1080 × 720 pixels. Three corners fill a row on a wide screen |
| the steps on First visit | `steps` in `shop.ts`: title and text, once for each language | as many as you need; the page numbers them |
| the articles | the files in `articles/`, one for each article | see *An article*. Without any file nothing on the site leads to articles |
| the topics of the articles | `articleTopics` in `shop.ts`: a name once for each language | in the order of the buttons. The `id` is what an article names, and is in the address of the page: lower-case letters without accents, digits and hyphens. A topic without an article has no button |
| the suggested book on Home | `suggestedBook` in `shop.ts`: title and author once for each language, and the article about it | `article` is the name of its file without `.md`. If you suggest none, delete `suggestedBook` |
| the address, the phone number and the map | `address`, `phone` and `map` in `shop.ts` | with `+` and the country in the phone number, people can call from abroad. Write only the digits to dial, so no "(0)" and no extension: `+49 30 123456`. `map` is the link that Google Maps gives under "Share". The sample has an invented address and number: **change them before you open** |
| the opening hours | `openingHours` in `shop.ts` | see *The opening hours* |
| the time zone | not here: "Site settings", on the site | see *The opening hours* |
| the colours | the values at the top of `colors.css` | the primary and the secondary colour and the background of the pages have one value for light and one for dark mode |
| the colours of the menu | `--shop-menu-background` and `--shop-icon-…` in `colors.css` | one value for both modes. Keep the background dark: the texts on it are light, and the current page has the primary colour of dark mode |
| the pictures of the products | put the file into `products/`, and give the product its name, such as `latte.webp` | see *A picture for a product* |
| the background of the cards | `--shop-card` in `colors.css` | one value for each mode |
| the font of the headings | `font.css`, and the files in `heading-font/` | take a font that has every letter of your languages, for Vietnamese a "vietnamese" file too. Keep the files here: a font from another site tells its owner who visits yours |
| the greys of texts and lines | `neutral` in `vite.config.ts` | `stone` is warm and fits cream and brown. For a cool background, such as blue, take `slate` |

After changing a colour, check that text is still easy to read, in both modes: a contrast of at least 4.5 to 1, and 3 to 1 for the icons of the menu, with a tool such as
<https://webaim.org/resources/contrastchecker/>. Google draws its own sign-in button, so it keeps Google's colours.

## A picture for a product

1. Make the picture 3 wide to 2 high, about 500 × 330 pixels or a little more, with the product in the middle. As WebP it is then about 30 kB; a page shows twelve.
2. Name it with lower-case letters without accents, digits and hyphens, ending in `.webp`, `.avif`, `.jpg`, `.jpeg` or `.png`, such as `ca-phe-muoi.webp`.
3. Put it into `products/`, and build the site again: the pictures are part of it.
4. Give the product the name of the file as its `picture`, with `POST` or `PUT /api/v1/products`. There is no page for this yet.

A product without a picture, or with a name that is not in the folder, gets a drawing in your colours. Delete the sample pictures that you do not use.

## An article

An article is a file in `articles/`, such as `iced-coffee.md`. The name of the file is its address on the site, here `/articles/iced-coffee`: use lower-case letters without accents, digits and hyphens,
and leave it as it is once people have the link. The file starts with lines about the article, between two lines `---`, and then has the text:

```markdown
---
title: What is in a glass of iced coffee?
topic: coffee
date: 2026-12-31
language: en
opening: One or two sentences. They are on the card, and at the start of the article.
picture: iced-coffee.webp
pictureText: A glass of iced coffee on a wooden table
---

The first paragraph. An empty line starts the next one.

## A heading

With **bold** and *italic* words, [a link](https://example.com), and

- a list
- of things

> and a quote.
```

- Write each value on one line, as it is, without quotes around it.
- `topic` is the `id` of a topic in `shop.ts`. `date` gives the order, the newest first. It hides nothing: an article of tomorrow is there today.
- `language` is that of the article, such as `en` or `vi`. It stays in it, whatever language the site is in.
- The picture lies next to the file. Make it 2 wide to 1 high, about 1440 × 720 pixels; a card shows its middle. `pictureText` says what is on it, for somebody who cannot see it.
- For a book, write `bookTitle: …` and `bookAuthor: …` in place of `picture` and `pictureText`: the site draws the cover.
- The reading time is counted. Tables, HTML and pictures within the text are not possible: they are shown as you typed them.
- With many articles, put them into folders, such as `articles/2027/`. The address stays the name of the file, so no two may have the same.

When something is missing or wrong, `npm run build` stops and says in which article. `npm run dev` says it too, in the terminal and on the page.

## The product of today

Home recommends one product. Set `sku` to its SKU, exactly as in the catalogue, in capitals, and `title` to what you call it, such as "Tea of today". Its name, picture, description and price
come from the catalogue. Sold out, or without a price today, it stays on Home and says so.

When Home shows only the message, no product has this SKU: look for a typing error, or for a product that was deleted. If you recommend nothing, delete `productOfToday`.

## The opening hours

They are the same every day, and the shop closes later on the same day than it opens. Write the times with 24 hours and a colon, such as `'7:00'` and `'21:30'`, and midnight as closing time `'24:00'`: the page shows them the way each language does.

The time zone of the shop is not in this folder: an administrator sets it on the page "Site settings". With it the site knows what time it is at the shop, in summer too, and says "Open now" rightly to
somebody far away. It also decides when a day starts, for prices, for the export of orders and for the year in the number of an order. It starts as Asia / Ho Chi Minh: **if your shop is elsewhere, change it
before the first order**.

## Another currency

1. Set `currencies` in `shop.ts`, for example `['EUR', 'USD']`.
2. Give the products their prices in your main currency. A price has its own currency, and changing `shop.ts` does not change it.

When somebody orders in another currency than that of the price, the API asks <https://frankfurter.dev> for the rate. It knows about 30 currencies, and **VND is not one of them** (checked on
2026-12-30). So with prices in VND leave `['VND']`: an order in USD would be refused.

## Another language

The site is in English (`en`) and Vietnamese (`vi`). A language has its short code: `fr`, not `fr-CA`. To add one, for example French:

1. Copy `../language/texts/vi.ts` to `fr.ts` and translate it. What is in curly brackets, such as `{name}`, stays. A text that you leave out is shown in English.
2. Add a line for `fr` in `../language/texts/index.ts`.
3. Add `'fr'` to `languages` in `shop.ts`, and `fr: '…'` to every text in that file that has `en` and `vi`.

No page has to be changed. Articles stay in their own language. Names of products and categories are shown as you entered them, and the e-mails of the shop are in English.

## Where the pictures, the articles, the font and the message come from

| File | Source | Licence |
|---|---|---|
| `picture.webp` | designed by the owner of this repository, December 2026 | free to use, change and share, with this site or a site made from it |
| the four pictures in `first-visit/` | designed by the owner of this repository, December 2026 | the same |
| the nine pictures in `products/` | designed by the owner of this repository, December 2026 | the same |
| the four articles in `articles/` | written by the owner of this repository, December 2026. The cover of the book is drawn by the site | the same |
| the three pictures in `articles/` | the same as in `products/` | the same |
| the files in `heading-font/` | Lora, © The Lora Project Authors, from the package `@fontsource-variable/lora` 6.0.1 | SIL Open Font License 1.1, in `heading-font/OFL.txt`. It stays with the files |
| the sample message in `shop.ts` | two lines of the poem "Nhàn" by Nguyễn Bỉnh Khiêm (16th century), translated into English for this site | the poem is in the public domain; the translation is free to use, like the pictures |

Update this table when you replace one of them. Use only what you may use; if others get your copy of this repository, they must be allowed to use it too.
