# Coy Discover

## Project overview

Coy Discover is a mobile-first discovery app where people can express interest privately and connect when that interest is mutual. It was built for Coy’s SDE internship assignment and runs locally with fictional profiles.

## Screenshots

![Discover on desktop](docs/screenshots/discover-desktop.webp)

[Mobile Discover](docs/screenshots/discover-mobile.webp) · [Match dialog](docs/screenshots/mutual-match.webp)

## Features

- Browse 30 fictional adult profiles. Swipe, use the Like and Pass buttons, or use the arrow keys in the deck.
- See mutual matches and keep your decisions across reloads.
- Retry an interrupted swipe without creating a second decision.

## Tech stack

Next.js, React, TypeScript, and CSS. Motion handles gestures, Zod validates requests, and Node’s SQLite driver stores profiles, swipes, and matches.

## Local setup

Use Node.js 24.14 or later in the Node 24 release line.

```sh
npm ci
npm run db:setup
npm run dev
```

Open [Discover](http://localhost:3000/discover). Like Mira on a fresh database to see a mutual match.

SQLite defaults to `data/coy-discover.sqlite`. Set `COY_DB_PATH` to use a different file. To restore the default development database to the starter profiles, stop the server and run `npm run db:reset -- --confirm`. This clears demo progress.

## API reference

| Endpoint       | Response                                                                                                                                                                      |
| -------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `GET /feed`    | `{ "profiles": [...] }` with unswiped profiles in profile ID order.                                                                                                           |
| `POST /swipe`  | Accepts `{ "profileId": 2, "action": "like" }`. A pass or a like without a match returns `{ "isMatch": false, "createdMatch": false }`. A mutual like also returns `matchId`. |
| `GET /matches` | `{ "matches": [...] }` with match IDs, timestamps, and public profiles, newest first.                                                                                         |

Send swipes as JSON. Invalid requests return `400`, missing profiles return `404`, and changing a recorded decision returns `409`. Bodies larger than 1 KiB return `413`. Unsupported content types return `415`. Responses use `Cache-Control: private, no-store`.

## How matching works

The server records the swipe and checks for a reciprocal like in the same SQLite transaction. A repeat of the same action returns the confirmed result. If that action already created a match, the retry returns the same `matchId` with `createdMatch: false`.

See [architecture](docs/architecture.md) for the transaction and retry decisions, and [privacy](docs/privacy.md) for the limits of the shared demo.

## Testing

```sh
npm run format:check
npm run lint
npm run type-check
npm test
npx playwright install chromium
npm run test:e2e
npm run build
node tests/production-smoke.mjs
```

Tests use temporary SQLite files. Playwright needs port 3188 free. The production smoke test checks competing writes and a full server restart.

## Limitations

Everyone using one instance shares the same demo identity and progress. A card already visible in another tab can remain visible until that tab refreshes or advances. The server still keeps the first decision.

For hosting, run `npm run build` and `npm start` on a Node host with a persistent writable volume. Point `COY_DB_PATH` at the mounted volume. Keep a hosted instance restricted if demo progress needs to stay private.

[Product research draft](PRODUCT_RESEARCH.md) · [Portrait provenance](public/profiles/ASSETS.md)
