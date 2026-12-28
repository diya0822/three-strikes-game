import { existsSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { isBlankGuess, isRightName, looksMisspelled, suggestName } from "./answers";
import { EXTRA_SECONDS, GUESS_SECONDS, LATE_ALLOWANCE_MS, levelForRound, MAX_POINTS, MAX_ROUNDS } from "./config";
import { SAMPLES } from "./fixtures";
import { MATCHBOOKS, type Matchbook } from "./matchbooks";
import { viewRun } from "./view";
import { allowSpellingFix, answerRound, canAnswer, nextRound, pauseRun, picturesFor, resumeRun, runOutOfTime, secondsLeft, startRun, type Run } from "./run";

const photo = (id: string, version: string) => `${id}-${version}`;

const book = (name: string) => SAMPLES.find((b) => b.name === name)!;
const right = (run: Run, clock?: Parameters<typeof answerRound>[2]) => answerRound(run, run.rounds[run.index].book.name, clock);
const wrong = (run: Run) => answerRound(run, "Nowhere Diner");

describe("spelling rules", () => {
  it.each([
    ["the red door", "The Red Door"],
    ["RED DOOR", "The Red Door"],
    ["thereddoor", "The Red Door"],
    ["  The  Red-Door! ", "The Red Door"],
    ["pearl and tide", "Pearl & Tide"],
    ["Pearl&Tide", "Pearl & Tide"],
    ["the pearl & tide", "Pearl & Tide"],
    ["Moonlight Noodles", "Moonlight Noodle"],
    ["mOONLIGHT nOODLE", "Moonlight Noodle"],
    ["star anchor", "Star & Anchor"],
  ])("accepts %j for %s as spelled correctly", (guess, name) => {
    expect(isRightName(guess, book(name))).toBe(true);
    expect(suggestName(guess, SAMPLES)).toBeNull();
  });

  it.each([
    ["red dor", "The Red Door"],
    ["teh red door", "The Red Door"],
    ["lemmon tree tabel", "Lemon Tree Table"],
    ["perl and tide", "Pearl & Tide"],
    ["purl & tied", "Pearl & Tide"],
    ["Little Chery", "Little Cherry"],
    ["moonlite noodle", "Moonlight Noodle"],
    ["star and ancor", "Star & Anchor"],
  ])("suggests a correction for %j, %s, without accepting it", (guess, name) => {
    expect(isRightName(guess, book(name))).toBe(false);
    expect(suggestName(guess, SAMPLES)).toBe(name);
  });

  it.each([
    ["Red", "The Red Door"],
    ["the", "The Red Door"],
    ["", "The Red Door"],
    ["blue door", "The Red Door"],
    ["lemon", "Lemon Tree Table"],
    ["little", "Little Cherry"],
    ["moon noodle", "Moonlight Noodle"],
  ])("rejects %j for %s", (guess, name) => {
    expect(isRightName(guess, book(name))).toBe(false);
    expect(suggestName(guess, SAMPLES)).toBeNull();
  });

  it("never accepts one sample's name for another", () => {
    for (const a of SAMPLES) {
      for (const b of SAMPLES) expect(isRightName(a.name, b)).toBe(a === b);
    }
  });

  it("suggests the closest of two similar restaurants, whichever one is the answer", () => {
    const harbor = { ...SAMPLES[0], id: "x", name: "Harbor Grill" };
    const arbor = { ...SAMPLES[0], id: "y", name: "Arbor Grill" };
    expect(suggestName("arbor grill", [harbor, arbor])).toBeNull();
    expect(suggestName("arbor gril", [harbor, arbor])).toBe("Arbor Grill");
    expect(suggestName("harbor gril", [harbor, arbor])).toBe("Harbor Grill");
  });

  it("treats punctuation alone as blank", () => {
    expect(isBlankGuess(" ?! ")).toBe(true);
    expect(isBlankGuess("a")).toBe(false);
  });
});

describe("spelling prompt", () => {
  it.each(["cornre stoptw", "cornir stowwe", "blahtzzer", "paradyce lsotss", "sant ambrosiaa", "jefrys grocrys"])(
    "asks for a check on %j, without a suggestion",
    (guess) => {
      expect(suggestName(guess, MATCHBOOKS)).toBeNull();
      expect(looksMisspelled(guess, MATCHBOOKS)).toBe(true);
    },
  );

  it.each(["corner store", "cornr store", "Nowhere Diner", "corner", "Katz's Delicatessen", "?!", ""])("doesn't ask for %j", (guess) => {
    expect(looksMisspelled(guess, MATCHBOOKS)).toBe(false);
  });

  it("adds five seconds only when the clock is at 3 or less, and only once", () => {
    const start = startRun(SAMPLES, Math.random, 0);
    expect(allowSpellingFix(start, { now: 26_000 })).toBe(start);
    const fixed = allowSpellingFix(start, { now: 27_500 });
    expect(fixed.extraSeconds).toBe(EXTRA_SECONDS);
    expect(allowSpellingFix(fixed, { now: 33_000 })).toBe(fixed);
    // The player gets the whole five seconds, on the server's clock too.
    const limit = 35_000 + LATE_ALLOWANCE_MS;
    expect(canAnswer(fixed, { now: limit })).toBe(true);
    expect(canAnswer(fixed, { now: limit + 1 })).toBe(false);
    expect(right(fixed, { now: 31_000 })).toMatchObject({ score: 70, won: { base: 70, bonus: 0 } });
    expect(nextRound(right(fixed, { now: 31_000 })).extraSeconds).toBe(0);
  });
});

describe("pausing", () => {
  const start = startRun(SAMPLES, Math.random, 0);

  it("stops the clock for as long as the pause lasts", () => {
    const paused = pauseRun(start, { now: 10_000 });
    const back = resumeRun(paused, 500_000);
    expect(secondsLeft(back, { now: 505_000 })).toBe(15);
    expect(right(back, { now: 504_000 }).won?.bonus).toBe(30);
    expect(runOutOfTime(back)).toMatchObject({ result: "late" });
    expect(resumeRun(back)).toBe(back);
  });

  it("takes no answers and no lives while paused, and can't restart a pause", () => {
    const paused = pauseRun(start, { now: 10_000 });
    expect(right(paused)).toBe(paused);
    expect(runOutOfTime(paused)).toBe(paused);
    expect(pauseRun(paused, { now: 20_000 })).toBe(paused);
  });

  it("can't bring back time that already ran out", () => {
    expect(pauseRun(start, { now: 30_000 + LATE_ALLOWANCE_MS + 1 })).toBe(start);
    const answered = right(start, { now: 0 });
    expect(pauseRun(answered, { now: 0 })).toBe(answered);
  });
});

describe("points", () => {
  const start = startRun(SAMPLES, Math.random, 0);

  it("gives 70 in free type, plus 30 under 15 seconds", () => {
    const score = (now: number) => right(start, { now }).score;
    expect([0, 14_900, 15_000, 29_000].map(score)).toEqual([100, 100, 70, 70]);
  });

  it("gives 85 in multiple choice, plus 15 under 8 seconds", () => {
    const score = (now: number) => right(start, { mode: "choice", now }).score;
    expect([0, 7900, 8000, 14_000].map(score)).toEqual([100, 100, 85, 85]);
    expect(MAX_POINTS).toBe(1500);
  });

  it("adds up over a run, and gives nothing for a miss", () => {
    const second = nextRound(right(start, { now: 20_000 }), 20_000);
    expect(right(second, { now: 25_000 }).score).toBe(70 + 100);
    expect(wrong(second)).toMatchObject({ score: 70, won: null });
    expect(runOutOfTime(second)).toMatchObject({ score: 70, won: null });
  });

  it("uses the clock the player saw, but not a made-up one", () => {
    const shown = (seconds: number) => secondsLeft(start, { now: 20_000, shown: seconds });
    expect([11, 999, -5, NaN, 11.5].map(shown)).toEqual([11, 15, 10, 10, 10]);
    // The server says 15.5 seconds went by, but the player saw 14.
    expect(right(start, { now: 15_500, shown: 16 }).won?.bonus).toBe(30);
    expect(right(start, { now: 25_000, shown: 30 }).won?.bonus).toBe(0);
  });
});

describe("dealing a run", () => {
  it("uses every matchbook once, with four different choices that include the answer", () => {
    for (let n = 0; n < 200; n++) {
      const run = startRun(SAMPLES);
      expect(new Set(run.rounds.map((r) => r.book.id)).size).toBe(6);
      for (const { book, choices } of run.rounds) {
        expect(new Set(choices).size).toBe(4);
        expect(choices).toContain(book.name);
      }
    }
  });

  it("puts the answer in every position over many runs", () => {
    const seen = new Set<number>();
    for (let n = 0; n < 200; n++) {
      const { book, choices } = startRun(SAMPLES).rounds[0];
      seen.add(choices.indexOf(book.name));
    }
    expect(seen.size).toBe(4);
  });
});

describe("playing a run", () => {
  it("pockets six in a perfect run, then ends", () => {
    let run = startRun(SAMPLES);
    for (let n = 0; n < 6; n++) run = nextRound(right(run));
    expect(run).toMatchObject({ status: "over", lives: 3 });
    expect(run.pocketed).toHaveLength(6);
  });

  it("ends the moment the third life is lost", () => {
    let run = startRun(SAMPLES);
    run = nextRound(wrong(run));
    run = nextRound(right(run));
    run = nextRound(wrong(run));
    run = wrong(run);
    expect(run).toMatchObject({ status: "over", result: "wrong", lives: 0, index: 3 });
    expect(run.pocketed).toHaveLength(1);
    expect(nextRound(run)).toBe(run);
  });

  it("counts a misspelled guess as a miss when it's submitted as typed", () => {
    const start = startRun([book("The Red Door")]);
    expect(answerRound(start, "red dor")).toMatchObject({ result: "wrong", lives: 2 });
  });

  it("takes a life when the time runs out, once per round", () => {
    const late = runOutOfTime(startRun(SAMPLES));
    expect(late).toMatchObject({ result: "late", lives: 2, score: 0, status: "playing" });
    expect(runOutOfTime(late)).toBe(late);
    const second = runOutOfTime(nextRound(late));
    expect(runOutOfTime(nextRound(second))).toMatchObject({ lives: 0, status: "over" });
  });

  it("turns down a right answer sent long after the time, on every round", () => {
    const limit = GUESS_SECONDS.type * 1000 + LATE_ALLOWANCE_MS;
    const answer = (run: Run, now: number) => right(run, { now });
    const start = startRun(SAMPLES, Math.random, 1000);
    expect(answer(start, 1000 + limit + 1)).toMatchObject({ result: "late", lives: 2, score: 0 });
    const inTime = answer(start, 1000 + limit);
    expect(inTime).toMatchObject({ result: "right", lives: 3, score: 70 });
    expect(answer(nextRound(inTime, 90_000), 90_000 + limit)).toMatchObject({ result: "right", score: 140 });
  });

  it("gives multiple choice less time", () => {
    const start = startRun(SAMPLES, Math.random, 0);
    const answer = (now: number) => right(start, { mode: "choice", now }).result;
    expect(GUESS_SECONDS.choice).toBe(15);
    expect(answer(15_000 + LATE_ALLOWANCE_MS)).toBe("right");
    expect(answer(15_000 + LATE_ALLOWANCE_MS + 1)).toBe("late");
  });

  it("ignores blank guesses, second answers and skipping ahead", () => {
    const run = startRun(SAMPLES);
    expect(answerRound(run, "  ")).toBe(run);
    expect(nextRound(run)).toBe(run);
    const answered = wrong(run);
    expect(right(answered)).toBe(answered);
  });
});

it("follows the difficulty ladder", () => {
  expect([1, 5, 6, 10, 11, 15].map(levelForRound)).toEqual([
    "easy", "easy", "medium", "medium", "hard", "hard",
  ]);
});

describe("skipping matchbooks a phone has seen", () => {
  const seenIn = (runs: Run[]) =>
    Object.fromEntries(runs.flatMap((run, n) => run.rounds.map((r, i) => [r.book.id, (n + 1) * 1000 + i])));

  it("repeats nothing in the second game, and still fills every round", () => {
    for (let n = 0; n < 300; n++) {
      const first = startRun(MATCHBOOKS);
      const second = startRun(MATCHBOOKS, Math.random, Date.now(), seenIn([first]));
      const before = first.rounds.map((r) => r.book.id);
      expect(second.rounds).toHaveLength(MAX_ROUNDS);
      expect(second.rounds.filter((r) => before.includes(r.book.id))).toEqual([]);
    }
  });

  it("brings back the ones seen longest ago once the new ones run out", () => {
    const books = SAMPLES.slice(0, 5).map((b) => ({ ...b, levels: ["easy" as const] }));
    const extra = { ...books[0], id: "extra", name: "Extra" };
    const lastSeen = { [books[0].id]: 50, [books[1].id]: 20, [books[2].id]: 40, [books[3].id]: 30, [books[4].id]: 10 };
    const ids = startRun([...books, extra], Math.random, Date.now(), lastSeen).rounds.map((r) => r.book.id);
    // Five rounds and six matchbooks, so only the most recent one sits out.
    expect(ids.sort()).toEqual([extra.id, ...books.slice(1).map((b) => b.id)].sort());
  });

  it("moves matchbooks between levels rather than repeat one", () => {
    const make = (id: string, levels: Matchbook["levels"]) => ({ ...SAMPLES[0], id, name: id, levels });
    const books = [
      ...["a", "b", "c", "d", "e"].map((id) => make(id, ["easy", "medium"])),
      ...["f", "g", "h", "i", "j"].map((id) => make(id, ["easy"])),
      make("old", ["medium"]),
    ];
    for (let n = 0; n < 100; n++) {
      const ids = startRun(books, Math.random, Date.now(), { old: 1 }).rounds.map((r) => r.book.id);
      expect(ids.sort()).toEqual(["a", "b", "c", "d", "e", "f", "g", "h", "i", "j"]);
    }
  });
});

it("announces a new level only between levels, and only after the answer", () => {
  let run = startRun(MATCHBOOKS);
  const announced: (string | null)[] = [];
  for (let n = 0; n < MAX_ROUNDS; n++) {
    expect(viewRun("id", "type", run, photo).levelUp).toBeNull();
    run = right(run);
    announced.push(viewRun("id", "type", run, photo).levelUp);
    run = nextRound(run);
  }
  expect(announced.map((level, i) => level && [i + 1, level]).filter(Boolean)).toEqual([[5, "medium"], [10, "hard"]]);
});

describe("matchbooks that only suit some levels", () => {
  it("never repeats a matchbook, and uses each one only on its own levels", () => {
    for (let n = 0; n < 300; n++) {
      const { rounds } = startRun(MATCHBOOKS);
      expect(new Set(rounds.map((r) => r.book.id)).size).toBe(rounds.length);
      expect(rounds.map((r) => r.level)).toEqual([
        ...Array(5).fill("easy"), ...Array(5).fill("medium"), ...Array(5).fill("hard"),
      ]);
      for (const { book, level, picture } of rounds) expect(picturesFor(book, level)).toContain(picture);
    }
  });

  it("skips rounds it can't fill, and stops at the longest game", () => {
    const make = (id: string, level: Matchbook["levels"][number]) => ({ ...SAMPLES[0], id, name: id, levels: [level] });
    const easy = Array.from({ length: 8 }, (_, i) => make(`easy-${i}`, "easy"));
    expect(startRun(easy).rounds).toHaveLength(5);
    const many = Array.from({ length: 50 }, (_, i) => ({ ...SAMPLES[0], id: `${i}`, name: `Place ${i}` }));
    expect(startRun(many).rounds).toHaveLength(MAX_ROUNDS);
  });

  it("sends a photo for the round's level, then the clear one after the answer", () => {
    const start = startRun(MATCHBOOKS.filter((b) => b.name === "Dante"));
    expect(viewRun("id", "type", start, photo).cover).toBe("mb-07-easy");
    expect(viewRun("id", "type", right(start), photo).cover).toBe("mb-07-answer");
  });

  it("can show a second photo, but always reveals the main one", () => {
    const store = MATCHBOOKS.filter((b) => b.name === "The Corner Store").map((b) => ({ ...b, levels: [], secondView: ["easy" as const] }));
    const start = startRun(store);
    expect(viewRun("id", "type", start, photo).cover).toBe("mb-08-easy-2");
    expect(viewRun("id", "type", right(start), photo).cover).toBe("mb-08-answer");
    expect(viewRun("id", "type", wrong(start), photo).cover).toBe("mb-08-answer");
  });

  it("uses both photos when a level has two", () => {
    const seen = new Set<string>();
    for (let n = 0; n < 3000; n++) for (const r of startRun(MATCHBOOKS).rounds) if (r.book.name === "Bar Bianchi") seen.add(r.picture);
    expect([...seen].sort()).toEqual(["easy", "hard-2", "medium", "medium-2"]);
  });

  it("has different ids, and never accepts one restaurant's name for another", () => {
    expect(new Set(MATCHBOOKS.map((b) => b.id)).size).toBe(MATCHBOOKS.length);
    for (const a of MATCHBOOKS) {
      for (const b of MATCHBOOKS) {
        for (const spelling of [a.name, ...a.acceptedSpellings]) expect(isRightName(spelling, b), `${spelling} for ${b.name}`).toBe(a === b);
      }
    }
  });

  it("shows the pocketed covers only once the run is over", () => {
    let run = right(startRun(MATCHBOOKS));
    expect(viewRun("id", "type", run, photo).pocketed).toEqual([]);
    while (run.status === "playing") run = nextRound(run.result ? run : right(run));
    const { pocketed } = viewRun("id", "type", run, photo);
    expect(pocketed.map((p) => p.cover)).toEqual(run.rounds.map((r) => `${r.book.id}-small`));
  });

  it("has a picture file for every photo and level", () => {
    for (const { id, levels, secondView = [] } of MATCHBOOKS) {
      for (const version of [...levels, ...secondView.map((level) => `${level}-2`), "answer", "small"]) {
        expect(existsSync(`matchbook-art/${id}-${version}.jpg`), `${id}-${version}`).toBe(true);
      }
    }
  });
});
