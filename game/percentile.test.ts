import { expect, it } from "vitest";
import { percentBeaten, wholePercent, type ScoreCounts } from "./percentile";

const counts: ScoreCounts = [{ score: 0, players: 2 }, { score: 80, players: 3 }, { score: 250, players: 1 }];

it("compares the player with everyone else, and doesn't count ties as wins", () => {
  // One of the three players with 80 is the player.
  expect([0, 80, 100, 250].map((score) => percentBeaten(counts, score, 80))).toEqual([0, 40, 80, 80]);
  expect([0, 80, 100, 250, 1500].map((score) => Math.round(percentBeaten(counts, score)))).toEqual([0, 33, 83, 83, 100]);
});

it("gives the only top scorer 100%, and copes with one or no scores", () => {
  expect(percentBeaten(counts, 250, 250)).toBe(100);
  expect(percentBeaten([{ score: 80, players: 1 }], 80, 80)).toBe(0);
  expect(percentBeaten([], 500)).toBe(0);
});

it("rounds without claiming a clean sweep or a shutout", () => {
  expect([0, 0.2, 1, 57.9, 99.9, 100].map(wholePercent)).toEqual([0, 1, 1, 57, 99, 100]);
});
