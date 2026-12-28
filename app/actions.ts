"use server";

import { randomUUID } from "node:crypto";
import { headers } from "next/headers";
import { looksMisspelled, suggestName } from "@/game/answers";
import { MATCHBOOKS } from "@/game/matchbooks";
import { allowSpellingFix, answerRound, canAnswer, nextRound, pauseRun, resumeRun, runOutOfTime, startRun, type Run } from "@/game/run";
import { viewRun, type AnswerMode, type AnswerReply, type RunView } from "@/game/view";
import { checkSignature } from "@/server/names";
import { readPhone, rememberPhone } from "@/server/phone";
import { readPhoto } from "@/server/photos";
import {
  createRun,
  markSeen,
  postScore,
  readBoards,
  readSeen,
  updateRun,
  type Boards,
  type PostResult,
  type SavedRun,
} from "@/server/store";

// Anyone can call these with any values, so each one checks what it's given.

export async function startGame(mode: AnswerMode): Promise<RunView> {
  if (mode !== "choice" && mode !== "type") throw new Error("Unknown answer mode.");
  const id = randomUUID();
  const phone = await rememberPhone();
  const run = startRun(MATCHBOOKS, Math.random, Date.now(), await readSeen(phone));
  await Promise.all([createRun(id, { mode, run }), markSeen(phone, run.rounds[0].book.id)]);
  return viewRun(id, mode, run, readPhoto);
}

/** Changes a run only if the player is still on the round they acted on, so repeats do nothing. */
async function changeRun(id: string, roundNumber: number, change: (run: Run, mode: AnswerMode) => Run): Promise<SavedRun> {
  const saved = await updateRun(String(id), ({ run, mode }) => (run.index + 1 === roundNumber ? change(run, mode) : run));
  if (!saved) throw new Error("Run not found.");
  return saved;
}

const view = (id: string, { mode, run }: SavedRun) => viewRun(id, mode, run, readPhoto);

/**
 * `shown` is what the player's countdown says, which decides the bonus for speed.
 * Pass `asTyped` once the player has seen a note about their spelling and kept it, to count the guess as they wrote it.
 */
export async function submitAnswer(
  id: string,
  roundNumber: number,
  guess: string,
  shown: number,
  asTyped = false,
): Promise<AnswerReply> {
  const text = String(guess).slice(0, 60);
  const suggestion = asTyped ? null : suggestName(text, MATCHBOOKS);
  if (suggestion) return { suggestion };

  if (!asTyped && looksMisspelled(text, MATCHBOOKS)) {
    const fix: { extraSeconds?: number } = {};
    await changeRun(id, roundNumber, (run, mode) => {
      delete fix.extraSeconds;
      if (!canAnswer(run, { mode })) return run;
      const next = allowSpellingFix(run, { mode, shown });
      fix.extraSeconds = next.extraSeconds - run.extraSeconds;
      return next;
    });
    if (fix.extraSeconds !== undefined) return { checkSpelling: { extraSeconds: fix.extraSeconds } };
  }
  return { run: view(id, await changeRun(id, roundNumber, (run, mode) => answerRound(run, text, { mode, shown }))) };
}

export async function giveUpRound(id: string, roundNumber: number): Promise<RunView> {
  return view(id, await changeRun(id, roundNumber, runOutOfTime));
}

export async function pauseRound(id: string, roundNumber: number): Promise<RunView> {
  return view(id, await changeRun(id, roundNumber, (run, mode) => pauseRun(run, { mode })));
}

export async function resumeRound(id: string, roundNumber: number): Promise<RunView> {
  return view(id, await changeRun(id, roundNumber, (run) => resumeRun(run)));
}

export async function goToNextRound(id: string, roundNumber: number): Promise<RunView> {
  const phone = await readPhone();
  const saved = await changeRun(id, roundNumber, (run) => nextRound(run));
  const { index, rounds } = saved.run;
  if (phone && index + 1 > roundNumber) await markSeen(phone, rounds[index].book.id);
  return view(id, saved);
}

export async function seeBoards(): Promise<Boards> {
  return readBoards();
}

export async function signGuestBook(id: string, name: string, handle: string): Promise<PostResult> {
  const signature = checkSignature(name, handle);
  if ("error" in signature) return signature;
  const address = (await headers()).get("x-forwarded-for")?.split(",")[0].trim() || "unknown";
  return postScore(String(id), signature, address);
}
