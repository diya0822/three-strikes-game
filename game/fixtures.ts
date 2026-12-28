import type { Matchbook } from "./matchbooks";

/** Made-up matchbooks that work on every level, for the tests only. */
export const SAMPLES: Matchbook[] = [
  ["Lemon Tree Table", "Nolita"],
  ["Pearl & Tide", "West Village"],
  ["Moonlight Noodle", "Chinatown"],
  ["Little Cherry", "Bushwick"],
  ["The Red Door", "Harlem"],
  ["Star & Anchor", "Red Hook"],
].map(([name, neighborhood], i) => ({
  id: `sample-${i + 1}`,
  name,
  acceptedSpellings: name === "Moonlight Noodle" ? ["Moonlight Noodles"] : [],
  neighborhood,
  levels: ["easy", "medium", "hard"],
}));
