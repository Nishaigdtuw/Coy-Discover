import "server-only";
import { SwipeError } from "./matching";

export function json(body: unknown, status = 200) {
  return Response.json(body, {
    status,
    headers: { "Cache-Control": "private, no-store" },
  });
}

export function apiError(error: unknown) {
  if (error instanceof SwipeError)
    return json({ error: error.message }, error.status);
  console.error("Coy Discover API failed", error);
  return json({ error: "Something went wrong. Please try again." }, 500);
}
