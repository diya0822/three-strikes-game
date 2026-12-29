// Lists or deletes leaderboard scores. See the README.
import { existsSync } from "node:fs";
import { createClient } from "@libsql/client";

const online = process.env.TURSO_DATABASE_URL;
const file = process.env.LEADERBOARD_DB ?? "data/leaderboard.db";
const [command = "list", id] = process.argv.slice(2);

/** Made-up scores for trying out the leaderboard: how many players got 0, 1, 2 and so on up to 15 matchbooks. */
const SAMPLES = {
  type: [3, 6, 11, 16, 19, 18, 14, 11, 8, 5, 4, 2, 1, 1, 0, 1],
  choice: [1, 2, 4, 7, 10, 14, 17, 18, 15, 12, 8, 5, 3, 2, 1, 1],
};
/** Points for each matchbook, as in game/config.ts. */
const POINTS = { type: { base: 70, bonus: 30 }, choice: { base: 85, bonus: 15 } };
/** Marks a made-up score, so removing them never touches a real one. */
const SAMPLE_ID = "sample-";
const removeSamples = ["finished", "scores"].map((table) => ({
  sql: `DELETE FROM ${table} WHERE substr(run_id, 1, ?) = ?`,
  args: [SAMPLE_ID.length, SAMPLE_ID],
}));

function sampleScores() {
  const rows = [];
  let number = 0;
  for (const [mode, counts] of Object.entries(SAMPLES)) {
    counts.forEach((count, matchbooks) => {
      for (let n = 0; n < count; n++) {
        const { base, bonus } = POINTS[mode];
        const quick = (n * 7 + matchbooks * 3) % (matchbooks + 1);
        const score = matchbooks * base + quick * bonus;
        number++;
        rows.push({
          sql: "INSERT INTO finished VALUES (?, ?, ?, ?)",
          args: [`${SAMPLE_ID}${number}`, mode, score, Date.now()],
        });
        rows.push({
          sql: "INSERT INTO scores (run_id, name, handle, score, mode, posted_at) VALUES (?, ?, '', ?, ?, ?)",
          args: [`${SAMPLE_ID}${number}`, `Sample ${number}`, score, mode, Date.now()],
        });
      }
    });
  }
  return rows;
}

async function main() {
  if (!online && !existsSync(file)) return console.log("No scores yet.");
  const db = online
    ? createClient({ url: online, authToken: process.env.TURSO_AUTH_TOKEN })
    : createClient({ url: `file:${file}`, timeout: 5000 });
  if (online) console.log("The online leaderboard:");
  // The game makes these too, but this may run before the game has.
  await db.batch([
    "CREATE TABLE IF NOT EXISTS started (run_id TEXT PRIMARY KEY, mode TEXT NOT NULL, started_at INTEGER NOT NULL)",
    "CREATE TABLE IF NOT EXISTS taps (run_id TEXT NOT NULL, tap TEXT NOT NULL, tapped_at INTEGER NOT NULL, PRIMARY KEY (run_id, tap))",
  ], "write");

  if (command === "list") {
    const { rows } = await db.execute(
      "SELECT id, name, handle, score, mode, posted_at FROM scores ORDER BY score DESC, id",
    );
    const [count] = (await db.execute("SELECT COUNT(*) AS n FROM finished")).rows;
    console.log(`${count.n} finished games count toward the percentile. ${rows.length} are on the leaderboard with a name.`);
    for (const row of rows) {
      const when = new Date(row.posted_at).toLocaleString();
      console.log(`#${row.id}  score ${row.score}  ${row.name}  ${row.handle || "(no handle)"}  ${row.mode}  ${when}`);
    }
  } else if (command === "delete" && /^\d+$/.test(id ?? "")) {
    // It stops counting toward the percentile too.
    const { rowsAffected } = (await db.batch(
      [
        ...["finished", "started", "taps"].map((table) => ({
          sql: `DELETE FROM ${table} WHERE run_id = (SELECT run_id FROM scores WHERE id = ?)`,
          args: [Number(id)],
        })),
        { sql: "DELETE FROM scores WHERE id = ?", args: [Number(id)] },
      ],
      "write",
    )).at(-1);
    console.log(rowsAffected ? `Deleted score #${id}.` : `There is no score #${id}.`);
  } else if (command === "samples" && id === "remove") {
    const [, { rowsAffected }] = await db.batch(removeSamples, "write");
    console.log(`Removed ${rowsAffected} sample scores.`);
  } else if (command === "samples" && id === "add" && !online) {
    // A batch is all or nothing, so a problem partway through leaves the scores as they were.
    const samples = sampleScores();
    await db.batch([...removeSamples, ...samples], "write");
    console.log(`Added ${samples.length / 2} sample scores. To take them out: npm run scores samples remove`);
  } else {
    console.log("Use: npm run scores   or   npm run scores delete <number>   or   npm run scores samples add|remove");
    if (online) console.log("Made-up scores can't be added online.");
    process.exitCode = 1;
  }
}

await main();
