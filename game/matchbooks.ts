import type { Level } from "./config";

export type Matchbook = {
  /** Never the restaurant's name: it's also the name of the picture files. */
  id: string;
  name: string;
  /** Other spellings to accept. Case, punctuation, spaces, "&" and a leading "The" are already handled. */
  acceptedSpellings: string[];
  neighborhood: string;
  /** The levels this one works for. Some covers are too easy or too hard on the others. */
  levels: Level[];
  /** Levels that can show the matchbook's second photo, such as its inside. The answer always shows the main one. */
  secondView?: Level[];
};

const EVERY_LEVEL: Level[] = ["easy", "medium", "hard"];

/** The pictures come from scripts/covers.mjs. Get permission from the restaurants before publishing. */
export const MATCHBOOKS: Matchbook[] = [
  {
    id: "mb-07",
    name: "Dante",
    acceptedSpellings: ["Caffe Dante"],
    neighborhood: "Greenwich Village",
    levels: EVERY_LEVEL,
  },
  {
    id: "mb-08",
    name: "The Corner Store",
    acceptedSpellings: [],
    neighborhood: "SoHo",
    levels: ["hard"],
    secondView: ["medium", "hard"],
  },
  {
    id: "mb-10",
    name: "JG Melon",
    acceptedSpellings: [],
    neighborhood: "Upper East Side",
    levels: ["easy", "medium"],
  },
  {
    id: "mb-11",
    name: "The Nines",
    acceptedSpellings: ["The 9s"],
    neighborhood: "NoHo",
    levels: ["medium"],
  },
  {
    id: "mb-12",
    name: "Raoul's",
    acceptedSpellings: [],
    neighborhood: "SoHo",
    levels: ["medium", "hard"],
  },
  {
    id: "mb-13",
    name: "Roscioli",
    acceptedSpellings: ["Roscioli NYC"],
    neighborhood: "SoHo",
    levels: ["medium", "hard"],
  },
  {
    id: "mb-14",
    name: "Babbo",
    acceptedSpellings: [],
    neighborhood: "Greenwich Village",
    levels: EVERY_LEVEL,
  },
  {
    id: "mb-15",
    name: "American Bar",
    acceptedSpellings: [],
    neighborhood: "West Village",
    levels: EVERY_LEVEL,
  },
  {
    id: "mb-16",
    name: "Balthazar",
    acceptedSpellings: [],
    neighborhood: "SoHo",
    levels: ["easy"],
  },
  {
    id: "mb-17",
    name: "Bar Bianchi",
    acceptedSpellings: [],
    neighborhood: "East Village",
    levels: ["easy", "medium"],
    secondView: ["medium", "hard"],
  },
  {
    id: "mb-18",
    name: "Bar Orai",
    acceptedSpellings: ["Orai"],
    neighborhood: "Midtown East",
    levels: EVERY_LEVEL,
  },
  {
    id: "mb-19",
    name: "Bar Primi",
    acceptedSpellings: ["Primi"],
    neighborhood: "NoHo",
    levels: EVERY_LEVEL,
  },
  {
    id: "mb-20",
    name: "COQODAQ",
    acceptedSpellings: [],
    neighborhood: "Flatiron",
    levels: ["medium", "hard"],
  },
  {
    id: "mb-21",
    name: "Carbone",
    acceptedSpellings: [],
    neighborhood: "Greenwich Village",
    levels: EVERY_LEVEL,
  },
  {
    id: "mb-22",
    name: "Charlie Bird",
    acceptedSpellings: [],
    neighborhood: "SoHo",
    levels: ["easy"],
    secondView: ["medium", "hard"],
  },
  {
    id: "mb-23",
    name: "Cipriani",
    acceptedSpellings: ["Cipriani Downtown"],
    neighborhood: "SoHo",
    levels: EVERY_LEVEL,
  },
  {
    id: "mb-24",
    name: "Emmett's on Grove",
    acceptedSpellings: ["Emmett's"],
    neighborhood: "West Village",
    levels: ["medium", "hard"],
  },
  {
    id: "mb-25",
    name: "Felice",
    acceptedSpellings: [],
    neighborhood: "Upper East Side",
    levels: EVERY_LEVEL,
  },
  {
    id: "mb-26",
    name: "Jack's Wife Freda",
    acceptedSpellings: [],
    neighborhood: "SoHo",
    levels: EVERY_LEVEL,
  },
  {
    id: "mb-27",
    name: "Jeffrey's Grocery",
    acceptedSpellings: ["Jeffrey's"],
    neighborhood: "West Village",
    levels: EVERY_LEVEL,
  },
  {
    id: "mb-28",
    name: "La Pecora Bianca",
    acceptedSpellings: ["La Pecora"],
    neighborhood: "NoMad",
    levels: ["medium", "hard"],
  },
  {
    id: "mb-29",
    name: "Lafayette",
    acceptedSpellings: ["Lafayette Grand Cafe", "Lafayette Bakery", "Lafayette Grand Bakery", "Lafayette Grand Cafe and Bakery"],
    neighborhood: "NoHo",
    levels: EVERY_LEVEL,
  },
  {
    id: "mb-30",
    name: "Le Dive",
    acceptedSpellings: [],
    neighborhood: "Lower East Side",
    levels: ["easy"],
  },
  {
    id: "mb-31",
    name: "Lilia",
    acceptedSpellings: ["Lilia Caffe", "Caffe Lilia", "Lilia Ristorante"],
    neighborhood: "Williamsburg",
    levels: EVERY_LEVEL,
  },
  {
    id: "mb-32",
    name: "Little Ruby's",
    acceptedSpellings: ["Little Ruby's Cafe", "Ruby's", "Ruby's Cafe"],
    neighborhood: "West Village",
    levels: EVERY_LEVEL,
  },
  {
    id: "mb-33",
    name: "Manhatta",
    acceptedSpellings: [],
    neighborhood: "Financial District",
    levels: EVERY_LEVEL,
  },
  {
    id: "mb-34",
    name: "Monkey Bar",
    acceptedSpellings: [],
    neighborhood: "Midtown East",
    levels: EVERY_LEVEL,
  },
  {
    id: "mb-35",
    name: "Paradise Lost",
    acceptedSpellings: [],
    neighborhood: "East Village",
    levels: EVERY_LEVEL,
    secondView: ["medium"],
  },
  {
    id: "mb-36",
    name: "Pastis",
    acceptedSpellings: [],
    neighborhood: "Meatpacking District",
    levels: EVERY_LEVEL,
  },
  {
    id: "mb-37",
    name: "Pietro Nolita",
    acceptedSpellings: ["Pietro"],
    neighborhood: "Nolita",
    levels: EVERY_LEVEL,
  },
  {
    id: "mb-38",
    name: "Rubirosa",
    acceptedSpellings: [],
    neighborhood: "Nolita",
    levels: EVERY_LEVEL,
  },
  {
    id: "mb-39",
    name: "Sant Ambroeus",
    acceptedSpellings: [],
    neighborhood: "West Village",
    levels: EVERY_LEVEL,
  },
  {
    id: "mb-40",
    name: "The Up & Up",
    acceptedSpellings: [],
    neighborhood: "Greenwich Village",
    levels: EVERY_LEVEL,
  },
  {
    id: "mb-41",
    name: "Torrisi",
    acceptedSpellings: ["Torrisi Bar and Restaurant"],
    neighborhood: "Nolita",
    levels: ["hard"],
  },
  {
    id: "mb-42",
    name: "Via Carota",
    acceptedSpellings: [],
    neighborhood: "West Village",
    levels: EVERY_LEVEL,
  },
  {
    id: "mb-43",
    name: "Westville",
    acceptedSpellings: [],
    neighborhood: "West Village",
    levels: ["easy", "medium"],
  },
  {
    id: "mb-44",
    name: "Wild Cherry",
    acceptedSpellings: [],
    neighborhood: "West Village",
    levels: EVERY_LEVEL,
  },
];
