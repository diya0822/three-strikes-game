/** The buttons counted after a game, so it's clear how many players share it or move on. */
export const TAPS = [
  "see-leaderboard",
  "skip-name",
  "share-game",
  /** The phone's share menu says the message went somewhere. Copying it or opening a text can't be confirmed. */
  "share-game-sent",
  "share-results",
  "share-story",
  "save-picture",
  "play-again",
] as const;

export type Tap = (typeof TAPS)[number];

export const isTap = (name: unknown): name is Tap => TAPS.includes(name as Tap);
