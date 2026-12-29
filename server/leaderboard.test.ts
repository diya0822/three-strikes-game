import { beforeEach, describe, expect, it } from "vitest";
import { LEADERBOARD_SIZE, POST_LIMIT, POST_LIMIT_MINUTES } from "@/game/config";
import { SAMPLES } from "@/game/fixtures";
import { answerRound, nextRound, startRun, type Run } from "@/game/run";
import { viewRun, type AnswerMode } from "@/game/view";
import { checkSignature } from "./names";
import { PHONE_MEMORY_DAYS } from "./phone";
import { createRun, loadRun, markSeen, postScore, readBoards, readSeen, saveTap, updateRun } from "./store";
import { POST as sendTap } from "@/app/api/tap/route";

beforeEach(() => {
  process.env.LEADERBOARD_DB = ":memory:";
  delete (globalThis as { gameDb?: unknown }).gameDb;
});

/** A finished game with this many right answers. Every answer comes with no time left, so each is worth 70 points. */
function finishedRun(pocketed: number): Run {
  let run = startRun(SAMPLES, Math.random, 0);
  while (run.status === "playing") {
    const guess = run.pocketed.length < pocketed ? run.rounds[run.index].book.name : "Nowhere Diner";
    run = nextRound(answerRound(run, guess, { now: 30_000 }), 0);
  }
  return run;
}

let count = 0;
async function post(pocketed: number, name = "Player", address = `address-${count}`, now?: number, mode: AnswerMode = "type") {
  const id = `run-${count++}`;
  await createRun(id, { mode, run: finishedRun(pocketed) }, now);
  return postScore(id, { name, handle: "" }, address, now);
}
const boards = async (posted: ReturnType<typeof post>) => {
  const result = await posted;
  if ("error" in result) throw new Error(result.error);
  return result.boards;
};
const board = async (posted: ReturnType<typeof post>) => (await boards(posted)).type.rows;

describe("leaderboard", () => {
  it("ranks by score, then by who posted first, and marks the player", async () => {
    await post(2, "Low");
    await post(5, "First");
    const rows = await board(post(5, "Second"));
    expect(rows.map((r) => [r.rank, r.name, r.score, r.isPlayer])).toEqual([
      [1, "First", 350, false], [2, "Second", 350, true], [3, "Low", 140, false],
    ]);
  });

  it("keeps a separate leaderboard for each answer mode", async () => {
    await post(6, "Typist");
    const both = await boards(post(2, "Chooser", undefined, undefined, "choice"));
    expect(both.type.rows).toMatchObject([{ rank: 1, name: "Typist", isPlayer: false }]);
    expect(both.choice.rows).toMatchObject([{ rank: 1, name: "Chooser", isPlayer: true }]);
  });

  it("counts every score for the curve, in its own mode", async () => {
    for (let n = 0; n < LEADERBOARD_SIZE + 2; n++) await post(5);
    await post(2);
    const both = await boards(post(3, "Chooser", undefined, undefined, "choice"));
    expect(both.type.counts).toEqual([{ score: 140, players: 1 }, { score: 350, players: LEADERBOARD_SIZE + 2 }]);
    expect(both.choice.counts).toEqual([{ score: 210, players: 1 }]);
  });

  it("counts every finished game for the curve, posted or not, but not one left partway", async () => {
    const play = async (id: string, guess?: string) => {
      const run = startRun(SAMPLES);
      await createRun(id, { mode: "type", run });
      for (let n = 0; n < 3; n++) {
        await updateRun(id, (saved) => answerRound(saved.run, guess ?? saved.run.rounds[saved.run.index].book.name));
        await updateRun(id, (saved) => nextRound(saved.run));
      }
    };
    await play("skipped", "Nowhere Diner");
    await play("played-again", "Nowhere Diner");
    await play("left-partway");
    expect((await readBoards()).type).toEqual({ rows: [], counts: [{ score: 0, players: 2 }] });
    // Posting one of them later doesn't count it twice.
    const both = await postScore("skipped", { name: "Late", handle: "" }, "x");
    expect(both).toMatchObject({ boards: { type: { rows: [{ name: "Late" }], counts: [{ score: 0, players: 2 }] } } });
  });

  it("adds the player's row when they rank below the top", async () => {
    for (let n = 0; n < LEADERBOARD_SIZE + 2; n++) await post(5);
    const rows = await board(post(1, "Me"));
    expect(rows).toHaveLength(LEADERBOARD_SIZE + 1);
    expect(rows.at(-1)).toMatchObject({ rank: LEADERBOARD_SIZE + 3, name: "Me", isPlayer: true });
  });

  it("posts a run once, and refuses unfinished or unknown runs", async () => {
    await createRun("done", { mode: "type", run: finishedRun(3) });
    await postScore("done", { name: "A", handle: "" }, "x");
    expect(await board(postScore("done", { name: "B", handle: "" }, "x"))).toMatchObject([{ name: "A", score: 210 }]);

    await createRun("unfinished", { mode: "type", run: startRun(SAMPLES) });
    expect(await postScore("unfinished", { name: "A", handle: "" }, "x")).toHaveProperty("error");
    expect(await postScore("made-up", { name: "A", handle: "" }, "x")).toHaveProperty("error");
  });

  it("limits how often one address can post", async () => {
    const now = Date.now();
    for (let n = 0; n < POST_LIMIT; n++) await board(post(1, "A", "same", now));
    expect(await post(1, "A", "same", now)).toHaveProperty("error");
    expect(await post(1, "B", "other", now)).toHaveProperty("boards");
    expect(await post(1, "A", "same", now + POST_LIMIT_MINUTES * 60_000 + 1)).toHaveProperty("boards");
  });
});

it("remembers what each phone has seen, and forgets it when the cookie runs out", async () => {
  const now = Date.now();
  await markSeen("phone-a", "mb-07", now);
  await markSeen("phone-a", "mb-08", now + 1);
  await markSeen("phone-a", "mb-07", now + 2);
  await markSeen("phone-b", "mb-09", now);
  expect(await readSeen("phone-a", now)).toEqual({ "mb-07": now + 2, "mb-08": now + 1 });
  expect(await readSeen("phone-b", now)).toEqual({ "mb-09": now });
  expect(await readSeen("new", now)).toEqual({});
  expect(await readSeen("phone-a", now + (PHONE_MEMORY_DAYS + 1) * 24 * 60 * 60_000)).toEqual({});
});

it("counts one answer when several arrive at once", async () => {
  const run = startRun(SAMPLES);
  await createRun("busy", { mode: "choice", run });
  const answers = await Promise.all(
    run.rounds[0].choices.map((name) => updateRun("busy", (saved) => answerRound(saved.run, name, { mode: "choice" }))),
  );
  const saved = await loadRun("busy");
  expect(saved?.run.result).not.toBeNull();
  // Everyone is told the same thing: whatever the first answer did.
  for (const answer of answers) expect(answer?.run).toEqual(saved?.run);
  expect(await updateRun("made-up", (saved) => saved.run)).toBeNull();
});

it("counts a button once per finished game, and ignores anything else", async () => {
  await post(1);
  const id = `run-${count - 1}`;
  await createRun("unfinished", { mode: "type", run: startRun(SAMPLES) });
  const send = async (body: string) => (await sendTap(new Request("http://x/api/tap", { method: "POST", body }))).status;
  const tap = (runId: unknown, name: unknown) => send(JSON.stringify({ runId, tap: name }));
  expect([await tap(id, "share-game"), await tap(id, "share-game"), await tap(id, "play-again")]).toEqual([204, 204, 204]);
  expect([await tap("unfinished", "share-game"), await tap("made-up", "share-game")]).toEqual([204, 204]);
  expect([await tap(id, "other"), await tap(5, "share-game"), await send("not json"), await send("null")]).toEqual([400, 400, 400, 400]);
  await saveTap(id, "share-game");
  const db = await (globalThis as unknown as { gameDb: Promise<import("@libsql/client").Client> }).gameDb;
  const { rows } = await db.execute("SELECT run_id, tap FROM taps WHERE run_id <> '' ORDER BY tap");
  expect(rows.map((row) => [row.run_id, row.tap])).toEqual([[id, "play-again"], [id, "share-game"]]);
  expect((await db.execute("SELECT COUNT(*) AS n FROM started")).rows[0].n).toBe(2);
});

describe("guest book", () => {
  it("needs only a name, and tidies spaces", () => {
    expect(checkSignature("  Diner   Dan ", "")).toEqual({ name: "Diner Dan", handle: "" });
    expect(checkSignature(" \u200b ", "@x")).toEqual({ error: "Add a name to post your score." });
  });

  it("rejects long and offensive entries, but not innocent names", () => {
    expect(checkSignature("a".repeat(21), "")).toHaveProperty("error");
    expect(checkSignature("Dan", "a".repeat(31))).toHaveProperty("error");
    expect(checkSignature("sh1t", "")).toHaveProperty("error");
    expect(checkSignature("Dan", "@fuckyou")).toHaveProperty("error");
    for (const name of ["Cassandra", "Priya", "Diya", "Hancock", "José", "美咲"]) {
      expect(checkSignature(name, "")).toEqual({ name, handle: "" });
    }
  });
});

it("never sends the answer before the round is answered", () => {
  let run = startRun(SAMPLES);
  for (let n = 0; n < run.rounds.length; n++) {
    const { book } = run.rounds[run.index];
    const before = viewRun("id", "type", run, (id, version) => `${id}-${version}`);
    expect(before.answer).toBeNull();
    expect(JSON.stringify({ ...before, pocketed: [] })).not.toContain(book.name);
    expect(before.cover).toBe(`${book.id}-${run.rounds[n].level}`);
    run = answerRound(run, book.name);
    expect(viewRun("id", "type", run, (id, version) => `${id}-${version}`).answer?.name).toBe(book.name);
    run = nextRound(run);
  }
});
