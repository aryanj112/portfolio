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

/** Trim around a doorway, with the dark tiled bathroom behind it. */
export const bathroom = () =>
  art(36, 80, (r) => {
    r("#efe9dc", 0, 0, 36, 80);
    r("#1d2226", 4, 4, 28, 76);
    for (let y = 8; y < 60; y += 8) r("#2a3136", 4, y, 28, 1);
    r("#3d474c", 17, 6, 1, 54);
    r("#9aa4a8", 24, 30, 4, 1);
    r("#eef1f0", 6, 50, 13, 8);
    r("#c9d0d0", 6, 56, 11, 12);
    r("#11151a", 4, 68, 28, 12);
    r("#59616a", 7, 73, 14, 3);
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

export const poster = () =>
  sign(44, 60, "#20324a", (r, ctx) => {
    r("#e9c04c", 14, 30, 2, 12);
    r("#f4efe4", 13, 42, 4, 12);
    r("#ff9a3c", 14, 26, 2, 4);
    r("#7a4a2a", 20, 44, 18, 4);
    r("#a81e2a", 21, 48, 16, 4);
    r("#2f7043", 20, 52, 18, 3);
    writeText(ctx, "#f4efe4", "CARPE", 11, 8);
    writeText(ctx, "#f4efe4", "DIEM", 13, 16);
  });

/** What the screen shows from out in the hall, before the clips take over. */
export const screenCard = () =>
  art(136, 76, (r, ctx) => {
    r("#10131c", 0, 0, 136, 76);
    r("#c9a24a", 18, 18, 100, 1);
    r("#c9a24a", 18, 56, 100, 1);
    ctx.scale(2, 2);
    writeText(ctx, "#f4efe4", "DEAD POETS", 14, 12);
    writeText(ctx, "#f4efe4", "SOCIETY", 20, 20);
  });
