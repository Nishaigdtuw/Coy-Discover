import { execFileSync } from "node:child_process";
import {
  copyFileSync,
  mkdirSync,
  mkdtempSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { expect, it } from "vitest";
import { recordSwipe } from "@/lib/server/matching";
import { openDatabase } from "@/database/open";

it("loads the configured database for setup, rejects custom resets, and resets the default through an existing connection", () => {
  const directory = mkdtempSync(join(tmpdir(), "coy-reset-"));
  const envFile = join(directory, ".env.local");
  const custom = join(directory, "custom.sqlite");
  const defaultPath = join(directory, "data", "coy-discover.sqlite");
  const run = (args: string[]) => {
    const env: NodeJS.ProcessEnv = { ...process.env, NODE_ENV: "development" };
    delete env.COY_DB_PATH;
    return execFileSync(
      process.execPath,
      [
        resolve("node_modules/tsx/dist/cli.mjs"),
        resolve("database/cli.ts"),
        ...args,
      ],
      { cwd: directory, env, stdio: "pipe", encoding: "utf8" },
    );
  };

  try {
    mkdirSync(join(directory, "database"));
    copyFileSync(
      resolve("database/schema.sql"),
      join(directory, "database/schema.sql"),
    );
    writeFileSync(envFile, "COY_DB_PATH=./custom.sqlite\n");
    expect(run([])).toContain(custom);
    expect(() => run(["reset", "--confirm"])).toThrow(
      /default development database/,
    );
    rmSync(envFile);

    run([]);
    const db = openDatabase(defaultPath);
    try {
      recordSwipe(db, 1, 2, "like");
      expect(() => run(["reset"])).toThrow(/requires --confirm/);
      expect(db.prepare("SELECT * FROM matches").all()).toHaveLength(1);
      run(["reset", "--confirm"]);
      expect(db.prepare("SELECT * FROM matches").all()).toHaveLength(0);
      expect(db.prepare("SELECT * FROM swipes").all()).toHaveLength(8);
    } finally {
      db.close();
    }
  } finally {
    rmSync(directory, { force: true, recursive: true });
  }
}, 15000);
