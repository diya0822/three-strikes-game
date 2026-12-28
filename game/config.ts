import type { AnswerMode } from "./view";

/** Every number you might want to tune lives in this file. */

export const LIVES = 3;
export const CHOICES_PER_ROUND = 4;

/** How long the player has for each guess in each answer mode. Running out counts as a miss. */
export const GUESS_SECONDS: Record<AnswerMode, number> = { type: 25, choice: 15 };
/** The countdown turns red and pulses once it shows this many seconds. */
export const HURRY_SECONDS: Record<AnswerMode, number> = { type: 10, choice: 8 };
/** The server's own clock allows this much extra, for the lit match and slow connections. */
export const LATE_ALLOWANCE_MS = 5000;

/** What a right answer earns: `base` points, plus `bonus` for answering in less than `within` seconds. */
export const POINTS: Record<AnswerMode, { base: number; bonus: number; within: number }> = {
  type: { base: 70, bonus: 30, within: 15 },
  choice: { base: 85, bonus: 15, within: 8 },
};

/** How many typos free type will still offer a correction for, by the length of the name without spaces or "The". */
export function typosAllowed(nameLength: number): number {
  if (nameLength <= 4) return 0;
  if (nameLength <= 8) return 1;
  if (nameLength <= 11) return 2;
  return 3;
}

/**
 * How many typos still look like a try at the name. Past `typosAllowed`, the player is asked to check
 * their spelling, without being told which restaurant it's close to.
 */
export function typosWorthChecking(nameLength: number): number {
  if (nameLength <= 4) return 1;
  if (nameLength <= 6) return 2;
  if (nameLength <= 8) return 3;
  if (nameLength <= 11) return 4;
  return 5;
}
/** If the clock shows this much or less when that happens, the player gets extra time, once per matchbook. */
export const LOW_SECONDS = 3;
export const EXTRA_SECONDS = 5;

/** Short pauses that let a press register before the screen changes. Fade lengths are at the top of globals.css. */
export const ANSWER_DELAY_MS = 180;
export const NEXT_DELAY_MS = 140;

/**
 * What the cover shows before the player answers:
 * - "easy": the whole matchbook, with the restaurant's name blurred
 * - "medium": one large detail
 * - "hard": one small detail
 */
export type Level = "easy" | "medium" | "hard";

/** Each level applies from its round until the next one starts. */
export const DIFFICULTY_LADDER: { fromRound: number; level: Level }[] = [
  { fromRound: 1, level: "easy" },
  { fromRound: 6, level: "medium" },
  { fromRound: 11, level: "hard" },
];
/** A game is this long, or shorter if there aren't enough matchbooks. */
export const MAX_ROUNDS = 15;

/** The most points a game can earn, which is where the leaderboard's curve ends. */
export const MAX_POINTS = MAX_ROUNDS * Math.max(POINTS.type.base + POINTS.type.bonus, POINTS.choice.base + POINTS.choice.bonus);

export function levelForRound(round: number): Level {
  let level = DIFFICULTY_LADDER[0].level;
  for (const step of DIFFICULTY_LADDER) {
    if (round >= step.fromRound) level = step.level;
  }
  return level;
}

/** The game's web address, shown on the picture people share and sent as the link in messages. Fill it in once the game is online, such as "threestrikes.nyc". */
export const SHARE_ADDRESS = "play-three-strikes.vercel.app";

/** Guest book and leaderboard. */
export const NAME_MAX = 20;
export const HANDLE_MAX = 30;
export const LEADERBOARD_SIZE = 10;
/** One internet connection can post this many scores in this many minutes. */
export const POST_LIMIT = 10;
export const POST_LIMIT_MINUTES = 10;

/** The match lights after this much sideways travel over the striker, whichever is less. */
export const STRIKE_PX = 140;
export const STRIKE_SHARE_OF_WIDTH = 0.4;
/** How long the lit match shows before play starts, and how long "Burned out" stays up. */
export const LIT_MS = 1100;
export const BURNED_OUT_MS = 5000;
/** How long "You made it to level 2" stays up, unless the player taps to move on. */
export const LEVEL_UP_MS = 2800;
