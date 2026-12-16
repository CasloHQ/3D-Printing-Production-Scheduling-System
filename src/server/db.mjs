import pg from "pg";

export function database() {
  if (!process.env.DATABASE_URL)
    throw new Error("Set DATABASE_URL in .env and run npm run db:migrate.");
  return (globalThis.productionPool ??= new pg.Pool({
    connectionString: process.env.DATABASE_URL,
  }));
}

export async function transaction(work) {
  const client = await database().connect();
  try {
    await client.query("BEGIN");
    // Serialize planning inputs, operator events and schedule replacement.
    await client.query("SELECT pg_advisory_xact_lock(3819041)");
    const value = await work(client);
    await client.query("COMMIT");
    return value;
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}
