import { mkdirSync, readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { seed } from "./seed";

const busyTimeout = 5000;
const retryWait = new Int32Array(new SharedArrayBuffer(4));
export const defaultDatabasePath = resolve("data", "coy-discover.sqlite");

export function databasePath() {
  return process.env.COY_DB_PATH
    ? resolve(process.env.COY_DB_PATH)
    : defaultDatabasePath;
}

export function transaction<T>(db: DatabaseSync, work: () => T): T {
  db.exec("BEGIN IMMEDIATE");
  try {
    const result = work();
    db.exec("COMMIT");
    return result;
  } catch (error) {
    if (db.isTransaction) db.exec("ROLLBACK");
    throw error;
  }
}

function enableWal(db: DatabaseSync) {
  const deadline = Date.now() + busyTimeout;
  for (;;) {
    try {
      if (
        db.prepare("PRAGMA journal_mode = WAL").get()?.journal_mode !== "wal"
      ) {
        throw new Error("Coy Discover database could not enable WAL");
      }
      return;
    } catch (error) {
      // SQLite can skip its busy handler during the initial journal-mode transition.
      const remaining = deadline - Date.now();
      const code = (error as { errcode?: number }).errcode;
      if (code === undefined || (code & 0xff) !== 5 || remaining <= 0)
        throw error;
      Atomics.wait(retryWait, 0, 0, Math.min(25, remaining));
    }
  }
}

export function openDatabase(path = databasePath()) {
  if (path !== ":memory:") mkdirSync(dirname(path), { recursive: true });
  const db = new DatabaseSync(path, { timeout: busyTimeout });
  try {
    db.exec("PRAGMA foreign_keys = ON");
    if (path !== ":memory:") enableWal(db);
    const version = () => db.prepare("PRAGMA user_version").get()?.user_version;
    const current = version();
    if (current === 0) {
      transaction(db, () => {
        // Another process may have initialized the database while we waited.
        const lockedVersion = version();
        if (lockedVersion === 1) return;
        if (lockedVersion !== 0)
          throw new Error("Unsupported Coy Discover database schema version");
        db.exec(readFileSync(resolve("database", "schema.sql"), "utf8"));
        seed(db);
        db.exec("PRAGMA user_version = 1");
      });
    } else if (current !== 1) {
      throw new Error("Unsupported Coy Discover database schema version");
    }
    return db;
  } catch (error) {
    db.close();
    throw error;
  }
}
