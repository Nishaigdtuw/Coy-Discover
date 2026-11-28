# Architecture

Next.js serves the page shells and the three route handlers in the same process. SQLite lives on disk, with foreign keys and WAL enabled. On first open, one transaction creates the schema and fixtures. WAL setup has a bounded retry because SQLite can skip its busy handler during the first mode change.

## Why the swipe transaction starts immediately

`BEGIN IMMEDIATE` acquires the write reservation before reading existing decisions. Two writers therefore cannot both act on an old view of the pair. Each directional swipe has a unique key, and each match uses an ordered pair of user IDs. A swipe and any resulting match commit together. If a response is lost, repeating the action recovers the existing match ID.

## Why Discover fetches again after a swipe

The deck requests a fresh feed before advancing so it can skip decisions made elsewhere. An interrupted request keeps the current profile on screen and retries the same action. A conflicting request offers to refresh. This costs another read per card and keeps a 30-profile deck simple without adding live synchronization.
