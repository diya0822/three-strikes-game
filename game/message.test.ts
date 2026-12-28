import { expect, it } from "vitest";
import { shareMessage } from "./message";

it("says how many the player got right", () => {
  expect(shareMessage(7)).toBe("Just played this matchbook guessing game and got 7 right. Can you beat me?");
  expect(shareMessage(0)).toBe("Just played this matchbook guessing game and got none right lol. Can you beat me?");
});
