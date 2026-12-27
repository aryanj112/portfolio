import {
  BLOCK_H, BLOCK_W, CITY_CARS, createBuilder, gridStreet, gridTraffic, hangCables, type Landmark, LOT, makeWalkers, ROAD, shoreAt as shoreOf, SIDEWALK, type Skin,
  type Style, toLine, whole, within, type World,
} from "./drive-world";
import { makeMeetup } from "./knicks";
import { type Ctx, disc, type Rect, rect, seeded, shape } from "./nook-pixels";
import { arch, type Art, bridgeGate, cityBuilding, landmarks, liberty, makeCanvas, met, render, stone, streetlight, tree, waterTank } from "./nyc-art";
import { buildGround, type Theme, toTex, WATER_DROP } from "./nyc-render";

/**
 * Manhattan, shrunk: the narrow top at Inwood, Central Park in the middle, the Lower East Side bulge, and the
 * tip at the Battery. Ten avenues run up and down, streets run across, and Broadway cuts through them all.
 */
const WORLD_W = 2620;
const WORLD_H = 7500;
const ROWS = 40;
const COLUMNS = 9;

/** Left edge of each avenue, top edge of each street. */
const AVENUES = Array.from({ length: COLUMNS + 1 }, (_, i) => 360 + i * 200);
const STREETS = Array.from({ length: ROWS + 1 }, (_, i) => 300 + i * 168);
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
/** Central Park takes up these rows, and the blocks from the third column to the fifth. */
const PARK_ROWS = [9, 19];
const PARK_COLUMNS = [2, 4];
const besidePark = (column: number) => column >= PARK_COLUMNS[0] && column <= PARK_COLUMNS[1];
const inPark = (row: number, column: number) => row >= PARK_ROWS[0] && row <= PARK_ROWS[1] && besidePark(column);
const SQUARE = { column: 4, row: 31 };

const hasAvenue = (avenue: number, row: number) =>
  row >= 0 && row < ROWS && avenue >= SPANS[row][0] && avenue <= SPANS[row][1] + 1 && !(avenue > PARK_COLUMNS[0] && avenue <= PARK_COLUMNS[1] && row >= PARK_ROWS[0] && row <= PARK_ROWS[1]);
const hasStreet = (street: number, column: number) => {
  const near = [SPANS[street - 1], SPANS[street]].filter(Boolean);
  if (!near.some(([from, to]) => column >= from && column <= to)) return false;
  return !(street > PARK_ROWS[0] && street <= PARK_ROWS[1] && besidePark(column));
};

/** Broadway's center line. */
const mid = (street: number) => STREETS[street] + ROAD / 2;
const BROADWAY: [number, number][] = [
  [470, mid(0)], [584, mid(9)], [584, mid(15)], [784, mid(20)], [1184, mid(23)], [1184, mid(26)],
  [1384, mid(28)], [1384, mid(33)], [1284, mid(36)], [1100, mid(40)],
];
const toBroadway = (x: number, y: number) => toLine(BROADWAY, x, y);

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
const shoreAt = (y: number) => shoreOf(OUTLINE, y);

const BRIDGE_STREET = 38;
const BRIDGE_Y = STREETS[BRIDGE_STREET];
const EAST_SHORE = SHORE[BRIDGE_STREET].right;
const BROOKLYN = { x: 2000, y: STREETS[37] - 14, w: WORLD_W - 2000, h: STREETS[40] + ROAD + 14 - STREETS[37] + 14 };
const BROOKLYN_AVENUES = [2014, 2214];

/** How far a point has to move to be back on land (or on the bridge). */
function backToLand(x: number, y: number): [number, number] {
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
  x: blockX(PARK_COLUMNS[0]),
  y: blockY(PARK_ROWS[0]),
  w: BLOCK_W * 3 + ROAD * 2,
  h: STREETS[PARK_ROWS[1] + 1] - blockY(PARK_ROWS[0]),
};
/** The Reservoir, the Lake and the Pond. */
const ponds = [
  { x: park.x + 470, y: park.y + 236, r: 62 },
  { x: park.x + 472, y: park.y + 312, r: 58 },
  { x: park.x + 296, y: park.y + 1000, r: 52 },
  { x: park.x + 288, y: park.y + 1070, r: 44 },
  { x: park.x + 130, y: park.y + 640, r: 40 },
  { x: park.x + 470, y: park.y + 1610, r: 38 },
];
const MET = { x: park.x + 404, y: park.y + 660 };
/** The Great Lawn: nothing but room to run around. */
const LAWN = { x: park.x + 66, y: park.y + 870, w: 128, h: 290 };
/** Rough gray blocks under a cap of snow. */
const parkWall: Art = {
  w: 24,
  h: 9,
  draw: (r) => {
    r("#6f6a64", 0, 0, 24, 9);
    for (const [x, y, w, tone] of [
      [0, 2, 7, "#948d84"],
      [8, 2, 9, "#867f77"],
      [18, 2, 6, "#9c958b"],
      [0, 5, 4, "#867f77"],
      [5, 5, 8, "#9c958b"],
      [14, 5, 9, "#8d867d"],
    ] as const)
      r(tone, x, y, w, 2);
    r("#827b73", 0, 8, 24, 1);
    r("#eef4fb", 0, 0, 24, 2);
  },
};
/** By the south gate of the park, where 59th Street goes past. */
const MEETUP = { x: park.x + 268, y: park.y + park.h - 116 };
/** Plowed drives make the park worth cutting through. */
const parkPaths: Rect[] = [
  { x: park.x + 34, y: park.y, w: 26, h: park.h },
  { x: park.x + 200, y: park.y, w: 26, h: park.h },
  { x: park.x + 368, y: park.y, w: 26, h: park.h },
  ...[60, 440, 800, 1200, 1480, park.h - 106].map((y) => ({ x: park.x, y: park.y + y, w: park.w, h: 26 })),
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
  // On to the highway.
  roads.push({ x: BROOKLYN_AVENUES[1], y: BRIDGE_Y, w: WORLD_W - BROOKLYN_AVENUES[1], h: ROAD });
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
  for (let i = 0; i < 7600; i += 1) r(random() > 0.5 ? "#eef4fb" : "#c3d2e8", park.x + 4 + Math.floor(random() * (park.w - 12)), park.y + 4 + Math.floor(random() * (park.h - 8)), 4, 1);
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
const MINI = 75;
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

/** Winter night. */
export const NIGHT: Theme = {
  sky: [[18, 28, 66], [38, 46, 98], [74, 78, 136], [112, 112, 164], [143, 150, 189]],
  haze: [143, 150, 189],
  far: [122, 128, 168],
  skyline: "towers",
};

const STATUE = { x: 1000, y: 7314 };
const BRIDGE_TOWERS = [EAST_SHORE + 84, BROOKLYN.x - 102];
/** Midtown and downtown tower, the Villages stay low. */
const styleOf = (row: number): Style => (row < 9 ? "low" : row < 20 ? "mid" : row < 27 ? "high" : row < 30 ? "mid" : row < 36 ? "low" : "high");

/** The grid is squeezed, so each street stands for a few real ones. */
const AVENUE_NAMES = ["12th Ave", "10th Ave", "9th Ave", "8th Ave", "7th Ave", "5th Ave", "Park Ave", "3rd Ave", "2nd Ave", "1st Ave"];
const STREET_NAMES = [
  ...["207th", "191st", "181st", "175th", "168th", "155th", "145th", "135th", "130th", "125th", "120th", "116th", "110th", "103rd", "96th", "91st", "86th", "79th", "72nd", "66th"],
  ...["59th", "57th", "50th", "47th", "42nd", "40th", "34th", "30th", "26th", "23rd", "14th", "8th"],
].map((name) => `${name} St`).concat("4th St", "Houston St", "Spring St", "Canal St", "Chambers St", "Vesey St", "Fulton St", "Wall St", "Battery Pl");

export function buildNewYork(): World {
  const roads = buildRoads();
  const ground = buildGround(WORLD_W, WORLD_H, (ctx, top, height) => drawGround(ctx, roads, top, height), ["#1c3154", "#27426d", "#33507f"]);
  const builder = createBuilder({
    seed: 1624,
    heights: { low: [72, 100], mid: [104, 168], high: [155, 240] },
    building: (_, w, h, seed) => cityBuilding(w, h, seed),
    tree,
    roof: waterTank,
    toDiagonal: toBroadway,
  });
  const { rail, walls, cutouts, solids, buildings, random, box, row, tower, plant, planted, gantry } = builder;
  const found: Landmark[] = [];
  let screens: World["screens"] = null;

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
  // A low stone wall all the way around, open where the drives and 59th Street's gate come through.
  const stones = whole(toTex(render(parkWall)));
  const opening = { from: MEETUP.x - 30, to: MEETUP.x + 82 };
  const openings = (along: "x" | "y") => parkPaths.filter((path) => (along === "x" ? path.h === park.h : path.w === park.w)).map((path) => [path[along] - 7, path[along] + 33]);
  const lay = (from: number, to: number, gaps: number[][], put: (at: number, length: number) => void) => {
    let at = from;
    for (const [open, close] of [...gaps.sort((a, b) => a[0] - b[0]), [to, to]]) {
      // Short pieces, so the pattern repeats instead of stretching.
      const count = Math.max(1, Math.round((open - at) / parkWall.w));
      if (open - at > 4) for (let i = 0; i < count; i += 1) put(at + ((open - at) / count) * i, (open - at) / count);
      at = close;
    }
  };
  for (const y of [park.y + 5, park.y + park.h - 1]) {
    const south = y > park.y + 100;
    lay(park.x, park.x + park.w, south ? [...openings("x").filter(([a]) => a < opening.from - 40 || a > opening.to), [opening.from, opening.to]] : openings("x"), (x, length) => {
      box(x, y, length, 4, 0, parkWall.h, stones, stones);
      solids.push({ x, y: y - 4, w: length, h: 4 });
    });
  }
  for (const x of [park.x + 1, park.x + park.w - 5]) lay(park.y + 5, park.y + park.h - 5, openings("y"), (y, length) => {
      box(x, y + length, 4, length, 0, parkWall.h, stones, stones);
      solids.push({ x, y, w: 4, h: length });
    });
  // Two staggered rows of trees just inside it hide the city.
  for (const inset of [13, 25]) {
    const ring: [number, number][] = [];
    for (let x = park.x + inset + (inset % 2) * 6; x < park.x + park.w - inset; x += 15) ring.push([x, park.y + inset + 4], [x, park.y + park.h - inset]);
    for (let y = park.y + inset + 18; y < park.y + park.h - inset - 10; y += 15) ring.push([park.x + inset, y], [park.x + park.w - inset, y]);
    for (const [x, y] of ring) {
      const clear = parkPaths.every((path) => x < path.x - 9 || x > path.x + path.w + 9 || y < path.y - 9 || y > path.y + path.h + 9);
      const seen = y > park.y + park.h - 40 && x > opening.from - 14 && x < opening.to + 14;
      const built = x > MET.x - 12 && y > MET.y - LOT - 12 && y < MET.y + 12;
      if (clear && !seen && !built) plant(x + Math.round(random() * 8 - 4), y + Math.round(random() * 8 - 4));
    }
  }
  found.push({ name: "The Met", x: MET.x + met.w / 2, y: MET.y });
  for (let i = 0; i < 1900; i += 1) {
    const x = park.x + 14 + Math.floor(random() * (park.w - 28));
    const y = park.y + 14 + Math.floor(random() * (park.h - 28));
    const clear = parkPaths.every((path) => x < path.x - 10 || x > path.x + path.w + 10 || y < path.y - 10 || y > path.y + path.h + 10);
    // Nothing between the road and the handshake.
    if (x > MEETUP.x - 50 && x < MEETUP.x + 105 && y > MEETUP.y - 50) continue;
    if (within(LAWN, x, y)) continue;
    const dry = ponds.every((pond) => Math.hypot(x - pond.x, y - pond.y) > pond.r + 12);
    const open = x < MET.x - 12 || y < MET.y - LOT - 12 || y > MET.y + 22;
    if (clear && dry && open && planted.every((other) => Math.hypot(other.x - x, other.y - y) > 21)) plant(x, y);
  }
  for (const { x, y, r } of ponds) solids.push({ x: x - r * 0.75, y: y - r * 0.75, w: r * 1.5, h: r * 1.5 });
  const meetup = makeMeetup(MEETUP.x, MEETUP.y);
  // The sign is planted in the snow, so walking around it shows its side and its plain back.
  const [signX, signY] = [MEETUP.x - 13, MEETUP.y - 22];
  walls.push(
    { x1: signX, y1: signY, x2: signX + 78, y2: signY, z0: 0, z1: 54, light: 1, ...whole(meetup.banner) },
    { x1: signX + 78, y1: signY - 1, x2: signX, y2: signY - 1, z0: 0, z1: 54, light: 0.8, ...whole(meetup.bannerBack) },
  );
  solids.push({ x: MEETUP.x - 12, y: MEETUP.y - 20, w: 82, h: 22 });
  found.push({ name: "Knicks meet Mamdani", x: MEETUP.x + 26, y: MEETUP.y });
  found.push({ name: "Central Park", x: park.x + 214, y: park.y + 1213 });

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
  for (const x of BRIDGE_TOWERS) box(x, south, 18, south - north, -WATER_DROP, 0, { ...rock, v1: 10 }, { ...rock, v1: 10 });
  const bridgeGap = { x: 0, y: BRIDGE_Y - 8, w: WORLD_W, h: ROAD + 16 };
  rail(OUTLINE.map(({ y, left }) => [left + 2, y]), []);
  rail(OUTLINE.map(({ y, right }) => [right - 2, y]), [bridgeGap]);
  rail([[WORLD_W, BROOKLYN.y + 1], [BROOKLYN.x + 1, BROOKLYN.y + 1], [BROOKLYN.x + 1, BROOKLYN.y + BROOKLYN.h - 1], [WORLD_W, BROOKLYN.y + BROOKLYN.h - 1]], [bridgeGap]);
  for (const y of [BRIDGE_Y - 4, BRIDGE_Y + ROAD + 6]) box(EAST_SHORE - 4, y, BROOKLYN.x - EAST_SHORE + 8, 3, 0, 5, low, low);
  found.push({ name: "Brooklyn Bridge", x: (EAST_SHORE + BROOKLYN.x) / 2, y: BRIDGE_Y + ROAD / 2 });

  // The Battery looks out at the Statue of Liberty.
  const tip = OUTLINE[OUTLINE.length - 1];
  rail([[tip.left + 2, HARBOR_Y - 2], [tip.right - 2, HARBOR_Y - 2]]);
  cutouts.push({ x: STATUE.x, y: STATUE.y, z: 0, tex: toTex(render(liberty)) });
  found.push({ name: "Statue of Liberty", x: STATUE.x + 40, y: TIP + 10 });

  // Signs for the long way home.
  gantry(AVENUES[6] + ROAD + 24, BRIDGE_Y + ROAD / 2, 36, ["BROOKLYN BRIDGE", "BROOKLYN"]);
  gantry(BROOKLYN_AVENUES[1] + ROAD + 60, BRIDGE_Y + ROAD / 2, 36, ["HIGHWAY", "WEST"]);

  const lamp = toTex(render(streetlight));
  AVENUES.forEach((x, avenue) => {
    STREETS.forEach((y, street) => {
      if (hasAvenue(avenue, street) && toBroadway(x - 4, y + ROAD + 4) > 27) cutouts.push({ x: x - 4, y: y + ROAD + 4, z: 0, tex: lamp });
    });
  });
  for (let x = EAST_SHORE + 26; x < BROOKLYN.x; x += 60) cutouts.push({ x, y: BRIDGE_Y - 3, z: 0, tex: lamp });

  const wallStreet = found.find(({ name }) => name === "Wall Street")!;
  const grid = { avenues: AVENUES, streets: STREETS };
  const traffic = gridTraffic(grid, 55, CITY_CARS);
  // Midtown is busy; the avenues farther out only see a car now and then.
  for (const [avenue, from, to, count] of [[3, 20, 35, 11], [4, 20, 35, 12], [5, 9, 35, 18], [6, 9, 36, 13], [7, 9, 35, 7], [2, 9, 37, 8], [1, 0, 36, 6]]) {
    traffic.down(avenue, from, to, count);
  }
  for (const street of [21, 22, 23, 24, 25, 26, 28, 30, 33]) traffic.across(street, 0, 8, 5);

  const paved = [...roads, ...parkPaths];
  return {
    start: { x: AVENUES[5] + 35, y: STREETS[23] + 130, angle: 0 },
    meetup,
    // Between the columns, not where the bull is.
    door: { x: wallStreet.x - 14, y: wallStreet.y + 9, angle: 0, to: "wall", note: "Get out and go inside Wall Street. Someone in there has a shortcut to San Francisco" },
    park,
    concert: { x: (EAST_SHORE + BROOKLYN.x) / 2, y: BRIDGE_Y - 64 },
    ground,
    mini: drawMini(),
    onMap: (x, y) => [x / MINI, y / MINI],
    mapTurn: 0,
    walls,
    cutouts,
    screens,
    solids,
    buildings,
    cables: [{ points: hangCables("x", [BRIDGE_Y - 6, BRIDGE_Y + ROAD + 6], EAST_SHORE, [BRIDGE_TOWERS[0] + 9, BRIDGE_TOWERS[1] + 9], BROOKLYN.x, 96), color: 0xffd6c4b9 }],
    isRoad: (x, y) => paved.some((road) => within(road, x, y)) || toBroadway(x, y) < 25,
    street: (x, y, angle) => {
      if (y > BRIDGE_Y - 8 && y < BRIDGE_Y + ROAD + 8 && x > EAST_SHORE - 10) return x < BROOKLYN.x ? "Brooklyn Bridge" : "Atlantic Ave";
      if (x > BROOKLYN.x) return x < BROOKLYN_AVENUES[1] ? "Court St" : "Flatbush Ave";
      if (within(park, x, y)) return "Central Park";
      if (toBroadway(x, y) < 25 && Math.abs(Math.cos(angle)) > 0.4) return "Broadway";
      return gridStreet(grid, AVENUE_NAMES, STREET_NAMES, x, y, angle);
    },
    contain: backToLand,
    landmarks: found,
    exits: [{ zone: { x: WORLD_W - 150, y: BRIDGE_Y - 30, w: 150, h: ROAD + 60 }, to: "road", arrive: { x: 170, y: 334, angle: Math.PI / 2 } }],
    traffic: traffic.cars,
    place: traffic.place,
    grid,
    walkers: makeWalkers(214, 8, true, (i, pick) => {
      // And some out for a stroll in the park.
      if (i >= 170) return { from: park.x + 20 + pick() * (park.w - 184), y: park.y + [73, 453, 813, 1213, 1493][i % 5] + pick() * 8 - 4 };
      // Two out of three are in Midtown; the rest are scattered from Harlem to the Village.
      const at = i % 3 ? 20 + Math.floor(pick() * 8) : 9 + Math.floor(pick() * 26);
      const from = AVENUES[1 + Math.floor(pick() * 6)] + ROAD + 4;
      return { from, y: pick() > 0.5 ? STREETS[at] + ROAD + 4 : STREETS[at] - 4 };
    }).filter(({ from, to, y }) => Math.abs(y - MEETUP.y) > 70 || to < MEETUP.x - 30 || from > MEETUP.x + 90),
    theme: () => NIGHT,
    snow: () => 1,
  };
}

/** Coming back over the highway, this is where New York starts. */
export const BROOKLYN_GATE = { x: WORLD_W - 190, y: BRIDGE_Y + 13, angle: -Math.PI / 2 };
