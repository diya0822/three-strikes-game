import { isBlankGuess, isRightName } from "./answers";
import {
  CHOICES_PER_ROUND,
  EXTRA_SECONDS,
  GUESS_SECONDS,
  LATE_ALLOWANCE_MS,
  levelForRound,
  LIVES,
  LOW_SECONDS,
  MAX_ROUNDS,
  POINTS,
  type Level,
} from "./config";
import type { Matchbook } from "./matchbooks";
import type { AnswerMode } from "./view";

/** Which picture a round shows: the level's own, or the one from the matchbook's second photo. */
export type Picture = Level | `${Level}-2`;

export type Round = { book: Matchbook; level: Level; picture: Picture; choices: string[] };

export type Run = {
  rounds: Round[];
  /** Position in `rounds`, from 0. */
  index: number;
  /** When the current round was dealt, in milliseconds. */
  roundStartedAt: number;
  /** Time added to the current round to fix a misspelling. */
  extraSeconds: number;
  /** When the player paused, in milliseconds, or null while the clock is running. */
  pausedAt: number | null;
  /** In points. The number of right answers is the length of `pocketed`. */
  score: number;
  lives: number;
  pocketed: Matchbook[];
  /** null until the current round is answered. "late" means the time ran out. */
  result: "right" | "wrong" | "late" | null;
  /** The points the current round earned, or null unless it was answered right. */
  won: { base: number; bonus: number } | null;
  status: "playing" | "over";
};

type Random = () => number;

function shuffle<T>(items: readonly T[], random: Random): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

/** Every picture a matchbook has for a level. Most have one, and some have none. */
export function picturesFor(book: Matchbook, level: Level): Picture[] {
  return [
    ...(book.levels.includes(level) ? [level] : []),
    ...(book.secondView?.includes(level) ? [`${level}-2` as const] : []),
  ];
}

/** When each matchbook was last seen on this phone, by id. Ones it has never seen are left out. */
export type LastSeen = Readonly<Record<string, number>>;

/**
 * Picks a different matchbook for each round, using only ones that have a picture for that round's level.
 * It places the matchbooks this phone has never seen first, then the ones it saw longest ago.
 * If a matchbook's rounds are all taken, one already placed moves to another round when it can.
 */
function dealBooks(
  books: readonly Matchbook[],
  levels: Level[],
  random: Random,
  lastSeen: LastSeen,
): (Matchbook | undefined)[] {
  const order = shuffle(books, random).sort((a, b) => (lastSeen[a.id] ?? 0) - (lastSeen[b.id] ?? 0));
  const dealt: (Matchbook | undefined)[] = levels.map(() => undefined);

  function place(book: Matchbook, tried: Set<number>): boolean {
    const suitable = shuffle([...levels.keys()], random).filter((round) => picturesFor(book, levels[round]).length > 0);
    // Take an empty round if there is one, before moving anything.
    suitable.sort((a, b) => Number(dealt[a] !== undefined) - Number(dealt[b] !== undefined));
    for (const round of suitable) {
      if (tried.has(round)) continue;
      tried.add(round);
      const placed = dealt[round];
      if (!placed || place(placed, tried)) {
        dealt[round] = book;
        return true;
      }
    }
    return false;
  }

  for (const book of order) place(book, new Set());
  return dealt;
}

/** Deals a whole run up front, so everything after this is predictable and easy to test. */
export function startRun(
  books: readonly Matchbook[],
  random: Random = Math.random,
  now = Date.now(),
  lastSeen: LastSeen = {},
): Run {
  if (books.length === 0) throw new Error("A run needs at least one matchbook.");
  const levels = Array.from({ length: Math.min(books.length, MAX_ROUNDS) }, (_, i) => levelForRound(i + 1));
  const dealt = dealBooks(books, levels, random, lastSeen).flatMap((book, i) => (book ? [{ book, level: levels[i] }] : []));
  const rounds = dealt.map(({ book, level }, i) => {
    // Matchbooks still to come make the best wrong answers: the player can't rule them out yet.
    const toCome = dealt.slice(i + 1).map((round) => round.book);
    const others = books.filter((other) => other !== book && !toCome.includes(other));
    const wrong = [...shuffle(toCome, random), ...shuffle(others, random)]
      .slice(0, CHOICES_PER_ROUND - 1)
      .map((other) => other.name);
    const [picture] = shuffle(picturesFor(book, level), random);
    return { book, level, picture, choices: shuffle([book.name, ...wrong], random) };
  });
  return { rounds, index: 0, roundStartedAt: now, extraSeconds: 0, pausedAt: null, score: 0, lives: LIVES, pocketed: [], result: null, won: null, status: "playing" };
}

/** Costs a life. Losing the last one ends the run at once, without waiting for the player to move on. */
function miss(run: Run, result: "wrong" | "late"): Run {
  const lives = run.lives - 1;
  return { ...run, result, lives, status: lives > 0 ? "playing" : "over" };
}

const isPaused = (run: Run) => typeof run.pausedAt === "number";

/** For when the player's countdown reaches zero. */
export function runOutOfTime(run: Run): Run {
  return run.status === "over" || run.result || isPaused(run) ? run : miss(run, "late");
}

type Clock = {
  mode?: AnswerMode;
  now?: number;
  /** What the player's countdown said when they answered. */
  shown?: number;
};

const msLeft = (run: Run, { mode = "type", now = Date.now() }: Clock) =>
  run.roundStartedAt + (GUESS_SECONDS[mode] + run.extraSeconds) * 1000 - now;

const isTooLate = (run: Run, clock: Clock) => msLeft(run, clock) < -LATE_ALLOWANCE_MS;

/**
 * Seconds left on the countdown. The player's own clock starts a little after the server's, so theirs is used,
 * but only within the late allowance. That way the bonus matches what they saw, and can't be made up.
 */
export function secondsLeft(run: Run, clock: Clock = {}): number {
  const left = msLeft(run, clock) / 1000;
  const fewest = Math.max(0, Math.ceil(left));
  if (!Number.isInteger(clock.shown)) return fewest;
  const most = Math.min(GUESS_SECONDS[clock.mode ?? "type"], Math.max(0, Math.ceil(left + LATE_ALLOWANCE_MS / 1000)));
  return Math.max(fewest, Math.min(most, clock.shown!));
}

/** For a guess that looks misspelled: adds time to fix it if the clock is nearly out, once per round. */
export function allowSpellingFix(run: Run, clock: Clock = {}): Run {
  if (run.extraSeconds > 0 || secondsLeft(run, clock) > LOW_SECONDS) return run;
  return { ...run, extraSeconds: EXTRA_SECONDS };
}

/** True while a guess would still count. */
export const canAnswer = (run: Run, clock: Clock = {}) => run.status === "playing" && !run.result && !isPaused(run) && !isTooLate(run, clock);

/** Stops the clock, unless the round is already answered or out of time. */
export function pauseRun(run: Run, clock: Clock = {}): Run {
  return canAnswer(run, clock) ? { ...run, pausedAt: clock.now ?? Date.now() } : run;
}

/** Starts the clock again from where it stopped. */
export function resumeRun(run: Run, now = Date.now()): Run {
  if (run.pausedAt === null || !isPaused(run)) return run;
  return { ...run, roundStartedAt: run.roundStartedAt + now - run.pausedAt, pausedAt: null };
}

export function answerRound(run: Run, guess: string, clock: Clock = {}): Run {
  if (run.status === "over" || run.result || isPaused(run) || isBlankGuess(guess)) return run;
  if (isTooLate(run, clock)) return miss(run, "late");
  const { book } = run.rounds[run.index];
  if (!isRightName(guess, book)) return miss(run, "wrong");
  const mode = clock.mode ?? "type";
  const { base, bonus, within } = POINTS[mode];
  const won = { base, bonus: secondsLeft(run, clock) > GUESS_SECONDS[mode] - within ? bonus : 0 };
  return {
    ...run,
    result: "right",
    won,
    score: run.score + won.base + won.bonus,
    pocketed: [...run.pocketed, book],
  };
}

/** True on the final matchbook, when there is nothing to move on to but the results. */
export const isLastRound = (run: Run) => run.index === run.rounds.length - 1;

export function nextRound(run: Run, now = Date.now()): Run {
  if (run.status === "over" || !run.result) return run;
  if (isLastRound(run)) return { ...run, status: "over" };
  return { ...run, index: run.index + 1, roundStartedAt: now, extraSeconds: 0, result: null, won: null };
}
