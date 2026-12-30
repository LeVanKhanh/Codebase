# Feature: Coffee sidebar

- **Outcome for the user:** customers and visitors find every page in a sidebar that fits the shop
- **From idea:** `coffee-sidebar.md` · **Depends on:** none
- **Branch:** `feature/coffee-sidebar` · **Specs approved:** `e171453`, 2026-12-27: "Specs approved", "Approved, start" for `NAV:BR17`, "Agreed, go ahead" for Q8 to Q10, "Agreed, close the feature" for the last two texts
- **Started:** 2026-12-27 · **State:** done, 2026-12-27

## Request

> A coffee sidebar with an espresso-brown background, caramel accents and icons in several soft colours, in line with the sign-in page.
>
> * Mobile: the menu slides in from the left and closes by itself when an item is chosen.
> * Desktop: a toggle between the full menu and a narrow bar of icons, like Google.
> * Menu item: an icon with its own colour, and spacing that is easy to use, like Facebook.
> * Permissions: separate groups for customers and administrators.

> Q1 -> The name of the shop is on the main page instead of the sidebar. The top of the sidebar, instead of the name of the shop, gets the name of the customer when signed
> in; when not signed in it is Welcome! or a greeting to the customer
>
> Q3 -> The menu shows for both signed-in and anonymous people; visitors can still see public information. We will design the home page later.

> Q2 -> agreed
>
> Q4 -> Create an empty home page, I will design it later. Visitors can still see products and articles, buy things....
>
> Q5 -> The colours follow the shop's own design standard; designs from outside may differ, but both light and dark mode must still be ensured
>
> Q1, Q3 By default the site opens on Home. A visitor sees only the menu, with a sign-in button on top. Signing in also shows the profile menu of the customer, or the
> admin menu

The second message, of 2026-12-27, came with the original design, an interactive page `coffee-menu.html`. It is not stored here; what counts is written below and in
[specs/challenge.md](specs/challenge.md).

## Acceptance criteria

Confirmed by the requester on 2026-12-27, together with the specs: "Specs approved".

- [x] The site starts on Home, which everybody may open. It is empty apart from its title: it is designed later.
- [x] On a wide screen (1024 pixels or more) every page except the sign-in page has a sidebar on the left. The item of the current page stands out in caramel.
- [x] A visitor sees the group "Shop": Home, Menu, My bag. A signed-in user also sees the group "My account": My orders.
- [x] The top of the sidebar has "Welcome!" and a "Sign in" button for a visitor; for a signed-in user their initials and name, "Administrator" if they are one, and a menu
      with "Sign out".
- [x] The name of the shop is not in the sidebar. It is at the top of every page, on every screen, with the light/dark switch.
- [x] A button switches between the full sidebar and a narrow bar with icons only, where each icon still tells its name. The browser remembers the choice.
- [x] On a narrower screen the menu button is next to the name of the shop. The menu slides in from the left, and closes after a choice, a tap beside it or Escape.
- [x] Each item has an icon in its own soft colour and is at least 48 pixels high.
- [x] "My bag" shows the number of units in it, and a dot on its icon when the sidebar is narrow.
- [x] A visitor who chooses a page that needs a sign-in gets the sign-in page, and then the page they chose. Whoever signs out is on Home.
- [x] The sidebar is espresso in light and in dark mode; the pages have the background of the shop, cream or dark roast. Text has a contrast of at least 4.5 to 1, the icons
      of the menu at least 3 to 1.
- [x] The colours of the sidebar, its icons and the pages, and the words "Menu" and "My bag", are set in the same place as the name of the shop, and the guide there says how
      to replace them.
- [x] "Menu" and "My bag" replace "Products" and "Cart" as the names of the pages. Messages use neither word.
- [x] The menu works with the keyboard and does not slide for people who asked their device for less motion. The sign-in page still has no menu.

**Out of scope:** the group "Admin", which comes with its first page (feature "Manage orders"); the design of Home; visitors who see products or articles, or buy; a page
with the profile of the customer; pictures and descriptions of products; new addresses for the pages.

## Progress

| Part | Owner | State | Evidence |
|---|---|---|---|
| [Specs](specs/plan.md) | `manage-specs-agent` | done | `e171453` |
| [Development](development/plan.md) | `development-agent` | done | type check, lint and build green, 2026-12-27: `741781e` |
| [Testing](testing/plan.md) | `testing-agent`, `unit-test-agent` | done | Vitest 106 of 106, Playwright 39 of 39 and M1 by hand; back end 143 of 143, 2026-12-27 |
| Review | `code-review-agent` | done | Approve, 2026-12-27, at the fourth look; its last remark, a line in the console, is done |

State: `not started`, `in progress`, `blocked: <why>` or `done`. Evidence: a commit, a real test result, a verdict.

## You must do

- [x] Confirm the acceptance criteria and approve the specs in [specs/plan.md](specs/plan.md).
- [x] Answer Q6 and Q7 in [specs/challenge.md](specs/challenge.md).
- [x] Approve `NAV:BR17`.
- [x] Answer Q8 to Q10 in [specs/challenge.md](specs/challenge.md).
- [x] Agree to the correction of the row "a page" of the front-end quick guide.

## Decisions

| Date | Decision | By |
|---|---|---|
| 2026-12-27 | Espresso in both modes; sidebar and icon colours belong to the identity of the shop; no group "Admin" before its first page; the words "Menu" and "My bag" | requester: "Agreed to all four" |
| 2026-12-27 | The split into three features, starting with this one | requester: "Agreed, start" |
| 2026-12-27 | Q1: the name of the shop is in the main part of the page; the top of the sidebar greets the person | requester |
| 2026-12-27 | Q3: visitors have the menu too and may see public information; the home page is designed later | requester |
| 2026-12-27 | Q2: the owner replaces the words "Menu" and "My bag" where the name of the shop is set | requester |
| 2026-12-27 | Q4: an empty Home comes with this feature; visitors who see and buy things come later | requester |
| 2026-12-27 | Q5: the colours are those of the shop, not of a design from elsewhere, in light and in dark mode | requester |
| 2026-12-27 | The site starts on Home. A visitor sees the menu of the shop and a sign-in button; signing in adds the menus of the person | requester |
| 2026-12-27 | The specs and the acceptance criteria are approved | requester: "Specs approved" |
| 2026-12-27 | Q6: signing out leads to Home. Q7: how visitors pay is a later feature; this one is about the sidebar | requester |
| 2026-12-27 | Q8: with an expired sign-in, Home opens as for a visitor. Q9: the text of a button that cannot be used is exempt from `SHOP:BR4`. Q10: a line without a quantity has no units | requester: "Agreed, go ahead" |
| 2026-12-27 | The feature is complete. Not checked, and known: a real screen reader, a real phone, browsers other than Edge and Chromium, a real Google sign-in | requester: "Agreed, close the feature" |
