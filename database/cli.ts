import { loadEnvConfig } from "@next/env";
import {
  databasePath,
  defaultDatabasePath,
  openDatabase,
  transaction,
} from "./open";
import { seed } from "./seed";

loadEnvConfig(process.cwd(), process.env.NODE_ENV !== "production");
const path = databasePath();
const reset = process.argv[2] === "reset";

if (
  reset &&
  (process.argv[3] !== "--confirm" ||
    process.env.NODE_ENV === "production" ||
    path !== defaultDatabasePath)
) {
  console.error(
    "Reset requires --confirm and works only on the default development database.",
  );
  process.exit(1);
}

const database = openDatabase(path);
try {
  if (reset) {
    transaction(database, () => {
      database.exec(
        "DELETE FROM matches; DELETE FROM swipes; DELETE FROM profiles;",
      );
      seed(database);
    });
  }
} finally {
  database.close();
}
console.log("Coy Discover database ready at", path);
