import "server-only";
import { DEMO_USER_ID } from "@/database/seed";

export function currentUserId() {
  return DEMO_USER_ID;
}
