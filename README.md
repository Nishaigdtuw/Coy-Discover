# Coy Discover

Coy Discover is a standalone, mobile-first SDE assignment demo. It has a blank Home tab, a profile deck, and a Matches view. A swipe becomes a match only when both people liked each other. The app includes 30 fictional adult profiles and eight seeded incoming likes.

| Discover on desktop                                            | Discover on mobile                                           |
| -------------------------------------------------------------- | ------------------------------------------------------------ |
| ![Discover on desktop](docs/screenshots/discover-desktop.webp) | ![Discover on mobile](docs/screenshots/discover-mobile.webp) |

[See the mutual match dialog](docs/screenshots/mutual-match.webp).

## Run locally

Use Node.js 24.14 or later in the Node 24 release line, plus npm.

```sh
npm ci
npm run db:setup
npm run dev
```

Open http://localhost:3000/discover. On a fresh database, Like Mira, dismiss the match dialog or open Matches, and Pass Arjun. Reload to see that both decisions persisted. On mobile drag right to Like or left to Pass. On a desktop you can drag, use the visible controls, or use the arrow keys while focus is in the swipe deck.

The app initializes SQLite on first access. It defaults to `data/coy-discover.sqlite`. Set `COY_DB_PATH` in the server environment for another location. The app and database commands read the same Next.js environment files. See [.env.example](.env.example).

To restart the demo from scratch, stop the development server first. This explicitly clears progress in the default development database and restores its seed records.

```sh
npm run db:reset -- --confirm
```

## Architecture

```mermaid
flowchart LR
  UI["Next.js UI<br/>Home / Discover / Matches"]
  API["Node route handlers<br/>GET /feed · POST /swipe · GET /matches"]
  SWIPE["Server-side swipe transaction"]
  READ["Public profile projections"]
  DB[("Persistent SQLite")]
  UI --> API
  API --> SWIPE
  API --> READ
  SWIPE --> DB
  READ --> DB
```

Next.js App Router and strict TypeScript serve the UI and API from one repository. React, Motion, Tailwind CSS, and Lucide provide the responsive interface. Zod validates API input. Node’s `node:sqlite` driver stores data locally, with foreign keys enabled, WAL journaling and an immediate write transaction for matching. See [architecture](docs/architecture.md).

| Table      | Main constraint                                                                      |
| ---------- | ------------------------------------------------------------------------------------ |
| `profiles` | Adults only. Each profile has 3–5 interests.                                         |
| `swipes`   | One immutable `like` or `pass` decision per directed pair. Self-swipes are rejected. |
| `matches`  | One row per canonical pair, with the smaller user ID first.                          |

A queued client request sends the profile ID and action. The backend checks the profile and previous decision, records the swipe, and looks for the reverse like only for a like. It inserts the match in the same transaction. Identical requests return the confirmed match ID again. A second, different action returns a conflict.

## API

All response bodies are JSON. Personalized responses use `Cache-Control: private, no-store`.

| Request        | Response                                                                                                                  |
| -------------- | ------------------------------------------------------------------------------------------------------------------------- |
| `GET /feed`    | `{"profiles":[...]}` with only unswiped public profiles, ordered by profile ID. Returns `{"profiles":[]}` when exhausted. |
| `POST /swipe`  | `200` and the confirmed result. An identical retry of a match returns the same ID with `createdMatch:false`.              |
| `GET /matches` | `{"matches":[{"id":1,"matchedAt":"2026-11-28T10:32:12.000Z","profile":{...}}]}`, newest first.                            |

```http
POST /swipe
Content-Type: application/json

{"profileId":2,"action":"like"}
```

```json
{ "isMatch": true, "createdMatch": true, "matchId": 1 }
```

A pass or an unreciprocated like returns `{"isMatch":false,"createdMatch":false}`. Allowed profile fields are `id`, `name`, `age`, `photoUrl`, `bio`, `city`, `college`, and `interests`.

| Status | When                                                          |
| ------ | ------------------------------------------------------------- |
| `400`  | Malformed JSON, invalid fields, invalid action, or self-swipe |
| `404`  | The target profile doesn’t exist                              |
| `409`  | A different decision was already recorded for the pair        |
| `413`  | The body exceeds 1 KiB                                        |
| `415`  | The request body uses a media type other than JSON            |
| `500`  | Internal failure with a generic error body                    |

## Privacy

The server controls demo identity, performs the reverse-like lookup, and returns only the outcome the app needs. Feed fields, ordering and match listings keep unilateral likes private. The public repository contains the fictional seed definitions. Real user activity would live in the database and require authenticated, authorized access. See [privacy model and limits](docs/privacy.md).

## Verify and run a production build

```sh
npm run format:check
npm run lint
npm run type-check
npm test
npx playwright install chromium
npm run test:e2e
npm run build
node tests/production-smoke.mjs
npm start
```

Tests use isolated temporary SQLite files. The production smoke check exercises concurrent writes across two Next.js processes and then checks persistence after a restart. On Linux CI, use `npx playwright install --with-deps chromium` if browser system packages are missing. Browser tests run on port 3188, so leave that port free.

For hosting, run the Node build on a service with a persistent writable volume. Set `COY_DB_PATH` to a file on that volume and use one instance backed by that volume. Keep the deployment private if you want progress to remain yours. All visitors share the same demo identity and progress. Bringing real users on board would require authentication, authorization, and a production privacy and abuse-prevention model.

## Assignment handoff

- [Part A product research draft](PRODUCT_RESEARCH.md)
- [PDF requirements and acceptance checklist](docs/assignment-checklist.md)
- [Recording script and interview notes](docs/demo-and-interview.md)
- [Portrait generation and asset notes](public/profiles/ASSETS.md)
