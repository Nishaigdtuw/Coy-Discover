# Architecture

The Next.js application has static page shells at `/`, `/discover`, and `/discover/matches`. Client components request personalized JSON from its Node.js route handlers. The shared navigation highlights the active view. Home’s main region is blank.

`lib/server/auth.ts` supplies the demo identity. The route handler validates transport and payload using Zod before calling `recordSwipe`. The browser can submit only a target profile and a supported action. It treats a match as confirmed only when the response carries a successful `isMatch` result.

## Storage and consistency

`database/schema.sql` defines strict tables, referential integrity, adult ages, valid swipe actions and canonical unique match pairs. SQLite runs in WAL mode and applies a five-second busy timeout. During cold startup the journal-mode transition may bypass SQLite’s busy handler, so the application also retries that transition within a deadline. Opening a new database initializes and seeds it in a single write transaction. Existing databases skip seeding after checking `user_version`. The seed itself uses insert-on-conflict to preserve existing rows.

`BEGIN IMMEDIATE` serializes writes before reading previous decisions. An identical retry is safe because the decision is unique and immutable. A conflicting decision is rejected before writing. When both rows are likes, the smaller ID comes first in the match record. A single transaction commits both the swipe and match, or rolls both back if match creation fails. The matches query also checks the two likes to avoid surfacing an inconsistent historical row.

The feed uses a public projection and excludes profiles with a swipe from the demo user. Its order uses profile ID. The matches projection includes the public profile of the other participant, plus match ID and timestamp.

## Interaction and recovery

The deck finishes a confirmed choice with an exit animation. It requests a fresh feed before showing another profile, which avoids reusing candidates already swiped in another tab. The additional read is small for this 30-profile demo. Mouse, touch, buttons and keys share the same submission path. Arrow keys act only when focus is inside the deck. While a response is uncertain, the client keeps the card and retries only the same action. A conflicting response refreshes the feed after the user chooses to refresh. System reduced-motion preferences simplify transitions. The match is displayed in a focus-managed modal with a way back to discovery or onward to the matches list.
