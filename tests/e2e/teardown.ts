import { rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { basename, dirname } from "node:path";

export default function teardown() {
  const root = process.env.COY_E2E_DIR;
  if (
    root &&
    dirname(root) === tmpdir() &&
    basename(root).startsWith("coy-e2e-")
  ) {
    // Windows may keep the server's SQLite handle open until Playwright stops it.
    try {
      rmSync(root, { force: true, recursive: true });
    } catch {
      /* The isolated files can be removed later. */
    }
  }
}
