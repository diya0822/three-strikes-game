// Turns the photos in matchbook-photos/ into the pictures the game shows, in matchbook-art/.
// Run it with: npm run covers
import { mkdirSync } from "node:fs";
import sharp from "sharp";

/**
 * Boxes are [left, top, right, bottom] in the photo's own pixels.
 * - turn: degrees to turn a sideways photo. The boxes are measured after turning.
 * - trim: the matchbook without its background, shown clearly after the answer
 * - hide: anything that names the restaurant, such as its address. Blurred on easy.
 * - hideWhole: boxes to use in place of hide when medium or hard is "whole", if easy leaves a hint showing.
 * - blur: how strongly. Usually left out, which sets it from the size of the box.
 * - medium, hard: the detail shown on that level, or "whole" for all of it with the name blurred. Leave one out if the level isn't used.
 * - second: another view of the same matchbook, such as the inside. "whole" shows all of it. It's never the answer.
 * The ids, and the levels each one is used for, must match game/matchbooks.ts.
 */
const COVERS = [
  {
    id: "mb-07", photo: "Dante.png", trim: [14, 12, 223, 296],
    hide: [[50, 253, 178, 296]], blur: 9, easy: true,
    medium: [16, 70, 221, 205], hard: [92, 112, 222, 198],
  },
  {
    id: "mb-08", photo: "The Corner Store.png", trim: [27, 24, 729, 786],
    hard: [455, 385, 610, 535],
    second: {
      photo: "The Corner Store 2.png", trim: [0, 19, 308, 620],
      medium: "whole", hard: [3, 167, 154, 446],
    },
  },
  {
    id: "mb-10", photo: "JG Melon.png", trim: [18, 8, 545, 712],
    hide: [[314, 392, 430, 492]], blur: 14, easy: true,
    medium: [105, 180, 455, 362],
  },
  {
    id: "mb-11", photo: "The Nines.png", trim: [12, 0, 405, 662],
    medium: [118, 284, 312, 462],
  },
  {
    id: "mb-12", photo: "Raoul's.png", trim: [14, 10, 766, 716],
    medium: [580, 105, 750, 350], hard: [15, 52, 215, 243],
  },
  {
    id: "mb-13", photo: "Roscioli.png", trim: [12, 14, 652, 430],
    medium: [35, 120, 285, 350], hard: [401, 130, 559, 330],
  },
  {
    id: "mb-14", photo: "Babbo.png", trim: [14, 10, 448, 696],
    hide: [[14, 24, 448, 156]], blur: 27, easy: true,
    medium: [50, 155, 435, 355], hard: [248, 469, 448, 606],
  },
  {
    id: "mb-15", photo: "American Bar.png", trim: [5, 3, 467, 288],
    easy: true, hide: [[14, 15, 227, 50]],
    medium: [165, 153, 458, 276], hard: [210, 88, 410, 288],
  },
  {
    id: "mb-16", photo: "Balthazar.png", trim: [5, 3, 459, 289],
    easy: true, hide: [[42, 126, 418, 172]],
  },
  {
    id: "mb-17", photo: "Bar Bianchi.png", trim: [0, 7, 559, 714],
    easy: true, hide: [[239, 107, 547, 250], [239, 364, 513, 450], [114, 486, 467, 518]],
    medium: [46, 21, 234, 250],
    second: {
      photo: "Bar Bianchi 2.png", trim: [15, 19, 497, 622],
      medium: "whole", hard: [102, 38, 394, 314],
    },
  },
  {
    id: "mb-18", photo: "Bar Orai.png", trim: [4, 6, 366, 606],
    easy: true, hide: [[7, 382, 352, 539]],
    medium: [44, 48, 326, 358], hard: [82, 197, 282, 390],
  },
  {
    id: "mb-19", photo: "Bar Primi.png", trim: [10, 4, 312, 390],
    easy: true, hide: [[61, 55, 270, 272]],
    medium: [203, 181, 312, 351], hard: [190, 185, 312, 335],
  },
  {
    id: "mb-20", photo: "COQODOQ.png", trim: [6, 4, 636, 192],
    medium: [275, 18, 520, 178], hard: [275, 20, 366, 172],
  },
  {
    id: "mb-21", photo: "Carbone.png", trim: [7, 4, 644, 386],
    easy: true, hide: [[86, 143, 578, 259]],
    medium: [193, 48, 465, 115], hard: [40, 110, 168, 290],
  },
  {
    id: "mb-22", photo: "Charlie Bird.png", trim: [5, 14, 535, 671],
    easy: true, hide: [[420, 14, 546, 495]],
    second: {
      photo: "Charlie Bird 2.png", trim: [6, 11, 568, 711], hide: [[11, 625, 367, 711]],
      medium: "whole", hard: [6, 14, 517, 517],
    },
  },
  {
    id: "mb-23", photo: "Cipriani.png", trim: [12, 9, 602, 276],
    easy: true, hide: [[135, 191, 491, 255]],
    medium: [239, 15, 430, 180], hard: [215, 9, 400, 186],
  },
  {
    id: "mb-24", photo: "Emmett's on Grove.png", trim: [10, 6, 464, 555],
    medium: [15, 40, 165, 175], hard: [345, 35, 464, 165],
  },
  {
    id: "mb-25", photo: "Felice.png", trim: [10, 13, 473, 310],
    easy: true, hide: [[167, 123, 368, 190]], // the F is left showing as a hint
    medium: [258, 90, 410, 220], hard: [310, 13, 473, 118],
  },
  {
    id: "mb-26", photo: "Jack's Wife Freda.png", trim: [14, 9, 1350, 853],
    easy: true, hide: [[423, 644, 982, 757]],
    medium: [477, 148, 887, 618], hard: [873, 139, 1064, 400],
  },
  {
    id: "mb-27", photo: "Jeffrey's Grocery.png", trim: [8, 6, 374, 602],
    easy: true,
    medium: [96, 24, 329, 316], hard: [206, 399, 303, 599],
  },
  {
    id: "mb-28", photo: "La Pecora Bianchi.png", trim: [8, 10, 780, 988],
    medium: [252, 220, 552, 539], hard: [520, 100, 709, 379],
  },
  {
    id: "mb-29", photo: "Lafayette Grand Bakery.png", turn: 270, trim: [5, 26, 506, 431],
    easy: true, hide: [[98, 136, 418, 330], [160, 62, 361, 136]],
    medium: [155, 57, 372, 136], hard: [5, 26, 165, 140],
  },
  {
    id: "mb-30", photo: "Le Dive.png", trim: [7, 5, 212, 451],
    easy: true, hide: [[75, 37, 151, 281]],
  },
  {
    id: "mb-31", photo: "Lillia.png", trim: [4, 0, 418, 541],
    easy: true, hide: [[93, 0, 295, 348], [25, 0, 59, 44]],
    medium: [304, 0, 397, 254], hard: [93, 221, 295, 348],
  },
  {
    id: "mb-32", photo: "Little Ruby's.png", trim: [4, 5, 427, 511],
    easy: true, hide: [[65, 31, 379, 186]],
    medium: [113, 196, 344, 366], hard: [112, 171, 289, 371],
  },
  {
    id: "mb-33", photo: "Manhatta.png", trim: [0, 10, 790, 1030],
    easy: true, hide: [[8, 874, 774, 1019], [419, 125, 537, 208], [529, 125, 782, 333], [600, 364, 782, 655]],
    medium: [150, 364, 569, 728], hard: [316, 499, 529, 666],
  },
  {
    id: "mb-34", photo: "Monkey Bar.png", trim: [9, 0, 859, 1047],
    easy: true, hide: [[156, 0, 720, 53], [139, 1016, 729, 1058]],
    medium: [278, 106, 694, 667], hard: [69, 614, 486, 762],
  },
  {
    id: "mb-35", photo: "Paradise Lost.png", trim: [6, 7, 620, 674],
    easy: true, hide: [[50, 144, 601, 433], [13, 454, 601, 502]],
    medium: [25, 21, 376, 234], hard: [85, 60, 285, 215],
    second: {
      photo: "Paradise Lost 2.png", trim: [0, 0, 236, 342],
      medium: "whole",
    },
  },
  {
    id: "mb-36", photo: "Pastis.png", trim: [13, 4, 619, 398],
    easy: true, hide: [[44, 41, 354, 175]],
    medium: [57, 211, 442, 394], hard: [27, 250, 227, 398],
  },
  {
    id: "mb-37", photo: "Pietro Nolita.png", trim: [3, 5, 299, 499],
    easy: true, hide: [[30, 358, 272, 484]],
    medium: [6, 106, 296, 328], hard: [60, 158, 240, 310],
  },
  {
    id: "mb-38", photo: "Rubirosa.png", trim: [0, 7, 532, 688],
    easy: true, hide: [[27, 110, 511, 234]],
    medium: [11, 282, 521, 475], hard: [106, 502, 319, 681],
  },
  {
    id: "mb-39", photo: "Sant Ambroeus.png", trim: [14, 14, 473, 351],
    easy: true, hide: [[91, 150, 392, 211]],
    medium: [124, 57, 359, 147], hard: [165, 213, 325, 300],
  },
  {
    id: "mb-40", photo: "The Up & Up.png", trim: [11, 7, 1041, 655],
    easy: true, hide: [[21, 267, 926, 461], [505, 588, 989, 661]],
    medium: [105, 0, 1020, 261], hard: [231, 454, 589, 601],
  },
  {
    id: "mb-41", photo: "Torissi.png", trim: [9, 9, 461, 302],
    hard: [45, 85, 165, 255],
  },
  {
    id: "mb-42", photo: "Via Carota.png", trim: [6, 5, 541, 481],
    easy: true, hide: [[85, 122, 468, 301], [152, 311, 400, 340]],
    medium: [102, 15, 451, 126], hard: [365, 35, 541, 190],
  },
  {
    id: "mb-43", photo: "Westville.png", trim: [6, 7, 272, 352],
    easy: true, hide: [[22, 164, 260, 217]],
    medium: [45, 10, 230, 160],
  },
  {
    id: "mb-44", photo: "Wild Cherry.png", trim: [5, 5, 493, 527],
    easy: true, hide: [[30, 59, 472, 145], [36, 420, 478, 495], [117, 307, 386, 328]],
    hard: [165, 203, 345, 294],
  },
  {
    id: "mb-45", photo: "Bar Bonobo.png", turn: 270, trim: [2, 2, 366, 228],
    second: {
      photo: "Bar Bonobo 2.png", trim: [0, 0, 280, 174],
      medium: "whole", hard: [45, 12, 145, 166],
    },
  },
  {
    id: "mb-46", photo: "Boucherie.png", trim: [6, 6, 618, 388],
    hide: [[112, 145, 504, 215]], hard: "whole",
  },
  {
    id: "mb-47", photo: "Clemente Bar.png", trim: [2, 4, 324, 874],
    easy: true, hide: [[105, 50, 195, 400], [105, 490, 205, 680]],
    medium: [80, 380, 300, 745], hard: [190, 175, 324, 345],
  },
  {
    id: "mb-48", photo: "Employees Only.png", trim: [2, 6, 438, 716],
    easy: true,
    medium: [130, 95, 330, 500], hard: [130, 440, 330, 640],
    second: {
      photo: "Employees Only 2.png", trim: [8, 12, 632, 402],
      medium: [395, 140, 560, 262], hard: [240, 160, 330, 245],
    },
  },
  {
    id: "mb-49", photo: "Horses & Divorces.png", trim: [2, 2, 488, 624],
    easy: true, hide: [[112, 145, 380, 352]],
    medium: [245, 80, 415, 220], hard: [265, 85, 385, 175],
  },
  {
    id: "mb-50", photo: "Jac's On Bond.png", trim: [2, 6, 788, 440],
    medium: [605, 10, 790, 440], hard: [440, 30, 620, 210],
  },
  {
    id: "mb-51", photo: "Le Bar Penelope 2.png", trim: [8, 12, 566, 612],
    second: { photo: "Le Bar Penelope.png", trim: [0, 0, 306, 432], hard: "whole" },
  },
  {
    id: "mb-52", photo: "The Mermaid Inn & Oyster Bar.png", trim: [20, 8, 512, 622],
    // The first M, and "Bar", are left showing as a hint.
    easy: true, hide: [[366, 50, 452, 120], [262, 134, 455, 208], [285, 212, 478, 300], [342, 300, 378, 326], [40, 485, 505, 570]],
    medium: [35, 220, 290, 480], hard: [38, 222, 210, 345],
  },
  {
    id: "mb-53", photo: "Olio E Piu.png", trim: [2, 4, 672, 424],
    hard: [440, 145, 580, 245],
  },
  {
    id: "mb-54", photo: "Pearl Box.png", trim: [2, 4, 322, 504],
    easy: true, hide: [[60, 212, 268, 316], [180, 316, 268, 440], [36, 20, 310, 112]],
    medium: [85, 295, 200, 442], hard: [36, 15, 314, 115],
  },
  {
    id: "mb-55", photo: "Pebble Bar.png", trim: [4, 4, 434, 928],
    easy: true, hide: [[55, 795, 402, 915]],
    medium: [45, 300, 410, 765], hard: [250, 390, 405, 620],
  },
  {
    id: "mb-56", photo: "Peter Luger Steakhouse.png", trim: [8, 6, 462, 444],
    easy: true, hide: [[118, 108, 350, 262]],
    medium: [30, 322, 440, 395], hard: [50, 85, 150, 265],
  },
  {
    id: "mb-57", photo: "Ray's Bar .png", trim: [4, 4, 562, 712],
    easy: true, hide: [[32, 60, 270, 345], [215, 50, 535, 200]],
    medium: [50, 555, 540, 665], hard: [270, 375, 535, 500],
  },
  {
    id: "mb-58", photo: "Saint Theo's.png", trim: [2, 2, 492, 602],
    easy: true,
    // The S, and the T of "Theo's", are left showing as a hint.
    hide: [[112, 52, 184, 150], [112, 50, 252, 121], [245, 143, 262, 192], [255, 130, 457, 188], [32, 252, 345, 350], [188, 358, 458, 418]],
    medium: [28, 250, 350, 350], hard: [330, 112, 468, 208],
  },
  {
    id: "mb-59", photo: "Skin Contact.png", trim: [2, 2, 358, 450],
    easy: true,
    // The last letter of each word is left showing on easy only.
    hide: [[90, 95, 222, 168], [10, 168, 296, 242]], hideWhole: [[10, 94, 352, 240]],
    medium: "whole", hard: [215, 165, 352, 242],
  },
  {
    id: "mb-60", photo: "Bad Roman.png", trim: [6, 4, 752, 316],
    easy: true, // there's no name on it
    medium: [500, 12, 748, 306], hard: [12, 165, 250, 314],
  },
  {
    id: "mb-61", photo: "Bar Pitti.png", trim: [10, 4, 552, 350],
    // "bar" is left showing, or it's only a green box.
    easy: true, hide: [[60, 165, 510, 262]],
    medium: [255, 160, 515, 245], hard: [58, 85, 215, 150],
  },
  {
    id: "mb-62", photo: "Le CouCou.png", trim: [6, 8, 450, 546],
    easy: true, hide: [[128, 268, 215, 352], [80, 325, 282, 414]],
    medium: [215, 60, 400, 345], hard: [50, 168, 235, 266],
  },
  {
    id: "mb-63", photo: "Little Prince.png", trim: [4, 6, 490, 316],
    // The L and the P are left showing as a hint.
    easy: true, hide: [[192, 122, 352, 182], [157, 192, 398, 268]],
    hard: [165, 6, 345, 118],
  },
  {
    id: "mb-64", photo: "Lure.png", trim: [6, 8, 528, 328],
    easy: true, hide: [[108, 112, 420, 218]],
    hard: [262, 145, 422, 218],
  },
];

const area = ([left, top, right, bottom]) => ({ left, top, width: right - left, height: bottom - top });

/** Blurs each box, fading out just past its edges so no hard square shows. */
async function hideName(picture, boxes = [], fixedBlur) {
  const { width, height } = await sharp(picture).metadata();
  let result = picture;
  for (const [left, top, right, bottom] of boxes) {
    const blur = fixedBlur ?? Math.max(4, Math.min(Math.min(bottom - top, right - left) * 0.42, width * 0.1));
    const fade = blur * 0.25;
    // At the photo's own edges there's nothing to fade into, so the blur runs past them.
    const l = left <= 2 ? -99 : left - fade;
    const t = top <= 2 ? -99 : top - fade;
    const r = right >= width - 2 ? width + 99 : right + fade;
    const b = bottom >= height - 2 ? height + 99 : bottom + fade;
    const mask = await sharp(
      Buffer.from(
        `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}">
          <rect x="${l}" y="${t}" width="${r - l}" height="${b - t}" fill="#fff"/></svg>`,
      ),
    ).blur(Math.max(0.5, fade / 2)).png().toBuffer();
    const blurred = await sharp(result).blur(blur).ensureAlpha().png().toBuffer();
    const patch = await sharp(blurred).composite([{ input: mask, blend: "dest-in" }]).png().toBuffer();
    result = await sharp(result).composite([{ input: patch }]).png().toBuffer();
  }
  return result;
}

const load = (photo, turn = 0) =>
  sharp(`matchbook-photos/${photo}`).flatten({ background: "#fff" }).rotate(turn).png().toBuffer();

mkdirSync("matchbook-art", { recursive: true });

for (const { id, photo, turn, trim, hide, hideWhole = hide, blur, easy, medium, hard, second } of COVERS) {
  const made = [];
  const save = async (version, picture, box, size = 800) => {
    const cut = await sharp(picture).extract(area(box)).png().toBuffer();
    await sharp(cut).resize(size, size, { fit: "inside" }).jpeg({ quality: 82 }).toFile(`matchbook-art/${id}-${version}.jpg`);
    made.push(version);
  };

  const clear = await load(photo, turn);
  await save("answer", clear, trim);
  await save("small", clear, trim, 360); // for the results screen
  const nameless = await hideName(clear, hide, blur);
  if (easy) await save("easy", nameless, trim);
  for (const [level, box] of [["medium", medium], ["hard", hard]]) {
    if (box === "whole") await save(level, await hideName(clear, hideWhole, blur), trim);
    else if (box) await save(level, clear, box);
  }

  if (second) {
    const view = await hideName(await load(second.photo), second.hide);
    for (const level of ["easy", "medium", "hard"]) {
      if (second[level]) await save(`${level}-2`, view, second[level] === "whole" ? second.trim : second[level]);
    }
  }
  console.log(`${id}: ${made.join(", ")}`);
}
