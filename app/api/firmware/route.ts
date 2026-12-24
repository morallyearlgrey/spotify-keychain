import { readFile } from "node:fs/promises";
import path from "node:path";
export async function GET() {
  const source = await readFile(
    path.join(
      process.cwd(),
      "firmware",
      "spotify_keychain",
      "spotify_keychain.ino",
    ),
    "utf8",
  );
  return new Response(source, {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Content-Disposition": 'attachment; filename="spotify_keychain.ino"',
    },
  });
}
