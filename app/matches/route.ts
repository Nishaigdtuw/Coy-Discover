import { database } from "@/lib/server/db";
import { currentUserId } from "@/lib/server/auth";
import { getMatches } from "@/lib/server/profiles";
import { apiError, json } from "@/lib/server/http";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export function GET() {
  try {
    return json({ matches: getMatches(database(), currentUserId()) });
  } catch (error) {
    return apiError(error);
  }
}
