// Runs a real PostgreSQL for development, no Docker needed. Data lives in .postgres.
// Keep it open in its own terminal: npm run db
import { existsSync } from "node:fs";
import EmbeddedPostgres from "embedded-postgres";

const DATA_DIR = "./.postgres";
const isNew = !existsSync(`${DATA_DIR}/PG_VERSION`);

const postgres = new EmbeddedPostgres({
  databaseDir: DATA_DIR,
  user: "focusflow",
  password: "focusflow",
  port: 5433,
  persistent: true,
  initdbFlags: ["--encoding=UTF8", "--locale=C"],
  postgresFlags: ["-c", "listen_addresses=127.0.0.1"],
  onLog: () => {},
});

if (isNew) await postgres.initialise();
await postgres.start();
if (isNew) await postgres.createDatabase("focusflow");
console.log("PostgreSQL is ready on 127.0.0.1:5433. Press Ctrl+C to stop.");
setInterval(() => {}, 60_000);
