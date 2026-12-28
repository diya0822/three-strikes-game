import type { Level } from "./config";
import { isLastRound, type Picture, type Run } from "./run";

export type AnswerMode = "choice" | "type";

/** Returns a matchbook photo as a data URL. "answer" is the clear cover, and "small" is the same one for the results. */
export type ReadPhoto = (id: string, version: Picture | "answer" | "small") => string;

type Place = { name: string; neighborhood: string };

/** What the browser is told about a run. The answer stays out of it until the round is answered. */
export type RunView = {
  id: string;
  mode: AnswerMode;
  roundNumber: number;
  /** In points. */
  score: number;
  lives: number;
  status: Run["status"];
  result: Run["result"];
  won: Run["won"];
  isLast: boolean;
  /** The next round's level, once this one is answered, if it's different from this round's. */
  levelUp: Level | null;
  paused: boolean;
  /** A picture, as a data URL, that shows only what this round allows. */
  cover: string;
  /** Empty in free type, so the names can't be looked up. */
  choices: string[];
  answer: Place | null;
  /** Empty until the run is over, because only the results show it. */
  pocketed: (Place & { cover: string })[];
};

/**
 * What comes back from a guess: the updated run, a name it was probably meant to be, or just a prompt to check
 * the spelling, with any seconds added to the clock. Only the first one can cost a life.
 */
export type AnswerReply = { run: RunView } | { suggestion: string } | { checkSpelling: { extraSeconds: number } };

export function viewRun(id: string, mode: AnswerMode, run: Run, readPhoto: ReadPhoto): RunView {
  const { book, level, picture, choices } = run.rounds[run.index];
  const next = run.rounds[run.index + 1];
  return {
    id,
    mode,
    roundNumber: run.index + 1,
    score: run.score,
    lives: run.lives,
    status: run.status,
    result: run.result,
    won: run.won,
    paused: typeof run.pausedAt === "number",
    levelUp: run.result && run.status === "playing" && next && next.level !== level ? next.level : null,
    isLast: run.result !== null && isLastRound(run),
    cover: readPhoto(book.id, run.result ? "answer" : picture),
    choices: mode === "choice" ? choices : [],
    answer: run.result ? { name: book.name, neighborhood: book.neighborhood } : null,
    pocketed:
      run.status === "over"
        ? run.pocketed.map(({ id, name, neighborhood }) => ({ name, neighborhood, cover: readPhoto(id, "small") }))
        : [],
  };
}
