import { disc, rect, seeded, shape } from "./nook-pixels";
import { writeText } from "./drive-world";
import { type Art, columns, makeCanvas, type Paint, render, windows } from "./nyc-art";

/** Drawings for San Francisco and the road there. */
const GLASS = "#33435c";

/** The bay window of a row house: how far across it goes and which rows it covers. */
export function houseBay(w: number, h: number) {
  const wide = Math.min(22, w - 12);
  const from = Math.round((w - wide) / 2) - 1;
  const floors = Math.max(1, Math.ceil((h - 63) / 21));
  return { from, to: from + wide + 2, top: 14, bottom: 14 + floors * 21 };
}

/** Concrete under a house on a slope. */
export const footing: Art = {
  w: 58,
  h: 60,
  draw: (r) => {
    r("#a39a8c", 0, 0, 58, 60);
    r("#c2b9aa", 0, 0, 58, 2);
    for (let y = 9; y < 60; y += 10) r("#8f8678", 0, y, 58, 1);
    for (let x = 14; x < 58; x += 15) r("#968d7f", x, 2, 1, 58);
  },
};

/** The round, clipped trees along the sidewalks. */
export const streetTree: Art = {
  w: 22,
  h: 36,
  draw: (r, ctx) => {
    r("#6b5140", 10, 18, 2, 18);
    disc(ctx, "#35603a", 11, 11, 10);
    disc(ctx, "#4a7c48", 9, 9, 7);
    disc(ctx, "#64975a", 7, 6, 3);
    for (const [x, y] of [[14, 14], [5, 14], [16, 8], [11, 17]]) r("#2a4f30", x, y, 2, 1);
  },
};

/** Painted wooden row houses with bay windows, a garage and front steps. */
export function rowHouse(w: number, h: number, seed: number): Art {
  return {
    w,
    h,
    draw: (r) => {
      const random = seeded(seed);
      random();
      const [wall, trim, accent] = [
        ["#dcc3a4", "#f6eedf", "#96573d"], ["#a3bcc2", "#f2efe6", "#4a6b7a"], ["#d8aa9c", "#f8ede2", "#8c4a45"], ["#aebd9d", "#f3f0e2", "#5f7550"],
        ["#dccb93", "#f7f1de", "#94773a"], ["#aca3bd", "#f1edf2", "#62557c"], ["#dedacf", "#fbfaf5", "#6f7a86"], ["#c9c4b8", "#f4f1e8", "#7b4a3a"],
        ["#8d9aa3", "#eef0ee", "#3c4a56"], ["#efe8d8", "#ffffff", "#a88a5c"],
      ][Math.floor(random() * 10)];
      r(wall, 0, 6, w, h - 6);
      // Clapboards, and a little grime toward the street.
      for (let y = 12; y < h - 22; y += 3) r("rgba(70,50,40,0.09)", 0, y, w, 1);
      r("rgba(70,50,40,0.10)", 0, h - 30, w, 30);
      // Heavy cornice on brackets, with its shadow.
      r(accent, 0, 3, w, 5);
      r(trim, 0, 0, w, 3);
      r("rgba(50,35,40,0.3)", 0, 11, w, 2);
      for (let x = 2; x < w - 2; x += 5) r(trim, x, 7, 2, 5);
      // Narrow windows beside the bay.
      for (let y = 17; y + 22 < h - 24; y += 21) {
        for (const x of w > 40 ? [3, w - 8] : []) {
          r(trim, x - 1, y - 1, 7, 15);
          r(random() < 0.25 ? "#ffdf9a" : GLASS, x, y, 5, 12);
          r(trim, x, y + 6, 5, 1);
        }
      }
      // A bay window on every floor.
      const bay = Math.min(22, w - 12);
      const left = Math.round((w - bay) / 2);
      for (let y = 15; y + 24 < h - 24; y += 21) {
        r(trim, left - 1, y, bay + 2, 18);
        r(accent, left - 1, y + 15, bay + 2, 3);
        const lit = random() < 0.35 ? "#ffdf9a" : GLASS;
        r(lit, left + 1, y + 3, 4, 11);
        r(lit, left + 7, y + 3, bay - 14, 11);
        r(lit, left + bay - 5, y + 3, 4, 11);
        // Sashes, a glint of sunset and the sill's shadow.
        r(trim, left + 1, y + 8, bay - 2, 1);
        if (lit === GLASS) r("#c98f86", left + 8, y + 4, 3, 3);
        r("rgba(50,35,40,0.25)", left - 1, y + 18, bay + 2, 1);
      }
      // Garage and front door.
      r(trim, 3, h - 21, w - 18, 21);
      r(accent, 5, h - 18, w - 22, 18);
      for (let y = h - 14; y < h; y += 5) r(wall, 5, y, w - 22, 1);
      r(trim, w - 13, h - 23, 11, 23);
      r("#4a2c22", w - 11, h - 20, 7, 16);
      r("#a7a39b", w - 13, h - 4, 11, 4);
    },
  };
}

const transamerica: Art = {
  w: 48,
  h: 213,
  draw: (r) => {
    const random = seeded(853);
    for (let y = 0; y < 213; y += 1) {
      const half = 1 + Math.floor((y / 213) * 22);
      r(y < 44 ? "#c9ced6" : "#ece8de", 24 - half, y, half * 2, 1);
      r("#c3bdb0", 24 + half - 2, y, 2, 1);
      if (y > 50 && y % 5 < 2 && y < 196) for (let x = 24 - half + 2; x < 24 + half - 3; x += 4) r(random() < 0.3 ? "#ffd98a" : "#4b5568", x, y, 3, 1);
    }
    // The two wings near the top.
    for (const x of [10, 34]) r("#ded9cd", x, 92, 4, 104);
    for (let x = 4; x < 44; x += 6) r("#8d877a", x, 198, 2, 15);
  },
};

const salesforce: Art = {
  w: 46,
  h: 267,
  draw: (r) => {
    const random = seeded(1070);
    for (let y = 0; y < 267; y += 1) {
      const half = y < 60 ? Math.round(13 + 10 * Math.sin((y / 60) * (Math.PI / 2))) : 23;
      r(y < 22 ? "#f0c9b0" : "#a9bfd4", 23 - half, y, half * 2, 1);
      r("#d4e2ee", 23 - half + 2, y, 4, 1);
      r("#7e97b2", 23 + half - 5, y, 5, 1);
      if (y > 24 && y % 4 === 0) r("rgba(40,60,90,0.35)", 23 - half, y, half * 2, 1);
    }
    for (let i = 0; i < 60; i += 1) r("#ffeebc", 5 + Math.floor(random() * 34), 66 + Math.floor(random() * 45) * 4, 2, 3);
    r("#33435c", 4, 248, 38, 19);
    r("#ffd98a", 8, 252, 30, 12);
  },
};

const coit: Art = {
  w: 34,
  h: 108,
  draw: (r) => {
    r("#e9e1cf", 8, 0, 18, 100);
    for (let x = 10; x < 25; x += 4) r("#c9bfa8", x, 18, 1, 74);
    r("#cbc1ab", 23, 0, 3, 100);
    r("#d8cfba", 7, 16, 20, 3);
    for (const x of [10, 15, 20]) r("#4b4a55", x, 5, 3, 10);
    r("#d8cfba", 0, 88, 34, 20);
    r("#4a2c22", 14, 95, 6, 13);
  },
};

/** Stands on the water side of the Embarcadero, looking up Market Street. */
export const ferryBuilding: Art = {
  w: 136,
  h: 104,
  draw: (r) => {
    r("#dcd5c6", 0, 66, 136, 38);
    r("#8d8a82", 0, 62, 136, 5);
    for (let x = 5; x < 130; x += 11) {
      if (x > 54 && x < 76) continue;
      r("#4b5568", x, 78, 6, 26);
      r("#f3eee2", x, 74, 6, 3);
    }
    // Clock tower.
    r("#e6dfd0", 58, 14, 20, 90);
    r("#bdb5a4", 74, 14, 4, 90);
    r("#e6dfd0", 62, 5, 12, 10);
    r("#8d8a82", 65, 0, 6, 6);
    r("#2b2a33", 61, 26, 13, 13);
    r("#fbf6e8", 62, 27, 11, 11);
    r("#2b2a33", 67, 28, 1, 5);
    r("#2b2a33", 67, 32, 4, 1);
    for (const y of [46, 56]) for (const x of [61, 68]) r("#4b5568", x, y, 4, 7);
    r("#ffd98a", 61, 86, 14, 18);
  },
};

const cityHall: Art = {
  w: 132,
  h: 104,
  draw: (r, ctx) => {
    r("#e2ddd0", 0, 60, 132, 44);
    r("#c4bdac", 0, 57, 132, 4);
    windows(r, seeded(5), 4, 66, 38, 30, GLASS, 0.3, 7, 11);
    windows(r, seeded(6), 90, 66, 38, 30, GLASS, 0.3, 7, 11);
    // Dome with gold ribs.
    r("#e2ddd0", 46, 40, 40, 22);
    columns(r, 48, 42, 36, 16, 7, "#f5f1e6", "#aaa393");
    shape(ctx, "#5f7f86", 0, 0, [[46, 40], [48, 28], [55, 19], [77, 19], [84, 28], [86, 40]]);
    for (const x of [52, 60, 66, 72, 79]) r("#e0b84a", x, 22, 1, 18);
    r("#e0b84a", 61, 10, 10, 10);
    r("#e0b84a", 65, 0, 2, 11);
    columns(r, 44, 68, 44, 28, 7, "#f5f1e6", "#aaa393");
    shape(ctx, "#d3ccbb", 0, 0, [[42, 68], [66, 58], [90, 68]]);
    r("#b7b0a0", 40, 97, 52, 7);
  },
};

const fineArts: Art = {
  w: 124,
  h: 92,
  draw: (r, ctx) => {
    // The rotunda, with colonnades on both sides.
    shape(ctx, "#cf8a5a", 0, 0, [[34, 34], [38, 18], [50, 6], [74, 6], [86, 18], [90, 34]]);
    shape(ctx, "#e3a878", 0, 0, [[40, 30], [44, 18], [52, 10], [58, 9], [50, 30]]);
    r("#d9b48c", 32, 33, 60, 12);
    r("#b98f68", 32, 43, 60, 2);
    r("#d9b48c", 36, 45, 52, 47);
    r("#5a4650", 50, 54, 24, 38);
    disc(ctx, "#5a4650", 62, 54, 12);
    columns(r, 34, 46, 14, 46, 2, "#efd0a8", "#a77e5a");
    columns(r, 76, 46, 14, 46, 2, "#efd0a8", "#a77e5a");
    for (const x of [0, 94]) {
      r("#d9b48c", x, 56, 30, 7);
      columns(r, x + 1, 63, 28, 29, 4, "#efd0a8", "#a77e5a");
    }
  },
};

const signOnBricks = (w: number, h: number, wall: string, sign: string, seed: number, extra: (r: Paint) => void): Art => ({
  w,
  h,
  draw: (r) => {
    r(wall, 0, 18, w, h - 18);
    r("rgba(0,0,0,0.25)", w - 4, 18, 4, h - 18);
    r("#f3e4c6", 0, 16, w, 3);
    windows(r, seeded(seed), 5, 26, w - 10, h - 56, "#2e2a38", 0.6, 11, 14);
    r("#2e2a38", 4, h - 24, w - 8, 24);
    for (let x = 7; x < w - 16; x += 18) r("#ffd98a", x, h - 21, 13, 17);
    r(sign, 8, 0, w - 16, 14);
    extra(r);
  },
});

/** Warehouse letters made of light bulbs. */
const bulbs = (r: Paint, color: string, from: number, to: number, y: number) => {
  for (let x = from; x < to; x += 7) {
    r(color, x, y, 5, 8);
    r("rgba(0,0,0,0.55)", x + 2, y + 3 + (x % 3), 1, 3);
  }
};
const ghirardelli = signOnBricks(124, 78, "#a4503a", "#7c3526", 1893, (r) => bulbs(r, "#ffeebc", 14, 108, 3));
const oraclePark = signOnBricks(136, 84, "#9a4a38", "#2b2a33", 24, (r) => {
  bulbs(r, "#ff8a2e", 26, 108, 3);
  for (const x of [0, 122]) {
    r("#c8c2b4", x, 4, 14, 80);
    r("#2f6b4a", x, 0, 14, 5);
    r("#fbf6e8", x + 3, 14, 8, 8);
  }
});

const wharf: Art = {
  w: 108,
  h: 78,
  draw: (r, ctx) => {
    r("#5b8aa6", 0, 34, 108, 44);
    for (let y = 38; y < 60; y += 4) r("#4c7690", 0, y, 108, 1);
    r("#f7f2e6", 0, 32, 108, 3);
    // Ship's wheel sign with a crab.
    disc(ctx, "#8a4a2a", 54, 20, 20);
    disc(ctx, "#fbf6e8", 54, 20, 16);
    disc(ctx, "#d8402c", 54, 21, 7);
    for (const side of [-1, 1]) {
      shape(ctx, "#d8402c", 0, 0, [[54 + side * 6, 18], [54 + side * 12, 10], [54 + side * 13, 15], [54 + side * 8, 21]]);
      for (const y of [22, 26]) r("#d8402c", side > 0 ? 60 : 42, y, 6, 1);
    }
    for (const x of [8, 40, 72]) {
      r("#c8323c", x - 3, 50, 32, 6);
      for (let i = 0; i < 32; i += 8) r("#fbf6e8", x - 3 + i, 50, 4, 6);
      r("#ffd98a", x, 58, 18, 15);
      r("#4a2c22", x + 20, 58, 7, 20);
    }
  },
};

const paintedLadies: Art = {
  w: 136,
  h: 84,
  draw: (r, ctx) => {
    const looks = [["#d9a6a0", "#8e4a52"], ["#a9c8d8", "#48708c"], ["#e8d79a", "#a5803c"], ["#b8cfa6", "#5f7f4c"]];
    looks.forEach(([wall, accent], i) => {
      const x = i * 34;
      shape(ctx, accent, 0, 0, [[x, 28], [x + 17, 0], [x + 34, 28]]);
      shape(ctx, wall, 0, 0, [[x + 5, 27], [x + 17, 6], [x + 29, 27]]);
      r(wall, x + 1, 27, 32, 57);
      r("#fbf3e4", x, 26, 34, 3);
      r(GLASS, x + 13, 16, 8, 9);
      for (const y of [33, 52]) {
        r("#fbf3e4", x + 3, y, 18, 16);
        r(i % 2 ? "#ffdf9a" : GLASS, x + 5, y + 3, 6, 10);
        r(GLASS, x + 13, y + 3, 6, 10);
        r("#fbf3e4", x + 24, y, 7, 14);
        r(GLASS, x + 25, y + 2, 5, 10);
      }
      r(accent, x + 3, 71, 17, 13);
      r("#4a2c22", x + 24, 68, 7, 16);
    });
  },
};

const sutro: Art = {
  w: 48,
  h: 244,
  draw: (r) => {
    const paint = (y: number) => (Math.floor(y / 22) % 2 ? "#f1ece2" : "#d8452f");
    for (let y = 0; y < 244; y += 1) {
      const spread = y < 90 ? 14 : 14 - Math.min(8, Math.floor((y - 90) / 6)) + Math.max(0, Math.floor((y - 160) / 7));
      r(paint(y), 24 - spread - 2, y, 4, 1);
      r(paint(y), 24 + spread - 2, y, 4, 1);
      if (y > 10) r(paint(y), 23, y, 3, 1);
    }
    for (const y of [60, 90, 138, 190]) r("#d8452f", 8, y, 32, 4);
  },
};

const castro: Art = {
  w: 60,
  h: 104,
  draw: (r) => {
    r("#e8d6b4", 0, 18, 60, 86);
    r("#c9b48e", 56, 18, 4, 86);
    r("#b0603c", 8, 12, 44, 8);
    r(GLASS, 8, 34, 10, 26);
    r(GLASS, 42, 34, 10, 26);
    // Tall neon blade.
    r("#23306a", 24, 0, 12, 74);
    r("#ff5a8a", 24, 0, 12, 2);
    for (let y = 6; y < 68; y += 11) r("#ff9ab8", 27, y, 6, 7);
    r("#c8323c", 3, 72, 54, 11);
    r("#fbf6e8", 6, 74, 48, 7);
    for (let x = 9; x < 50; x += 6) r("#2b2a33", x, 76, 4, 3);
    r("#2b2a33", 6, 84, 48, 20);
    r("#ffd98a", 20, 86, 20, 18);
  },
};

const missionDolores: Art = {
  w: 72,
  h: 66,
  draw: (r, ctx) => {
    shape(ctx, "#b0603c", 0, 0, [[0, 22], [36, 0], [72, 22]]);
    shape(ctx, "#f4efe4", 0, 0, [[6, 22], [36, 4], [66, 22]]);
    r("#f4efe4", 4, 22, 64, 44);
    r("#d9d2c2", 64, 22, 4, 44);
    columns(r, 8, 40, 56, 26, 4, "#ffffff", "#cfc7b6");
    r("#b9a27c", 6, 36, 60, 4);
    for (const x of [22, 34, 46]) r("#4a2c22", x, 20, 5, 9);
    r("#4a2c22", 30, 46, 12, 20);
  },
};

const conservatory: Art = {
  w: 132,
  h: 66,
  draw: (r, ctx) => {
    r("#f2f6f2", 0, 42, 132, 24);
    disc(ctx, "#f2f6f2", 66, 30, 24);
    r("#f2f6f2", 64, 0, 4, 8);
    for (const [x, w] of [[2, 38], [92, 38], [46, 40]]) for (let i = 0; i < w; i += 5) r("#9cc4b4", x + i, x === 46 ? 24 : 46, 3, x === 46 ? 38 : 16);
    r("#f2f6f2", 42, 38, 48, 3);
    r("#5c7f45", 60, 52, 12, 14);
  },
};

const chinatown: Art = {
  w: 88,
  h: 70,
  draw: (r, ctx) => {
    const roof = (x: number, y: number, w: number) => {
      shape(ctx, "#2f7d5a", 0, 0, [[x, y + 9], [x + 8, y], [x + w - 8, y], [x + w, y + 9]]);
      r("#e0b84a", x, y + 8, w, 2);
      r("#e0b84a", x + 8, y - 1, w - 16, 2);
    };
    r("#8d877a", 0, 22, 88, 48);
    for (const x of [4, 24, 60, 80]) r("#c8323c", x, 24, 5, 46);
    r("#2b2a33", 32, 32, 25, 38);
    r("#2b2a33", 11, 42, 11, 28);
    r("#2b2a33", 67, 42, 11, 28);
    r("#c8323c", 28, 14, 33, 14);
    r("#e0b84a", 33, 17, 23, 7);
    roof(20, 4, 48);
    roof(0, 24, 32);
    roof(56, 24, 32);
    for (const x of [16, 72]) disc(ctx, "#ff5a3c", x, 40, 3);
  },
};

export const sfLandmarks: { name: string; art: Art; column: number; row: number; x: number }[] = [
  { name: "Palace of Fine Arts", art: fineArts, column: 3, row: 0, x: 14 },
  { name: "Ghirardelli Square", art: ghirardelli, column: 8, row: 0, x: 14 },
  { name: "Fisherman's Wharf", art: wharf, column: 9, row: 0, x: 20 },
  { name: "Coit Tower", art: coit, column: 11, row: 1, x: 60 },
  { name: "Chinatown", art: chinatown, column: 10, row: 2, x: 30 },
  { name: "Transamerica Pyramid", art: transamerica, column: 11, row: 2, x: 52 },
  { name: "Salesforce Tower", art: salesforce, column: 11, row: 5, x: 74 },
  { name: "City Hall", art: cityHall, column: 8, row: 5, x: 10 },
  { name: "Painted Ladies", art: paintedLadies, column: 7, row: 6, x: 8 },
  { name: "Oracle Park", art: oraclePark, column: 11, row: 7, x: 8 },
  { name: "Mission Dolores", art: missionDolores, column: 8, row: 8, x: 40 },
  { name: "Castro Theatre", art: castro, column: 6, row: 9, x: 44 },
  { name: "Sutro Tower", art: sutro, column: 2, row: 10, x: 52 },
];
export const greenhouse = conservatory;

/** The prison on top of the island. The doors are shut for now. */
export const cellhouse: Art = {
  w: 118,
  h: 36,
  draw: (r) => {
    r("#d9d0bd", 0, 4, 118, 32);
    r("#c2b8a3", 0, 2, 118, 4);
    r("#efe8d8", 0, 2, 118, 1);
    for (let x = 6; x < 112; x += 9) {
      if (x > 46 && x < 68) continue;
      r("#3b3f4a", x, 9, 5, 15);
      for (const bar of [1, 3]) r("#8d8f94", x + bar, 9, 1, 15);
      r("#b3a993", x, 24, 5, 1);
    }
    // Rust and salt running down the walls.
    for (const x of [14, 33, 78, 101]) r("rgba(120,74,48,0.35)", x, 25, 2, 9);
    r("#c2b8a3", 46, 6, 26, 30);
    r("#8d8f94", 49, 11, 20, 3);
    r("#5a3a2a", 52, 18, 14, 18);
    r("#3a241a", 58, 18, 2, 18);
    r("#d9a43a", 56, 27, 1, 2);
    r("#d9a43a", 61, 27, 1, 2);
  },
};
export const beacon: Art = {
  w: 14,
  h: 66,
  draw: (r) => {
    r("#ece6d8", 4, 12, 6, 54);
    r("#c9c1af", 8, 12, 2, 54);
    r("#4b4a55", 2, 10, 10, 2);
    r("#ffef9a", 4, 3, 6, 7);
    r("#4b4a55", 3, 1, 8, 2);
    for (const y of [24, 40]) r("#3b3f4a", 6, y, 2, 4);
  },
};
export const waterTower: Art = {
  w: 26,
  h: 50,
  draw: (r) => {
    r("#b9b2a2", 3, 2, 20, 17);
    r("#8f8878", 18, 2, 5, 17);
    r("#d8d2c4", 3, 1, 20, 2);
    r("#a8442a", 5, 8, 13, 2);
    for (const x of [4, 12, 20]) r("#6b6257", x, 19, 2, 31);
    for (const y of [28, 39]) r("#6b6257", 4, y, 18, 1);
  },
};
export const islandSign: Art = {
  w: 44,
  h: 26,
  draw: (r, ctx) => {
    r("#5a4030", 5, 10, 3, 16);
    r("#5a4030", 36, 10, 3, 16);
    r("#f4efe4", 0, 0, 44, 16);
    r("#2f4a5c", 1, 1, 42, 14);
    writeText(ctx, "#f4efe4", "ALCATRAZ", 6, 5);
  },
};

export const alcatraz: Art = {
  w: 170,
  h: 52,
  draw: (r, ctx) => {
    shape(ctx, "#6b6257", 0, 0, [[0, 52], [14, 36], [48, 28], [130, 28], [156, 38], [170, 52]]);
    shape(ctx, "#5c7f45", 0, 0, [[16, 36], [48, 27], [130, 27], [152, 37], [120, 34], [50, 34]]);
    r("#e6dfd0", 48, 14, 74, 15);
    r("#c9c1af", 48, 26, 74, 3);
    for (let x = 52; x < 118; x += 6) r("#4b4a55", x, 18, 3, 4);
    r("#f4efe4", 128, 2, 5, 27);
    r("#ffef9a", 127, 0, 7, 4);
    r("#d8cfba", 22, 26, 14, 10);
  },
};

/** One orange tower of the Golden Gate Bridge, with the road going through it. */
export const goldenGate: Art = {
  w: 78,
  h: 158,
  draw: (r) => {
    for (const x of [1, 65]) {
      r("#d1492e", x, 0, 12, 158);
      r("#a83622", x + 9, 0, 3, 158);
      r("#ec7a55", x + 1, 0, 2, 158);
    }
    for (const [y, h] of [[4, 10], [36, 10], [70, 12], [52 + 50, 10]]) {
      r("#d1492e", 1, y, 76, h);
      r("#ec7a55", 1, y, 76, 2);
      r("#a83622", 1, y + h - 2, 76, 2);
    }
  },
};
export const bayGate: Art = {
  w: 78,
  h: 140,
  draw: (r, ctx) => {
    for (const x of [2, 66]) {
      r("#a9b2bd", x, 0, 10, 140);
      r("#7f8996", x + 7, 0, 3, 140);
    }
    r("#a9b2bd", 2, 4, 74, 6);
    r("#a9b2bd", 2, 84, 74, 6);
    for (const y of [10, 47]) {
      shape(ctx, "#8d97a4", 0, 0, [[12, y], [16, y], [66, y + 37], [62, y + 37]]);
      shape(ctx, "#8d97a4", 0, 0, [[62, y], [66, y], [16, y + 37], [12, y + 37]]);
    }
  },
};
export const paint = (color: string): Art => ({ w: 4, h: 12, draw: (r) => r(color, 0, 0, 4, 12) });

/* ---------- plants and roadside things ---------- */

export const palm: Art = {
  w: 34,
  h: 58,
  draw: (r, ctx) => {
    for (let y = 14; y < 58; y += 1) r(y % 4 ? "#8a6a48" : "#6d5136", 16, y, 3, 1);
    for (const [color, drop] of [["#3f7a3c", 0], ["#5c9a4c", -2]] as const) {
      for (const side of [-1, 1]) {
        shape(ctx, color, 0, 0, [[17, 13], [17 + side * 9, 5 + drop], [17 + side * 17, 13 + drop], [17 + side * 8, 10 + drop]]);
        shape(ctx, color, 0, 0, [[17, 14], [17 + side * 10, 13 + drop], [17 + side * 13, 24 + drop], [17 + side * 6, 17 + drop]]);
      }
      shape(ctx, color, 0, 0, [[14, 13], [17, 2 + drop + 2], [20, 13]]);
    }
  },
};
export const cypress: Art = {
  w: 34,
  h: 42,
  draw: (r, ctx) => {
    r("#5a4030", 15, 26, 4, 16);
    disc(ctx, "#2f5a38", 17, 16, 14);
    disc(ctx, "#3f7446", 13, 13, 8);
    disc(ctx, "#4d8652", 21, 9, 5);
    r("#2f5a38", 4, 18, 26, 6);
  },
};
export const redwood: Art = {
  w: 26,
  h: 74,
  draw: (r) => {
    r("#7a432c", 11, 52, 4, 22);
    for (let y = 0; y < 60; y += 1) {
      const half = 1 + Math.floor((y % 10) * 0.5 + y * 0.12);
      r(y % 10 < 3 ? "#4b8250" : "#2c5a38", 13 - half, y, half * 2, 1);
    }
  },
};
export const cactus: Art = {
  w: 24,
  h: 34,
  draw: (r) => {
    r("#3f7a4a", 9, 0, 6, 34);
    r("#5a9a60", 10, 0, 2, 34);
    r("#3f7a4a", 1, 9, 4, 12);
    r("#3f7a4a", 1, 18, 9, 4);
    r("#3f7a4a", 19, 5, 4, 12);
    r("#3f7a4a", 14, 14, 9, 4);
  },
};
export const barn: Art = {
  w: 84,
  h: 62,
  draw: (r, ctx) => {
    shape(ctx, "#6d2a24", 0, 0, [[0, 30], [10, 12], [32, 2], [54, 12], [64, 30]]);
    shape(ctx, "#a83a30", 0, 0, [[4, 30], [13, 14], [32, 6], [51, 14], [60, 30]]);
    r("#a83a30", 4, 30, 56, 32);
    r("#f4efe4", 20, 34, 24, 28);
    r("#8a2e26", 22, 36, 20, 26);
    shape(ctx, "#f4efe4", 0, 0, [[22, 36], [25, 36], [42, 62], [39, 62]]);
    shape(ctx, "#f4efe4", 0, 0, [[42, 36], [39, 36], [22, 62], [25, 62]]);
    r("#f4efe4", 27, 17, 10, 9);
    // Silo.
    r("#b9bec6", 66, 14, 16, 48);
    r("#8d949e", 78, 14, 4, 48);
    disc(ctx, "#8d949e", 74, 14, 8);
  },
};
export const windmill: Art = {
  w: 40,
  h: 70,
  draw: (r, ctx) => {
    shape(ctx, "#7d6a50", 0, 0, [[17, 20], [23, 20], [30, 70], [27, 70], [20, 26], [13, 70], [10, 70]]);
    for (const y of [36, 52]) r("#7d6a50", 14, y, 12, 2);
    disc(ctx, "#a9b2bd", 20, 18, 17);
    disc(ctx, "#5f6875", 20, 18, 13);
    for (let i = 0; i < 8; i += 1) {
      const angle = (i * Math.PI) / 4;
      shape(ctx, "#d8dde4", 0, 0, [[20, 18], [20 + Math.cos(angle) * 16, 18 + Math.sin(angle) * 16], [20 + Math.cos(angle + 0.35) * 16, 18 + Math.sin(angle + 0.35) * 16]]);
    }
  },
};
export const mesa: Art = {
  w: 190,
  h: 92,
  draw: (r, ctx) => {
    const random = seeded(66);
    shape(ctx, "#a3512f", 0, 0, [[0, 92], [34, 56], [44, 8], [140, 4], [152, 52], [190, 92]]);
    shape(ctx, "#c26a3e", 0, 0, [[44, 8], [140, 4], [146, 28], [40, 32]]);
    shape(ctx, "#d98a56", 0, 0, [[44, 8], [140, 4], [141, 9], [43, 13]]);
    for (let i = 0; i < 40; i += 1) r("rgba(80,30,16,0.35)", 44 + Math.floor(random() * 96), 14 + Math.floor(random() * 40), 1, 8 + Math.floor(random() * 16));
  },
};
export const sailboat: Art = {
  w: 34,
  h: 46,
  draw: (r, ctx) => {
    r("#6b4a30", 16, 2, 2, 36);
    shape(ctx, "#fff6e6", 0, 0, [[18, 3], [32, 34], [18, 34]]);
    shape(ctx, "#f0d9bd", 0, 0, [[15, 8], [15, 34], [4, 34]]);
    shape(ctx, "#f4efe6", 0, 0, [[1, 37], [33, 37], [28, 45], [6, 45]]);
    r("#c8323c", 3, 39, 28, 2);
  },
};

export const hill: Art = {
  w: 220,
  h: 64,
  draw: (_, ctx) => {
    shape(ctx, "#5f8a48", 0, 0, [[0, 64], [30, 40], [70, 14], [110, 4], [150, 16], [190, 42], [220, 64]]);
    shape(ctx, "#7ba65a", 0, 0, [[40, 38], [72, 16], [110, 6], [128, 10], [96, 26], [60, 48]]);
  },
};
export const flowers: Art = {
  w: 16,
  h: 11,
  draw: (r) => {
    r("#3f7446", 0, 4, 16, 7);
    r("#5c9a4c", 2, 3, 12, 4);
    for (const [color, x, y] of [["#e86a9a", 2, 3], ["#fbf6e8", 6, 2], ["#e86a9a", 10, 3], ["#c65ab8", 13, 5], ["#e86a9a", 5, 6]] as const) r(color, x, y, 2, 2);
  },
};

/** The whole skyline in one picture, for seeing it from the highway. */
export function farSanFrancisco() {
  const canvas = makeCanvas(760, 290);
  const ctx = canvas.getContext("2d")!;
  const random = seeded(1776);
  const put = (art: Art, x: number) => ctx.drawImage(render(art), x, 284 - art.h);
  // The Golden Gate, off to the right.
  for (const x of [560, 700]) {
    for (const leg of [0, 9]) rect(ctx, "#d1492e", x + leg, 110, 5, 174);
    for (const y of [114, 150, 186, 222]) rect(ctx, "#d1492e", x, y, 14, 5);
  }
  rect(ctx, "#d1492e", 500, 236, 260, 5);
  for (let x = 500; x < 760; x += 1) {
    const t = (x - 567) / 140;
    const y = t < 0 ? 112 - t * 250 : t > 1 ? 112 + (t - 1) * 250 : 226 - (2 * t - 1) ** 2 * 114;
    if (y > 236) continue;
    rect(ctx, "#d1492e", x, Math.round(y), 1, 3);
    if (x % 9 === 0) rect(ctx, "#d1492e", x, Math.round(y), 1, 236 - Math.round(y));
  }
  put(sutro, 14);
  // Downtown, tallest in the middle.
  for (let i = 0; i < 46; i += 1) {
    const x = 70 + Math.floor(random() * 400);
    const w = 22 + Math.floor(random() * 18);
    const h = Math.round(50 + (1 - Math.abs(x - 270) / 210) * (60 + random() * 80));
    rect(ctx, ["#8f96ad", "#a7a2ae", "#7b86a4", "#b8a7a6", "#97a9bd"][i % 5], x, 284 - h, w, h);
    rect(ctx, "rgba(30,34,60,0.25)", x + w - 5, 284 - h, 5, h);
    for (let y = 290 - h; y < 276; y += 9) for (let wx = x + 4; wx < x + w - 6; wx += 7) if (random() > 0.45) rect(ctx, "#ffe2a0", wx, y, 3, 4);
  }
  put(salesforce, 262);
  put(transamerica, 344);
  put(coit, 430);
  rect(ctx, "#5c7f45", 418, 276, 58, 8);
  rect(ctx, "#6b7f94", 0, 282, 760, 8);
  return canvas;
}
