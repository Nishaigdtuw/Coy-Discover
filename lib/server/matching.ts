import "server-only";
import type { DatabaseSync } from "node:sqlite";
import { transaction } from "@/database/open";
import type { SwipeAction, SwipeResult } from "@/lib/types";

export class SwipeError extends Error {
  constructor(
    public readonly status: 400 | 404 | 409,
    message: string,
  ) {
    super(message);
  }
}

export function recordSwipe(
  db: DatabaseSync,
  userId: number,
  profileId: number,
  action: SwipeAction,
): SwipeResult {
  if (userId === profileId)
    throw new SwipeError(400, "You cannot swipe on your own profile.");
  return transaction(db, () => {
    if (!db.prepare("SELECT id FROM profiles WHERE id = ?").get(profileId)) {
      throw new SwipeError(404, "Profile not found.");
    }

    const lookup = db.prepare(
      "SELECT action FROM swipes WHERE from_user_id = ? AND to_user_id = ?",
    );
    const previous = lookup.get(userId, profileId);
    if (previous && previous.action !== action) {
      throw new SwipeError(
        409,
        "A different swipe is already recorded for this profile.",
      );
    }
    if (!previous) {
      db.prepare(
        "INSERT INTO swipes (from_user_id,to_user_id,action) VALUES (?,?,?)",
      ).run(userId, profileId, action);
    }

    if (action === "pass" || lookup.get(profileId, userId)?.action !== "like") {
      return { isMatch: false, createdMatch: false };
    }

    const first = Math.min(userId, profileId);
    const second = Math.max(userId, profileId);
    const inserted = db
      .prepare(
        `INSERT INTO matches (user_one_id,user_two_id) VALUES (?,?)
      ON CONFLICT(user_one_id,user_two_id) DO NOTHING RETURNING id`,
      )
      .get(first, second);
    if (inserted)
      return {
        isMatch: true,
        createdMatch: true,
        matchId: Number(inserted.id),
      };

    const match = db
      .prepare(
        "SELECT id FROM matches WHERE user_one_id = ? AND user_two_id = ?",
      )
      .get(first, second);
    if (!match) throw new Error("Match missing after transaction insert");
    return { isMatch: true, createdMatch: false, matchId: Number(match.id) };
  });
}
