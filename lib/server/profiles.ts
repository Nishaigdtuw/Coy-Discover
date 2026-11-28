import "server-only";
import type { DatabaseSync } from "node:sqlite";
import type { Match, Profile } from "@/lib/types";

export const publicProfileColumns =
  "p.id, p.name, p.age, p.photo_url AS photoUrl, p.bio, p.city, p.college, p.interests";
type ProfileRow = Omit<Profile, "interests"> & { interests: string };

function publicProfile({
  id,
  name,
  age,
  photoUrl,
  bio,
  city,
  college,
  interests,
}: ProfileRow): Profile {
  return {
    id,
    name,
    age,
    photoUrl,
    bio,
    city,
    college,
    interests: JSON.parse(interests) as string[],
  };
}

export function getFeed(db: DatabaseSync, userId: number): Profile[] {
  const rows = db
    .prepare(
      `SELECT ${publicProfileColumns} FROM profiles p
    WHERE p.id <> ? AND NOT EXISTS (
      SELECT 1 FROM swipes WHERE from_user_id = ? AND to_user_id = p.id
    ) ORDER BY p.id`,
    )
    .all(userId, userId) as unknown as ProfileRow[];
  return rows.map(publicProfile);
}

export function getMatches(db: DatabaseSync, userId: number): Match[] {
  const rows = db
    .prepare(
      `SELECT m.id AS matchId, m.matched_at AS matchedAt, ${publicProfileColumns}
    FROM matches m JOIN profiles p ON p.id = CASE WHEN m.user_one_id = ? THEN m.user_two_id ELSE m.user_one_id END
    WHERE (m.user_one_id = ? OR m.user_two_id = ?)
      AND EXISTS (SELECT 1 FROM swipes WHERE from_user_id = m.user_one_id AND to_user_id = m.user_two_id AND action = 'like')
      AND EXISTS (SELECT 1 FROM swipes WHERE from_user_id = m.user_two_id AND to_user_id = m.user_one_id AND action = 'like')
    ORDER BY m.matched_at DESC, m.id DESC`,
    )
    .all(userId, userId, userId) as unknown as (ProfileRow & {
    matchId: number;
    matchedAt: string;
  })[];
  return rows.map(({ matchId, matchedAt, ...profile }) => ({
    id: matchId,
    matchedAt,
    profile: publicProfile(profile),
  }));
}
