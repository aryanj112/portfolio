import { type Ctx, type Extent, FLOOR_Y, type Rect, rect, seeded, sprite } from "./nook-pixels";

/** Where the front of the house starts, in room pixels. */
export const FACADE_X = 250;
const ROAD_BOTTOM = FLOOR_Y + 22;
const WHEELS_Y = 152;

export type CarId = "jeep" | "porsche" | "rivian";
export type Car = { id: CarId; label: string; hit: Rect };

export const cars: Car[] = [
  { id: "jeep", label: "Jeep Wrangler", hit: { x: 3, y: 119, w: 69, h: 34 } },
  { id: "porsche", label: "Porsche 911", hit: { x: 76, y: 130, w: 72, h: 23 } },
  { id: "rivian", label: "Rivian R1T", hit: { x: 153, y: 119, w: 86, h: 34 } },
];
export const FRONT_DOOR: Rect = { x: 268, y: 86, w: 30, h: 60 };

type Points = [number, number][];

/** Fill a polygon with whole pixels. */
function shape(ctx: Ctx, color: string, ox: number, oy: number, points: Points) {
  const ys = points.map(([, y]) => y);
  for (let y = Math.min(...ys); y < Math.max(...ys); y += 1) {
    const at = y + 0.5;
    const xs = points
      .flatMap(([x1, y1], i) => {
        const [x2, y2] = points[(i + 1) % points.length];
        return y1 <= at !== y2 <= at ? [x1 + ((at - y1) / (y2 - y1)) * (x2 - x1)] : [];
      })
      .sort((a, b) => a - b);
    for (let i = 0; i + 1 < xs.length; i += 2) {
      const from = Math.round(xs[i]);
      rect(ctx, color, ox + from, oy + y, Math.round(xs[i + 1]) - from, 1);
    }
  }
}

function disc(ctx: Ctx, color: string, cx: number, cy: number, r: number) {
  for (let y = -r; y < r; y += 1) {
    const half = Math.round(Math.sqrt(r * r - (y + 0.5) ** 2));
    rect(ctx, color, cx - half, cy + y, half * 2, 1);
  }
}

function wheel(ctx: Ctx, cx: number, cy: number, r: number, rim: string) {
  disc(ctx, "#0b0b0e", cx, cy, r);
  disc(ctx, rim, cx, cy, r - 3);
  rect(ctx, "#2b2d33", cx - 1, cy - r + 3, 2, r * 2 - 6);
  rect(ctx, "#2b2d33", cx - r + 3, cy - 1, r * 2 - 6, 2);
  rect(ctx, "#e6e8ec", cx - 1, cy - 1, 2, 2);
}

/** Electric pickup, bed at the back and the tall oval headlight at the front. */
function drawRivian(ctx: Ctx, x: number, y: number) {
  const paint = "#4d7fa6";
  shape(ctx, "#35607f", x, y, [[29, 12], [32, 2], [35, 1], [58, 1], [61, 2], [72, 12]]);
  shape(ctx, paint, x, y, [[0, 13], [1, 12], [72, 12], [83, 13], [86, 16], [86, 26], [84, 28], [1, 28], [0, 26]]);
  rect(ctx, "#7fb0d2", x + 30, y + 13, 52, 1);
  shape(ctx, "#101a26", x, y, [[33, 12], [36, 4], [47, 4], [47, 12]]);
  shape(ctx, "#101a26", x, y, [[49, 12], [49, 4], [57, 4], [66, 12]]);
  shape(ctx, "#4a6076", x, y, [[38, 10], [41, 4], [43, 4], [40, 10]]);
  shape(ctx, "#4a6076", x, y, [[52, 10], [55, 4], [57, 4], [54, 10]]);
  // The open bed: a dark gap behind the cab and a rail along the top.
  rect(ctx, "#14222e", x + 1, y + 12, 28, 2);
  rect(ctx, "#a9cbe2", x + 1, y + 14, 27, 1);
  rect(ctx, "#2f5673", x + 29, y + 13, 1, 13);
  for (const line of [48, 64]) rect(ctx, "#2f5673", x + line, y + 14, 1, 11);
  rect(ctx, "#cfe3f0", x + 43, y + 16, 3, 1);
  rect(ctx, "#cfe3f0", x + 59, y + 16, 3, 1);
  rect(ctx, "#1b1e24", x + 1, y + 25, 84, 3);
  rect(ctx, "#ff5a4a", x, y + 14, 2, 4);
  rect(ctx, "#fff6d8", x + 83, y + 14, 2, 6);
  rect(ctx, "#fff6d8", x + 80, y + 16, 3, 1);
  for (const cx of [16, 70]) {
    disc(ctx, "#1b1e24", x + cx, y + 25, 9);
    wheel(ctx, x + cx, y + 26, 7, "#9aa0a8");
  }
}

/** Rear engine, round headlight, and the roofline that never changes. */
function drawPorsche(ctx: Ctx, x: number, y: number) {
  shape(ctx, "#d0232f", x, y, [
    [0, 13], [2, 9], [10, 7], [21, 3], [29, 1], [38, 1], [44, 3], [52, 8], [63, 9], [69, 11], [72, 14], [72, 18], [70, 20], [2, 20], [0, 17],
  ]);
  shape(ctx, "#1a1016", x, y, [[19, 8], [29, 3], [35, 3], [35, 8]]);
  shape(ctx, "#1a1016", x, y, [[37, 8], [37, 3], [41, 3], [49, 8]]);
  shape(ctx, "#6d5560", x, y, [[39, 8], [40, 3], [42, 3], [42, 8]]);
  rect(ctx, "#f2606a", x + 3, y + 10, 60, 1);
  rect(ctx, "#8e1420", x + 36, y + 9, 1, 9);
  rect(ctx, "#8e1420", x + 50, y + 9, 1, 7);
  rect(ctx, "#f7c9cc", x + 39, y + 11, 3, 1);
  rect(ctx, "#8e1420", x + 1, y + 7, 9, 1);
  rect(ctx, "#2b1014", x + 2, y + 18, 68, 2);
  rect(ctx, "#ff9a8a", x, y + 12, 4, 2);
  disc(ctx, "#fff6d8", x + 66, y + 12, 2);
  for (const cx of [14, 58]) {
    disc(ctx, "#2b1014", x + cx, y + 15, 7);
    wheel(ctx, x + cx, y + 16, 6, "#c9ced4");
  }
}

/** Boxy, flat fenders, spare on the back. */
function drawJeep(ctx: Ctx, x: number, y: number) {
  rect(ctx, "#0b0b0e", x - 1, y + 7, 4, 13);
  rect(ctx, "#2b2d33", x, y + 9, 2, 9);
  shape(ctx, "#1d1e22", x, y, [[3, 1], [40, 1], [46, 13], [3, 13]]);
  rect(ctx, "#3a3d45", x + 4, y + 1, 36, 1);
  rect(ctx, "#8fa6bd", x + 6, y + 4, 14, 8);
  shape(ctx, "#8fa6bd", x, y, [[23, 4], [37, 4], [41, 12], [23, 12]]);
  shape(ctx, "#c3d2e0", x, y, [[27, 12], [31, 4], [33, 4], [29, 12]]);
  shape(ctx, "#e6a52e", x, y, [[2, 13], [64, 13], [65, 15], [65, 24], [2, 24]]);
  rect(ctx, "#ffcf6e", x + 3, y + 13, 60, 1);
  for (const line of [22, 43]) rect(ctx, "#a86f14", x + line, y + 14, 1, 9);
  rect(ctx, "#1d1e22", x + 24, y + 16, 3, 1);
  rect(ctx, "#a86f14", x + 48, y + 16, 8, 1);
  rect(ctx, "#1d1e22", x + 20, y + 23, 25, 2);
  shape(ctx, "#1d1e22", x, y, [[3, 21], [7, 15], [21, 15], [25, 21]]);
  shape(ctx, "#1d1e22", x, y, [[41, 21], [45, 15], [62, 15], [66, 18], [66, 20], [62, 21]]);
  rect(ctx, "#1d1e22", x + 63, y + 21, 5, 3);
  rect(ctx, "#ff5a4a", x + 2, y + 14, 2, 3);
  rect(ctx, "#fff6d8", x + 64, y + 14, 2, 3);
  for (const cx of [14, 53]) wheel(ctx, x + cx, y + 25, 8, "#8b9099");
}

/** Night sky and far trees. Kept apart from the rest because the map has its own sky. */
export function drawDrivewaySky(ctx: Ctx, { left, right, top }: Extent) {
  const random = seeded(911);
  const width = right - left;
  const bands = ["#0e1a38", "#132246", "#192b55", "#213666", "#2b4378"];
  const step = Math.ceil((FLOOR_Y - top) / bands.length);
  bands.forEach((color, i) => rect(ctx, color, left, top + i * step, width, step));
  for (let i = 0; i < 70; i += 1) {
    rect(ctx, random() > 0.5 ? "#fdf6d8" : "#9fb4dc", left + Math.floor(random() * width), top + Math.floor(random() * (FLOOR_Y - top) * 0.7), 1, 1);
  }
  disc(ctx, "#fdf6d8", 58, 30, 10);
  rect(ctx, "#e6dcb4", 53, 27, 3, 3);
  rect(ctx, "#e6dcb4", 60, 33, 2, 2);
}

/** Everything on the ground, with see-through sky. */
export function drawDriveway(ctx: Ctx, { left, right, top, bottom }: Extent) {
  const random = seeded(4);
  // Pines and a snowbank behind the cars.
  for (let x = left - 6; x < FACADE_X - 6; x += 17) {
    const size = 34 + Math.floor(random() * 30);
    for (let i = 0; i < size; i += 1) {
      const half = 1 + Math.floor((i % 11) * 0.45 + i * 0.16);
      rect(ctx, i % 11 < 2 ? "#c4d3e8" : "#16392a", x - half, 138 - size + i, half * 2, 1);
    }
  }
  for (let x = left; x < FACADE_X; x += 4) {
    const h = 9 + Math.round(Math.sin(x / 13) * 2 + Math.sin(x / 5));
    rect(ctx, "#dfe9f5", x, FLOOR_Y - h, 4, h);
    rect(ctx, "#ffffff", x, FLOOR_Y - h, 4, 1);
  }

  // Shoveled driveway.
  rect(ctx, "#dfe9f5", left, FLOOR_Y, right - left, bottom - FLOOR_Y);
  rect(ctx, "#3c404a", left, FLOOR_Y, right - left, ROAD_BOTTOM - FLOOR_Y);
  rect(ctx, "#2b2e36", left, FLOOR_Y, right - left, 1);
  for (let i = 0; i < 130; i += 1) {
    rect(ctx, random() > 0.5 ? "#4a4f5a" : "#31343d", left + Math.floor(random() * (right - left)), FLOOR_Y + 2 + Math.floor(random() * 19), 2, 1);
  }
  for (let x = left; x < right; x += 6) rect(ctx, "#dfe9f5", x, ROAD_BOTTOM - 1 - Math.floor(random() * 2), 6, 3);
  for (let i = 0; i < 30; i += 1) {
    const y = ROAD_BOTTOM + 4 + Math.floor(random() * 60);
    if (y < bottom) rect(ctx, "#c4d3e8", left + Math.floor(random() * (right - left)), y, 6 + Math.floor(random() * 10), 1);
  }

  // Front of the house.
  const wall = right - FACADE_X;
  rect(ctx, "#56697f", FACADE_X, top, wall, FLOOR_Y - top);
  for (let y = FLOOR_Y - 5; y > top; y -= 5) {
    rect(ctx, "#41526a", FACADE_X, y, wall, 1);
    rect(ctx, "#677b92", FACADE_X, y + 1, wall, 1);
  }
  rect(ctx, "#6d727a", FACADE_X, FLOOR_Y - 5, wall, 5);
  rect(ctx, "#e9eef4", FACADE_X, top, 3, FLOOR_Y - top);
  rect(ctx, "#9fb0c4", FACADE_X + 3, top, 1, FLOOR_Y - top);
  rect(ctx, "#3a180a", FACADE_X - 6, top, wall + 6, 4);
  rect(ctx, "#eef4fb", FACADE_X - 8, top, wall + 8, 2);
  const lights = ["#ff5a4a", "#ffd34d", "#58d07a", "#5aa8ff"];
  for (let x = FACADE_X - 4, i = 0; x < right; x += 6, i += 1) rect(ctx, lights[i % 4], x, top + 5 + (i % 2), 2, 2);

  // Lit window.
  rect(ctx, "#e9eef4", 264, 26, 38, 36);
  rect(ctx, "#ffd98a", 267, 29, 32, 30);
  rect(ctx, "#ffeebc", 267, 29, 32, 8);
  rect(ctx, "#e9eef4", 282, 29, 2, 30);
  rect(ctx, "#e9eef4", 267, 43, 32, 2);
  rect(ctx, "#eef4fb", 262, 61, 42, 3);

  // Porch roof, door, wreath and lanterns.
  rect(ctx, "#4b1d0b", 260, 77, 46, 4);
  rect(ctx, "#eef4fb", 259, 74, 48, 4);
  const door = FRONT_DOOR;
  rect(ctx, "#e9eef4", door.x, door.y - 3, door.w, door.h + 3);
  rect(ctx, "#7d1f28", door.x + 3, door.y, door.w - 6, door.h);
  for (const [x, y, h] of [[6, 32, 20], [16, 32, 20], [6, 4, 8], [16, 4, 8]]) rect(ctx, "#5c141c", door.x + x, door.y + y, 8, h);
  sprite(ctx, { g: "#2f7043", G: "#4b9a5f", r: "#ff5a4a" }, [
    "..gGgg..", ".gg..Gg.", "gG....gg", "gg....Gg", "Gg....gg", ".gGrrgg.", "..grrG..", "..r..r..",
  ], door.x + 11, door.y + 13);
  rect(ctx, "#f2c14a", door.x + 23, door.y + 32, 2, 3);
  for (const x of [261, 301]) {
    rect(ctx, "rgba(255,217,138,0.18)", x - 5, 91, 14, 18);
    rect(ctx, "#16171b", x, 94, 4, 11);
    rect(ctx, "#ffe9a8", x + 1, 96, 2, 6);
  }
  rect(ctx, "#8b9099", door.x - 5, FLOOR_Y - 3, door.w + 10, 4);
  rect(ctx, "#6d727a", door.x - 9, FLOOR_Y + 1, door.w + 18, 3);

  const painters = { jeep: drawJeep, porsche: drawPorsche, rivian: drawRivian };
  const start = { jeep: 4, porsche: 76, rivian: 153 };
  const height = { jeep: 33, porsche: 22, rivian: 33 };
  for (const { id, hit } of cars) {
    rect(ctx, "rgba(0,0,0,0.4)", hit.x + 2, WHEELS_Y - 1, hit.w - 4, 3);
    painters[id](ctx, start[id], WHEELS_Y - height[id]);
  }
}

const HEADLIGHTS: Record<CarId, [number, number]> = { jeep: [70, 135], porsche: [144, 142], rivian: [238, 136] };

/** Headlights come on for whichever car is under the pointer. */
export function drawHeadlights(ctx: Ctx, id: string | number | null) {
  const from = HEADLIGHTS[id as CarId];
  if (!from) return;
  const [x, y] = from;
  shape(ctx, "rgba(255,240,170,0.35)", x, y, [[0, -1], [34, -9], [34, 14], [0, 3]]);
  rect(ctx, "#ffffff", x - 2, y - 1, 3, 4);
}

/** Snow drifting down outside, never in front of the house. */
export function drawSnowfall(ctx: Ctx, { left, top, bottom }: Extent, time: number) {
  const width = FACADE_X - left;
  const height = bottom - top;
  for (let i = 0; i < 60; i += 1) {
    const y = top + ((i * 53 + time * (0.012 + (i % 4) * 0.005)) % height);
    const x = left + ((i * 71 + Math.sin(time / 900 + i) * 5 + width) % width);
    rect(ctx, "#ffffff", Math.floor(x), Math.floor(y), 1, 1);
  }
}
