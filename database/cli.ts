import { rmSync } from "node:fs";
import { databasePath, defaultDatabasePath, openDatabase } from "./open";

const path = databasePath();
if (process.argv[2] === "reset") {
  if (
    process.argv[3] !== "--confirm" ||
    process.env.NODE_ENV === "production" ||
    path !== defaultDatabasePath
  ) {
    console.error(
      "Reset requires --confirm and works only on the default development database.",
    );
    process.exit(1);
  }
  // Stop the development server before invoking reset.
  for (const suffix of ["", "-wal", "-shm"])
    rmSync(path + suffix, { force: true });
}
openDatabase(path).close();
console.log("Coy Discover database ready at", path);
