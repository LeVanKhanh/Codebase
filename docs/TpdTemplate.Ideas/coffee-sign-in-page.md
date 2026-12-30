# Idea: A coffee-themed sign-in page

- **Status:** split into features
- **Date:** 2026-12-26

## Idea

> I want to redesign the sign-in page like the picture, with the photo replaced by the coffee picture I gave; the main colour is wood, the second is a green like that of
> an orchard, a forest or a coffee garden.

Two pictures came with it; neither is stored here:

- **Layout reference:** one large rounded card on a soft gradient. Left, about 45 %: a name badge on top, a centred title and subtitle, pill-shaped fields, one
  wide button, two provider buttons, small links at the bottom. Right: a tall rounded photo with small floating cards and a round close button.
- **Photo:** a white cup of coffee on roasted beans, a jute sack and a metal scoop, in front of dark wood.

## Decided

2026-12-26, in the requester's words. The second message corrects the first:

> I am designing a coffee shop, so the main colour will also be the main colour of the whole site later. Do the sign-in page as you suggest.

> I am making this repo a coffee-shop site itself, not creating a new repo. Although it is a template, I will build a nearly complete website for a coffee shop, so that
> people can take it, change the details and make it theirs; extended, it should suit a business that sells in a similar way to a coffee shop.

- **This repository is the coffee-shop website** (option A1): a nearly finished site that somebody takes, fills with their own details and owns. It also has to suit
  a business that sells in a similar way.
- Wood and green are the colours of the whole app (B1). On a phone the photo is a banner (C1).
- The sign-in page follows the suggestions below: sign-in only, and the colour table.
- So what identifies the shop (name, texts, photo, colours) must be easy to find and replace.

## For whom, and why

Everybody who signs in: it is the first page they see. What it should achieve beyond looking better: not said yet.

## What exists today

- `SignInPage.vue` is a small card in the middle of the page, under the normal header of the app.
- It offers the Google button when a client id is configured. The form (e-mail, name, administrator) exists **in development only**.
- The product has no password, no sign-up and no Apple sign-in.
- No colour is configured, so the app uses the Nuxt UI defaults, where the primary colour is green.

## Live rules it touches

All 101 BR and VR lines on `main` were read. As a change of looks only, it changes none and conflicts with none.

| Rule | Effect | Why |
|---|---|---|
| `CUST:BR1` | keep | the identity still comes from the token, whatever the page looks like |
| `CUST:BR3` | keep | it would matter if Apple were added: one person using two providers is two customers |

The sign-in page itself has no spec: the Spec Map lists authentication under *Not covered*.

## What to take from the reference (suggestions)

| In the reference | Suggestion | Why |
|---|---|---|
| card in two halves, tall photo, pill shapes, gradient | take | this is the look that was asked for |
| "Create an account", full name, password | leave out; the title stays "Sign in" | the product has no accounts of its own. Adding them is a separate, much larger feature |
| Apple button | leave out | not supported today; also a feature of its own |
| Google button | take, but in Google's own look | Google draws this button itself, so it cannot be wood-coloured |
| floating meeting cards, faces, calendar | leave out | they advertise a calendar product and would hide the coffee |
| close button | leave out | an anonymous visitor has no page to go back to |
| Terms & Conditions link | leave out until such a page exists | |

**In production the left half holds only a title and the Google button.** It needs a short welcome text, or it will look empty. The reference looks full because of
form fields that exist here in development only.

## Colours (suggestion)

| Role | Light mode | Dark mode |
|---|---|---|
| Primary, wood: main button, focus | `#7A4A2B`, white text (contrast 7.4) | `#D2A679`, dark text (8.1) |
| Secondary, coffee-garden green: links, small accents | `#3F6B3A` on the background (5.4) | `#8FBF85` on the background (8.6) |
| Background | cream `#F6EEE3`, with a soft gradient towards pale green | dark roast `#1F140D` |

All are above 4.5, the usual minimum for text. Green stays an accent: used as much as the wood, the two compete.

## Options

**A. Where the theme lives**

1. *In this repository.* It is the coffee shop. **Chosen.**
2. *In a product started from it.* Rejected: no second repository.
3. *Split between the two.* Rejected for the same reason.

**B. How far the colours reach**

1. *The whole app.* Wood and green become the primary and secondary colour everywhere. One setting, one look. **Recommended.**
2. *The sign-in page only.* After signing in, the user lands in a green app that does not match.

**C. On a phone**

1. *The photo becomes a low banner above the form.* **Recommended:** the coffee stays visible and the button is reachable without scrolling.
2. *No photo.* Fastest to load, but the theme is lost.

## Open questions

1. Does the header of the app stay above the sign-in page? Suggestion: no, as in the reference; the light/dark switch moves to a corner of the page.
2. The name of the sample shop. Suggestion: plain "Coffee Shop", which nobody mistakes for a real brand.
3. The welcome text. Suggestion: "Sign in to see the menu and place your order."
4. A photo, tall, at least about 1000 × 1300. **Its licence must let others reuse it**, because everybody who takes this repository gets the photo too: an own photo, or
   one in the public domain (CC0). The one that came with the idea looks like an image-search result with no known licence, is only 800 × 500 and wide: cropped to
   fit, either the cup or the sack is lost. The page can be built with a stand-in until there is one.

## Features

| # | Feature | Outcome, in one sentence | Slices, new or changed | Depends on | Started as |
|---|---|---|---|---|---|
| 1 | Coffee-shop sign-in page | A visitor signs in on a page that looks like a coffee shop | sign in: **new spec**, today's behaviour has none | | `feature-coffee-sign-in-page` |

- The colours of the whole app and the one place for the shop's details come with feature 1, the first that needs them. Later pages use them.
- With it, `product.md` says that the product is a coffee-shop site to take over.
- Left out: accounts with a password, sign-up and Apple sign-in. Each would be a feature of its own.
- The rest of the coffee-shop site (home page, menu, sample products) is a separate idea. It meets a live rule early: today nobody sees the products without signing in
  (`MAINT:BR1`).
