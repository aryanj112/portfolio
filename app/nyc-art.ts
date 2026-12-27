import { type Ctx, disc, rect, seeded, shape } from "./nook-pixels";

/** Drawings for the driving game, mostly New York. Fronts of buildings face the camera; cars are seen from above. */
export type Paint = (color: string, x: number, y: number, w: number, h: number) => void;
export type Art = { w: number; h: number; draw: (r: Paint, ctx: Ctx) => void };

export function makeCanvas(w: number, h: number) {
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  return canvas;
}

export function render({ w, h, draw }: Art) {
  const canvas = makeCanvas(w, h);
  const ctx = canvas.getContext("2d")!;
  draw((color, x, y, rw, rh) => rect(ctx, color, x, y, rw, rh), ctx);
  return canvas;
}

const SNOW = "#eef4fb";
const LIT = ["#ffd98a", "#ffeebc", "#ffc766"];

export function windows(r: Paint, random: () => number, x: number, y: number, w: number, h: number, dark: string, lit = 0.45, stepX = 6, stepY = 8) {
  const spare = Math.floor(((w - 3) % stepX) / 2);
  for (let wy = y; wy + 4 <= y + h; wy += stepY) {
    for (let wx = x + spare; wx + 3 <= x + w; wx += stepX) r(random() < lit ? LIT[Math.floor(random() * 3)] : dark, wx, wy, 3, 4);
  }
}

export function columns(r: Paint, x: number, y: number, w: number, h: number, count: number, light: string, shade: string) {
  for (let i = 0; i < count; i += 1) {
    const cx = Math.round(x + (i * (w - 5)) / (count - 1));
    r(light, cx, y, 4, h);
    r(shade, cx + 4, y, 1, h);
  }
}

/** Any ordinary block-filler: brick walk-ups, limestone and glass. */
export function cityBuilding(w: number, h: number, seed: number, snowy = true): Art {
  return {
    w,
    h,
    draw: (r) => {
      const random = seeded(seed);
      random();
      const [wall, shade, trim, dark] = [
        ["#7a3b30", "#5c2a23", "#a05a48", "#2a1a22"],
        ["#8a5a3c", "#694229", "#b07a55", "#2c1f22"],
        ["#8b8578", "#6b665c", "#aba596", "#2a2d3a"],
        ["#4c5870", "#394358", "#6c7b98", "#1b2233"],
        ["#5f3f46", "#472e35", "#82585f", "#241a24"],
        ["#6f7785", "#545b68", "#929bab", "#202635"],
      ][Math.floor(random() * 6)];
      const top = 5;
      r(wall, 0, top, w, h - top);
      r(shade, w - 3, top, 3, h - top);
      r(snowy ? SNOW : trim, 0, top - 3, w, 4);
      if (snowy) r("#c4d3e8", 0, top + 1, w, 1);
      r(trim, 0, top + 2, w, 2);
      // Windows and doors are sized to match the people and cars out front.
      const count = Math.max(1, Math.floor((w - 6) / 12));
      const gap = (w - 3 - count * 6) / (count + 1);
      for (let y = top + 9; y + 14 < h - 30; y += 17) {
        for (let i = 0; i < count; i += 1) {
          const x = Math.round(gap + i * (6 + gap));
          r(random() < 0.42 ? LIT[Math.floor(random() * 3)] : dark, x, y, 6, 9);
          r(shade, x, y + 4, 6, 1);
          r(trim, x - 1, y + 9, 8, 1);
        }
      }
      // Shop at street level.
      const awning = ["#c8323c", "#2f7043", "#3b6ea5", "#d9a441"][Math.floor(random() * 4)];
      r(trim, 0, h - 30, w, 2);
      r(dark, 1, h - 28, w - 2, 28);
      r("#ffd98a", 3, h - 20, w - 17, 16);
      for (let x = 13; x < w - 16; x += 11) r(dark, x, h - 20, 1, 16);
      r(shade, 3, h - 4, w - 17, 4);
      r("#4a2f20", w - 12, h - 18, 8, 18);
      r("#ffd98a", w - 10, h - 16, 4, 7);
      r(awning, 0, h - 27, w, 7);
      for (let x = 4; x < w - 2; x += 8) r("#f4efe4", x, h - 27, 4, 7);
    },
  };
}

const empire: Art = {
  w: 64,
  h: 176,
  draw: (r) => {
    const random = seeded(34);
    r("#c9ced4", 31, 0, 2, 18);
    r("#ff5a4a", 31, 0, 2, 2);
    r("#8b9099", 28, 16, 8, 12);
    r("#58d07a", 28, 18, 8, 3);
    r("#ff5a4a", 26, 28, 12, 5);
    r("#8f8a80", 24, 33, 16, 8);
    for (const [x, y, w, h] of [[18, 40, 28, 88], [12, 62, 40, 66], [5, 122, 54, 54], [0, 150, 64, 26]]) {
      r("#a39d90", x, y, w, h);
      r("#7f7a70", x + w - 4, y, 4, h);
      r(SNOW, x, y - 1, w, 2);
    }
    for (let x = 21; x < 44; x += 5) r("#c2bcae", x, 44, 1, 104);
    windows(r, random, 19, 46, 26, 76, "#2c2f3d", 0.5, 5, 6);
    windows(r, random, 7, 126, 50, 22, "#2c2f3d", 0.5, 5, 6);
    windows(r, random, 2, 154, 60, 10, "#2c2f3d", 0.6, 5, 6);
    r("#ffd98a", 26, 166, 12, 10);
    r("#4b2c18", 31, 166, 2, 10);
  },
};

const chrysler: Art = {
  w: 40,
  h: 160,
  draw: (r, ctx) => {
    const random = seeded(42);
    r("#e6ebf2", 19, 0, 2, 20);
    [[17, 18, 6], [15, 24, 10], [13, 30, 14], [11, 36, 18], [9, 43, 22]].forEach(([x, y, w]) => {
      r("#c3ccd8", x, y, w, 8);
      r("#eef2f8", x, y, w, 1);
      for (let i = x + 2; i < x + w - 1; i += 3) r("#ffeebc", i, y + 3, 1, 2);
    });
    r("#a9adb5", 8, 50, 24, 110);
    r("#868b95", 28, 50, 4, 110);
    r("#a9adb5", 0, 118, 40, 42);
    r("#868b95", 36, 118, 4, 42);
    r(SNOW, 0, 116, 8, 2);
    r(SNOW, 32, 116, 8, 2);
    windows(r, random, 10, 55, 18, 60, "#2a2d3a", 0.5, 5, 6);
    windows(r, random, 2, 122, 34, 22, "#2a2d3a", 0.5, 5, 6);
    shape(ctx, "#ffd98a", 0, 0, [[14, 160], [14, 152], [20, 146], [26, 152], [26, 160]]);
  },
};

const oneWorldTrade: Art = {
  w: 56,
  h: 184,
  draw: (r, ctx) => {
    r("#dfe6ee", 27, 0, 2, 34);
    r("#ff5a4a", 27, 0, 2, 2);
    r("#9db4cc", 20, 32, 16, 4);
    shape(ctx, "#4f7296", 0, 0, [[17, 36], [39, 36], [54, 164], [2, 164]]);
    shape(ctx, "#86aac9", 0, 0, [[28, 36], [48, 164], [8, 164]]);
    shape(ctx, "#a9c8e0", 0, 0, [[28, 36], [30, 36], [22, 164], [12, 164]]);
    for (let y = 44; y < 162; y += 5) r("rgba(20,40,70,0.25)", Math.round(17 - (y - 36) * 0.117), y, Math.round(22 + (y - 36) * 0.234), 1);
    const random = seeded(1776);
    for (let i = 0; i < 40; i += 1) r("#ffeebc", 18 + Math.floor(random() * 20), 46 + Math.floor(random() * 112), 2, 1);
    r("#6f8ba8", 1, 164, 54, 20);
    for (let x = 3; x < 54; x += 4) r("#a9c8e0", x, 165, 1, 18);
    r("#ffeebc", 22, 172, 12, 12);
  },
};

const rockefeller: Art = {
  w: 128,
  h: 138,
  draw: (r) => {
    const random = seeded(30);
    for (const [x, y, w] of [[40, 4, 48], [32, 26, 64], [0, 74, 128]]) {
      r("#a8a294", x, y, w, 130 - y);
      r("#827d71", x + w - 4, y, 4, 130 - y);
      r(SNOW, x, y - 2, w, 3);
    }
    for (let x = 44; x < 84; x += 6) r("#c5bfb0", x, 8, 1, 64);
    windows(r, random, 42, 10, 42, 60, "#2a2d3a", 0.5, 6, 7);
    windows(r, random, 4, 80, 34, 34, "#2a2d3a", 0.5, 6, 7);
    windows(r, random, 90, 80, 34, 34, "#2a2d3a", 0.5, 6, 7);
    // The tree.
    r("#5a3216", 61, 114, 6, 8);
    for (let y = 0; y < 58; y += 1) {
      const half = 1 + Math.floor((y % 12) * 0.5 + y * 0.28);
      r(y % 12 > 9 ? "#184a2c" : "#22653b", 64 - half, 58 + y, half * 2, 1);
    }
    const lights = ["#ff5a4a", "#ffd34d", "#5aa8ff", "#ffffff", "#ff8fd0"];
    for (let i = 0; i < 60; i += 1) {
      const y = 4 + Math.floor(random() * 52);
      const half = Math.floor(y * 0.28);
      r(lights[i % 5], 64 - half + Math.floor(random() * (half * 2 + 1)), 58 + y, 1, 1);
    }
    r("#fff3b0", 61, 53, 7, 3);
    r("#fff3b0", 63, 51, 3, 7);
    // Rink with flags around it.
    r("#d9a441", 28, 120, 72, 2);
    r("#dcefff", 30, 122, 68, 14);
    r("#ffffff", 36, 126, 18, 1);
    r("#ffffff", 66, 131, 22, 1);
    r("#c8323c", 48, 124, 3, 5);
    r("#3b6ea5", 78, 125, 3, 5);
    for (let x = 6; x < 124; x += 9) {
      if (x > 24 && x < 100) continue;
      r("#c9ced4", x, 114, 1, 22);
      r(lights[(x / 9) & 3], x + 1, 114, 5, 4);
    }
  },
};

const timesSquare: Art = {
  w: 144,
  h: 118,
  draw: (r) => {
    const random = seeded(7);
    for (const [x, y, w] of [[0, 30, 46], [48, 12, 34], [84, 26, 60]]) {
      r("#39415a", x, y, w, 118 - y);
      r("#272d41", x + w - 3, y, 3, 118 - y);
      r(SNOW, x, y - 2, w, 3);
      windows(r, random, x + 2, y + 5, w - 6, 80, "#1b2033", 0.5, 5, 7);
    }
    // New Year's ball.
    r("#c9ced4", 64, 0, 2, 12);
    r("#ff8fd0", 62, 2, 6, 6);
    r("#ffffff", 63, 3, 2, 2);
    for (const [x, y, w, h] of SCREENS) r("#0d0c11", x - 1, y - 1, w + 2, h + 2);
    r("#c8323c", 50, 102, 30, 16);
    for (let y = 103; y < 118; y += 3) r("#ff6b62", 50, y, 30, 1);
  },
};
const SCREENS = [[4, 40, 36, 24], [4, 70, 36, 34], [52, 20, 26, 40], [52, 64, 26, 32], [90, 34, 48, 28], [90, 68, 22, 38], [116, 68, 22, 38]];

/** Billboards that never stop. */
export function drawScreens(ctx: Ctx, x: number, y: number, time: number) {
  const colors = ["#ff4f7b", "#ffd34d", "#3fd0ff", "#8dff7a", "#ffffff", "#b67bff", "#ff8a3c"];
  SCREENS.forEach(([sx, sy, w, h], i) => {
    const beat = Math.floor(time / (700 + i * 130)) + i;
    const color = colors[beat % 7];
    const other = colors[(beat + 3) % 7];
    rect(ctx, color, x + sx, y + sy, w, h);
    if (beat % 3 === 0) for (let k = 0; k < h; k += 6) rect(ctx, other, x + sx, y + sy + k, w, 3);
    else if (beat % 3 === 1) disc(ctx, other, x + sx + (w >> 1), y + sy + (h >> 1), Math.min(w, h) / 2 - 3);
    else {
      rect(ctx, other, x + sx + 3, y + sy + 4, w - 6, 4);
      rect(ctx, "#0d0c11", x + sx + 3, y + sy + h - 9, w - 12, 3);
    }
  });
}

const grandCentral: Art = {
  w: 100,
  h: 62,
  draw: (r, ctx) => {
    r("#b9ad93", 0, 16, 100, 46);
    r("#93886f", 96, 16, 4, 46);
    r(SNOW, 0, 13, 100, 4);
    r("#d6cab0", 0, 18, 100, 2);
    // Statue and the clock.
    shape(ctx, "#a39a84", 0, 0, [[34, 14], [44, 4], [56, 4], [66, 14]]);
    disc(ctx, "#ffd98a", 50, 11, 5);
    r("#2b1208", 50, 8, 1, 4);
    r("#2b1208", 50, 11, 3, 1);
    for (const x of [14, 40, 66]) {
      shape(ctx, "#ffd98a", 0, 0, [[x, 54], [x, 34], [x + 4, 27], [x + 16, 27], [x + 20, 34], [x + 20, 54]]);
      for (let i = x + 4; i < x + 20; i += 5) r("#7d6a45", i, 28, 1, 26);
      r("#7d6a45", x, 40, 20, 1);
    }
    columns(r, 5, 22, 90, 34, 4, "#d6cab0", "#93886f");
    r("#4b2c18", 6, 56, 88, 6);
    r("#ffd98a", 40, 56, 20, 6);
  },
};

const museum = (w: number, h: number, roof: string, banners: string | null, count: number): Art => ({
  w,
  h,
  draw: (r, ctx) => {
    r("#aaa391", 0, 16, w, h - 16);
    r("#87806f", w - 4, 16, 4, h - 16);
    r(roof, 0, 13, w, 4);
    r(SNOW, 0, 11, w, 3);
    const mid = Math.round(w / 2);
    r("#c5bda9", mid - 25, 8, 50, h - 8);
    shape(ctx, "#d8d0bc", 0, 0, [[mid - 27, 10], [mid, 0], [mid + 27, 10]]);
    r(SNOW, mid - 27, 9, 54, 1);
    r("#3a2d24", mid - 20, 18, 40, h - 26);
    r("#ffd98a", mid - 6, h - 24, 12, 16);
    columns(r, mid - 22, 14, 45, h - 21, 5, "#eae3d2", "#a59d8a");
    for (let i = 0; i < count; i += 1) {
      const step = (mid - 30) / count;
      for (const x of [4 + i * step, mid + 28 + i * step]) {
        r("#4a4a55", Math.round(x), 24, 6, 14);
        r("#ffd98a", Math.round(x) + 1, 27, 4, 8);
        if (banners) r(banners, Math.round(x) + 8, 20, 4, 22);
      }
    }
    for (let i = 0; i < 4; i += 1) r(i % 2 ? "#c5bda9" : SNOW, mid - 26 - i * 2, h - 8 + i * 2, 52 + i * 4, 2);
  },
});

const guggenheim: Art = {
  w: 88,
  h: 58,
  draw: (r) => {
    r("#cfd5de", 0, 26, 30, 32);
    r(SNOW, 0, 24, 30, 3);
    for (let i = 0; i < 4; i += 1) {
      const x = 34 + i * 3;
      const w = 54 - i * 6;
      const y = 4 + i * 11;
      r("#f2f4f7", x, y, w, 8);
      r("#c3cad5", x + w - 7, y, 7, 8);
      r("#39415a", x + 2, y + 8, w - 4, 3);
      r("#ffd98a", x + 5, y + 9, w - 14, 1);
    }
    r(SNOW, 34, 2, 54, 2);
    r("#f2f4f7", 26, 48, 58, 10);
    r("#ffd98a", 40, 50, 18, 8);
    for (let x = 4; x < 26; x += 6) r("#ffd98a", x, 34, 3, 5);
  },
};

const cathedral: Art = {
  w: 62,
  h: 104,
  draw: (r, ctx) => {
    for (const x of [3, 43]) {
      shape(ctx, "#c9c6bd", 0, 0, [[x, 44], [x + 8, 4], [x + 16, 44]]);
      r("#e9e6dd", x + 7, 0, 2, 8);
      r("#c9c6bd", x, 42, 16, 62);
      r("#9b988e", x + 13, 42, 3, 62);
      r("#39415a", x + 6, 52, 4, 14);
      r("#ffd98a", x + 5, 78, 6, 12);
    }
    shape(ctx, "#b6b2a7", 0, 0, [[19, 104], [19, 54], [31, 38], [43, 54], [43, 104]]);
    disc(ctx, "#5aa8ff", 31, 64, 7);
    disc(ctx, "#ff8fd0", 31, 64, 3);
    shape(ctx, "#7a431c", 0, 0, [[25, 104], [25, 88], [31, 80], [37, 88], [37, 104]]);
    r("#ffd98a", 30, 88, 1, 16);
  },
};

const unitedNations: Art = {
  w: 112,
  h: 98,
  draw: (r) => {
    const random = seeded(193);
    r("#dfe3e8", 8, 2, 52, 88);
    r("#4d7f8f", 12, 4, 44, 84);
    r(SNOW, 8, 0, 52, 3);
    windows(r, random, 13, 7, 42, 78, "#39687a", 0.35, 5, 5);
    r("#cdd3da", 60, 66, 48, 26);
    r(SNOW, 60, 64, 48, 3);
    r("#ffd98a", 66, 74, 36, 5);
    const flags = ["#c8323c", "#3b6ea5", "#2f7043", "#d9a441", "#f4efe4"];
    for (let i = 0; i < 12; i += 1) {
      r("#c9ced4", 4 + i * 9, 76, 1, 22);
      r(flags[i % 5], 5 + i * 9, 76, 6, 2);
      r(flags[(i + 2) % 5], 5 + i * 9, 78, 6, 2);
    }
  },
};

const garden: Art = {
  w: 112,
  h: 56,
  draw: (r, ctx) => {
    shape(ctx, "#8f7f6a", 0, 0, [[0, 12], [10, 6], [102, 6], [112, 12], [112, 50], [102, 56], [10, 56], [0, 50]]);
    shape(ctx, SNOW, 0, 0, [[0, 12], [16, 2], [96, 2], [112, 12], [102, 8], [10, 8]]);
    for (let x = 6; x < 110; x += 6) r("#6b5d4c", x, 14, 1, 38);
    r("#0d0c11", 26, 20, 60, 16);
    r("#3b6ea5", 28, 22, 56, 12);
    r("#ff8a3c", 34, 25, 18, 6);
    r("#ffffff", 56, 25, 22, 2);
    r("#ffffff", 56, 29, 16, 2);
    r("#ffd98a", 40, 44, 32, 12);
  },
};

const library: Art = {
  w: 124,
  h: 58,
  draw: (r, ctx) => {
    museum(124, 58, "#b8b2a2", null, 3).draw(r, ctx);
    // Patience and Fortitude.
    for (const [x, face] of [[26, 1], [90, -1]]) {
      r("#8f897b", x - 1, 50, 12, 8);
      r("#e6e0d0", x, 44, 9, 6);
      r("#e6e0d0", face > 0 ? x + 5 : x - 1, 39, 6, 7);
      r("#b5ae9d", face > 0 ? x + 4 : x + 4, 40, 2, 5);
    }
  },
};

const flatiron: Art = {
  w: 50,
  h: 112,
  draw: (r, ctx) => {
    const random = seeded(23);
    shape(ctx, "#8d7f66", 0, 0, [[0, 10], [21, 4], [21, 112], [0, 104]]);
    shape(ctx, "#b8a888", 0, 0, [[29, 4], [50, 10], [50, 104], [29, 112]]);
    r("#d3c4a4", 20, 3, 10, 109);
    shape(ctx, SNOW, 0, 0, [[0, 11], [20, 2], [30, 2], [50, 11], [30, 5], [20, 5]]);
    windows(r, random, 2, 16, 18, 80, "#2a2430", 0.45, 5, 7);
    windows(r, random, 31, 16, 18, 80, "#2a2430", 0.45, 5, 7);
    windows(r, random, 22, 12, 6, 90, "#2a2430", 0.7, 6, 7);
    r("#efe3c6", 0, 84, 50, 1);
    r("#efe3c6", 0, 28, 50, 1);
  },
};

export const arch: Art = {
  w: 58,
  h: 60,
  draw: (r, ctx) => {
    r("#e3ddcf", 0, 8, 14, 52);
    r("#e3ddcf", 44, 8, 14, 52);
    r("#e3ddcf", 0, 8, 58, 16);
    r("#b7b0a0", 11, 24, 3, 36);
    r("#b7b0a0", 55, 8, 3, 52);
    shape(ctx, "#e3ddcf", 0, 0, [[14, 24], [44, 24], [44, 34], [38, 27], [20, 27], [14, 34]]);
    r("#f7f2e6", 0, 14, 58, 2);
    r("#c9c2b2", 4, 17, 50, 4);
    r("#f7f2e6", 26, 20, 6, 7);
    r(SNOW, -1, 5, 60, 3);
    r("#c9c2b2", 4, 34, 6, 10);
    r("#c9c2b2", 48, 34, 6, 10);
  },
};

const vessel: Art = {
  w: 58,
  h: 62,
  draw: (r) => {
    for (let i = 0; i < 7; i += 1) {
      const w = 58 - i * 4;
      const y = 2 + i * 8;
      r("#b8683a", (58 - w) / 2, y, w, 3);
      r("#e8a06a", (58 - w) / 2, y, w, 1);
      for (let x = (58 - w) / 2 + (i % 2) * 4; x < 58 - (58 - w) / 2 - 3; x += 9) {
        r("#8a4622", x, y + 3, 2, 5);
        r("#ffd98a", x + 3, y + 4, 4, 2);
      }
    }
    r("#8a4622", 14, 56, 30, 6);
    r(SNOW, 0, 0, 58, 2);
  },
};

const stockExchange: Art = {
  w: 112,
  h: 72,
  draw: (r, ctx) => {
    r("#b3aa97", 0, 14, 84, 52);
    r("#8d8574", 80, 14, 4, 52);
    shape(ctx, "#d8d0bc", 0, 0, [[4, 16], [42, 2], [80, 16]]);
    r(SNOW, 0, 13, 84, 2);
    r("#2b2d3a", 8, 22, 68, 38);
    // Flag across the front.
    for (let y = 0; y < 7; y += 1) r(y % 2 ? "#f4efe4" : "#c8323c", 22, 27 + y * 3, 40, 3);
    r("#2f4f8a", 22, 27, 16, 11);
    for (let i = 0; i < 6; i += 1) r("#ffffff", 24 + (i % 3) * 5, 29 + Math.floor(i / 3) * 5, 1, 1);
    columns(r, 6, 18, 72, 42, 6, "#eae3d2", "#a59d8a");
    r(SNOW, 0, 60, 84, 3);
    r("#c5bda9", 0, 63, 84, 5);
    // Charging Bull.
    r("rgba(0,0,0,0.3)", 84, 69, 28, 3);
    r("#a8702c", 88, 54, 18, 9);
    r("#d9a441", 88, 54, 18, 2);
    r("#a8702c", 103, 58, 7, 7);
    r("#e8c987", 108, 55, 2, 4);
    r("#e8c987", 102, 55, 2, 4);
    r("#7d4f1a", 88, 63, 3, 7);
    r("#7d4f1a", 94, 63, 3, 5);
    r("#7d4f1a", 101, 63, 3, 7);
    r("#7d4f1a", 85, 50, 3, 6);
  },
};

export const liberty: Art = {
  w: 60,
  h: 92,
  draw: (r, ctx) => {
    const [light, mid, dark] = ["#9fd6c0", "#74b39c", "#4c8573"];
    shape(ctx, "#8f897b", 0, 0, [[8, 92], [14, 76], [46, 76], [52, 92]]);
    r("#b7b0a0", 18, 60, 24, 18);
    r("#8f897b", 37, 60, 5, 18);
    r("#d3ccbb", 16, 58, 28, 3);
    shape(ctx, mid, 0, 0, [[22, 58], [25, 32], [35, 32], [39, 58]]);
    for (const x of [26, 30, 34]) r(dark, x, 36, 1, 22);
    r(light, 25, 24, 10, 10);
    r(light, 27, 16, 7, 8);
    r(dark, 28, 19, 1, 1);
    r(dark, 32, 19, 1, 1);
    for (const [x, y] of [[24, 13], [27, 11], [30, 10], [33, 11], [36, 13]]) r(light, x, y, 1, 5);
    r(mid, 26, 15, 9, 2);
    // Torch arm and tablet.
    shape(ctx, light, 0, 0, [[22, 30], [15, 12], [18, 11], [27, 27]]);
    r("#d9a441", 13, 8, 7, 3);
    r("#fff3b0", 15, 2, 3, 6);
    r("#ff9d3c", 14, 4, 5, 3);
    r(dark, 35, 34, 6, 10);
    r(light, 36, 35, 4, 8);
  },
};

export const tree: Art = {
  w: 22,
  h: 32,
  draw: (r) => {
    r("#4a2612", 10, 27, 3, 5);
    for (let y = 0; y < 28; y += 1) {
      const half = 1 + Math.floor((y % 9) * 0.5 + y * 0.2);
      r(y % 9 < 3 ? "#e3ecf7" : "#1f5636", 11 - half, y, half * 2, 1);
    }
  },
};

export const streetlight: Art = {
  w: 14,
  h: 44,
  draw: (r) => {
    r("#22252e", 6, 5, 2, 39);
    r("#22252e", 5, 39, 4, 5);
    r("#22252e", 2, 3, 10, 2);
    r("#fff3b0", 2, 5, 4, 4);
    r("#fff3b0", 8, 5, 4, 4);
    r(SNOW, 2, 2, 10, 1);
  },
};

/** Add floors: repeat the rows between `from` and `to`, which should span whole stories. */
const taller = (art: Art, from: number, to: number, times: number): Art => {
  const extra = (to - from) * times;
  return {
    w: art.w,
    h: art.h + extra,
    draw: (_, ctx) => {
      const image = render(art);
      ctx.drawImage(image, 0, 0, art.w, to, 0, 0, art.w, to);
      for (let i = 1; i <= times; i += 1) ctx.drawImage(image, 0, from, art.w, to - from, 0, to + (i - 1) * (to - from), art.w, to - from);
      ctx.drawImage(image, 0, to, art.w, art.h - to, 0, to + extra, art.w, art.h - to);
    },
  };
};

const centralParkTower: Art = {
  w: 34,
  h: 388,
  draw: (r) => {
    const random = seeded(57);
    for (const [x, y, w] of [[8, 0, 22], [4, 90, 28], [0, 230, 34]]) {
      r("#6f93b5", x, y, w, 388 - y);
      r("#9fc0da", x + 2, y, 3, 388 - y);
      r("#4c6d8f", x + w - 4, y, 4, 388 - y);
      r(SNOW, x, y, w, 2);
    }
    for (let y = 6; y < 376; y += 5) r("rgba(20,40,70,0.28)", y < 90 ? 8 : y < 230 ? 4 : 0, y, y < 90 ? 22 : y < 230 ? 28 : 34, 1);
    for (let i = 0; i < 110; i += 1) r("#ffeebc", 9 + Math.floor(random() * 18), 8 + Math.floor(random() * 73) * 5, 2, 3);
    r("#ffd98a", 8, 376, 18, 12);
  },
};

export const met = museum(140, 56, "#b8b2a2", "#c8323c", 3);

const apollo: Art = {
  w: 60,
  h: 74,
  draw: (r) => {
    const random = seeded(125);
    r("#b98d5e", 0, 6, 60, 68);
    r("#94693f", 56, 6, 4, 68);
    r(SNOW, 0, 3, 60, 4);
    windows(r, random, 4, 14, 24, 34, "#2a1c22", 0.6);
    // Tall red sign with a glowing edge, over a bright marquee.
    r("#ffd34d", 32, 0, 14, 52);
    r("#c8202c", 33, 1, 12, 50);
    for (let y = 5; y < 46; y += 8) r("#fff3d6", 36, y, 6, 5);
    r("#c8202c", 2, 50, 56, 12);
    r("#fff3d6", 5, 52, 50, 8);
    for (let x = 9; x < 50; x += 7) r("#2a1c22", x, 54, 5, 4);
    for (let x = 3; x < 58; x += 4) r("#ffd34d", x, 61, 2, 2);
    r("#2a1c22", 6, 63, 48, 11);
    r("#ffd98a", 20, 64, 20, 10);
  },
};

const cloisters: Art = {
  w: 96,
  h: 78,
  draw: (r, ctx) => {
    const random = seeded(1938);
    r("#a08c74", 0, 40, 96, 38);
    r("#a08c74", 58, 8, 24, 70);
    r("#7d6b56", 78, 8, 4, 70);
    r("#a8583c", 0, 36, 58, 5);
    r("#a8583c", 82, 36, 14, 5);
    r("#a8583c", 56, 4, 28, 5);
    r(SNOW, 0, 34, 58, 3);
    r(SNOW, 56, 2, 28, 3);
    r(SNOW, 82, 34, 14, 3);
    for (const y of [16, 30]) for (const x of [63, 72]) r("#2a2430", x, y, 4, 9);
    for (let i = 0; i < 6; i += 1) shape(ctx, "#ffd98a", 0, 0, [[4 + i * 9, 70], [4 + i * 9, 56], [7 + i * 9, 52], [10 + i * 9, 56], [10 + i * 9, 70]]);
    for (let i = 0; i < 90; i += 1) r("rgba(60,45,30,0.25)", Math.floor(random() * 92), 42 + Math.floor(random() * 34), 4, 1);
  },
};

/**
 * Real heights at a quarter step per foot: One World Trade 1,776 ft, Central Park Tower 1,550, Empire State 1,250
 * to the roof, Chrysler 1,046, UN 505. `rise` stretches a drawing upward.
 *
 * Landmarks to find, west to east: block column and row, and offset from the block's left edge.
 */
export const landmarks: { name: string; art: Art; column: number; row: number; x: number; live?: boolean; rise?: number }[] = [
  { name: "The Cloisters", art: cloisters, column: 0, row: 2, x: 10 },
  { name: "Apollo Theater", art: apollo, column: 3, row: 8, x: 46 },
  { name: "Natural History Museum", art: museum(136, 60, "#4b8166", null, 3), column: 1, row: 14, x: 8 },
  { name: "Guggenheim", art: guggenheim, column: 5, row: 14, x: 12 },
  { name: "Central Park Tower", art: centralParkTower, column: 4, row: 20, x: 58 },
  { name: "Rockefeller Center", art: taller(rockefeller, 10, 52, 2), column: 4, row: 22, x: 12 },
  { name: "St. Patrick's Cathedral", art: cathedral, column: 5, row: 22, x: 12 },
  { name: "Times Square", art: timesSquare, column: 3, row: 23, x: 4, live: true },
  { name: "Grand Central", art: grandCentral, column: 5, row: 23, x: 10 },
  { name: "Chrysler Building", art: taller(chrysler, 55, 109, 2), column: 6, row: 23, x: 8 },
  { name: "United Nations", art: taller(unitedNations, 12, 42, 1), column: 7, row: 22, x: 32 },
  { name: "The Vessel", art: vessel, column: 0, row: 24, x: 46 },
  { name: "New York Public Library", art: library, column: 4, row: 24, x: 14 },
  { name: "Madison Square Garden", art: garden, column: 3, row: 25, x: 20 },
  { name: "Empire State Building", art: taller(empire, 52, 118, 3), column: 4, row: 25, x: 44 },
  { name: "Flatiron Building", art: flatiron, column: 4, row: 28, x: 94 },
  { name: "One World Trade Center", art: oneWorldTrade, column: 2, row: 37, x: 48, rise: 2.41 },
  { name: "Wall Street", art: stockExchange, column: 4, row: 38, x: 40 },
];

/** Stands on some of the roofs. */
export const waterTank: Art = {
  w: 12,
  h: 18,
  draw: (r) => {
    r("#3a2418", 2, 11, 1, 7);
    r("#3a2418", 9, 11, 1, 7);
    r("#6d4428", 1, 4, 10, 8);
    r("#4b2c18", 8, 4, 3, 8);
    r(SNOW, 2, 1, 8, 2);
    r(SNOW, 1, 3, 10, 1);
  },
};

/** One end of the Brooklyn Bridge's stone gate, with the road running through it. */
export const bridgeGate: Art = {
  w: 78,
  h: 104,
  draw: (r, ctx) => {
    r("#a08a6c", 0, 4, 78, 100);
    for (let y = 10; y < 104; y += 7) r("rgba(60,40,20,0.28)", 0, y, 78, 1);
    r("#c2ab88", 0, 4, 78, 3);
    r("#c2ab88", 0, 24, 78, 2);
    r(SNOW, 0, 1, 78, 3);
    ctx.globalCompositeOperation = "destination-out";
    shape(ctx, "#000", 0, 0, [[14, 104], [14, 56], [39, 32], [64, 56], [64, 104]]);
    ctx.globalCompositeOperation = "source-over";
  },
};

export const stone: Art = {
  w: 32,
  h: 32,
  draw: (r) => {
    r("#8f7a5e", 0, 0, 32, 32);
    for (let y = 0; y < 32; y += 7) r("rgba(60,40,20,0.3)", 0, y, 32, 1);
    r(SNOW, 0, 0, 32, 3);
  },
};

/* ---------- the two who show up for AC/DC ---------- */

/** Comet: a racer in red and gold armor with swept wings and two huge boosters, seen from behind. */
const RED_AND_GOLD = ["#a8182a", "#d92b36", "#5c0f1c", "#f2b632"];
export const comet = (beat: number, [armor, light, dark, trim] = RED_AND_GOLD): Art => ({
  w: 56,
  h: 46,
  draw: (r, ctx) => {
    // Swept wings with glowing edges.
    for (const side of [-1, 1]) {
      const at = (x: number) => 28 + x * side;
      shape(ctx, armor, 0, 0, [[at(5), 12], [at(28), 24], [at(24), 27], [at(5), 22]]);
      shape(ctx, trim, 0, 0, [[at(24), 27], [at(28), 24], [at(28), 26], [at(25), 29]]);
      shape(ctx, light, 0, 0, [[at(5), 12], [at(24), 22], [at(20), 23], [at(5), 17]]);
    }
    // Legs together, tapering into a tail fin.
    shape(ctx, dark, 0, 0, [[22, 24], [34, 24], [31, 38], [25, 38]]);
    shape(ctx, trim, 0, 0, [[28, 34], [32, 42], [24, 42]]);
    // Back plates.
    shape(ctx, light, 0, 0, [[19, 11], [37, 11], [34, 26], [22, 26]]);
    r(trim, 21, 12, 14, 2);
    r(trim, 27, 14, 2, 11);
    // Finned helmet with a wraparound visor.
    shape(ctx, armor, 0, 0, [[23, 11], [23, 5], [26, 2], [30, 2], [33, 5], [33, 11]]);
    r(trim, 23, 6, 1, 3);
    r(trim, 32, 6, 1, 3);
    shape(ctx, trim, 0, 0, [[27, 9], [27, 0], [29, 0], [29, 9]]);
    // Boosters.
    for (const x of [16, 33]) {
      r("#c98a1c", x, 13, 7, 14);
      r("#ffd873", x + 1, 13, 2, 14);
      r(dark, x, 17, 7, 2);
      r(dark, x + 1, 26, 5, 3);
      r("#ff3a34", x, 29, 7, 9 + beat * 5);
      r("#ffffff", x + 1, 29, 5, 6 + beat * 3);
    }
  },
});

/** Grudge: a bald, scarred green brute in ripped jeans, with stone knuckles that drag on the ground and a permanent scowl. */
export const grudge = (pose: "stand" | "cheer" | "leap", beat: number): Art => ({
  w: 92,
  h: 80,
  draw: (r, ctx) => {
    const random = seeded(77);
    const [hide, light, dark, ink] = ["#4c7a35", "#6c9c48", "#2f5124", "#141c12"];
    const [rock, denim, seam] = ["#5d6259", "#2c4168", "#1b2a48"];
    const both = (draw: (at: (x: number) => number, side: number) => void) => {
      for (const side of [-1, 1]) draw((x) => 46 + x * side, side);
    };
    // Short, wide-planted legs with stone kneecaps.
    const feet = pose === "leap" ? 73 : 80;
    both((at) => {
      shape(ctx, dark, 0, 0, [[at(2), 52], [at(17), 50], [at(23), feet - 5], [at(7), feet - 5]]);
      shape(ctx, hide, 0, 0, [[at(6), 54], [at(15), 53], [at(19), feet - 6], [at(10), feet - 6]]);
      shape(ctx, ink, 0, 0, [[at(5), feet], [at(6), feet - 6], [at(23), feet - 6], [at(27), feet]]);
      for (const toe of [10, 16, 22]) shape(ctx, hide, 0, 0, [[at(toe - 2), feet - 1], [at(toe - 2), feet - 5], [at(toe + 2), feet - 5], [at(toe + 2), feet - 1]]);
    });
    // A slab of a torso, much wider at the top.
    shape(ctx, dark, 0, 0, [[14, 20], [78, 20], [68, 44], [64, 58], [28, 58], [24, 44]]);
    both((at) => {
      shape(ctx, hide, 0, 0, [[at(1), 29], [at(24), 25], [at(22), 38], [at(12), 43], [at(1), 41]]);
      shape(ctx, light, 0, 0, [[at(4), 30], [at(21), 27], [at(20), 30], [at(5), 33]]);
      for (const y of [45, 50]) shape(ctx, hide, 0, 0, [[at(1), y], [at(12), y - 1], [at(11), y + 3], [at(1), y + 4]]);
    });
    // Jeans that gave up at the knees, held on with rope.
    const hem = feet - 14;
    both((at) => {
      shape(ctx, seam, 0, 0, [[at(0), 54], [at(19), 54], [at(23), hem - 2], [at(19), hem + 3], [at(16), hem - 1], [at(12), hem + 4], [at(9), hem], [at(6), hem + 2], [at(4), 61], [at(0), 60]]);
      shape(ctx, denim, 0, 0, [[at(1), 55], [at(17), 55], [at(20), hem - 2], [at(16), hem - 3], [at(12), hem + 1], [at(8), hem - 2], [at(6), 60], [at(1), 59]]);
      shape(ctx, hide, 0, 0, [[at(11), 60], [at(16), 59], [at(17), 62], [at(12), 63]]);
    });
    r("#b59a6a", 27, 53, 38, 2);
    r("#b59a6a", 49, 55, 2, 5);
    // Cracks and old scars.
    for (let i = 0; i < 26; i += 1) r(random() > 0.5 ? dark : ink, 26 + Math.floor(random() * 40), 30 + Math.floor(random() * 21), 1, 2);
    shape(ctx, "#93a878", 0, 0, [[54, 30], [56, 30], [64, 41], [62, 41]]);
    // Arms thicker than its legs, ending in boulder fists.
    both((at, side) => {
      const up = pose === "leap" || (pose === "cheer" && (beat % 2 === 0) === (side < 0));
      const [elbow, wrist, fist] = up ? [12, 6, 8] : [44, 58, 66];
      shape(ctx, dark, 0, 0, [[at(22), 22], [at(38), 24], [at(43), elbow], [at(42), wrist], [at(29), wrist], [at(27), elbow]]);
      shape(ctx, hide, 0, 0, [[at(27), 24], [at(36), 25], [at(40), elbow], [at(39), wrist], [at(32), wrist], [at(31), elbow]]);
      disc(ctx, ink, at(35), fist, 10);
      disc(ctx, hide, at(35), fist, 9);
      for (const knuckle of [29, 34, 39]) {
        shape(ctx, rock, 0, 0, [[at(knuckle - 2), fist + 1], [at(knuckle + 2), fist + 1], [at(knuckle + 2), fist + 5], [at(knuckle - 2), fist + 5]]);
        shape(ctx, ink, 0, 0, [[at(knuckle + 2), fist], [at(knuckle + 3), fist], [at(knuckle + 3), fist + 7], [at(knuckle + 2), fist + 7]]);
      }
    });
    // Heavy round shoulders.
    both((at) => {
      disc(ctx, dark, at(29), 23, 11);
      disc(ctx, hide, at(29), 22, 10);
      shape(ctx, light, 0, 0, [[at(22), 15], [at(29), 12], [at(36), 16], [at(34), 18], [at(29), 15], [at(24), 18]]);
    });
    // Head sunk low between them: flat bald skull, a shelf of a brow, and a jaw like a shovel.
    shape(ctx, ink, 0, 0, [[33, 10], [38, 5], [54, 5], [59, 10], [62, 29], [55, 36], [37, 36], [30, 29]]);
    shape(ctx, hide, 0, 0, [[34, 11], [39, 6], [53, 6], [58, 11], [60, 28], [54, 35], [38, 35], [32, 28]]);
    shape(ctx, light, 0, 0, [[39, 7], [53, 7], [55, 9], [37, 9]]);
    both((at) => {
      r(ink, Math.min(at(3), at(11)), 16, 8, 6);
      shape(ctx, "#f4d35e", 0, 0, [[at(4), 20], [at(10), 17], [at(10), 21], [at(4), 21]]);
      shape(ctx, "#c8202c", 0, 0, [[at(5), 19], [at(7), 19], [at(7), 21], [at(5), 21]]);
      shape(ctx, dark, 0, 0, [[at(0), 17], [at(13), 10], [at(14), 14], [at(1), 21]]);
      r(ink, Math.min(at(1), at(3)), 23, 2, 2);
    });
    // Gritted, flat, blocky teeth.
    shape(ctx, ink, 0, 0, [[35, 27], [57, 27], [55, 34], [37, 34]]);
    for (let x = 37; x < 55; x += 3) {
      r("#d9d3b4", x, 28, 2, 2);
      r("#bdb692", x, 31, 2, 2);
    }
  },
});

export function drawPerson(ctx: Ctx, x: number, y: number, coat: string, umbrella: boolean, step: boolean) {
  rect(ctx, "#1b1e2a", x - 2, y - 3, 1, step ? 3 : 2);
  rect(ctx, "#1b1e2a", x + 1, y - 3, 1, step ? 2 : 3);
  rect(ctx, coat, x - 2, y - 9, 5, 6);
  rect(ctx, "#d9a27e", x - 1, y - 12, 3, 3);
  rect(ctx, "#33211a", x - 1, y - 13, 3, 1);
  if (!umbrella) return;
  rect(ctx, "#22252e", x + 3, y - 16, 1, 10);
  rect(ctx, "#22252e", x - 3, y - 17, 11, 2);
  rect(ctx, coat, x - 1, y - 19, 7, 2);
}
