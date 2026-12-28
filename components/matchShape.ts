/** Draws an upright match, partly burned from the top down, as SVG outlines. The stick is centered on x = 0. BurningMatch lays it on its side. */

/** Half the thickness of the wood, and of the char it turns into. */
const WOOD = 4.5;
const CHAR = 3.5;
/** The head has blackened once this much of the stick has burned, in pixels. */
const HEAD_BURN = 14;

type Point = [x: number, y: number];

const at = ([x, y]: Point) => `${x.toFixed(1)} ${y.toFixed(1)}`;

/** A soft curve through the points, instead of straight lines between them. */
function curve(points: Point[]) {
  let path = `M${at(points[0])}`;
  for (let i = 1; i < points.length - 1; i++) {
    const [x, y] = points[i];
    const [nextX, nextY] = points[i + 1];
    path += `Q${at([x, y])} ${at([(x + nextX) / 2, (y + nextY) / 2])}`;
  }
  return `${path}L${at(points[points.length - 1])}`;
}

/** `headY` is the middle of the head, and `foot` is the bottom of the stick. */
export function matchShape(headY: number, foot: number, burned: number) {
  const top = headY + 6;
  const front = top + (foot - top) * burned;
  const length = front - top;

  // The char warps as it cools, so it's straight at the flame and more crooked farther above it.
  // The bumps depend on the spot on the stick, so they stay put as the flame moves on.
  const cooled = (y: number) => Math.min(1, (front - y) / 45);
  const middle = (y: number) => cooled(y) * (2.6 * Math.sin(y * 0.055 + 1) + 1.2 * Math.sin(y * 0.13));
  const left = (y: number) => middle(y) - CHAR - (WOOD - CHAR) * (1 - cooled(y)) - 1.1 * cooled(y) * Math.sin(y * 0.19 + 2);
  const right = (y: number) => middle(y) + CHAR + (WOOD - CHAR) * (1 - cooled(y)) + 1.1 * cooled(y) * Math.sin(y * 0.16);

  const steps = Math.max(2, Math.ceil(length / 5));
  const heights = Array.from({ length: steps + 1 }, (_, i) => top + (length * i) / steps);
  const side = (edge: (y: number) => number) => heights.map((y): Point => [edge(y), y]);

  // Burnt streaks run a little way down into the wood.
  const reach = Math.min(1, length / 10, (foot - front) / 10);
  const teeth = `L${-WOOD} ${front + 9 * reach}L-2 ${front + 2 * reach}L0.5 ${front + 12 * reach}L2 ${front + 4 * reach}L${WOOD} ${front + 7 * reach}`;

  const tilt = middle(top);
  return {
    front,
    blackened: Math.min(1, length / HEAD_BURN),
    wood: `M${-WOOD} ${front}H${WOOD}V${foot}H${-WOOD}Z`,
    char: `${curve(side(left))}${teeth}${curve(side(right).reverse()).replace("M", "L")}Z`,
    /** A lighter ridge that winds from one side of the char to the other. */
    ridge: curve(heights.map((y): Point => [middle(y) + 1.8 * Math.sin(y * 0.075), y])),
    // Rounder on top, narrowing into the stick, and a little lopsided.
    head: `M${tilt - 3.4} ${headY + 11}C${tilt - 6} ${headY + 6} ${tilt - 8.4} ${headY + 2} ${tilt - 7.6} ${headY - 4}C${tilt - 6.6} ${headY - 10} ${tilt - 2} ${headY - 11.5} ${tilt + 1.4} ${headY - 10.6}C${tilt + 6.4} ${headY - 9.4} ${tilt + 8.2} ${headY - 4} ${tilt + 7.2} ${headY + 1}C${tilt + 6.4} ${headY + 5} ${tilt + 4.2} ${headY + 7} ${tilt + 3.6} ${headY + 11}Z`,
  };
}

/** The flame flares up as the head catches, then shrinks as the match runs out. */
export function flameSize(burned: number) {
  if (burned < 0.12) return 0.5 + burned * 1.5;
  return 0.68 - (burned - 0.12) * 0.36;
}
