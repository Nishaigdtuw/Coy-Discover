import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { mkdtempSync, rmSync } from "node:fs";
import { createServer } from "node:net";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { setTimeout as delay } from "node:timers/promises";

const directory = mkdtempSync(join(tmpdir(), "coy-production-"));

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
    {
      env: { ...process.env, COY_DB_PATH: join(directory, "smoke.sqlite") },
      stdio: "inherit",
    },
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
        signal: AbortSignal.timeout(5000),
      });
      assert.equal(response.status, 200);
      assert.match(response.headers.get("cache-control"), /no-store/);
      return response.json();
    });
  } finally {
    server.kill();
    await exited;
  }
}

try {
  let matchId;
  await withServer(async (get) => {
    const { profiles } = await get("/feed");
    assert.equal(profiles.length, 30);
    const swipe = (profileId, action) =>
      get("/swipe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ profileId, action }),
      });
    const match = await swipe(profiles[0].id, "like");
    assert.equal(match.createdMatch, true);
    assert.equal(match.isMatch, true);
    matchId = match.matchId;
    assert.deepEqual(await swipe(profiles[1].id, "pass"), {
      isMatch: false,
      createdMatch: false,
    });
  });

  await withServer(async (get) => {
    const { profiles } = await get("/feed");
    assert.equal(profiles.length, 28);
    assert.equal(profiles[0].id, 4);
    const { matches } = await get("/matches");
    assert.equal(matches.length, 1);
    assert.equal(matches[0].id, matchId);
    assert.equal(matches[0].profile.id, 2);
  });

  console.log(
    "Production restart preserved the confirmed match, like, and pass.",
  );
} finally {
  rmSync(directory, { force: true, recursive: true });
}
