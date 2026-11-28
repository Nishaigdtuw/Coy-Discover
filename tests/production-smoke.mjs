import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { mkdtempSync, rmSync } from "node:fs";
import { createServer } from "node:net";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { setTimeout as delay } from "node:timers/promises";

const directory = mkdtempSync(join(tmpdir(), "coy-production-"));
const database = join(directory, "smoke.sqlite");

async function getFreePort() {
  const server = createServer();
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  const { port } = server.address();
  await new Promise((resolve, reject) =>
    server.close((error) => (error ? reject(error) : resolve())),
  );
  return port;
}

async function withServer(work) {
  const port = await getFreePort();
  const url = `http://127.0.0.1:${port}`;
  const server = spawn(
    process.execPath,
    [
      "node_modules/next/dist/bin/next",
      "start",
      "-H",
      "127.0.0.1",
      "-p",
      String(port),
    ],
    { env: { ...process.env, COY_DB_PATH: database }, stdio: "inherit" },
  );
  const exited = once(server, "exit");
  try {
    let ready = false;
    for (let attempt = 0; attempt < 50 && server.exitCode === null; attempt++) {
      ready = await fetch(url, { signal: AbortSignal.timeout(500) })
        .then((response) => response.ok)
        .catch(() => false);
      if (ready) break;
      await delay(100);
    }
    assert.ok(ready, "Production server did not become ready");
    await work(async (path, options) => {
      const response = await fetch(url + path, {
        ...options,
        signal: AbortSignal.timeout(10000),
      });
      assert.match(response.headers.get("cache-control"), /no-store/);
      return { status: response.status, body: await response.json() };
    });
  } finally {
    server.kill();
    await exited;
  }
}

const swipe = (send, profileId, action) =>
  send("/swipe", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ profileId, action }),
  });

try {
  let matchId;
  let winningAction;
  await withServer((first) =>
    withServer(async (second) => {
      const feeds = await Promise.all([first("/feed"), second("/feed")]);
      for (const { status, body } of feeds) {
        assert.equal(status, 200);
        assert.equal(body.profiles.length, 30);
        assert.equal(body.profiles[0].id, 2);
      }

      const duplicates = await Promise.all(
        Array.from({ length: 12 }, (_, index) =>
          swipe(index % 2 ? first : second, 2, "like"),
        ),
      );
      assert.ok(
        duplicates.every(({ status, body }) => status === 200 && body.isMatch),
      );
      assert.equal(
        duplicates.filter(({ body }) => body.createdMatch).length,
        1,
      );
      matchId = duplicates[0].body.matchId;
      assert.ok(duplicates.every(({ body }) => body.matchId === matchId));

      const competing = await Promise.all([
        swipe(first, 3, "pass"),
        swipe(second, 3, "like"),
      ]);
      assert.deepEqual(
        competing.map(({ status }) => status).sort(),
        [200, 409],
      );
      const winner = competing.findIndex(({ status }) => status === 200);
      winningAction = winner === 0 ? "pass" : "like";
      assert.deepEqual(competing[winner].body, {
        isMatch: false,
        createdMatch: false,
      });
      assert.deepEqual(await swipe(first, 5, "pass"), {
        status: 200,
        body: { isMatch: false, createdMatch: false },
      });
    }),
  );

  await withServer(async (send) => {
    const feed = await send("/feed");
    assert.equal(feed.status, 200);
    assert.equal(feed.body.profiles.length, 27);
    assert.equal(feed.body.profiles[0].id, 4);
    const result = await send("/matches");
    assert.equal(result.status, 200);
    assert.equal(result.body.matches.length, 1);
    assert.equal(result.body.matches[0].id, matchId);
    assert.equal(result.body.matches[0].profile.id, 2);
  });

  const db = new DatabaseSync(database, { readOnly: true });
  try {
    assert.equal(
      db.prepare("PRAGMA integrity_check").get().integrity_check,
      "ok",
    );
    assert.deepEqual(db.prepare("PRAGMA foreign_key_check").all(), []);
    const rows = db
      .prepare(
        "SELECT to_user_id AS id, action FROM swipes WHERE from_user_id = 1 ORDER BY id",
      )
      .all();
    assert.deepEqual(
      rows.map(({ id, action }) => [id, action]),
      [
        [2, "like"],
        [3, winningAction],
        [5, "pass"],
      ],
    );
    assert.equal(
      db.prepare("SELECT count(*) AS total FROM matches").get().total,
      1,
    );
  } finally {
    db.close();
  }

  console.log(
    "Two production processes agreed on the duplicate and conflicting swipes. Restart preserved every decision and the single mutual match.",
  );
} finally {
  rmSync(directory, { force: true, recursive: true });
}
