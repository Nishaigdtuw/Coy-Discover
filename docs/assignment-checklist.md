# Assignment checklist

The checklist follows the supplied Coy SDE Intern Assignment PDF. The application also implements the additional requirements from the build brief.

| PDF requirement                                             | Result and evidence                                                                                                                            |
| ----------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| Part A · Phone OTP login                                    | Personal exploration pending. Record the flow in the research draft.                                                                           |
| Part A · Add a crush                                        | Personal exploration pending. Use an informed and consenting adult.                                                                            |
| Part A · Email verification                                 | Personal exploration pending.                                                                                                                  |
| Part A · Invite link                                        | Public behavior researched. Authenticated screen review pending.                                                                               |
| Part A · Extra-slots screen                                 | Public behavior researched. Authenticated screen review pending. View only.                                                                    |
| Part A · Two core features and why                          | Drafted with journeys, risk analysis, user and business value, and success metrics. Validate against the authenticated flow before submitting. |
| Part B · Standalone app in a public repo                    | [Coy Discover on GitHub](https://github.com/Nishaigdtuw/Coy-Discover).                                                                         |
| Part B · Blank Home and Discover navigation                 | Blank main region and visible navigation, covered by Playwright.                                                                               |
| Part B · React/Next, Node backend and persistent store      | Next.js, Node runtime, and SQLite on disk.                                                                                                     |
| Part B · At least 30 profiles with details and sample likes | 30 adult profiles with local portraits plus a server-only demo actor. SQLite holds eight incoming likes.                                       |
| Part B · Single-card right/left swipe and desktop controls  | Pointer and mobile touch drag, buttons, keyboard, animations and action feedback. Covered by Playwright.                                       |
| Part B · Swiped profiles never reappear                     | Feed excludes outgoing swipes. Covered by database and browser tests.                                                                          |
| Part B · Clear exhaustion state                             | Covered by full-feed exhaustion and refresh assertions in Playwright.                                                                          |
| Part B · Match only on two likes and celebration            | Transactional engine with a dialog driven by the API result. Covered by database and browser tests.                                            |
| Part B · Matches view                                       | Mutual matches display portrait, name, age, city and date. Covered by Playwright.                                                              |
| Part B · Unilateral-like privacy                            | Public projection, independent feed ordering and membership tests.                                                                             |
| Part B · Exact routes                                       | `GET /feed`, `POST /swipe` and `GET /matches` are covered with real HTTP calls.                                                                |
| Part B · Persistence across reloads                         | Verified in Playwright and across a full restart of the production server.                                                                     |

See the [README](../README.md), [research draft](../PRODUCT_RESEARCH.md), and [screenshots](screenshots/discover-desktop.webp).

## Verification results

- Vitest passed 11 tests against isolated SQLite databases.
- Playwright passed 14 tests in Chromium, including touch gestures and layout checks at 320, 375, 390, 768, 1024, and 1440 pixels.
- The production smoke test stopped and restarted Next.js with the same temporary database and confirmed the same match, like, and pass through the API.
- Inspection of the compiled browser assets found no SQLite table or column markers used by the matching engine.
