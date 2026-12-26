# Feature: Coffee-shop sign-in page

- **Outcome for the user:** a visitor signs in on a page that looks like a coffee shop
- **From idea:** `coffee-sign-in-page.md` · **Depends on:** none
- **Branch:** `feature/coffee-sign-in-page` · **Specs approved:** `a219f22`, 2026-12-26, "Duyệt spec và Q1–Q3"
- **Started:** 2026-12-26 · **State:** done, 2026-12-26

## Request

> Tôi muốn thiết kế lại trang login như hình, phần ảnh thay thế bằng hình cà phê tôi đưa, màu chủ đạo là màu gỗ, second là màu xanh lá giống như vườn cây hay
> rừng, vườn cà phê.

> Tôi đang muốn thiết kế quán cà phê nên màu chủ đạo cũng sẽ là chủ đạo của toàn trang sau này. Phần trang login cứ làm như bạn đề xuất.

> Repo này tôi làm như một trang quán cà phê luôn, không tạo repo mới. Mặc dù là template nhưng tôi sẽ xây dựng gần như hoàn thiện một website cho một quán cà
> phê, sau đó người dùng có thể lấy về thay đổi thông tin là thành của họ, mở rộng ra là một business bán hàng tương tự quán cà phê là được.

## Acceptance criteria

Confirmed by the requester on 2026-12-26: "Đồng ý, bắt đầu".

- [x] On a computer the page is one large rounded card: on the left the shop's name, a title, a welcome text and the sign-in button; on the right a tall coffee picture.
- [x] On a phone the picture is a banner at the top, and the sign-in button is visible without scrolling.
- [x] The whole app uses wood as its primary and coffee-garden green as its secondary colour, easy to read in light and dark mode.
- [x] The sign-in page has no app menu; the light/dark switch is in a corner of the page.
- [x] The shop's name, welcome text, picture and colours are in one place that is easy to find, with a short guide to replace them.
- [x] Signing in works as before: with Google, then back to the page the visitor wanted; the development form is not in a production build. The page works with the
      keyboard.
- [x] The product page and the solution profile say that this is a sample coffee-shop site.

**Sample content, also confirmed:** name "Coffee Shop"; welcome text "Sign in to see the menu and place your order."; a stand-in picture until there is a real one.

**Out of scope:** accounts with a password, sign-up, Apple sign-in; the home page, a public menu, coffee products in the sample data.

## Progress

| Part | Owner | State | Evidence |
|---|---|---|---|
| [Specs](specs/plan.md) | `manage-specs-agent` | done | `a219f22` |
| [Development](development/plan.md) | `development-agent` | done | `5852ea0`; lint, type check and build green, 2026-12-26 |
| [Testing](testing/plan.md) | `testing-agent`, `unit-test-agent` | done | every rule has a passing test or a gap named there; a real Google sign-in is not proven |
| Review | `code-review-agent` | **not done**: gap accepted by the requester | "Move to Done, merge main, commit, push, delete this branch", after hearing that no review was made |

State: `not started`, `in progress`, `blocked: <why>` or `done`. Evidence: a commit, a real test result, a verdict.

## You must do

- [x] Answer Q1 to Q3 in [challenge.md](specs/challenge.md) and approve the specs.
- [x] Provide a coffee picture, tall, at least about 1000 × 1300, that others may reuse: your own, or CC0. Given on 2026-12-26: own design, 1100 × 1429.

## Decisions

| Date | Decision | By |
|---|---|---|
| 2026-12-26 | This repository is the coffee-shop site itself; no second repository | requester |
| 2026-12-26 | Wood and green are the colours of the whole app | requester |
| 2026-12-26 | The seven acceptance criteria and the sample content above | requester |
| 2026-12-26 | Q1 to Q3 as recommended: [challenge.md](specs/challenge.md) | requester |
| 2026-12-26 | The card fits the height of the screen; where its content does not fit, the page still scrolls | requester |
| 2026-12-26 | Close the feature without a code review and without a real Google sign-in | requester |
