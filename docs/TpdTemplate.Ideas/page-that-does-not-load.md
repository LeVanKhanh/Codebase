# Idea: When a page does not load

- **Status:** open
- **Date:** 2027-01-01

## Idea

From the review of [the user settings](../TpdTemplate.Wip/feature-user-settings/development/plan.md#findings-of-the-review), finding 12. The requester wants it written down for later.

The pages of the site are loaded one by one, when somebody opens them. When the connection fails at that moment, the site stays on the page before and says nothing.

- After signing in, the visitor is still on the sign-in page, although they are signed in, and does not learn why.
- Signing in again leads on, but empties the bag, because one sign-in takes the place of another (`MENU:BR11` keeps the bag only for a visitor who signs in).

## What exists today

`src/TpdTemplate.Client/src/app/expiredSignIn.ts` writes the failure to the console of the browser. No rule says what the user sees.

## Open questions

1. What does the site say when a page does not load, and does it offer to try again? The same everywhere, or only after signing in?
2. Does the bag stay when the same person signs in once more?
