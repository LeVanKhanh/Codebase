# The identity of the shop

Everything that says whose shop this is. Change it here, and it changes everywhere on the site.

| To change | Edit | Good to know |
|---|---|---|
| the name | `name` in `shop.ts` | shown on the sign-in page, at the top of every other page and in the browser tab |
| the welcome text | `welcomeText` in `shop.ts`, once for each language | one short sentence. The sample says "the menu": read it again when you change the next row |
| the words "Menu" and "My bag" | `productsName` and `bagName` in `shop.ts`, once for each language | what you call the list of products and the bag, such as "Our books" and "My basket" |
| the languages | `languages` in `shop.ts` | the first is the main one. With only one, there is nothing to choose on the page. See *Another language* |
| the picture | replace `picture.webp`. For another file name or type, such as `picture.jpg`, change `picture` in `shop.ts` too | tall, at least about 1000 × 1300 pixels. On a phone only the middle is visible |
| the colours | the values at the top of `colors.css` | the primary and the secondary colour and the background of the pages have one value for light and one for dark mode |
| the colours of the menu | `--shop-menu-background` and `--shop-icon-…` in `colors.css` | one value for both modes. Keep the background dark: the texts on it are light, and the current page has the primary colour of dark mode |
| the greys of texts and lines | `neutral` in `vite.config.ts` | `stone` is warm and fits cream and brown. For a cool background, such as blue, take `slate` |

After changing a colour, check that text is still easy to read, in both modes: a contrast of at least 4.5 to 1, and 3 to 1 for the icons of the menu, with a tool such as
<https://webaim.org/resources/contrastchecker/>. Google draws its own sign-in button, so it keeps Google's colours.

## Another language

The site is in English (`en`) and Vietnamese (`vi`). A language has its short code: `fr`, not `fr-CA`. To add one, for example French:

1. Copy `../language/texts/vi.ts` to `fr.ts` and translate it. What is in curly brackets, such as `{name}`, stays. A text that you leave out is shown in English.
2. Add a line for `fr` in `../language/texts/index.ts`.
3. Add `'fr'` to `languages` in `shop.ts`, and `fr: '…'` to the texts above it.

No page has to be changed. Names of products and categories are shown as you entered them, and the e-mails of the shop are in English.

## Where the picture comes from

| File | Source | Licence |
|---|---|---|
| `picture.webp` | designed by the owner of this repository, December 2026 | free to use, change and share, with this site or a site made from it |

Update this table when you replace the picture. Use only a picture that you may use; if others get your copy of this repository, they must be allowed to use it too.
