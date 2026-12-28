import type { RunView } from "@/game/view";
import { SHARE_ADDRESS } from "@/game/config";
import { matchShape } from "./matchShape";

/** The size of an Instagram story. Its own buttons cover the top 250 and bottom 340 pixels, so nothing important goes there. */
export const CARD = { width: 1080, height: 1920 };
const BOOK = { left: 100, top: 262, right: 980, bottom: 1576, flap: 1256 };
const CLOTH = { left: 160, top: 738, right: 920, bottom: 1140 };
/** Where the cloth ends when there is no "Beat 72% of players" line under it. */
const CLOTH_LOW = 1200;
const MIDDLE = CARD.width / 2;

type Pen = CanvasRenderingContext2D;

/** The same checks as the tablecloth: two sets of see-through white stripes that cross. */
function drawChecks(pen: Pen, box: { left: number; top: number; right: number; bottom: number }, color: string, white: number, size: number) {
  const { left, top, right, bottom } = box;
  pen.fillStyle = color;
  pen.fillRect(left, top, right - left, bottom - top);
  pen.fillStyle = `rgba(255, 255, 255, ${white})`;
  for (let x = left; x < right; x += size * 2) pen.fillRect(x, top, size, bottom - top);
  for (let y = top; y < bottom; y += size * 2) pen.fillRect(left, y, right - left, size);
}

function roundBox(pen: Pen, left: number, top: number, right: number, bottom: number, radius: number | number[]) {
  pen.beginPath();
  pen.roundRect(left, top, right - left, bottom - top, radius);
}

function withShadow(pen: Pen, blur: number, down: number, darkness: number, draw: () => void) {
  pen.save();
  pen.shadowColor = `rgba(0, 0, 0, ${darkness})`;
  pen.shadowBlur = blur;
  pen.shadowOffsetY = down;
  draw();
  pen.restore();
}

/** Spreads the covers over the cloth in even rows, each at its own angle. */
function drawCovers(pen: Pen, covers: HTMLImageElement[], cloth: typeof CLOTH) {
  const rows = covers.length <= 4 ? 1 : covers.length <= 10 ? 2 : 3;
  const perRow = Math.ceil(covers.length / rows);
  const cell = { width: (cloth.right - cloth.left - 40) / perRow, height: (cloth.bottom - cloth.top - 40) / rows };
  covers.forEach((cover, i) => {
    const row = Math.floor(i / perRow);
    const inRow = Math.min(perRow, covers.length - row * perRow);
    const x = MIDDLE + ((i % perRow) - (inRow - 1) / 2) * cell.width;
    const y = cloth.top + 20 + (row + 0.5) * cell.height;
    const scale = Math.min((cell.width * 0.86) / cover.naturalWidth, (cell.height * 0.84) / cover.naturalHeight);
    const [width, height] = [cover.naturalWidth * scale, cover.naturalHeight * scale];
    pen.save();
    pen.translate(x, y);
    pen.rotate(([-5, 3, 6, -3][i % 4] * Math.PI) / 180);
    withShadow(pen, 22, 10, 0.35, () => pen.drawImage(cover, -width / 2, -height / 2, width, height));
    pen.restore();
  });
}

/** For a game with nothing pocketed: three burnt matches, one for each strike. */
function drawBurntMatches(pen: Pen) {
  for (const [i, tilt] of [-9, 2, 11].entries()) {
    const { char, ridge, head } = matchShape(12, 150, 1);
    pen.save();
    pen.translate(MIDDLE + (i - 1) * 130, CLOTH.top + 40);
    pen.rotate((tilt * Math.PI) / 180);
    pen.scale(2.2, 2.2);
    pen.fillStyle = "#2b2526";
    pen.fill(new Path2D(char));
    pen.fill(new Path2D(head));
    pen.strokeStyle = "#6f6466";
    pen.lineWidth = 1.4;
    pen.stroke(new Path2D(ridge));
    pen.restore();
  }
}

function drawFlap(pen: Pen, offWhite: string, teal: string, write: (text: string, y: number, size: number, color: string) => void) {
  withShadow(pen, 16, -5, 0.4, () => {
    pen.fillStyle = offWhite;
    roundBox(pen, BOOK.left, BOOK.flap, BOOK.right, BOOK.bottom, [4, 4, 10, 10]);
    pen.fill();
  });
  pen.fillStyle = "#a5a5a5";
  roundBox(pen, MIDDLE - 46, BOOK.flap + 22, MIDDLE + 46, BOOK.flap + 32, 5);
  pen.fill();
  write("Professional", BOOK.flap + 106, 66, teal);
  write("matchbook thief", BOOK.flap + 178, 66, teal);

  // The striker, with the same rough speckle as the one on the start screen.
  const strip = { top: BOOK.flap + 210, bottom: BOOK.bottom - 30 };
  pen.fillStyle = "#7d343d";
  pen.fillRect(BOOK.left, strip.top, BOOK.right - BOOK.left, strip.bottom - strip.top);
  for (const [color, stepX, stepY, radius] of [
    ["rgba(248, 244, 245, .55)", 16, 12, 2],
    ["rgba(60, 25, 29, .85)", 12, 16, 2.4],
  ] as const) {
    pen.fillStyle = color;
    for (let y = strip.top + 6; y < strip.bottom - 3; y += stepY) {
      for (let x = BOOK.left + stepX / 2; x < BOOK.right; x += stepX) {
        pen.beginPath();
        pen.arc(x, y, radius, 0, Math.PI * 2);
        pen.fill();
      }
    }
  }
}

async function loadImage(src: string): Promise<HTMLImageElement> {
  const image = new Image();
  image.src = src;
  await image.decode();
  return image;
}

/** Draws the results as one picture to post. `beaten` is the percent of players beaten, once the score is on the leaderboard. */
export async function drawShareCard(run: RunView, beaten: number | null): Promise<File> {
  const canvas = document.createElement("canvas");
  canvas.width = CARD.width;
  canvas.height = CARD.height;
  const pen = canvas.getContext("2d");
  if (!pen) throw new Error("This browser can't draw the picture.");

  const root = getComputedStyle(document.documentElement);
  const color = (name: string) => root.getPropertyValue(`--${name}`).trim();
  const [maroon, offWhite, teal] = [color("maroon"), color("off-white"), color("teal")];
  const { fontFamily } = getComputedStyle(document.body);
  const [covers] = await Promise.all([
    Promise.all(run.pocketed.map(({ cover }) => loadImage(cover))),
    document.fonts.load(`700 80px ${fontFamily}`),
    document.fonts.load(`500 80px ${fontFamily}`),
  ]);

  const write = (text: string, y: number, size: number, ink: string, weight = 700) => {
    pen.font = `${weight} ${size}px ${fontFamily}`;
    pen.textAlign = "center";
    pen.fillStyle = ink;
    pen.fillText(text, MIDDLE, y, BOOK.right - BOOK.left - 100);
  };

  drawChecks(pen, { left: 0, top: 0, right: CARD.width, bottom: CARD.height }, teal, 0.22, 90);

  withShadow(pen, 70, 34, 0.5, () => {
    pen.fillStyle = maroon;
    roundBox(pen, BOOK.left, BOOK.top, BOOK.right, BOOK.bottom, [22, 22, 10, 10]);
    pen.fill();
  });
  // The fold along the top, where the cover bends over.
  const fold = pen.createLinearGradient(0, BOOK.top, 0, BOOK.top + 38);
  fold.addColorStop(0, "rgba(248, 244, 245, .2)");
  fold.addColorStop(0.45, "rgba(60, 25, 29, .35)");
  fold.addColorStop(1, "rgba(60, 25, 29, 0)");
  pen.fillStyle = fold;
  roundBox(pen, BOOK.left, BOOK.top, BOOK.right, BOOK.top + 38, [22, 22, 0, 0]);
  pen.fill();
  pen.strokeStyle = "rgba(248, 244, 245, .55)";
  pen.lineWidth = 4;
  roundBox(pen, BOOK.left + 30, BOOK.top + 52, BOOK.right - 30, BOOK.flap - 26, 14);
  pen.stroke();

  write("Play The", 374, 44, offWhite);
  write("Three Strikes Game", 448, 76, offWhite);
  write("Matchbook guessing game", 504, 38, offWhite, 500);
  write(run.score.toLocaleString("en-US"), 646, 150, offWhite);
  write(`points · ${covers.length} ${covers.length === 1 ? "matchbook" : "matchbooks"}`, 702, 42, offWhite);

  pen.save();
  const cloth = { ...CLOTH, bottom: beaten ? CLOTH.bottom : CLOTH_LOW };
  roundBox(pen, cloth.left, cloth.top, cloth.right, cloth.bottom, 28);
  pen.clip();
  drawChecks(pen, cloth, "#d9eeea", 0.5, 52);
  if (covers.length > 0) drawCovers(pen, covers, cloth);
  else drawBurntMatches(pen);
  pen.restore();

  if (beaten) write(`Beat ${beaten}% of players`, 1200, 42, offWhite, 500);

  drawFlap(pen, offWhite, teal, write);
  if (SHARE_ADDRESS) write(SHARE_ADDRESS, 1650, 44, offWhite);

  const blob = await new Promise<Blob | null>((done) => canvas.toBlob(done, "image/png"));
  if (!blob) throw new Error("This browser can't save the picture.");
  return new File([blob], "three-strikes.png", { type: "image/png" });
}
