import "server-only";
import type { DatabaseSync } from "node:sqlite";
import { openDatabase } from "@/database/open";

const processState = globalThis as typeof globalThis & {
  coyDatabase?: DatabaseSync;
};
export function database() {
  return (processState.coyDatabase ??= openDatabase());
}
