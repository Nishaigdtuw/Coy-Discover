import { database } from "@/lib/server/db";
import { currentUserId } from "@/lib/server/auth";
import { recordSwipe } from "@/lib/server/matching";
import { apiError, json } from "@/lib/server/http";
import { swipeInput } from "@/lib/validation";

export const runtime = "nodejs";

const maxBodyBytes = 1024;

export async function POST(request: Request) {
  if (
    request.headers.get("content-type")?.split(";")[0].trim().toLowerCase() !==
    "application/json"
  ) {
    return json({ error: "Send an application/json body." }, 415);
  }

  const reader = request.body?.getReader();
  let body: unknown;
  if (reader) {
    try {
      const decoder = new TextDecoder("utf-8", { fatal: true });
      let bytes = 0;
      let text = "";
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        bytes += value.byteLength;
        if (bytes > maxBodyBytes) {
          void reader.cancel().catch(() => {});
          return json({ error: "Swipe request is too large." }, 413);
        }
        text += decoder.decode(value, { stream: true });
      }
      body = JSON.parse(text + decoder.decode());
    } catch {
      // Invalid JSON or a disconnected client leaves the request unrecorded.
    } finally {
      reader.releaseLock();
    }
  }

  const input = swipeInput.safeParse(body);
  if (!input.success) {
    return json(
      { error: "Select a valid profile and choose like or pass." },
      400,
    );
  }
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
