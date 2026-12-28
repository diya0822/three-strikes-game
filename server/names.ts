import { englishDataset, englishRecommendedTransformers, RegExpMatcher } from "obscenity";
import { HANDLE_MAX, NAME_MAX } from "@/game/config";

const offensive = new RegExpMatcher({ ...englishDataset.build(), ...englishRecommendedTransformers });

/** Drops invisible characters and extra spaces. */
const tidy = (text: unknown) =>
  typeof text === "string" ? text.replace(/\s+/g, " ").replace(/[\p{Cc}\p{Cf}]/gu, "").trim() : "";

export type Signature = { name: string; handle: string };

/** Returns a cleaned-up signature, or the message to show the player. */
export function checkSignature(rawName: unknown, rawHandle: unknown): Signature | { error: string } {
  const name = tidy(rawName);
  const handle = tidy(rawHandle);
  if (!name) return { error: "Add a name to post your score." };
  if (name.length > NAME_MAX) return { error: `Keep your name to ${NAME_MAX} characters.` };
  if (handle.length > HANDLE_MAX) return { error: `Keep your handle to ${HANDLE_MAX} characters.` };
  if (offensive.hasMatch(name)) return { error: "Please pick a different name." };
  if (offensive.hasMatch(handle)) return { error: "Please use a different handle." };
  return { name, handle };
}
