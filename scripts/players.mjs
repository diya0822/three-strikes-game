// Shows how many real games are played, and what players press afterwards. Made-up scores are left out. See the README.
import { existsSync } from "node:fs";
import { createClient } from "@libsql/client";

const online = process.env.TURSO_DATABASE_URL;
const file = process.env.LEADERBOARD_DB ?? "data/leaderboard.db";
const RECENT = 15;
const NEW_YORK = "America/New_York";
const day = (time) => new Date(time).toLocaleDateString("en-US", { timeZone: NEW_YORK, weekday: "short", month: "short", day: "numeric", year: "numeric" });
const clock = (time) => new Date(time).toLocaleString("en-US", { timeZone: NEW_YORK, month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });
const MODES = { type: "Free type", choice: "Multiple choice" };

/** Buttons in the order players meet them. */
const TAPS = [
  ["see-leaderboard", "Tapped See the leaderboard"],
  ["posted", "Posted their name"],
  ["skip-name", "Skipped posting"],
  ["share-game", "Tapped Share the game"],
  ["share-game-sent", "  and the phone says it was sent"],
  ["share-results", "Tapped Share results"],
  ["share-story", "Tapped Share to story"],
  ["save-picture", "Tapped Save picture"],
  ["play-again", "Tapped Play again"],
];

function table(rows) {
  const widths = rows[0].map((_, i) => Math.max(...rows.map((row) => String(row[i]).length)));
  for (const row of rows) console.log("  " + row.map((cell, i) => String(cell).padEnd(widths[i])).join("   ").trimEnd());
}

async function main() {
  if (!online && !existsSync(file)) return console.log("No games yet.");
  const db = online
    ? createClient({ url: online, authToken: process.env.TURSO_AUTH_TOKEN })
    : createClient({ url: `file:${file}`, timeout: 5000 });
  // The game makes these too, but this may run before the game has.
  await db.batch([
    "CREATE TABLE IF NOT EXISTS started (run_id TEXT PRIMARY KEY, mode TEXT NOT NULL, started_at INTEGER NOT NULL)",
    "CREATE TABLE IF NOT EXISTS taps (run_id TEXT NOT NULL, tap TEXT NOT NULL, tapped_at INTEGER NOT NULL, PRIMARY KEY (run_id, tap))",
  ], "write");
  const [started, finished, taps] = (
    await db.batch(
      [
        "SELECT run_id, started_at FROM started",
        `SELECT f.run_id, f.mode, f.score, f.finished_at, s.name FROM finished f LEFT JOIN scores s ON s.run_id = f.run_id
         WHERE f.run_id NOT LIKE 'sample-%' ORDER BY f.finished_at DESC`,
        "SELECT run_id, tap, tapped_at FROM taps",
      ],
      "read",
    )
  ).map(({ rows }) => rows);

  // A finished game from before starts were counted still counts as started.
  const starts = new Map(finished.map((game) => [game.run_id, game.finished_at]));
  for (const game of started) starts.set(game.run_id, game.started_at);
  console.log(`${online ? "Online" : "On this computer"}: ${starts.size} games started, ${finished.length} finished. Made-up players aren't counted.`);
  if (starts.size === 0) return;

  const days = new Map();
  const bump = (time, column) => {
    const row = days.get(day(time)) ?? { time, started: 0, finished: 0, posted: 0 };
    row[column]++;
    row.time = Math.max(row.time, time);
    days.set(day(time), row);
  };
  for (const time of starts.values()) bump(time, "started");
  for (const game of finished) {
    bump(game.finished_at, "finished");
    if (game.name !== null) bump(game.finished_at, "posted");
  }
  console.log("\nEach day");
  table([
    ["Day", "Started", "Finished", "Posted a name"],
    ...[...days].sort(([, a], [, b]) => b.time - a.time).map(([name, row]) => [name, row.started, row.finished, row.posted]),
  ]);

  // Only games since the buttons were first counted, or the shares would look too low.
  console.log("\nAfter a game");
  const since = taps.find((row) => row.tap === "counting-began")?.tapped_at;
  const games = finished.filter((game) => game.finished_at >= since);
  if (games.length === 0) {
    console.log("  No games since the buttons were first counted.");
  } else {
    const ids = new Set(games.map((game) => game.run_id));
    const count = (tap) =>
      tap === "posted"
        ? games.filter((game) => game.name !== null).length
        : taps.filter((row) => row.tap === tap && ids.has(row.run_id)).length;
    console.log(`  Out of ${games.length} games finished since ${clock(since)}. Each button counts once per game.`);
    table(TAPS.map(([tap, label]) => [label, count(tap), `${Math.round((count(tap) / games.length) * 100)}%`]));
  }

  console.log(`\nLatest finished games (New York time)`);
  table([
    ["Finished", "Mode", "Score", "Name"],
    ...finished.slice(0, RECENT).map((game) => [clock(game.finished_at), MODES[game.mode], game.score, game.name ?? "(skipped posting)"]),
  ]);
}

await main();
