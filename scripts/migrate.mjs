import postgres from "postgres";
import { readFile, readdir } from "node:fs/promises";
const connection = process.env.POSTGRES_URL;
if (!connection) throw new Error("POSTGRES_URL is required.");
const sql = postgres(connection, {
  max: 1,
  connect_timeout: 10,
  ssl: "require",
  onnotice: () => {},
});
try {
  await sql.unsafe(
    "create schema if not exists pocket_private; create table if not exists pocket_private.migrations(name text primary key, applied_at timestamptz not null default now());",
  );
  for (const name of (await readdir("supabase/migrations"))
    .filter((x) => x.endsWith(".sql"))
    .sort()) {
    const rows = await sql.unsafe(
      "select name from pocket_private.migrations where name=$1",
      [name],
    );
    if (rows.length) {
      console.log("Already applied: " + name);
      continue;
    }
    await sql.unsafe(await readFile("supabase/migrations/" + name, "utf8"));
    await sql.unsafe("insert into pocket_private.migrations(name) values($1)", [
      name,
    ]);
    console.log("Applied: " + name);
  }
} finally {
  await sql.end({ timeout: 3 });
}
