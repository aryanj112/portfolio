import { writeText } from "./drive-world";
import { type Ctx, disc, rect, seeded, shape } from "./nook-pixels";
import { makeCanvas } from "./nyc-art";
import { type Tex, toTex } from "./nyc-render";

type Pen = (color: string, x: number, y: number, w: number, h: number) => void;
export function art(w: number, h: number, draw: (r: Pen, ctx: Ctx, random: () => number) => void, seed = 7): Tex {
  const canvas = makeCanvas(w, h);
  const ctx = canvas.getContext("2d")!;
  draw((color, x, y, rw, rh) => rect(ctx, color, x, y, rw, rh), ctx, seeded(seed));
  return toTex(canvas);
}

const plain = new Map<string, Tex>();
/** One color with a little grain in it. */
export function mat(color: string, grain = 0.06): Tex {
  const key = `${color}${grain}`;
  let tex = plain.get(key);
  if (!tex) {
    tex = art(32, 32, (r, _, random) => {
      r(color, 0, 0, 32, 32);
      for (let i = 0; i < 90; i += 1) r(random() > 0.5 ? `rgba(255,255,255,${grain})` : `rgba(0,0,0,${grain * 1.6})`, Math.floor(random() * 32), Math.floor(random() * 32), 1 + Math.floor(random() * 3), 1);
    });
    plain.set(key, tex);
  }
  return tex;
}

/** Red cherry boards, like the real basement floor. */
export const floorboards = () =>
  art(128, 128, (r, _, random) => {
    const tones = ["#8f3f1f", "#9c4823", "#82371b", "#a8532a", "#93431f", "#b05c2e"];
    for (let row = 0; row < 16; row += 1) {
      let x = -Math.floor(random() * 40);
      while (x < 128) {
        const length = 34 + Math.floor(random() * 34);
        r(tones[Math.floor(random() * tones.length)], x, row * 8, length, 8);
        for (let i = 0; i < 5; i += 1) r("rgba(60,18,6,0.28)", x + 2 + Math.floor(random() * (length - 10)), row * 8 + 1 + Math.floor(random() * 6), 4 + Math.floor(random() * 9), 1);
        r("#5a230f", x + length - 1, row * 8, 1, 8);
        x += length;
      }
      r("#5a230f", 0, row * 8 + 7, 128, 1);
    }
  });

export const yellowWall = () =>
  art(128, 92, (r, _, random) => {
    r("#dca640", 0, 0, 128, 92);
    for (let i = 0; i < 220; i += 1) r(random() > 0.5 ? "rgba(255,226,140,0.10)" : "rgba(120,70,10,0.09)", Math.floor(random() * 128), Math.floor(random() * 92), 3 + Math.floor(random() * 6), 1);
  }, 31);

/** The stairway's walls: the same yellow, but nobody has looked after it. */
export const grimyWall = () =>
  art(192, 200, (r, ctx, random) => {
    r("#b98a34", 0, 0, 192, 200);
    for (let i = 0; i < 900; i += 1) r(random() > 0.4 ? "rgba(50,28,8,0.13)" : "rgba(240,205,120,0.09)", Math.floor(random() * 192), Math.floor(random() * 200), 2 + Math.floor(random() * 8), 1);
    // Damp running down, and cracks.
    for (let i = 0; i < 16; i += 1) {
      const x = Math.floor(random() * 190);
      const y = Math.floor(random() * 120);
      const length = 20 + Math.floor(random() * 60);
      for (let k = 0; k < length; k += 1) r("rgba(46,26,10,0.22)", x + (k % 9 === 0 ? 1 : 0), y + k, 3 - Math.floor((k / length) * 2.4), 1);
    }
    for (let i = 0; i < 7; i += 1) {
      let x = random() * 180;
      let y = random() * 180;
      for (let k = 0; k < 26; k += 1) {
        r("#4a300f", Math.floor(x), Math.floor(y), 1, 1);
        x += random() * 2.4 - 1;
        y += random() * 1.8 - 0.3;
      }
    }
    // Somebody ran their fingers along here.
    for (let i = 0; i < 4; i += 1) for (let k = 0; k < 30; k += 1) r("#5b3610", 96 + k, 92 + i * 4 + Math.floor(k * 0.55), 1, 2);
    writeText(ctx, "#4a1a10", "TURN BACK", 34, 78);
  }, 13);

/** Old boards with nails, gaps and splinters. `broken` ones end in a jagged edge. */
export const plank = (seed: number, broken = false) =>
  art(40, 6, (r, _, random) => {
    const tone = ["#6e4326", "#7b4d2c", "#5f3a20", "#855532"][seed % 4];
    r(tone, 0, 0, 40, 6);
    for (let i = 0; i < 12; i += 1) r(random() > 0.5 ? "rgba(25,10,4,0.4)" : "rgba(210,160,110,0.16)", Math.floor(random() * 34), Math.floor(random() * 6), 4 + Math.floor(random() * 10), 1);
    r("#2a1509", 0, 5, 40, 1);
    r("#c5c0b4", 2, 2, 1, 1);
    r("#c5c0b4", 37, 2, 1, 1);
    if (broken) {
      for (let y = 0; y < 6; y += 1) {
        const end = 17 + ((y * 5) % 9);
        r("#d3a873", end - 2, y, 2, 1);
        cut(_, end, y, 40 - end, 1);
      }
    }
  }, seed * 17 + 3);
const cut = (ctx: Ctx, x: number, y: number, w: number, h: number) => ctx.clearRect(x, y, w, h);

export const cobweb = (seed: number) =>
  art(34, 34, (r, _, random) => {
    const spokes = [0.05, 0.4, 0.8, 1.15, 1.52].map((angle) => ({ angle, length: 22 + random() * 11 }));
    for (const { angle, length } of spokes) for (let k = 0; k < length; k += 1) r("#a9a9a4", Math.floor(Math.cos(angle) * k), Math.floor(Math.sin(angle) * k), 1, 1);
    for (const ring of [8, 14, 20, 27]) for (let a = 0.05; a < 1.52; a += 0.03) if (random() > 0.12) r("#8f8f8a", Math.floor(Math.cos(a) * (ring - Math.sin(a * 9) * 1.5)), Math.floor(Math.sin(a) * (ring - Math.sin(a * 9) * 1.5)), 1, 1);
  }, seed);

/** The thing at the bottom of the stairs: a cracked, crying mask in a torn hood. An original, not one from a movie. */
export const phantom = (reaching: boolean) =>
  art(72, 104, (r, ctx, random) => {
    const [cloth, fold, edge] = ["#0c0b10", "#1a1922", "#28262f"];
    // Torn robe.
    shape(ctx, cloth, 0, 0, [[22, 40], [50, 40], [62, 104], [10, 104]]);
    for (let i = 0; i < 9; i += 1) r(i % 2 ? fold : edge, 18 + i * 4, 50 + (i % 3) * 5, 1, 54);
    for (let x = 8; x < 64; x += 4) ctx.clearRect(x, 104 - Math.floor(random() * 12), 2, 12);
    // Sleeves and long pale fingers.
    if (reaching) {
      shape(ctx, cloth, 0, 0, [[24, 42], [30, 56], [13, 36], [3, 20], [13, 17]]);
      shape(ctx, cloth, 0, 0, [[48, 42], [42, 56], [59, 36], [69, 20], [59, 17]]);
      for (const [x, way] of [[3, 1], [59, 1]] as const) {
        r("#cfc8bb", x, 13, 10, 7);
        for (let i = 0; i < 4; i += 1) {
          r("#cfc8bb", x + i * 3 * way, 4 + (i % 2) * 2, 2, 10);
          r("#3a342d", x + i * 3 * way, 3 + (i % 2) * 2, 2, 2);
        }
      }
    } else {
      shape(ctx, cloth, 0, 0, [[22, 42], [28, 48], [20, 82], [11, 80]]);
      shape(ctx, cloth, 0, 0, [[50, 42], [44, 48], [52, 82], [61, 80]]);
      for (const x of [11, 52]) for (let i = 0; i < 4; i += 1) r("#cfc8bb", x + i * 2, 80, 1, 9 + (i % 2) * 2);
    }
    // Hood.
    shape(ctx, cloth, 0, 0, [[36, 0], [48, 6], [55, 22], [54, 42], [47, 52], [25, 52], [18, 42], [17, 22], [24, 6]]);
    shape(ctx, fold, 0, 0, [[36, 3], [46, 9], [51, 24], [49, 42], [43, 49], [29, 49], [23, 42], [21, 24], [26, 9]]);
    // Mask: long, tilted and cracked.
    shape(ctx, "#e9e4d6", 0, 0, [[31, 9], [41, 9], [47, 18], [47, 32], [42, 45], [38, 50], [34, 50], [29, 44], [25, 31], [25, 18]]);
    shape(ctx, "#bdb6a4", 0, 0, [[43, 12], [47, 18], [47, 32], [42, 45], [38, 50], [42, 36]]);
    // Slanted eyes with something red in them, crying black.
    shape(ctx, "#08070a", 0, 0, [[26, 19], [34, 24], [34, 29], [29, 29], [26, 24]]);
    shape(ctx, "#08070a", 0, 0, [[46, 17], [38, 23], [38, 29], [43, 29], [46, 23]]);
    r("#ff2b1c", 30, 25, 2, 2);
    r("#ff2b1c", 40, 25, 2, 2);
    r("#08070a", 29, 29, 1, 9);
    r("#08070a", 31, 29, 1, 5);
    r("#08070a", 42, 29, 1, 11);
    // A crooked grin sewn shut on one side.
    shape(ctx, "#08070a", 0, 0, [[28, 34], [36, 38], [45, 33], [42, 42], [36, 46], [31, 42]]);
    for (const [x, y] of [[31, 37], [35, 39], [39, 38], [42, 36]]) r("#e9e4d6", x, y, 2, 3);
    for (const [x, y] of [[33, 42], [38, 42]]) r("#e9e4d6", x, y, 2, 2);
    for (const [x, y] of [[36, 9], [37, 11], [36, 13], [38, 15], [37, 17], [39, 19]]) r("#4a453c", x, y, 1, 2);
  }, 5);

export const doorArt = (color: string, dark: string, open = false) =>
  art(32, 76, (r) => {
    r(color, 0, 0, 32, 76);
    for (const [x, y, w, h] of [[4, 5, 10, 16], [18, 5, 10, 16], [4, 26, 10, 22], [18, 26, 10, 22], [4, 53, 10, 17], [18, 53, 10, 17]]) {
      r(dark, x, y, w, h);
      r(color, x + 1, y + 1, w - 2, h - 2);
      r("rgba(255,255,255,0.25)", x + 2, y + 2, w - 4, 1);
    }
    r("#c9a24a", open ? 3 : 27, 39, 3, 3);
  });

export const lighthouse = () =>
  art(26, 42, (r) => {
    r("#f1eee6", 0, 0, 26, 42);
    r("#b5573c", 10, 7, 6, 2);
    r("#8a3f2b", 11, 5, 4, 2);
    r("#d9b06a", 11, 9, 4, 4);
    r("#8a3f2b", 9, 13, 8, 1);
    for (const y of [20, 27, 35]) r("#5c5148", 12, y, 2, 3);
  });

export const rug = () =>
  art(120, 100, (r, ctx, random) => {
    r("#15120f", 0, 0, 120, 100);
    r("#c9b392", 2, 2, 116, 96);
    r("#5a2f28", 5, 5, 110, 90);
    r("#cbb796", 8, 8, 104, 84);
    r("#1c1815", 16, 15, 88, 70);
    for (let i = 0; i < 1300; i += 1) {
      const [x, y] = [Math.floor(random() * 116) + 2, Math.floor(random() * 96) + 2];
      r(["#b99f79", "#6a3a30", "#2a231d", "#d8c7a6"][Math.floor(random() * 4)], x, y, 1 + Math.floor(random() * 2), 1);
    }
    disc(ctx, "#cbb796", 60, 50, 24);
    disc(ctx, "#5a2f28", 60, 50, 18);
    disc(ctx, "#1c1815", 60, 50, 12);
    disc(ctx, "#cbb796", 60, 50, 5);
  }, 77);

export const tableTop = () =>
  art(108, 60, (r) => {
    r("#e9eef5", 0, 0, 108, 60);
    r("#3f5488", 1, 1, 106, 58);
    r("#cfd9ea", 1, 29, 106, 1);
  });

export const net = () =>
  art(60, 6, (r) => {
    for (let x = 0; x < 60; x += 2) r("#20242c", x, 0, 1, 6);
    for (let y = 1; y < 6; y += 2) r("#20242c", 0, y, 60, 1);
    r("#f4f4f4", 0, 0, 60, 1);
  });

export const curtain = (color: string, fold: string, shine: string) =>
  art(48, 80, (r) => {
    r(color, 0, 0, 48, 80);
    for (let x = 0; x < 48; x += 8) {
      r(fold, x, 0, 3, 80);
      r(shine, x + 5, 0, 1, 80);
    }
  });

export const blinds = () =>
  art(26, 52, (r) => {
    r("#efe9dc", 0, 0, 26, 52);
    for (let y = 3; y < 52; y += 3) r("#c5bfb0", 2, y, 22, 1);
  });

/** Black shelf full of framed photos. */
export const shelf = () =>
  art(30, 78, (r) => {
    r("#17171b", 0, 0, 2, 78);
    r("#17171b", 28, 0, 2, 78);
    for (const y of [0, 16, 32, 48, 64, 76]) r("#17171b", 0, y, 30, 2);
    for (const [x, y] of [[3, 4], [16, 4], [16, 20], [3, 36], [16, 36]]) {
      r("#2d2a28", x, y, 11, 12);
      r("#ded7c8", x + 1, y + 1, 9, 10);
      r("#6d665c", x + 3, y + 4, 5, 5);
    }
    r("#c9ccd2", 4, 61, 17, 3);
    r("#eceff3", 3, 72, 20, 4);
  });

export const trophies = () =>
  art(20, 30, (r) => {
    r("#141418", 2, 15, 16, 14);
    r("#3a3a44", 4, 17, 12, 10);
    r("#e8e2d2", 6, 19, 3, 8);
    r("#8b6a3a", 11, 21, 4, 6);
    for (const [x, top] of [[5, 2], [12, 4]]) {
      r("#e9c04c", x, top, 3, 4);
      r("#e9c04c", x + 1, top + 4, 1, 4);
      r("#2f6fd0", x, top + 8, 3, 15 - top - 8);
    }
  });

export const stand = () =>
  art(84, 24, (r) => {
    r("#3b2417", 0, 0, 84, 24);
    r("#543521", 0, 0, 84, 2);
    for (const x of [4, 56]) {
      r("#1b1512", x, 5, 24, 15);
      r("#6b4830", x + 11, 5, 2, 15);
      r("#6b4830", x, 12, 24, 1);
      r("#8f7a4a", x + 4, 14, 5, 5);
    }
    r("#1b1512", 31, 5, 22, 6);
    r("#1b1512", 31, 14, 22, 7);
    r("#d9d4c8", 34, 8, 9, 3);
    r("#b5482f", 45, 17, 6, 4);
  });

export const treadmillBelt = () =>
  art(26, 58, (r) => {
    r("#2c2d33", 0, 0, 26, 58);
    r("#17181c", 4, 0, 18, 46);
    r("#3f4149", 3, 46, 20, 12);
    r("#e8e8ea", 11, 50, 4, 4);
  });

/** The belt going round. */
export const belt = (shift: number) =>
  art(18, 48, (r) => {
    r("#17181c", 0, 0, 18, 48);
    for (let y = shift; y < 48; y += 8) r("#34363e", 0, y, 18, 2);
    r("#e8e8ea", 8, (shift * 6 + 4) % 48, 2, 3);
  });

/** What the treadmill says while he runs. */
export const runScreen = (speed: string, miles: string) =>
  art(44, 20, (r, ctx) => {
    r("#0f2a33", 0, 0, 44, 20);
    writeText(ctx, "#7fe0d0", "MPH", 4, 3);
    writeText(ctx, "#ffd98a", speed, 25, 3);
    writeText(ctx, "#7fe0d0", "MILES", 4, 12);
    writeText(ctx, "#ffd98a", miles, 26, 12);
  });

export const fan = () =>
  art(24, 26, (r, ctx) => {
    disc(ctx, "#16171b", 12, 13, 12);
    disc(ctx, "#33363f", 12, 13, 10);
    for (let i = 0; i < 12; i += 2) r("#16171b", 2, 3 + i * 2, 20, 1);
    r("#16171b", 11, 3, 2, 20);
    disc(ctx, "#7c808a", 12, 13, 3);
  });

/** Stand with the resistance bands hanging off it. */
export const bands = () =>
  art(20, 70, (r) => {
    r("#17171b", 9, 0, 2, 68);
    r("#17171b", 3, 0, 14, 2);
    r("#17171b", 4, 67, 12, 3);
    r("#b7d43a", 11, 22, 5, 9);
    r("#3f6fb8", 6, 24, 2, 30);
    r("#17171b", 13, 30, 2, 32);
    r("#17171b", 11, 60, 6, 3);
  });

export const floorLamp = () =>
  art(16, 66, (r) => {
    r("#17171b", 11, 0, 2, 64);
    r("#17171b", 6, 63, 10, 3);
    r("#e8e6df", 1, 4, 9, 7);
    r("#ff9a5c", 11, 9, 2, 1);
  });

/** Steps to climb on the spot, with a jacket thrown over them. */
export const stepper = () =>
  art(28, 46, (r) => {
    r("#8d95a3", 17, 10, 3, 32);
    r("#2350b8", 16, 3, 9, 3);
    r("#2350b8", 24, 3, 3, 7);
    r("#4d5966", 5, 4, 12, 28);
    r("#5d6a78", 7, 6, 2, 26);
    r("#2f73e0", 4, 36, 12, 4);
    r("#2f73e0", 14, 40, 13, 3);
    r("#8d95a3", 6, 43, 20, 2);
  });

export const panelDoor = () =>
  art(20, 34, (r) => {
    r("#c8963a", 0, 0, 20, 34);
    r("#e2b050", 2, 2, 16, 30);
    r("#b98a34", 5, 5, 10, 24);
    r("#dca640", 6, 6, 8, 22);
  });

export const popcorn = () =>
  art(28, 52, (r, _, random) => {
    r("#a81e2a", 0, 0, 28, 52);
    r("#ffe9a8", 3, 2, 22, 5);
    r("#2a1a12", 3, 10, 22, 20);
    r("#6b4a2a", 3, 12, 22, 18);
    for (let i = 0; i < 120; i += 1) r(random() > 0.4 ? "#fff3c8" : "#f2cf6a", 3 + Math.floor(random() * 21), 19 + Math.floor(random() * 10), 2, 2);
    r("#d4d7dc", 10, 10, 8, 5);
    for (let x = 2; x < 28; x += 6) r("#f4efe4", x, 34, 3, 14);
  });

export const carpet = () =>
  art(48, 48, (r, _, random) => {
    r("#3a1220", 0, 0, 48, 48);
    for (let i = 0; i < 160; i += 1) r("rgba(0,0,0,0.2)", Math.floor(random() * 48), Math.floor(random() * 48), 2, 1);
    for (const [x, y] of [[6, 6], [30, 6], [18, 18], [42, 18], [6, 30], [30, 30], [18, 42], [42, 42]]) {
      r("#8f6a2c", x, y - 2, 1, 5);
      r("#8f6a2c", x - 2, y, 5, 1);
    }
  });

export const starry = () =>
  art(96, 96, (r, _, random) => {
    r("#0d0f22", 0, 0, 96, 96);
    for (let i = 0; i < 70; i += 1) r(["#dfe6ff", "#8d97c8", "#fff0c8"][i % 3], Math.floor(random() * 96), Math.floor(random() * 96), 1, 1);
  });

/** Dark red theater wall with gold trim. */
export const theaterWall = () =>
  art(64, 118, (r) => {
    r("#4a1420", 0, 0, 64, 118);
    r("#6b1f2e", 6, 12, 52, 66);
    r("#5a1826", 9, 15, 46, 60);
    for (const [x, y, w, h] of [[6, 12, 52, 1], [6, 77, 52, 1], [6, 12, 1, 66], [57, 12, 1, 66]]) r("#a47a32", x, y, w, h);
    r("#2a0c14", 0, 88, 64, 30);
    r("#a47a32", 0, 86, 64, 2);
  });

const sign = (w: number, h: number, back: string, draw: (r: Pen, ctx: Ctx) => void) =>
  art(w, h, (r, ctx) => {
    r("#1b120c", 0, 0, w, h);
    r(back, 2, 2, w - 4, h - 4);
    draw(r, ctx);
  });

export const theaterSign = () =>
  sign(52, 14, "#f7e6b8", (r, ctx) => {
    for (let x = 3; x < 52; x += 5) {
      r("#ffb52e", x, 1, 2, 1);
      r("#ffb52e", x, 12, 2, 1);
    }
    writeText(ctx, "#a81e2a", "THEATER", 9, 4);
  });

/** Big letters: every pixel doubled. */
const title = (ctx: Ctx, color: string, text: string, x: number, y: number, size = 2) => {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(size, size);
  writeText(ctx, color, text, 0, 0);
  ctx.restore();
};
export const [POSTER_W, POSTER_H] = [88, 120];
type Draw = (r: Pen, ctx: Ctx, random: () => number) => void;

/** School boys on their desks at dusk. */
const deadPoets: Draw = (r, ctx, random) => {
  ["#1a2740", "#2b3a56", "#55506a", "#9a6a5c", "#d08c50", "#e8b061"].forEach((color, i) => r(color, 0, i * 14, 88, 15));
  // Tall classroom window with the sun behind it.
  disc(ctx, "#ffe2a0", 44, 56, 17);
  for (const x of [8, 26, 44, 62, 80]) r("#22202c", x - 1, 0, 2, 84);
  for (const y of [22, 50]) r("#22202c", 0, y, 88, 2);
  for (let i = 0; i < 26; i += 1) r(["#c8602c", "#e09a3a", "#a8442a"][i % 3], Math.floor(random() * 86), Math.floor(random() * 60), 2, 1);
  r("#17141c", 0, 84, 88, 36);
  const boy = (x: number, feet: number, tall: number, scarf: string) => {
    r("#0f0d14", x - 4, feet - tall, 8, 8);
    r("#0f0d14", x - 6, feet - tall + 8, 12, Math.round(tall * 0.42));
    r(scarf, x - 4, feet - tall + 8, 8, 2);
    r("#0f0d14", x - 5, feet - Math.round(tall * 0.42), 4, Math.round(tall * 0.42));
    r("#0f0d14", x + 1, feet - Math.round(tall * 0.42), 4, Math.round(tall * 0.42));
  };
  for (const [x, feet, tall] of [[13, 78, 34], [75, 78, 34], [29, 76, 38], [59, 76, 38], [44, 72, 46]]) {
    boy(x, feet, tall, x === 44 ? "#a8323a" : "#c9a24a");
    r("#3a2418", x - 9, feet, 18, 3);
    r("#24160f", x - 7, feet + 3, 2, 10);
    r("#24160f", x + 5, feet + 3, 2, 10);
  }
  title(ctx, "#f6ead0", "DEAD POETS", 5, 91);
  title(ctx, "#e9c04c", "SOCIETY", 17, 105);
};

/** An archer in front of a burning ring. */
const hungerGames: Draw = (r, ctx, random) => {
  r("#0b0908", 0, 0, 88, 120);
  disc(ctx, "#5a1a0c", 44, 46, 39);
  disc(ctx, "#a8380f", 44, 46, 36);
  disc(ctx, "#e8781c", 44, 46, 33);
  disc(ctx, "#ffc24a", 44, 46, 30);
  disc(ctx, "#2a100a", 44, 46, 27);
  disc(ctx, "#1a0b09", 44, 48, 24);
  // Flames licking off the ring, and embers.
  for (let i = 0; i < 40; i += 1) {
    const angle = (i / 40) * Math.PI * 2;
    const tall = 3 + Math.floor(random() * 8);
    r(["#ffc24a", "#e8781c", "#c84a14"][i % 3], Math.round(44 + Math.cos(angle) * 34), Math.round(46 + Math.sin(angle) * 34) - tall, 2, tall);
  }
  for (let i = 0; i < 46; i += 1) r(i % 2 ? "#e8781c" : "#ffc24a", Math.floor(random() * 88), Math.floor(random() * 88), 1, 1);
  // The archer, braid down her back, drawing a bow.
  const gold = "#f2c65a";
  shape(ctx, "#d99a34", 0, 0, [[34, 84], [36, 50], [42, 44], [50, 45], [53, 54], [52, 84]]);
  disc(ctx, gold, 46, 35, 6);
  shape(ctx, "#7a4316", 0, 0, [[39, 38], [40, 29], [46, 27], [52, 30], [48, 33], [43, 36], [42, 46], [38, 56], [36, 54]]);
  shape(ctx, gold, 0, 0, [[48, 45], [69, 41], [69, 44], [49, 50]]);
  shape(ctx, gold, 0, 0, [[42, 45], [30, 42], [45, 39], [45, 42], [36, 43], [44, 49]]);
  for (let y = 18; y <= 68; y += 1) {
    const out = Math.round(Math.cos(((y - 43) / 26) * 1.35) * 9);
    r("#fff0b8", 62 + out, y, 2, 1);
    const pull = Math.round((1 - Math.abs(y - 43) / 25) * 17);
    r("#fff0b8", 63 - pull, y, 1, 1);
  }
  r("#fff8dc", 45, 42, 33, 1);
  shape(ctx, "#fff8dc", 0, 0, [[77, 39], [83, 42], [77, 46]]);
  title(ctx, "#f2c65a", "THE HUNGER", 5, 91);
  title(ctx, "#ffe9b0", "GAMES", 25, 105);
};

/** One enormous, very blue eye that never blinks. Somebody is standing in it. */
const seeEverything: Draw = (r, ctx, random) => {
  r("#d9ab91", 0, 0, 88, 120);
  shape(ctx, "#c69078", 0, 0, [[0, 0], [30, 0], [14, 40], [10, 84], [22, 120], [0, 120]]);
  // Pale hair falling down one side.
  for (let i = 0; i < 16; i += 1) shape(ctx, ["#e8cf94", "#d3b372", "#f4e2b2"][i % 3], 0, 0, [[88 - i * 1.6, 0], [90 - i * 1.6, 0], [86 - i * 0.6, 120], [83 - i * 0.6, 120]]);
  // Brow, lid and lashes.
  shape(ctx, "#a87c52", 0, 0, [[6, 24], [32, 11], [70, 14], [76, 20], [34, 18], [8, 29]]);
  shape(ctx, "#b27a66", 0, 0, [[0, 56], [18, 34], [44, 27], [68, 34], [84, 56], [68, 41], [44, 34], [20, 41]]);
  shape(ctx, "#f4f3f0", 0, 0, [[2, 56], [20, 40], [44, 34], [68, 40], [83, 56], [66, 71], [44, 76], [20, 71]]);
  disc(ctx, "#123a72", 43, 55, 21);
  disc(ctx, "#2f8fe8", 43, 55, 19);
  for (let i = 0; i < 90; i += 1) {
    const angle = random() * Math.PI * 2;
    const out = 10 + random() * 8;
    r(i % 2 ? "#8fd4ff" : "#1f66c0", Math.round(43 + Math.cos(angle) * out), Math.round(55 + Math.sin(angle) * out), 2, 1);
  }
  disc(ctx, "#05070c", 43, 55, 10);
  // A small gray man, out of focus.
  disc(ctx, "#56606e", 43, 51, 3);
  shape(ctx, "#454e5b", 0, 0, [[38, 64], [39, 57], [47, 57], [48, 64]]);
  r("#ffffff", 50, 44, 5, 5);
  r("#ffffff", 34, 63, 2, 2);
  shape(ctx, "#4a2c22", 0, 0, [[1, 56], [20, 39], [44, 33], [68, 39], [84, 56], [68, 42], [44, 36], [20, 42]]);
  for (let x = 12; x < 78; x += 6) r("#4a2c22", x, 37 - Math.round(Math.sin(((x - 6) / 76) * Math.PI) * 8), 1, 7);
  shape(ctx, "#b27a66", 0, 0, [[8, 66], [22, 75], [44, 80], [66, 75], [78, 66], [66, 78], [44, 84], [22, 78]]);
  title(ctx, "#ffffff", "YOU CAN SEE", 0, 93);
  title(ctx, "#ffffff", "EVERYTHING", 5, 106);
};

/** Night in the workshop: a man at his bench, and the suit he is building behind him. */
const ironMan: Draw = (r, ctx, random) => {
  r("#11151f", 0, 0, 88, 120);
  disc(ctx, "#1c2a3c", 44, 34, 38);
  disc(ctx, "#27405a", 44, 36, 27);
  for (let y = 4; y < 84; y += 11) r("#0c0f17", 0, y, 88, 1);
  // Blueprint lines on the wall.
  for (const [x, y, w] of [[4, 12, 14], [4, 17, 9], [70, 12, 14], [74, 17, 10], [4, 56, 12], [72, 58, 12]]) r("#4f86a8", x, y, w, 1);
  // The suit: shoulders, arms, chest and helmet.
  const [red, dark, gold] = ["#a81f28", "#6b121b", "#d9a43a"];
  shape(ctx, dark, 0, 0, [[14, 40], [28, 30], [60, 30], [74, 40], [76, 84], [12, 84]]);
  shape(ctx, red, 0, 0, [[24, 32], [64, 32], [60, 62], [54, 84], [34, 84], [28, 62]]);
  for (const x of [12, 62]) {
    disc(ctx, red, x + 7, 41, 9);
    r(gold, x + 1, 50, 12, 16);
    r(red, x, 66, 14, 18);
  }
  r("#d4434a", 28, 34, 10, 2);
  r(gold, 34, 66, 20, 3);
  shape(ctx, red, 0, 0, [[33, 8], [38, 3], [50, 3], [55, 8], [55, 22], [50, 30], [38, 30], [33, 22]]);
  shape(ctx, gold, 0, 0, [[36, 11], [41, 8], [47, 8], [52, 11], [52, 20], [48, 28], [40, 28], [36, 20]]);
  r("#dff6ff", 37, 16, 6, 2);
  r("#dff6ff", 46, 16, 6, 2);
  r(dark, 41, 24, 6, 1);
  disc(ctx, "#3f8fb8", 44, 48, 8);
  disc(ctx, "#bfefff", 44, 48, 6);
  disc(ctx, "#ffffff", 44, 48, 3);
  // Him, from behind, with sparks coming off the bench.
  shape(ctx, "#0a0b10", 0, 0, [[18, 86], [20, 72], [27, 68], [37, 68], [43, 73], [54, 80], [53, 83], [40, 80], [42, 86]]);
  disc(ctx, "#0a0b10", 32, 62, 6);
  r("#3a2a20", 0, 84, 88, 4);
  for (let i = 0; i < 34; i += 1) {
    const angle = -random() * Math.PI;
    const out = 2 + random() * 17;
    r(["#ffffff", "#ffd98a", "#ff9a3c"][i % 3], Math.round(57 + Math.cos(angle) * out), Math.round(82 + Math.sin(angle) * out), 1, 1);
  }
  r("#ffffff", 56, 80, 3, 3);
  r("#0c0f17", 0, 88, 88, 32);
  title(ctx, "#e9c04c", "IRON", 20, 92, 3);
  title(ctx, "#d4434a", "MAN", 32, 109);
};

const POSTERS = { deadPoets, hungerGames, seeEverything, ironMan };
export type PosterId = keyof typeof POSTERS;
/** Movie posters, each drawn from scratch. */
export function posterCanvas(id: PosterId) {
  const canvas = makeCanvas(POSTER_W, POSTER_H);
  const ctx = canvas.getContext("2d")!;
  POSTERS[id]((color, x, y, w, h) => rect(ctx, color, x, y, w, h), ctx, seeded(11));
  return canvas;
}
export const poster = (id: PosterId) => toTex(posterCanvas(id));

/** Little brass plate under a poster. */
export const plaque = (text: string, on: boolean) =>
  art(48, 9, (r, ctx) => {
    r(on ? "#ffe9a8" : "#5d4620", 0, 0, 48, 9);
    r(on ? "#a81e2a" : "#2a1b0c", 1, 1, 46, 7);
    writeText(ctx, on ? "#ffe9a8" : "#c9a24a", text, Math.round((49 - text.length * 4) / 2), 2);
  });

/** What the screen shows from out in the hall, before the clips take over. */
export const screenCard = (lines: string[]) =>
  art(136, 76, (r, ctx) => {
    r("#10131c", 0, 0, 136, 76);
    r("#c9a24a", 18, 14, 100, 1);
    r("#c9a24a", 18, 60, 100, 1);
    lines.forEach((line, i) => title(ctx, "#f4efe4", line, Math.round((138 - line.length * 8) / 2), 39 - lines.length * 8 + i * 16));
  });

/* ---------- the bar ---------- */

/** Paneled front of the bar. */
export const barFront = () =>
  art(42, 40, (r) => {
    r("#5a2814", 0, 0, 42, 40);
    r("#7c3a1e", 0, 0, 42, 3);
    r("#3a180b", 4, 7, 34, 26);
    r("#6b311a", 5, 8, 32, 24);
    r("#8a4424", 5, 8, 32, 1);
    r("#7a3a1f", 9, 12, 24, 16);
    r("#3a180b", 0, 36, 42, 4);
  });

/** Mirror behind the bottles, with warm light along the top. */
export const backBar = () =>
  art(112, 46, (r) => {
    r("#3a180b", 0, 0, 112, 46);
    for (const x of [3, 40, 77]) {
      r("#4c5a63", x, 3, 32, 41);
      r("#ffce7a", x, 3, 32, 2);
      r("#8a8064", x, 5, 32, 3);
      r("#66747c", x + 4, 8, 3, 34);
      r("#66747c", x + 9, 8, 1, 34);
    }
  });

/** A row of bottles, tall and short, with see-through gaps. */
export const bottles = (seed: number) =>
  art(108, 14, (r, _, random) => {
    const colors = ["#2f6b3f", "#8a4a1c", "#c9772a", "#d8d3c4", "#7a1f2c", "#2f5f9a", "#d8b13a", "#4a2a5e"];
    for (let x = 1; x < 104; x += 6 + Math.floor(random() * 3)) {
      const tall = 9 + Math.floor(random() * 5);
      const color = colors[Math.floor(random() * colors.length)];
      r(color, x, 14 - tall + 5, 5, tall - 5);
      r(color, x + 1, 14 - tall + 3, 3, 2);
      r(color, x + 2, 14 - tall, 1, 3);
      r("#f3e8c8", x, 14 - Math.ceil((tall - 5) / 2) - 1, 5, 2);
      r("rgba(255,255,255,0.4)", x + 1, 14 - tall + 6, 1, 3);
    }
  }, seed);

export const neon = () =>
  art(58, 14, (r, ctx) => {
    r("#1a1016", 0, 0, 58, 14);
    title(ctx, "#ff5a8a", "THE BAR", 1, 2);
    for (const x of [0, 57]) rect(ctx, "#5ad8ff", x, 0, 1, 14);
    for (const y of [0, 13]) rect(ctx, "#5ad8ff", 0, y, 58, 1);
  });

/* ---------- the bathroom ---------- */

/** White tiles up to a green stripe, then paint. */
export const tileWall = () =>
  art(48, 88, (r) => {
    r("#c9dcd6", 0, 0, 48, 88);
    r("#eef1ee", 0, 44, 48, 44);
    r("#3f7f74", 0, 40, 48, 4);
    for (let y = 50; y < 88; y += 6) r("#c3cbc8", 0, y, 48, 1);
    for (let row = 0; row < 8; row += 1) for (let x = (row % 2) * 6; x < 48; x += 12) r("#c3cbc8", x, 44 + row * 6, 1, 6);
  });

export const tileFloor = () =>
  art(24, 24, (r) => {
    r("#e6e6e0", 0, 0, 24, 24);
    for (const [x, y] of [[0, 0], [12, 12]]) r("#2f3a40", x, y, 12, 12);
    for (const at of [0, 12]) {
      r("#a9aeac", at, 0, 1, 24);
      r("#a9aeac", 0, at, 24, 1);
    }
  });

export const showerCurtain = () =>
  art(90, 66, (r) => {
    r("#f0ece0", 0, 0, 90, 66);
    for (let x = 0; x < 90; x += 9) {
      r("#cfcabb", x, 0, 3, 66);
      r("#fffdf5", x + 6, 0, 1, 66);
      r("#8d949c", x + 4, 0, 1, 2);
    }
    for (let y = 8; y < 60; y += 14) for (let x = (y / 14) % 2 < 1 ? 6 : 15; x < 86; x += 18) {
      r("#3f8fb8", x, y, 5, 3);
      r("#3f8fb8", x + 5, y - 1, 2, 5);
    }
  });

/** Falling water, a little different each frame. */
export const rain = (frame: number) =>
  art(20, 56, (r, _, random) => {
    for (let i = 0; i < 46; i += 1) r(i % 3 ? "#bfe4f5" : "#ffffff", Math.floor(random() * 20), Math.floor(random() * 52), 1, 4);
  }, 40 + frame);

export const tubTop = () =>
  art(90, 24, (r) => {
    r("#f7f8f6", 0, 0, 90, 24);
    r("#b9c4c6", 5, 4, 80, 16);
    r("#d3dcdc", 6, 6, 78, 14);
    r("#6d777c", 72, 12, 3, 3);
  });

/** Looking down into the toilet. The water spins when it flushes. */
export const bowl = (spin: number | null) =>
  art(16, 20, (r, ctx) => {
    r("#f7f8f6", 0, 0, 16, 20);
    disc(ctx, "#c3cccd", 8, 10, 7);
    disc(ctx, "#6fb4cf", 8, 10, 5);
    if (spin === null) {
      r("#a9dcec", 5, 8, 3, 1);
      return;
    }
    for (let i = 0; i < 14; i += 1) {
      const angle = spin * 1.6 + i * 0.5;
      r("#f2fbff", Math.round(8 + Math.cos(angle) * (5 - i * 0.33)), Math.round(10 + Math.sin(angle) * (5 - i * 0.33)), 1, 1);
    }
    r("#24506a", 7, 9, 2, 2);
  });

export const basin = () =>
  art(20, 34, (r, ctx) => {
    r("#f1eee6", 0, 0, 20, 34);
    disc(ctx, "#c3cccd", 9, 17, 8);
    disc(ctx, "#dfe6e6", 9, 17, 7);
    r("#59636a", 8, 16, 2, 2);
  });

export const vanity = () =>
  art(34, 30, (r) => {
    r("#3f5f6b", 0, 0, 34, 30);
    for (const x of [2, 18]) {
      r("#304a55", x, 3, 14, 24);
      r("#4c7180", x + 1, 4, 12, 22);
    }
    r("#d9b45c", 14, 13, 1, 4);
    r("#d9b45c", 19, 13, 1, 4);
  });

export const switchPlate = (on: boolean) =>
  art(6, 8, (r) => {
    r("#f7f4ea", 0, 0, 6, 8);
    r("#b9b3a4", 2, 2, 2, 4);
    r("#ffffff", 2, on ? 2 : 4, 2, 2);
  });

export const towel = () =>
  art(18, 26, (r) => {
    r("#8d949c", 0, 0, 18, 1);
    r("#c8553d", 1, 1, 16, 25);
    r("#e07a60", 3, 1, 2, 25);
    r("#f4e4c8", 1, 19, 16, 3);
  });

/** Him, for the mirror. */
export const reflection = () =>
  art(30, 68, (r, ctx) => {
    r("#17131a", 8, 0, 14, 7);
    r("#17131a", 7, 3, 16, 6);
    r("#b0764e", 9, 6, 12, 13);
    r("#c08a60", 10, 7, 5, 6);
    r("#17131a", 9, 5, 12, 2);
    r("#17131a", 10, 9, 4, 1);
    r("#17131a", 16, 9, 4, 1);
    r("#ffffff", 11, 11, 3, 2);
    r("#ffffff", 16, 11, 3, 2);
    r("#2a1a14", 12, 11, 1, 2);
    r("#2a1a14", 17, 11, 1, 2);
    r("#8d5636", 14, 13, 2, 2);
    r("#7a3f34", 12, 16, 6, 1);
    r("#a06a45", 12, 19, 6, 3);
    shape(ctx, "#232a44", 0, 0, [[4, 24], [10, 21], [20, 21], [26, 24], [28, 48], [23, 48], [22, 34], [22, 50], [8, 50], [8, 34], [7, 48], [2, 48]]);
    r("#39426a", 10, 21, 10, 2);
    r("#1b1d27", 8, 50, 6, 18);
    r("#1b1d27", 16, 50, 6, 18);
  });
