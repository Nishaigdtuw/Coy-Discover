import { database } from "@/lib/server/db";
import { currentUserId } from "@/lib/server/auth";
import { recordSwipe } from "@/lib/server/matching";
import { apiError, json } from "@/lib/server/http";
import { swipeInput } from "@/lib/validation";

export const runtime = "nodejs";

export async function POST(request: Request) {
  if (
    request.headers.get("content-type")?.split(";")[0].trim().toLowerCase() !==
    "application/json"
  ) {
    return json({ error: "Send an application/json body." }, 415);
  }
  const input = swipeInput.safeParse(
    await request.json().catch(() => undefined),
  );
  if (!input.success)
    return json(
      { error: "Select a valid profile and choose like or pass." },
      400,
    );
  try {
    return json(
      recordSwipe(
        database(),
        currentUserId(),
        input.data.profileId,
        input.data.action,
      ),
    );
  } catch (error) {
    return apiError(error);
  }
}
