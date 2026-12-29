import { mkdirSync } from "node:fs";
import { dirname } from "node:path";
import { createClient, type Client, type InStatement, type ResultSet } from "@libsql/client";
import { LEADERBOARD_SIZE, POST_LIMIT, POST_LIMIT_MINUTES } from "@/game/config";
import type { ScoreCounts } from "@/game/percentile";
import type { LastSeen, Run } from "@/game/run";
import type { Tap } from "@/game/taps";
import type { AnswerMode } from "@/game/view";
import type { Signature } from "./names";
import { PHONE_MEMORY_DAYS } from "./phone";

/**
 * Everything that touches the database is in this file.
 * On this computer it's a file. Online it's a Turso database, which speaks the same language, so nothing else differs.
 */
const MINUTE = 60_000;
const DAY = 24 * 60 * MINUTE;
const RUN_LIFETIME = DAY;

function connect(): Client {
  const url = process.env.TURSO_DATABASE_URL;
  if (url) return createClient({ url, authToken: process.env.TURSO_AUTH_TOKEN });
  // Vercel doesn't keep files, so scores would vanish without anyone noticing.
  if (process.env.VERCEL) throw new Error("TURSO_DATABASE_URL isn't set, so there is nowhere to keep scores.");
  const file = process.env.LEADERBOARD_DB ?? "data/leaderboard.db";
  if (file === ":memory:") return createClient({ url: file });
  mkdirSync(dirname(file), { recursive: true });
  return createClient({ url: `file:${file}`, timeout: 5000 });
}

async function open(): Promise<Client> {
  const db = connect();
  await db.executeMultiple(`
    CREATE TABLE IF NOT EXISTS runs (
      id TEXT PRIMARY KEY, mode TEXT NOT NULL, state TEXT NOT NULL, started_at INTEGER NOT NULL
    );
    CREATE TABLE IF NOT EXISTS scores (
      id INTEGER PRIMARY KEY AUTOINCREMENT, run_id TEXT NOT NULL UNIQUE, name TEXT NOT NULL,
      handle TEXT NOT NULL, score INTEGER NOT NULL, mode TEXT NOT NULL, posted_at INTEGER NOT NULL
    );
    CREATE TABLE IF NOT EXISTS finished (
      run_id TEXT PRIMARY KEY, mode TEXT NOT NULL, score INTEGER NOT NULL, finished_at INTEGER NOT NULL
    );
    -- Kept for good, unlike runs, to count how many games are played each day.
    CREATE TABLE IF NOT EXISTS started (run_id TEXT PRIMARY KEY, mode TEXT NOT NULL, started_at INTEGER NOT NULL);
    CREATE TABLE IF NOT EXISTS taps (
      run_id TEXT NOT NULL, tap TEXT NOT NULL, tapped_at INTEGER NOT NULL, PRIMARY KEY (run_id, tap)
    );
    -- When the counting began, so earlier games don't make the buttons look ignored.
    INSERT OR IGNORE INTO taps VALUES ('', 'counting-began', ${Date.now()});
    CREATE TABLE IF NOT EXISTS recent_posts (address TEXT NOT NULL, posted_at INTEGER NOT NULL);
    CREATE TABLE IF NOT EXISTS seen (
      phone TEXT NOT NULL, matchbook TEXT NOT NULL, seen_at INTEGER NOT NULL, PRIMARY KEY (phone, matchbook)
    );
    CREATE INDEX IF NOT EXISTS runs_by_time ON runs (started_at);
    CREATE INDEX IF NOT EXISTS seen_by_time ON seen (seen_at);
    CREATE INDEX IF NOT EXISTS scores_by_rank ON scores (mode, score DESC, id);
    CREATE INDEX IF NOT EXISTS finished_by_score ON finished (mode, score);
    -- Only once: scores posted before every finished game was counted.
    INSERT OR IGNORE INTO finished SELECT run_id, mode, score, posted_at FROM scores
      WHERE NOT EXISTS (SELECT 1 FROM finished);
    -- Only once: games from before starts were counted. Finished games missing from the percentile were tests.
    INSERT OR IGNORE INTO started
      SELECT id, mode, started_at FROM runs
        WHERE (json_extract(state, '$.status') <> 'over' OR id IN (SELECT run_id FROM finished))
          AND NOT EXISTS (SELECT 1 FROM started);
  `);
  return db;
}

// Kept on globalThis so the dev server reuses one connection when files reload. A failed start is tried again.
const shared = globalThis as typeof globalThis & { gameDb?: Promise<Client> };
function database(): Promise<Client> {
  return (shared.gameDb ??= open().catch((error) => {
    shared.gameDb = undefined;
    throw error;
  }));
}

async function query(sql: string, ...args: (string | number)[]): Promise<ResultSet> {
  return (await database()).execute({ sql, args });
}

export type SavedRun = { mode: AnswerMode; run: Run };

export async function createRun(id: string, { mode, run }: SavedRun, now = Date.now()) {
  await (await database()).batch(
    [
      { sql: "DELETE FROM runs WHERE started_at < ?", args: [now - RUN_LIFETIME] },
      { sql: "INSERT INTO runs VALUES (?, ?, ?, ?)", args: [id, mode, JSON.stringify(run), now] },
      { sql: "INSERT INTO started VALUES (?, ?, ?)", args: [id, mode, now] },
    ],
    "write",
  );
}

export async function loadRun(id: string): Promise<SavedRun | null> {
  const [row] = (await query("SELECT mode, state FROM runs WHERE id = ?", id)).rows;
  return row ? { mode: row.mode as AnswerMode, run: JSON.parse(row.state as string) } : null;
}

/**
 * Changes a run and returns it, or null if there is no such run. It only saves over the version it read. If another
 * request got there first, it starts again from the new version, so sending several answers at once can't cheat.
 * A run that has just ended is counted for the percentile in the same step, posted or not.
 */
export async function updateRun(id: string, change: (saved: SavedRun) => Run): Promise<SavedRun | null> {
  for (let attempt = 0; attempt < 5; attempt++) {
    const [row] = (await query("SELECT mode, state FROM runs WHERE id = ?", id)).rows;
    if (!row) return null;
    const saved: SavedRun = { mode: row.mode as AnswerMode, run: JSON.parse(row.state as string) };
    const run = change(saved);
    if (run === saved.run) return saved;
    const state = JSON.stringify(run);
    const save: InStatement = { sql: "UPDATE runs SET state = ? WHERE id = ? AND state = ?", args: [state, id, row.state as string] };
    const count: InStatement = {
      sql: `INSERT INTO finished SELECT id, mode, ?, ? FROM runs WHERE id = ? AND state = ?
            ON CONFLICT (run_id) DO NOTHING`,
      args: [run.score, Date.now(), id, state],
    };
    const [{ rowsAffected }] = await (await database()).batch(run.status === "over" ? [save, count] : [save], "write");
    if (rowsAffected > 0) return { mode: saved.mode, run };
  }
  throw new Error("This run is changing too quickly.");
}

/** Counts a button once per finished game, however often it's pressed. */
export async function saveTap(runId: string, tap: Tap, now = Date.now()) {
  await query("INSERT OR IGNORE INTO taps SELECT run_id, ?, ? FROM finished WHERE run_id = ?", tap, now, runId);
}

/** Notes that a phone has been shown a matchbook. Matchbooks it never reached don't count. */
export async function markSeen(phone: string, matchbook: string, now = Date.now()) {
  await query("INSERT OR REPLACE INTO seen VALUES (?, ?, ?)", phone, matchbook, now);
}

/** When this phone last saw each matchbook. Phones whose cookies have run out are forgotten. */
export async function readSeen(phone: string, now = Date.now()): Promise<LastSeen> {
  const [, { rows }] = await (await database()).batch(
    [
      { sql: "DELETE FROM seen WHERE seen_at < ?", args: [now - PHONE_MEMORY_DAYS * DAY] },
      { sql: "SELECT matchbook, seen_at FROM seen WHERE phone = ?", args: [phone] },
    ],
    "write",
  );
  return Object.fromEntries(rows.map((row) => [row.matchbook as string, row.seen_at as number]));
}

export type BoardRow = { id: number; rank: number; name: string; handle: string; score: number; isPlayer: boolean };

export type Board = { rows: BoardRow[]; counts: ScoreCounts };

/** Each answer mode has its own leaderboard, because multiple choice is easier. */
export type Boards = Record<AnswerMode, Board>;

/** The top scores, plus the player's own row if it ranks lower. Ties go to whoever posted first. */
const topRows = (mode: AnswerMode, playerId: number): InStatement => ({
  sql: `SELECT * FROM (
          SELECT id, name, handle, score, ROW_NUMBER() OVER (ORDER BY score DESC, id) AS rank FROM scores WHERE mode = ?
        ) WHERE rank <= ? OR id = ? ORDER BY rank`,
  args: [mode, LEADERBOARD_SIZE, playerId],
});

/** Every finished game counts here, with or without a name on the leaderboard, and so does every repeat game. */
const scoreCounts = (mode: AnswerMode): InStatement => ({
  sql: "SELECT score, COUNT(*) AS players FROM finished WHERE mode = ? GROUP BY score ORDER BY score",
  args: [mode],
});

/** Both leaderboards, with the player's own row marked if they have posted. */
export async function readBoards(playerId = 0): Promise<Boards> {
  const [typeRows, typeCounts, choiceRows, choiceCounts] = await (await database()).batch(
    [topRows("type", playerId), scoreCounts("type"), topRows("choice", playerId), scoreCounts("choice")],
    "read",
  );
  const board = (top: ResultSet, counts: ResultSet): Board => ({
    rows: top.rows.map((row) => ({
      id: row.id as number,
      rank: row.rank as number,
      name: row.name as string,
      handle: row.handle as string,
      score: row.score as number,
      isPlayer: row.id === playerId,
    })),
    counts: counts.rows.map((row) => ({ score: row.score as number, players: row.players as number })),
  });
  return { type: board(typeRows, typeCounts), choice: board(choiceRows, choiceCounts) };
}

export type PostResult = { boards: Boards } | { error: string };

/** The ID of the score a run posted, if it has. */
async function postedId(runId: string): Promise<number | null> {
  const [row] = (await query("SELECT id FROM scores WHERE run_id = ?", runId)).rows;
  return row ? (row.id as number) : null;
}

/** Posts the score the server counted. Posting the same run again just shows the boards. */
export async function postScore(
  runId: string,
  signature: Signature,
  address: string,
  now = Date.now(),
): Promise<PostResult> {
  const already = await postedId(runId);
  if (already) return { boards: await readBoards(already) };

  const saved = await loadRun(runId);
  if (!saved) return { error: "This game has expired. Play another round to post a score." };
  if (saved.run.status !== "over") return { error: "Finish the game before posting your score." };

  const db = await database();
  const [, recent] = await db.batch(
    [
      { sql: "DELETE FROM recent_posts WHERE posted_at < ?", args: [now - POST_LIMIT_MINUTES * MINUTE] },
      { sql: "SELECT COUNT(*) AS n FROM recent_posts WHERE address = ?", args: [address] },
    ],
    "write",
  );
  if ((recent.rows[0].n as number) >= POST_LIMIT) {
    return { error: "Too many scores posted from here. Try again in a few minutes." };
  }

  await db.batch(
    [
      {
        // Pressing the button twice posts once.
        sql: `INSERT INTO scores (run_id, name, handle, score, mode, posted_at) VALUES (?, ?, ?, ?, ?, ?)
              ON CONFLICT (run_id) DO NOTHING`,
        args: [runId, signature.name, signature.handle, saved.run.score, saved.mode, now],
      },
      {
        sql: "INSERT INTO finished VALUES (?, ?, ?, ?) ON CONFLICT (run_id) DO NOTHING",
        args: [runId, saved.mode, saved.run.score, now],
      },
      { sql: "INSERT INTO recent_posts VALUES (?, ?)", args: [address, now] },
    ],
    "write",
  );
  return { boards: await readBoards((await postedId(runId)) ?? 0) };
}
