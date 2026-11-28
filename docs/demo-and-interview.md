# Demo and interview notes

## 90-second recording

1. Begin on the blank Home tab. Name the assignment goal and open Discover.
2. Show Mira’s age, city, bio and interests. Explain that the app shows only public profile fields.
3. Like Mira on a fresh demo database. Pause on the confirmed match dialog and open Matches.
4. Return to Discover. Pass Arjun using a drag or the Pass button. Reload and show that the next card stays in place. Reopen Matches to show that Mira remains there.
5. Show the privacy tests or briefly open the feed JSON. Mention the fixed public projection and a SQLite transaction for the swipe and mutual match.
6. Close with the product research draft and state that the authenticated portion is a separate personal validation step.

## Interview prompts

**Why does matching belong on the server?** The browser can observe the data it receives. The server can evaluate both decisions without transmitting incoming likes, then publish only the result two people are entitled to see.

**Why use an immediate SQLite transaction?** It acquires the write reservation before checking the prior decision. Two writers therefore cannot both make a decision from the same stale state. Directional swipe uniqueness and canonical match uniqueness protect the invariant at the storage layer.

**What if someone’s connection fails after the write?** The same action can be retried. The server recognizes the previously committed decision and returns its confirmed match ID when applicable. The UI keeps that profile on screen until it has a confirmed result or can resolve a conflicting decision through the feed.

**How does the feed avoid leaking incoming likes?** It joins against no incoming swipes. It excludes only decisions the current user already made and sorts by stable profile ID. An integration test removes every incoming swipe and verifies an identical feed.

**What would change for multiple real users?** Add verified sessions and access control, define profile visibility and blocking, and add moderation, per-user rate limits and retention. Define how deleted or blocked records affect old matches. Choose persistent shared storage with suitable transaction guarantees for horizontal scaling.

**What did SQLite buy for this assignment?** Predictable local setup, a durable file, and constraints without running another service. One persistent volume and a single Node process suit the demo, with a separate database service as the natural next step for multiple instances.
