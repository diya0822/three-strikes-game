import { typosAllowed, typosWorthChecking } from "./config";
import type { Matchbook } from "./matchbooks";

/** Lowercase words: accents dropped, "&" read as "and", punctuation turned into spaces. */
function toWords(text: string): string {
  return text
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/['\u2018\u2019]/g, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

const squash = (text: string) => toWords(text).replaceAll(" ", "");

/** True when a guess has no letters or numbers, so it shouldn't cost a life. */
export const isBlankGuess = (guess: string) => squash(guess) === "";

/** Edits needed to turn one text into the other: a letter added, dropped, changed, or swapped with its neighbor. */
function countTypos(a: string, b: string): number {
  const d = Array.from({ length: a.length + 1 }, (_, i) =>
    Array.from({ length: b.length + 1 }, (_, j) => (i === 0 ? j : j === 0 ? i : 0)),
  );
  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      const changed = a[i - 1] === b[j - 1] ? 0 : 1;
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + changed);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) {
        d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
      }
    }
  }
  return d[a.length][b.length];
}

/** Typos between a guess and the closest accepted form of a name, or Infinity when there are more than `allowed`. */
function typosFrom(guess: string, book: Matchbook, allowed = typosAllowed): number {
  const given = squash(guess);
  let fewest = Infinity;
  for (const spelling of [book.name, ...book.acceptedSpellings]) {
    const words = toWords(spelling).replace(/^the /, "");
    // A leading "The" and a middle "and" are both optional.
    for (const form of [squash(words), squash(words.replaceAll(" and ", " "))]) {
      const typos = Math.min(countTypos(given, form), countTypos(given, `the${form}`));
      if (typos <= allowed(form.length)) fewest = Math.min(fewest, typos);
    }
  }
  return fewest;
}

/** True when the guess is the restaurant's name, spelled correctly. */
export const isRightName = (guess: string, book: Matchbook) => !isBlankGuess(guess) && typosFrom(guess, book) === 0;

/**
 * The restaurant a misspelled guess was probably meant to be, or null if it's spelled correctly or not close to any.
 * It looks at every restaurant, not just the right answer, so a suggestion never tells the player they're right.
 */
export function suggestName(guess: string, books: readonly Matchbook[]): string | null {
  if (isBlankGuess(guess)) return null;
  let closest: string | null = null;
  let fewest = Infinity;
  for (const book of books) {
    const typos = typosFrom(guess, book);
    if (typos === 0) return null;
    if (typos < fewest) {
      fewest = typos;
      closest = book.name;
    }
  }
  return closest;
}

/**
 * True when a guess is too far off to suggest a name, but close enough to be a misspelling of one.
 * Like suggestName, it looks at every restaurant, so it never tells the player they're right.
 */
export function looksMisspelled(guess: string, books: readonly Matchbook[]): boolean {
  if (isBlankGuess(guess) || suggestName(guess, books)) return false;
  const typos = books.map((book) => typosFrom(guess, book, typosWorthChecking));
  return !typos.includes(0) && typos.some(Number.isFinite);
}
