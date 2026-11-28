import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { Worker } from "node:worker_threads";
import { expect, it } from "vitest";
import { openDatabase } from "@/database/open";

it("opens one fresh WAL database across competing connections without duplicating seed data", async () => {
  const directory = await mkdtemp(join(tmpdir(), "coy-startup-"));
  const database = join(directory, "race.sqlite");
  const gate = new Int32Array(new SharedArrayBuffer(4));
  const workers: Worker[] = [];
  try {
    const results = Array.from({ length: 8 }, () => {
      const worker = new Worker(
        `
        const { parentPort, workerData } = require("node:worker_threads");
        require("tsx/cjs");
        const { openDatabase } = require(workerData.module);
        const gate = new Int32Array(workerData.gate);
        parentPort.postMessage("ready");
        Atomics.wait(gate, 0, 0);
        const db = openDatabase(workerData.database);
        try {
          parentPort.postMessage(db.prepare("PRAGMA journal_mode").get().journal_mode);
        } finally {
          db.close();
        }
      `,
        {
          eval: true,
          workerData: {
            database,
            gate: gate.buffer,
            module: resolve("database/open.ts"),
          },
        },
      );
      workers.push(worker);
      const ready = new Promise<void>((resolve, reject) => {
        worker.once("error", reject);
        worker.once("message", () => resolve());
      });
      const done = new Promise<string>((resolve, reject) => {
        let mode = "";
        worker.on("message", (message: string) => {
          if (message !== "ready") mode = message;
        });
        worker.once("exit", (code) =>
          code === 0
            ? resolve(mode)
            : reject(new Error("Startup worker exited with code " + code)),
        );
      });
      return { ready, done };
    });

    const finished = Promise.all(results.map(({ done }) => done));
    void finished.catch(() => {});
    await Promise.all(results.map(({ ready }) => ready));
    Atomics.store(gate, 0, 1);
    Atomics.notify(gate, 0);
    expect(await finished).toEqual(Array(8).fill("wal"));

    const db = openDatabase(database);
    try {
      expect(db.prepare("PRAGMA integrity_check").get()?.integrity_check).toBe(
        "ok",
      );
      expect(db.prepare("PRAGMA foreign_key_check").all()).toEqual([]);
      expect(
        db.prepare("SELECT count(*) AS total FROM profiles").get()?.total,
      ).toBe(31);
      expect(
        db.prepare("SELECT count(*) AS total FROM swipes").get()?.total,
      ).toBe(8);
    } finally {
      db.close();
    }
  } finally {
    await Promise.all(workers.map((worker) => worker.terminate()));
    await rm(directory, { force: true, recursive: true, maxRetries: 4 });
  }
}, 15000);
