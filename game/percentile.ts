/** How many finished games ended on each score, lowest first. Each one counts as a player. Scores nobody has are left out. */
export type ScoreCounts = { score: number; players: number }[];

/**
 * The percent of players that a score beats. A tie isn't a win.
 * Give the player's own score to leave it out, so they're only compared with everyone else.
 */
export function percentBeaten(counts: ScoreCounts, score: number, ownScore?: number): number {
  let below = 0;
  let total = ownScore === undefined ? 0 : -1;
  for (const { score: other, players } of counts) {
    total += players;
    if (other < score) below += players;
  }
  if (ownScore !== undefined && ownScore < score) below -= 1;
  return total > 0 ? (below / total) * 100 : 0;
}

/** A whole number that never rounds up to "beat everyone", or down to "beat no one". */
export function wholePercent(percent: number): number {
  return percent > 0 && percent < 1 ? 1 : Math.floor(percent + 1e-9);
}
