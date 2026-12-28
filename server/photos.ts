import { readFileSync } from "node:fs";
import { join } from "node:path";
import type { ReadPhoto } from "@/game/view";

/**
 * Sends one picture inside the game's own reply, instead of giving it a web address.
 * That way nobody can look up the clear cover before answering. `npm run covers` makes these files.
 */
export const readPhoto: ReadPhoto = (id, version) => {
  const file = readFileSync(join(process.cwd(), "matchbook-art", `${id}-${version}.jpg`));
  return `data:image/jpeg;base64,${file.toString("base64")}`;
};
