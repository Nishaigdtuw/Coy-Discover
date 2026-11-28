# Privacy model

## Runtime invariants

- Identity comes from a server-side fixture. Swipe bodies are capped at 1 KiB. A strict request schema rejects fields outside `profileId` and `action`.
- Feed and matches are explicit, allowlisted profile projections. The feed hides all incoming-like records and counts, and its SQL order uses only the profile ID.
- A pass returns a normal non-match. The reverse lookup runs only after an outgoing like. A match response or listing requires two likes and lists only the current participant’s pair.
- All personalized JSON is private and non-cacheable. Routes return generic internal errors without sending logs or stack traces to the client.
- Database code is behind server-only imports in the Next.js graph. Local database and environment files are ignored by Git.

## Demo scope

All identities and portrait images are fictional. The private production concept is distinct from the deliberately readable public seed fixture. Real swipes made during the demo live in its local database file. The app makes no requests for contact details, OTPs, or third-party account access.

The whole instance shares one server-side actor. Anyone who can reach that instance can read the demo actor’s feed and matches and can make a decision on their behalf. The app has no production authentication, per-visitor sessions, abuse throttling, or data-retention policy. Keep an interactive hosted demo private when sharing progress would be a problem.

The UI and API enforce unilateral-like privacy within this assignment’s data model. The system has no promise of hiding timing information from a motivated network observer. The simple stable feed also lets an actor like many profiles once, so production use would need access controls, rate limits, moderation and abuse monitoring designed for discovery.
