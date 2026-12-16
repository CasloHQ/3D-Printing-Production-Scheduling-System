import pg from "pg";
import { readdir, readFile } from "node:fs/promises";

if (!process.env.DATABASE_URL)
  throw new Error("Set DATABASE_URL before migrating.");
const db = new pg.Client({ connectionString: process.env.DATABASE_URL });
await db.connect();
try {
  await db.query("BEGIN");
  await db.query("SELECT pg_advisory_xact_lock(3819041)");
  await db.query(
    "CREATE TABLE IF NOT EXISTS migrations (name text PRIMARY KEY)",
  );
  const dir = new URL("../db/migrations/", import.meta.url);
  for (const name of (await readdir(dir))
    .filter((n) => n.endsWith(".sql"))
    .sort()) {
    const applied = await db.query("SELECT 1 FROM migrations WHERE name=$1", [
      name,
    ]);
    if (applied.rowCount) continue;
    await db.query(await readFile(new URL(name, dir), "utf8"));
    await db.query("INSERT INTO migrations VALUES ($1)", [name]);
    console.log("Applied", name);
  }
  await db.query("COMMIT");
} catch (error) {
  await db.query("ROLLBACK");
  throw error;
} finally {
  await db.end();
}
