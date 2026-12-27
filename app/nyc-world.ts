import { type Ctx, disc, type Rect, rect, seeded, shape } from "./nook-pixels";
import { arch, type Art, bridgeGate, cityBuilding, landmarks, liberty, makeCanvas, met, render, stone, streetlight, tree, waterTank } from "./nyc-art";
import { buildGround, type Ground, type Tex, toTex, type Wall } from "./nyc-render";

/**
 * Manhattan, shrunk: the narrow top at Inwood, Central Park in the middle, the Lower East Side bulge, and the
 * tip at the Battery. Ten avenues run up and down, streets run across, and Broadway cuts through them all.
 */
const WORLD_W = 2620;
const WORLD_H = 7500;
export const ROAD = 48;
const BLOCK_W = 152;
const BLOCK_H = 120;
const SIDEWALK = 8;
const LOT = 52;
const ROWS = 40;
const COLUMNS = 9;

/** Left edge of each avenue, top edge of each street. */
export const AVENUES = Array.from({ length: COLUMNS + 1 }, (_, i) => 360 + i * 200);
export const STREETS = Array.from({ length: ROWS + 1 }, (_, i) => 300 + i * 168);
const blockX = (column: number) => AVENUES[column] + ROAD;
const blockY = (row: number) => STREETS[row] + ROAD;

/** First and last block across the island, for every row from north to south. */
const SPANS: [number, number][] = [
  ...Array<[number, number]>(5).fill([0, 1]), // Inwood and Washington Heights
  ...Array<[number, number]>(4).fill([0, 4]), // Hamilton Heights
  ...Array<[number, number]>(21).fill([0, 7]), // Harlem down to Chelsea
  ...Array<[number, number]>(4).fill([0, 8]), // the Villages
  ...Array<[number, number]>(2).fill([1, 8]), // SoHo and the Lower East Side
  [1, 6], [1, 5], [2, 4], [2, 4], // down to the Battery
];
const PARK_ROWS = [12, 19];
const inPark = (row: number, column: number) => row >= PARK_ROWS[0] && row <= PARK_ROWS[1] && (column === 3 || column === 4);
const SQUARE = { column: 4, row: 31 };

const hasAvenue = (avenue: number, row: number) =>
  row >= 0 && row < ROWS && avenue >= SPANS[row][0] && avenue <= SPANS[row][1] + 1 && !(avenue === 4 && row >= PARK_ROWS[0] && row <= PARK_ROWS[1]);
const hasStreet = (street: number, column: number) => {
  const near = [SPANS[street - 1], SPANS[street]].filter(Boolean);
  if (!near.some(([from, to]) => column >= from && column <= to)) return false;
  return !(street > PARK_ROWS[0] && street <= PARK_ROWS[1] && (column === 3 || column === 4));
};

/** Broadway's center line. */
const mid = (street: number) => STREETS[street] + ROAD / 2;
const BROADWAY: [number, number][] = [
  [470, mid(0)], [584, mid(9)], [584, mid(15)], [984, mid(20)], [1184, mid(23)], [1184, mid(26)],
  [1384, mid(28)], [1384, mid(33)], [1284, mid(36)], [1100, mid(40)],
];
function toBroadway(x: number, y: number) {
  let best = Infinity;
  for (let i = 1; i < BROADWAY.length; i += 1) {
    const [ax, ay] = BROADWAY[i - 1];
    const [bx, by] = BROADWAY[i];
    const [dx, dy] = [bx - ax, by - ay];
    const t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy)));
    best = Math.min(best, Math.hypot(x - ax - dx * t, y - ay - dy * t));
  }
  return best;
}

/* ---------- water and land ---------- */

const MARGIN = 34;
const SHORE = STREETS.map((y, k) => {
  const near = [SPANS[k - 1], SPANS[k]].filter(Boolean);
  return {
    y: y + ROAD / 2,
    left: AVENUES[Math.min(...near.map(([from]) => from))] - MARGIN,
    right: AVENUES[Math.max(...near.map(([, to]) => to)) + 1] + ROAD + MARGIN,
  };
});
const TIP = STREETS[ROWS] + ROAD;
const HARBOR_Y = TIP + 46;
const OUTLINE = [
  { y: 110, left: 420, right: 560 },
  ...SHORE,
  { y: TIP + 6, left: SHORE[ROWS].left, right: SHORE[ROWS].right },
  { y: HARBOR_Y, left: SHORE[ROWS].left + 60, right: SHORE[ROWS].right - 50 },
];
function shoreAt(y: number) {
  const i = Math.max(1, Math.min(OUTLINE.length - 1, OUTLINE.findIndex((point) => point.y >= y)));
  const [a, b] = [OUTLINE[i - 1], OUTLINE[i]];
  const t = Math.max(0, Math.min(1, (y - a.y) / (b.y - a.y)));
  return { left: a.left + (b.left - a.left) * t, right: a.right + (b.right - a.right) * t };
}

const BRIDGE_STREET = 38;
const BRIDGE_Y = STREETS[BRIDGE_STREET];
const EAST_SHORE = SHORE[BRIDGE_STREET].right;
const BROOKLYN = { x: 2000, y: STREETS[37] - 14, w: WORLD_W - 2000, h: STREETS[40] + ROAD + 14 - STREETS[37] + 14 };
const BROOKLYN_AVENUES = [2014, 2214];

/** How far a point has to move to be back on land (or on the bridge). */
export function backToLand(x: number, y: number): [number, number] {
  if (y < STREETS[0] - 50) return [0, STREETS[0] - 50 - y];
  const { left, right } = shoreAt(y);
  if (x < left + 6) return [left + 6 - x, 0];
  if (x <= right - 6) return y > HARBOR_Y - 10 ? [0, HARBOR_Y - 10 - y] : [0, 0];
  if (y > BRIDGE_Y - 10 && y < BRIDGE_Y + ROAD + 10 && x < BROOKLYN.x + 8) {
    return [0, Math.max(BRIDGE_Y + 6, Math.min(BRIDGE_Y + ROAD - 6, y)) - y];
  }
  if (x < (right + BROOKLYN.x) / 2 || y < BROOKLYN.y - 60) return [right - 6 - x, 0];
  return [
    Math.max(BROOKLYN.x + 6, Math.min(WORLD_W - 8, x)) - x,
    Math.max(BROOKLYN.y + 6, Math.min(BROOKLYN.y + BROOKLYN.h - 6, y)) - y,
  ];
}

/* ---------- streets ---------- */

const park: Rect = {
  x: blockX(3),
  y: blockY(PARK_ROWS[0]),
  w: BLOCK_W * 2 + ROAD,
  h: STREETS[PARK_ROWS[1] + 1] - blockY(PARK_ROWS[0]),
};
/** The Reservoir, the Lake and the Pond. */
const ponds = [
  { x: park.x + 268, y: park.y + 292, r: 56 },
  { x: park.x + 268, y: park.y + 336, r: 52 },
  { x: park.x + 110, y: park.y + 856, r: 34 },
  { x: park.x + 98, y: park.y + 884, r: 26 },
  { x: park.x + 292, y: park.y + 1110, r: 28 },
];
const MET = { x: park.x + 206, y: park.y + 620 };
/** Plowed drives make the park worth cutting through. */
const parkPaths: Rect[] = [
  { x: park.x + 34, y: park.y, w: 26, h: park.h },
  { x: park.x + 168, y: park.y, w: 26, h: park.h },
  ...[60, 440, 700, 960, 1190].map((y) => ({ x: park.x, y: park.y + y, w: park.w, h: 26 })),
];

function buildRoads(): Rect[] {
  const roads: Rect[] = [];
  for (let avenue = 0; avenue < AVENUES.length; avenue += 1) {
    for (let row = 0; row < ROWS; row += 1) {
      if (!hasAvenue(avenue, row)) continue;
      const from = row;
      while (hasAvenue(avenue, row + 1)) row += 1;
      roads.push({ x: AVENUES[avenue], y: STREETS[from], w: ROAD, h: STREETS[row + 1] + ROAD - STREETS[from] });
    }
  }
  for (let street = 0; street <= ROWS; street += 1) {
    for (let column = 0; column < COLUMNS; column += 1) {
      if (!hasStreet(street, column)) continue;
      const from = column;
      while (column < COLUMNS - 1 && hasStreet(street, column + 1)) column += 1;
      roads.push({ x: AVENUES[from], y: STREETS[street], w: AVENUES[column + 1] + ROAD - AVENUES[from], h: ROAD });
    }
  }
  const bridge = AVENUES[6] + ROAD;
  roads.push({ x: bridge, y: BRIDGE_Y, w: BROOKLYN_AVENUES[0] - bridge, h: ROAD });
  for (const x of BROOKLYN_AVENUES) roads.push({ x, y: STREETS[37], w: ROAD, h: STREETS[40] + ROAD - STREETS[37] });
  for (let street = 37; street <= 40; street += 1) roads.push({ x: BROOKLYN_AVENUES[0], y: STREETS[street], w: ROAD * 2 + BLOCK_W, h: ROAD });
  return roads;
}

/** Paints one strip of the ground, from `top` down. Always makes the same random choices, so strips line up. */
function drawGround(ctx: Ctx, roads: Rect[], top: number, height: number) {
  const random = seeded(212);
  const r = (color: string, x: number, y: number, w: number, h: number) => {
    if (y < top + height && y + h > top) rect(ctx, color, x, y, w, h);
  };
  r("#1c3154", 0, 0, WORLD_W, WORLD_H);
  for (let i = 0; i < 13000; i += 1) r(random() > 0.5 ? "#27426d" : "#33507f", Math.floor(random() * WORLD_W), Math.floor(random() * WORLD_H), 5 + Math.floor(random() * 9), 1);
  const coast = (grow: number): [number, number][] => [
    ...OUTLINE.map(({ y, left }): [number, number] => [left - grow, y + (y === HARBOR_Y ? grow : 0)]),
    ...[...OUTLINE].reverse().map(({ y, right }): [number, number] => [right + grow, y + (y === HARBOR_Y ? grow : 0)]),
  ];
  shape(ctx, "#6d727a", 0, 0, coast(4));
  shape(ctx, "#c9d6ea", 0, 0, coast(0));
  r("#6d727a", BROOKLYN.x - 4, BROOKLYN.y - 4, BROOKLYN.w + 4, BROOKLYN.h + 8);
  r("#c9d6ea", BROOKLYN.x, BROOKLYN.y, BROOKLYN.w, BROOKLYN.h);
  disc(ctx, "#6d727a", STATUE.x, STATUE.y + 2, 46);
  disc(ctx, "#c9d6ea", STATUE.x, STATUE.y - 1, 44);
  for (let i = 0; i < 13000; i += 1) {
    const y = 120 + Math.floor(random() * (HARBOR_Y - 130));
    const { left, right } = shoreAt(y);
    r(random() > 0.5 ? "#dce6f4" : "#b7c6de", Math.floor(left + 4 + random() * (right - left - 12)), y, 3, 1);
  }

  const slab = (x: number, y: number) => {
    r("#a7b4ca", x, y, BLOCK_W, BLOCK_H);
    r("#c3cfe2", x + 1, y + 1, BLOCK_W - 2, BLOCK_H - 2);
    for (let i = 12; i < BLOCK_W; i += 12) {
      r("#a7b4ca", x + i, y, 1, SIDEWALK);
      r("#a7b4ca", x + i, y + BLOCK_H - SIDEWALK, 1, SIDEWALK);
    }
  };
  SPANS.forEach(([from, to], row) => {
    for (let column = from; column <= to; column += 1) if (!inPark(row, column)) slab(blockX(column), blockY(row));
  });
  for (const x of BROOKLYN_AVENUES) for (let row = 37; row < 40; row += 1) slab(x + ROAD, blockY(row));

  // Bridge deck over the East River.
  r("#7d6a50", EAST_SHORE - 6, BRIDGE_Y - 7, BROOKLYN.x - EAST_SHORE + 12, ROAD + 14);

  for (const { x, y, w, h } of roads) r("#434956", x, y, w, h);
  for (const { x, y, w, h } of roads) {
    // Worn asphalt and snow the plow missed.
    for (let i = 0; i < (w * h) / 110; i += 1) {
      r(random() > 0.35 ? "#4d5462" : "#39404c", x + Math.floor(random() * (w - 4)), y + Math.floor(random() * (h - 1)), 3, 1);
    }
    const tall = h > w;
    const long = tall ? h : w;
    for (let i = 0; i < long; i += 3) {
      const a = 2 + Math.floor(random() * 3);
      if (tall) {
        r("#d5dfee", x, y + i, a, 3);
        r("#d5dfee", x + w - a, y + i, a, 3);
      } else {
        r("#d5dfee", x + i, y, 3, a);
        r("#d5dfee", x + i, y + h - a, 3, a);
      }
    }
    for (let i = 6; i < long - 6; i += 14) {
      if (tall) r("#e0b84a", x + ROAD / 2 - 1, y + i, 2, 8);
      else r("#e0b84a", x + i, y + ROAD / 2 - 1, 8, 2);
    }
  }

  // Broadway, straight through the grid.
  for (let i = 1; i < BROADWAY.length; i += 1) {
    const [ax, ay] = BROADWAY[i - 1];
    const [bx, by] = BROADWAY[i];
    if (ax === bx) continue;
    const length = Math.hypot(bx - ax, by - ay);
    const [ux, uy] = [(bx - ax) / length, (by - ay) / length];
    const strip = (color: string, off: number, half: number, from: number, to: number) =>
      shape(ctx, color, 0, 0, [
        [ax + ux * from - uy * (off - half), ay + uy * from + ux * (off - half)],
        [ax + ux * to - uy * (off - half), ay + uy * to + ux * (off - half)],
        [ax + ux * to - uy * (off + half), ay + uy * to + ux * (off + half)],
        [ax + ux * from - uy * (off + half), ay + uy * from + ux * (off + half)],
      ]);
    strip("#d5dfee", 0, 26, 0, length);
    strip("#434956", 0, 23, 0, length);
    for (let at = 8; at < length - 8; at += 14) strip("#e0b84a", 0, 1, at, at + 8);
  }

  // Clean intersections with crosswalks.
  for (const [a, x] of AVENUES.entries()) {
    for (const [k, y] of STREETS.entries()) {
      const north = hasAvenue(a, k - 1);
      const south = hasAvenue(a, k);
      const west = a > 0 && hasStreet(k, a - 1);
      const east = a < COLUMNS && hasStreet(k, a);
      if (!(north || south) || !(west || east)) continue;
      r("#434956", x, y, ROAD, ROAD);
      for (let s = 4; s < ROAD - 4; s += 7) {
        if (north) r("#dbe3ef", x + s, y - 7, 4, 6);
        if (south) r("#dbe3ef", x + s, y + ROAD + 1, 4, 6);
        if (west) r("#dbe3ef", x - 7, y + s, 6, 4);
        if (east) r("#dbe3ef", x + ROAD + 1, y + s, 6, 4);
      }
    }
  }

  // Central Park.
  r("#8b9099", park.x, park.y, park.w, park.h);
  r("#d8e4f3", park.x + 3, park.y + 3, park.w - 6, park.h - 6);
  for (let i = 0; i < 3600; i += 1) r(random() > 0.5 ? "#eef4fb" : "#c3d2e8", park.x + 4 + Math.floor(random() * (park.w - 12)), park.y + 4 + Math.floor(random() * (park.h - 8)), 4, 1);
  for (const { x, y, w, h } of parkPaths) r("#9aa6bb", x, y, w, h);
  for (const { x, y, r: size } of ponds) disc(ctx, "#8fb4d2", x, y, size + 2);
  for (const { x, y, r: size } of ponds) disc(ctx, "#bfe0f5", x, y, size);

  // Washington Square and its fountain.
  const square = { x: blockX(SQUARE.column), y: blockY(SQUARE.row) };
  r("#d8e4f3", square.x + 4, square.y + 4, BLOCK_W - 8, BLOCK_H - 8);
  r("#9aa6bb", square.x + 62, square.y, 28, BLOCK_H);
  disc(ctx, "#8b9099", square.x + 76, square.y + 88, 19);
  disc(ctx, "#8fb4d2", square.x + 76, square.y + 88, 15);
}

/** One map pixel for this many steps in the city. */
export const MINI = 75;
function drawMini() {
  const canvas = makeCanvas(Math.ceil(WORLD_W / MINI), Math.ceil(WORLD_H / MINI));
  const ctx = canvas.getContext("2d")!;
  const r = (color: string, { x, y, w, h }: Rect) =>
    rect(ctx, color, Math.round(x / MINI), Math.round(y / MINI), Math.max(1, Math.round(w / MINI)), Math.max(1, Math.round(h / MINI)));
  rect(ctx, "#1c3154", 0, 0, canvas.width, canvas.height);
  for (let y = 2; y < HARBOR_Y / MINI; y += 1) {
    const { left, right } = shoreAt((y + 0.5) * MINI);
    r("#aab6cb", { x: left, y: y * MINI, w: right - left, h: MINI });
  }
  r("#aab6cb", BROOKLYN);
  r("#aab6cb", { x: STATUE.x - 40, y: STATUE.y - 30, w: 80, h: 60 });
  r("#3f7d55", park);
  r("#dbe3ef", { x: EAST_SHORE, y: BRIDGE_Y, w: BROOKLYN.x - EAST_SHORE, h: ROAD });
  for (let y = BROADWAY[0][1]; y < TIP; y += MINI / 2) {
    const i = BROADWAY.findIndex(([, by]) => by >= y);
    if (i < 1) continue;
    const [[ax, ay], [bx, by]] = [BROADWAY[i - 1], BROADWAY[i]];
    rect(ctx, "#6f7c95", Math.floor((ax + ((bx - ax) * (y - ay)) / (by - ay)) / MINI), Math.floor(y / MINI), 1, 1);
  }
  return canvas;
}

/* ---------- everything that stands up ---------- */

/** Flat cutout that turns to face the camera. `z` is how high it stands. */
export type Cutout = { x: number; y: number; z: number; tex: Tex };
export type Landmark = { name: string; x: number; y: number };
export type World = {
  ground: Ground;
  mini: HTMLCanvasElement;
  walls: Wall[];
  cutouts: Cutout[];
  /** Times Square, redrawn as its billboards change. */
  screens: { tex: Tex; canvas: HTMLCanvasElement; x: number; y: number } | null;
  solids: Rect[];
  /** Solids tall enough to block the camera. */
  buildings: Rect[];
  isRoad: (x: number, y: number) => boolean;
  landmarks: Landmark[];
};
type Skin = { tex: Tex; u0: number; u1: number; v0: number; v1: number };
type Style = "low" | "mid" | "high";

const STATUE = { x: 1000, y: 7314 };
const BRIDGE_TOWERS = [EAST_SHORE + 84, BROOKLYN.x - 102];
const HEIGHTS: Record<Style, [number, number]> = { low: [42, 62], mid: [64, 112], high: [110, 225] };
const WIDTHS = [27, 32, 37, 42, 47];
/** Midtown and downtown tower, the Villages stay low. */
const styleOf = (row: number): Style => (row < 9 ? "low" : row < 20 ? "mid" : row < 27 ? "high" : row < 30 ? "mid" : row < 36 ? "low" : "high");

let built: World | null = null;
/** The city takes a moment to build, so it is kept between drives (tire tracks included). */
export function getWorld() {
  built ??= buildWorld();
  return built;
}

function buildWorld(): World {
  const roads = buildRoads();
  const ground = buildGround(WORLD_W, WORLD_H, (ctx, top, height) => drawGround(ctx, roads, top, height));
  const walls: Wall[] = [];
  const cutouts: Cutout[] = [];
  const solids: Rect[] = [];
  const buildings: Rect[] = [];
  const found: Landmark[] = [];
  const random = seeded(1624);
  let screens: World["screens"] = null;

  /** Four walls around a footprint whose south edge is `front`. */
  const box = (x: number, front: number, w: number, d: number, z0: number, z1: number, face: Skin, side: Skin) => {
    const back = front - d;
    walls.push(
      { x1: x, y1: front, x2: x + w, y2: front, z0, z1, light: 1, ...face },
      { x1: x + w, y1: back, x2: x, y2: back, z0, z1, light: 0.9, ...face },
      { x1: x + w, y1: front, x2: x + w, y2: back, z0, z1, light: 0.78, ...side },
      { x1: x, y1: back, x2: x, y2: front, z0, z1, light: 0.78, ...side },
    );
  };
  const whole = (tex: Tex): Skin => ({ tex, u0: 0, u1: tex.w, v0: 0, v1: tex.h });

  // A set of buildings to pick from, so the whole island doesn't have to be drawn one by one.
  const stock = new Map<string, { h: number; face: Skin; side: Skin }[]>();
  for (const style of ["low", "mid", "high"] as const) {
    for (const w of WIDTHS) {
      stock.set(`${style}${w}`, Array.from({ length: 7 }, () => {
        const [low, high] = HEIGHTS[style];
        const h = low + Math.floor(random() * (high - low));
        const seed = 1 + Math.floor(random() * 99999);
        return { h, face: whole(toTex(render(cityBuilding(w, h, seed)))), side: whole(toTex(render(cityBuilding(LOT, h, seed)))) };
      }));
    }
  }

  const tank = toTex(render(waterTank));
  const treeTex = toTex(render(tree));
  const planted: { x: number; y: number }[] = [];
  const plant = (x: number, y: number) => {
    planted.push({ x, y });
    cutouts.push({ x, y, z: 0, tex: treeTex });
    solids.push({ x: x - 3, y: y - 3, w: 6, h: 6 });
  };
  const footprint = (x: number, front: number, w: number) => {
    const lot = { x, y: front - LOT, w, h: LOT };
    solids.push(lot);
    buildings.push(lot);
  };
  const blocksBroadway = (x: number, front: number, w: number) => {
    for (let dx = 0; dx <= w; dx += w / 4) for (let dy = 0; dy <= LOT; dy += LOT / 4) if (toBroadway(x + dx, front - dy) < 30) return true;
    return false;
  };

  /** Fill a stretch of a block with ordinary buildings, shoulder to shoulder. */
  const row = (from: number, to: number, front: number, style: Style) => {
    let x = from;
    while (to - x >= 20) {
      let w = 26 + Math.floor(random() * 24);
      if (to - x - w < 22) w = to - x;
      const pick = stock.get(`${style}${WIDTHS.reduce((a, b) => (Math.abs(b - w) < Math.abs(a - w) ? b : a))}`)!;
      const { h, face, side } = pick[Math.floor(random() * pick.length)];
      const roof = random();
      if (blocksBroadway(x, front, w)) {
        // Broadway leaves little triangles; they get a tree.
        if (toBroadway(x + w / 2, front - 26) > 40) plant(x + w / 2, front - 26);
      } else {
        if (h > 120) {
          // Skyscrapers step back on the way up.
          const step = Math.round(h * 0.42);
          const trim = (skin: Skin): Skin => ({ ...skin, u0: 5, u1: skin.u1 - 5, v1: step });
          box(x, front, w, LOT, 0, h - step, { ...face, v0: step }, { ...side, v0: step });
          box(x + 5, front - 5, w - 10, LOT - 10, h - step, h, trim(face), trim(side));
        } else box(x, front, w, LOT, 0, h, face, side);
        footprint(x, front, w);
        if (roof > 0.72 && h < 120) cutouts.push({ x: x + w / 2, y: front - 14, z: h - 5, tex: tank });
      }
      x += w;
    }
  };

  /** Turn a landmark's drawing into a stack of boxes that follows its outline, so towers step in as they rise. */
  const tower = (art: Art, x: number, front: number, rise = 1) => {
    const { w, h } = art;
    const canvas = render(art);
    const tex = toTex(canvas);
    const span = (y: number) => {
      let [l, r] = [w, -1];
      for (let i = 0; i < w; i += 1) {
        if (tex.data[y * w + i] >>> 24 < 128) continue;
        l = Math.min(l, i);
        r = Math.max(r, i + 1);
      }
      return [l, r];
    };
    const base = Math.min(LOT, w);
    let y = 0;
    while (y < h) {
      let [l, r] = span(y);
      let end = y + 1;
      if (r > 0) {
        const [l0, r0] = [l, r];
        for (; end < h; end += 1) {
          const [nl, nr] = span(end);
          if (nr < 0 || Math.abs(nl - l0) > 2 || Math.abs(nr - r0) > 2) break;
          l = Math.min(l, nl);
          r = Math.max(r, nr);
        }
        const d = Math.max(2, Math.round((base * (r - l)) / w));
        const rows = { tex, v0: y, v1: end };
        box(x + l, front - (base - d) / 2, r - l, d, (h - end) * rise, (h - y) * rise, { ...rows, u0: l, u1: r }, { ...rows, u0: l, u1: l + Math.min(d, r - l) });
      }
      y = end;
    }
    footprint(x, front, w);
    return { tex, canvas };
  };

  SPANS.forEach(([first, last], r) => {
    const style = styleOf(r);
    for (let column = first; column <= last; column += 1) {
      if (inPark(r, column) || (column === SQUARE.column && r === SQUARE.row)) continue;
      const left = blockX(column) + SIDEWALK;
      const right = blockX(column) + BLOCK_W - SIDEWALK;
      const front = blockY(r) + BLOCK_H - SIDEWALK;
      row(left, right, front - LOT, style);
      let x = left;
      for (const { name, art, x: offset, live, rise } of landmarks.filter((entry) => entry.column === column && entry.row === r)) {
        const at = blockX(column) + offset;
        row(x, at, front, style);
        const { tex, canvas } = tower(art, at, front, rise);
        if (live) screens = { tex, canvas, x: at + art.w / 2, y: front };
        found.push({ name, x: at + art.w / 2, y: front });
        x = Math.max(x, at + art.w);
      }
      row(x, right, front, style);
    }
  });
  // Brooklyn's brownstones.
  for (const avenue of BROOKLYN_AVENUES) {
    for (let r = 37; r < 40; r += 1) {
      const front = blockY(r) + BLOCK_H - SIDEWALK;
      for (const y of [front - LOT, front]) row(avenue + ROAD + SIDEWALK, avenue + ROAD + BLOCK_W - SIDEWALK, y, "low");
    }
  }

  // Central Park, with the Met on its Fifth Avenue side.
  tower(met, MET.x, MET.y);
  found.push({ name: "The Met", x: MET.x + met.w / 2, y: MET.y });
  for (let i = 0; i < 760; i += 1) {
    const x = park.x + 14 + Math.floor(random() * (park.w - 28));
    const y = park.y + 14 + Math.floor(random() * (park.h - 28));
    const clear = parkPaths.every((path) => x < path.x - 10 || x > path.x + path.w + 10 || y < path.y - 10 || y > path.y + path.h + 10);
    const dry = ponds.every((pond) => Math.hypot(x - pond.x, y - pond.y) > pond.r + 12);
    const open = x < MET.x - 12 || y < MET.y - LOT - 12 || y > MET.y + 22;
    if (clear && dry && open && planted.every((other) => Math.hypot(other.x - x, other.y - y) > 21)) plant(x, y);
  }
  for (const { x, y, r } of ponds) solids.push({ x: x - r * 0.75, y: y - r * 0.75, w: r * 1.5, h: r * 1.5 });
  found.push({ name: "Central Park", x: park.x + 181, y: park.y + 973 });

  // Trees along both rivers, and Inwood's woods at the top.
  for (let y = STREETS[0]; y < TIP; y += 56) {
    const { left, right } = shoreAt(y);
    const onStreet = STREETS.some((street) => y > street - 8 && y < street + ROAD + 8);
    if (onStreet) continue;
    plant(left + 12, y);
    if (Math.abs(y - BRIDGE_Y) > 90) plant(right - 12, y);
  }
  for (let i = 0; i < 26; i += 1) {
    const y = 150 + random() * 130;
    const { left, right } = shoreAt(y);
    plant(left + 14 + random() * (right - left - 28), y);
  }

  // Washington Square: drive through the arch.
  const square = { x: blockX(SQUARE.column), y: blockY(SQUARE.row) };
  const gate = { x: square.x + 47, y: square.y + 52 };
  const archSkin = whole(toTex(render(arch)));
  const leg: Skin = { ...archSkin, u0: 0, u1: 10 };
  box(gate.x, gate.y, arch.w, 10, 0, arch.h, archSkin, leg);
  walls.push(
    { x1: gate.x + 14, y1: gate.y, x2: gate.x + 14, y2: gate.y - 10, z0: 0, z1: 26, light: 0.7, ...leg, v0: 34 },
    { x1: gate.x + 44, y1: gate.y - 10, x2: gate.x + 44, y2: gate.y, z0: 0, z1: 26, light: 0.7, ...leg, v0: 34 },
  );
  solids.push({ x: gate.x, y: gate.y - 10, w: 13, h: 10 }, { x: gate.x + 45, y: gate.y - 10, w: 13, h: 10 });
  solids.push({ x: square.x + 62, y: square.y + 74, w: 28, h: 28 });
  for (const [x, y] of [[16, 36], [30, 104], [14, 72], [136, 36], [122, 104], [138, 72]]) plant(square.x + x, square.y + y);
  found.push({ name: "Washington Square Arch", x: square.x + 76, y: square.y + 52 });

  // Brooklyn Bridge: two stone gates over the road, and a wall along each edge.
  const gateSkin = whole(toTex(render(bridgeGate)));
  const rock = whole(toTex(render(stone)));
  const low = { ...rock, v1: 10 };
  const [north, south] = [BRIDGE_Y - 15, BRIDGE_Y + ROAD + 15];
  for (const x of BRIDGE_TOWERS) {
    box(x, south, 18, south - north, 0, bridgeGate.h, { ...rock, u1: 18 }, gateSkin);
    walls.push(
      { x1: x, y1: BRIDGE_Y - 1, x2: x + 18, y2: BRIDGE_Y - 1, z0: 0, z1: 48, light: 0.7, ...rock, u1: 18 },
      { x1: x + 18, y1: BRIDGE_Y + ROAD + 1, x2: x, y2: BRIDGE_Y + ROAD + 1, z0: 0, z1: 48, light: 0.7, ...rock, u1: 18 },
    );
  }
  for (const y of [BRIDGE_Y - 4, BRIDGE_Y + ROAD + 6]) box(EAST_SHORE - 4, y, BROOKLYN.x - EAST_SHORE + 8, 3, 0, 5, low, low);
  found.push({ name: "Brooklyn Bridge", x: (EAST_SHORE + BROOKLYN.x) / 2, y: BRIDGE_Y + ROAD / 2 });

  // The Battery looks out at the Statue of Liberty.
  const tip = OUTLINE[OUTLINE.length - 1];
  box(tip.left, HARBOR_Y - 2, tip.right - tip.left, 2, 0, 5, low, low);
  cutouts.push({ x: STATUE.x, y: STATUE.y, z: 0, tex: toTex(render(liberty)) });
  found.push({ name: "Statue of Liberty", x: STATUE.x + 40, y: TIP + 10 });

  const lamp = toTex(render(streetlight));
  AVENUES.forEach((x, avenue) => {
    STREETS.forEach((y, street) => {
      if (hasAvenue(avenue, street) && toBroadway(x - 4, y + ROAD + 4) > 27) cutouts.push({ x: x - 4, y: y + ROAD + 4, z: 0, tex: lamp });
    });
  });
  for (let x = EAST_SHORE + 26; x < BROOKLYN.x; x += 60) cutouts.push({ x, y: BRIDGE_Y - 3, z: 0, tex: lamp });

  const paved = [...roads, ...parkPaths];
  return {
    ground,
    mini: drawMini(),
    walls,
    cutouts,
    screens,
    solids,
    buildings,
    isRoad: (x, y) => paved.some((road) => x >= road.x && x < road.x + road.w && y >= road.y && y < road.y + road.h) || toBroadway(x, y) < 25,
    landmarks: found,
  };
}

/** Points along the main cables and the lines that hang from them. */
export const bridgeCables: [number, number, number][] = [BRIDGE_Y - 6, BRIDGE_Y + ROAD + 6].flatMap((y) => {
  const points: [number, number, number][] = [];
  const [first, second] = BRIDGE_TOWERS.map((x) => x + 9);
  const spans = [[EAST_SHORE, 5, first, 96], [first, 96, second, 96], [second, 96, BROOKLYN.x, 5]];
  for (const [x1, z1, x2, z2] of spans) {
    for (let x = x1; x < x2; x += 1) {
      const t = (x - x1) / (x2 - x1);
      const z = z1 + (z2 - z1) * t - (z1 === z2 ? 62 : 16) * 4 * t * (1 - t);
      points.push([x, y, z]);
      if ((x - x1) % 10 === 5) for (let low = 6; low < z; low += 2) points.push([x, y, low]);
    }
  }
  return points;
});
