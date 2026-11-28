import { mkdirSync, readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { seed } from "./seed";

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
    db.exec("ROLLBACK");
    throw error;
  }
}

export function openDatabase(path = databasePath()) {
  if (path !== ":memory:") mkdirSync(dirname(path), { recursive: true });
  const db = new DatabaseSync(path, { timeout: 5000 });
  try {
    db.exec("PRAGMA foreign_keys = ON; PRAGMA journal_mode = WAL;");
    const version = db.prepare("PRAGMA user_version").get()?.user_version;
    if (version === 0) {
      transaction(db, () => {
        // Another process may have initialized the database while we waited.
        if (db.prepare("PRAGMA user_version").get()?.user_version !== 0) return;
        db.exec(readFileSync(resolve("database", "schema.sql"), "utf8"));
        seed(db);
        db.exec("PRAGMA user_version = 1");
      });
    } else if (version !== 1) {
      throw new Error("Unsupported Coy Discover database schema version");
    }
    return db;
  } catch (error) {
    db.close();
    throw error;
  }
}
