import {
  BLOCK_H, BLOCK_W, createBuilder, gridStreet, gridTraffic, hangCables, type Landmark, LOT, makeWalkers, ROAD, shoreAt, SIDEWALK, type Style,
  toLine, whole, within, type World,
} from "./drive-world";
import { type Ctx, disc, rect, type Rect, seeded, shape } from "./nook-pixels";
import { cityBuilding, makeCanvas, render, streetlight } from "./nyc-art";
import { buildGround, type Deck, type Theme, rowOf, type Stretch, toTex, WATER_DROP } from "./nyc-render";
import { buildTunnel, TUNNEL, tunnelHalf } from "./golden-tunnel";
import { makeHills } from "./sf-hills";
import { bayGate, beacon, cellhouse, cypress, flowers, farSanFrancisco, footing, goldenGate, greenhouse, hill, houseBay, islandSign, paint, palm, redwood, rowHouse, sailboat, sfLandmarks, streetTree, waterTower } from "./sf-art";

/**
 * San Francisco, shrunk: the Golden Gate at the top, the Bay Bridge coming in from the right, Golden Gate Park on the
 * left, and Market Street cutting across to the Ferry Building.
 */
const WORLD_W = 3200;
const WORLD_H = 3100;
const ROWS = 12;
const COLUMNS = 9;
const AVENUES = Array.from({ length: COLUMNS + 1 }, (_, i) => 440 + i * 200);
const STREETS = Array.from({ length: ROWS + 1 }, (_, i) => 960 + i * 168);
const blockX = (column: number) => AVENUES[column] + ROAD;
const blockY = (row: number) => STREETS[row] + ROAD;
const middle = (at: number) => at + ROAD / 2;

const AVENUE_NAMES = ["Great Hwy", "19th Ave", "Presidio Blvd", "Divisadero St", "Fillmore St", "Van Ness Ave", "Hyde St", "Powell St", "Kearny St", "The Embarcadero"];
const STREET_NAMES = ["Jefferson St", "Bay St", "Broadway", "California St", "Geary St", "Turk St", "Grove St", "Fulton St", "Haight St", "16th St", "18th St", "24th St", "Cesar Chavez St"];

const inPark = (row: number, column: number) => (row === 7 || row === 8) && column <= 3;
/** Blocks that are grass and trees: the Presidio, Alamo Square, Union Square and Twin Peaks. */
const GREEN = [[1, 0], [2, 0], [1, 1], [2, 1], [4, 7], [7, 4], [2, 9], [1, 10]];
const isGreen = (row: number, column: number) => GREEN.some(([c, r]) => c === column && r === row);
const LOMBARD = { column: 5, row: 1 };
const hasBlock = (row: number, column: number) => row >= 0 && row < ROWS && column >= 0 && column < COLUMNS && (row > 0 || (column > 0 && column < 8));
const hasAvenue = (avenue: number, row: number) => (hasBlock(row, avenue - 1) || hasBlock(row, avenue)) && !(inPark(row, avenue) && avenue > 0);
const hasStreet = (street: number, column: number) => (hasBlock(street - 1, column) || hasBlock(street, column)) && !(street === 8 && column <= 3);

const MARKET: [number, number][] = [[middle(AVENUES[9]), middle(STREETS[4])], [middle(AVENUES[5]), middle(STREETS[8])], [middle(AVENUES[4]), middle(STREETS[10])]];
const COLUMBUS: [number, number][] = [[middle(AVENUES[8]), middle(STREETS[2])], [middle(AVENUES[7]), middle(STREETS[1])]];
const DIAGONALS = [MARKET, COLUMBUS];
const toDiagonal = (x: number, y: number) => Math.min(...DIAGONALS.map((line) => toLine(line, x, y)));
/** The crooked block of Lombard Street. */
const CROOKED: [number, number][] = [[-4, 60], [10, 60], ...Array.from({ length: 6 }, (_, i): [number, number] => [21 + i * 22, i % 2 ? 94 : 26]), [142, 60], [156, 60]].map(
  ([x, y]) => [blockX(LOMBARD.column) + x, blockY(LOMBARD.row) + y],
);
const onLombard = (x: number, y: number) => toLine(CROOKED, x, y) < 9;

const OUTLINE = [
  { y: 884, left: 606, right: 2122 },
  { y: 1120, left: 406, right: 2322 },
  { y: WORLD_H, left: 406, right: 2322 },
];
const GOLDEN = { x: AVENUES[2], north: 232, south: 890, high: 64 };
const MARIN: Rect = { x: 560, y: 0, w: 720, h: GOLDEN.north };
/** The bridge is longer than the drawing: a plain stretch of water repeats, and Marin sits at the far end. Under 30 seconds in the slowest car. */
const STRETCH: Stretch = { from: 240, length: 2350, loop: 150 };
const NORTH = GOLDEN.north - STRETCH.length;
/** Where the tunnel comes out in the Marin hills, on the drawing. */
const MOUTH = 150;
const SEAM = MOUTH - STRETCH.length - TUNNEL.to;
/** Two hanging bridges in a row with a block of concrete between them, like the real one. It runs on past the edge of the map. */
const BAY = { y: STREETS[4], shore: 2322, end: 4440, high: 56, towers: [2700, 3060, 3740, 4100], middle: 3400 };
/** Alcatraz: an oval of rock, steep at the edges and flat on top. */
const ROCK = { x: 2150, y: 480, rx: 125, ry: 78, high: 24, dock: { x: 2172, y: 548 } };
const outOnRock = (x: number, y: number) => Math.hypot((x - ROCK.x) / ROCK.rx, (y - ROCK.y) / ROCK.ry);

/** Bridges climb from the shore, then level off high over the water. */
const slope = (t: number) => {
  const at = Math.max(0, Math.min(1, t));
  return at * at * (3 - 2 * at);
};
const RAMP = 420;
const goldenDeck = (y: number) => GOLDEN.high * Math.min(slope((GOLDEN.south - y) / RAMP), slope((y - NORTH) / RAMP));
const bayDeck = (x: number) => BAY.high * slope((x - BAY.shore) / 350);
/** How far the deck reaches either side of the road. */
const EDGE = 8;

function contain(x: number, worldY: number): [number, number] {
  const y = rowOf(STRETCH, worldY);
  const clamp = (value: number, low: number, high: number) => Math.max(low, Math.min(high, value)) - value;
  const onBridge = Math.abs(x - middle(GOLDEN.x)) < 40;
  if (y < MOUTH) {
    const half = tunnelHalf(y - MOUTH + TUNNEL.to) - 6;
    return [clamp(x, middle(GOLDEN.x) - half, middle(GOLDEN.x) + half), 0];
  }
  if (y < GOLDEN.north && !(onBridge && y > GOLDEN.north - 30)) return [clamp(x, MARIN.x + 14, MARIN.x + MARIN.w - 14), clamp(y, 40, GOLDEN.north - 8)];
  const out = outOnRock(x, worldY);
  if (out < 1.4) {
    // Around the edge of Alcatraz.
    const pull = Math.min(0, 0.93 / Math.max(0.01, out) - 1);
    return [(x - ROCK.x) * pull, (y - ROCK.y) * pull];
  }
  if (y < GOLDEN.south + 6) {
    if (onBridge) return [clamp(x, GOLDEN.x + 6, GOLDEN.x + ROAD - 6), 0];
    return [0, (y < 400 ? GOLDEN.north - 10 : GOLDEN.south + 6) - y];
  }
  if (x > BAY.shore - 14 && y > BAY.y - 14 && y < BAY.y + ROAD + 14) return [clamp(x, 0, WORLD_W - 8), clamp(y, BAY.y + 6, BAY.y + ROAD - 6)];
  const { left, right } = shoreAt(OUTLINE, y);
  return [clamp(x, left + 8, right - 8), clamp(y, 0, WORLD_H - 40)];
}

const park: Rect = { x: blockX(0), y: blockY(7), w: BLOCK_W * 4 + ROAD * 3, h: BLOCK_H * 2 + ROAD };
const LAKE = { x: park.x + 390, y: park.y + 144, r: 42 };
const hills = makeHills({ avenues: AVENUES, streets: STREETS }, LAKE);
const land = (x: number, y: number) => {
  if (y >= STREETS[0]) return hills(x, y);
  const out = outOnRock(x, y);
  return out < 1 ? ROCK.high * slope((1 - out) / 0.45) + 0.01 : 0;
};
const rise = (x: number, y: number) => {
  if (y < GOLDEN.south) return y > NORTH && Math.abs(x - middle(GOLDEN.x)) < ROAD / 2 + EDGE ? goldenDeck(y) : land(x, y);
  return x > BAY.shore && Math.abs(y - middle(BAY.y)) < ROAD / 2 + EDGE ? bayDeck(x) : land(x, y);
};
/** The sun is going down in the west, so slopes that face it glow and the others are in shade. */
const shade = (x: number, y: number) => Math.max(0.6, Math.min(1.4, 1 + (land(x + 5, y) - land(x - 5, y)) * 0.075 - (land(x, y + 5) - land(x, y - 5)) * 0.03));
const parkPaths: (Rect & { name: string })[] = [
  { x: park.x, y: park.y + 50, w: park.w, h: 30, name: "JFK Drive" },
  { x: park.x, y: park.y + 210, w: park.w, h: 30, name: "MLK Drive" },
  { x: park.x + 180, y: park.y, w: 30, h: park.h, name: "Crossover Drive" },
  { x: park.x + 556, y: park.y, w: 30, h: park.h, name: "Stanyan St" },
];

function buildRoads(): Rect[] {
  const roads: Rect[] = [];
  for (let avenue = 0; avenue <= COLUMNS; avenue += 1) {
    for (let row = 0; row < ROWS; row += 1) {
      if (!hasAvenue(avenue, row)) continue;
      const from = row;
      while (row < ROWS - 1 && hasAvenue(avenue, row + 1)) row += 1;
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
  roads.push({ x: GOLDEN.x, y: 0, w: ROAD, h: STREETS[0] });
  roads.push({ x: AVENUES[COLUMNS], y: BAY.y, w: WORLD_W - AVENUES[COLUMNS], h: ROAD });
  return roads;
}

function drawGround(ctx: Ctx, roads: Rect[], top: number, height: number) {
  const random = seeded(415);
  const r = (color: string, x: number, y: number, w: number, h: number) => {
    if (y < top + height && y + h > top) rect(ctx, color, x, y, w, h);
  };
  r("#3d6b9c", 0, 0, WORLD_W, WORLD_H);
  for (let i = 0; i < 11000; i += 1) r(random() > 0.4 ? "#4f7fae" : "#f0b98c", Math.floor(random() * WORLD_W), Math.floor(random() * WORLD_H), 5 + Math.floor(random() * 9), 1);
  const coast = (grow: number): [number, number][] => [
    ...OUTLINE.map(({ y, left }): [number, number] => [left - grow, y - (y === GOLDEN.south - 6 ? grow : 0)]),
    ...[...OUTLINE].reverse().map(({ y, right }): [number, number] => [right + grow, y - (y === GOLDEN.south - 6 ? grow : 0)]),
  ];
  shape(ctx, "#e6cf9c", 0, 0, coast(12));
  shape(ctx, "#b5b0a8", 0, 0, coast(0));
  // Marin's headlands across the bridge.
  r("#c9a765", MARIN.x - 6, MARIN.y, MARIN.w + 12, MARIN.h + 5);
  r("#7f9a50", MARIN.x, MARIN.y, MARIN.w, MARIN.h);
  for (let i = 0; i < 1200; i += 1) r(random() > 0.5 ? "#92ab5e" : "#b39f58", MARIN.x + Math.floor(random() * (MARIN.w - 6)), Math.floor(random() * (MARIN.h - 4)), 5, 1);

  const grass = (x: number, y: number, w: number, h: number) => {
    r("#5c8a48", x, y, w, h);
    for (let i = 0; i < (w * h) / 90; i += 1) r(random() > 0.5 ? "#6f9d55" : "#4d7a3e", x + Math.floor(random() * (w - 5)), y + Math.floor(random() * (h - 1)), 4, 1);
  };
  for (let row = 0; row < ROWS; row += 1) {
    for (let column = 0; column < COLUMNS; column += 1) {
      if (!hasBlock(row, column) || inPark(row, column)) continue;
      const [x, y] = [blockX(column), blockY(row)];
      r("#a39d94", x, y, BLOCK_W, BLOCK_H);
      r("#cbc5bb", x + 1, y + 1, BLOCK_W - 2, BLOCK_H - 2);
      for (let i = 12; i < BLOCK_W; i += 12) {
        r("#aea89e", x + i, y, 1, SIDEWALK);
        r("#aea89e", x + i, y + BLOCK_H - SIDEWALK, 1, SIDEWALK);
      }
      if (isGreen(row, column) || (column === LOMBARD.column && row === LOMBARD.row)) grass(x + 4, y + 4, BLOCK_W - 8, BLOCK_H - 8);
    }
  }
  // Alcatraz: rock around the edge, weeds on top, and a path up from the landing.
  for (let y = ROCK.y - ROCK.ry; y < ROCK.y + ROCK.ry; y += 1) {
    const half = Math.round(ROCK.rx * Math.sqrt(1 - ((y + 0.5 - ROCK.y) / ROCK.ry) ** 2));
    r("#7a6f60", ROCK.x - half, y, half * 2, 1);
    const top = Math.round(ROCK.rx * 0.72 * Math.sqrt(Math.max(0, 1 - ((y + 0.5 - ROCK.y) / (ROCK.ry * 0.72)) ** 2)));
    if (top) r("#6f8a4c", ROCK.x - top, y, top * 2, 1);
    for (let i = 0; i < 9; i += 1) r(random() > 0.5 ? "#93866f" : "#5f564a", ROCK.x - half + Math.floor(random() * Math.max(1, half * 2 - 8)), y, 3 + Math.floor(random() * 5), 1);
  }
  r("#a39d94", ROCK.x - 66, ROCK.y + 28, 132, 12);
  r("#a39d94", ROCK.dock.x - 7, ROCK.y + 30, 14, 46);

  const dry = [{ x: GOLDEN.x, y: 0, w: ROAD, h: GOLDEN.north }, { x: GOLDEN.x, y: GOLDEN.south - 6, w: ROAD, h: STREETS[0] - GOLDEN.south + 6 }];
  // The bridges have decks of their own.
  for (const { x, y, w, h } of roads.flatMap((road) => (road.x === GOLDEN.x && road.y === 0 ? dry : road.y === BAY.y && road.x === AVENUES[COLUMNS] ? { ...road, w: BAY.shore + 4 - road.x } : road))) {
    r("#50525c", x, y, w, h);
    for (let i = 0; i < (w * h) / 130; i += 1) r(random() > 0.4 ? "#5a5d68" : "#464852", x + Math.floor(random() * (w - 4)), y + Math.floor(random() * (h - 1)), 3, 1);
    const tall = h > w;
    const long = tall ? h : w;
    for (let i = 6; i < long - 6; i += 14) {
      if (tall) r("#e6bf52", x + ROAD / 2 - 1, y + i, 2, 8);
      else r("#e6bf52", x + i, y + ROAD / 2 - 1, 8, 2);
    }
  }
  // The tunnel floor, as wide as the highway at the top.
  for (let y = 0; y < MOUTH; y += 1) {
    const half = tunnelHalf(y - MOUTH + TUNNEL.to);
    const at = middle(GOLDEN.x);
    r("#50525c", at - half, y, half * 2, 1);
    for (const side of [-1, 1]) {
      r("#e6bf52", Math.round(at + side * 2 - 0.5), y, 1, 1);
      r("#e8e4da", Math.round(at + side * (half - 5)), y, 1, 1);
      if (half > 44) r("#e8e4da", at + side * 24, y, 2, 1);
    }
  }
  // Market and Columbus.
  for (const line of DIAGONALS) {
    for (let i = 1; i < line.length; i += 1) {
      const [[ax, ay], [bx, by]] = [line[i - 1], line[i]];
      const length = Math.hypot(bx - ax, by - ay);
      const [ux, uy] = [(bx - ax) / length, (by - ay) / length];
      const strip = (color: string, half: number, from: number, to: number) =>
        shape(ctx, color, 0, 0, [
          [ax + ux * from + uy * half, ay + uy * from - ux * half],
          [ax + ux * to + uy * half, ay + uy * to - ux * half],
          [ax + ux * to - uy * half, ay + uy * to + ux * half],
          [ax + ux * from - uy * half, ay + uy * from + ux * half],
        ]);
      strip("#cbc5bb", 27, 0, length);
      strip("#50525c", 23, 0, length);
      for (let at = 8; at < length - 8; at += 14) strip("#e6bf52", 1, at, at + 8);
    }
  }
  // Cable car tracks up Hyde and along California.
  for (const off of [9, 16, 32, 39]) {
    r("#8f939e", AVENUES[6] + off, STREETS[0], 1, STREETS[5] + ROAD - STREETS[0]);
    r("#8f939e", AVENUES[3], STREETS[3] + off, AVENUES[9] - AVENUES[3], 1);
  }

  AVENUES.forEach((x, a) => {
    STREETS.forEach((y, k) => {
      const north = k > 0 && hasAvenue(a, k - 1);
      const south = k < ROWS && hasAvenue(a, k);
      const west = a > 0 && hasStreet(k, a - 1);
      const east = a < COLUMNS && hasStreet(k, a);
      if (!(north || south) || !(west || east)) return;
      r("#50525c", x, y, ROAD, ROAD);
      for (let s = 4; s < ROAD - 4; s += 7) {
        if (north) r("#e8e4da", x + s, y - 7, 4, 6);
        if (south) r("#e8e4da", x + s, y + ROAD + 1, 4, 6);
        if (west) r("#e8e4da", x - 7, y + s, 6, 4);
        if (east) r("#e8e4da", x + ROAD + 1, y + s, 6, 4);
      }
    });
  });

  // Golden Gate Park.
  grass(park.x, park.y, park.w, park.h);
  for (const { x, y, w, h } of parkPaths) r("#6b6d76", x, y, w, h);
  disc(ctx, "#cbb98a", LAKE.x, LAKE.y, LAKE.r + 3);
  disc(ctx, "#4f7fae", LAKE.x, LAKE.y, LAKE.r);

  // Lombard's red bricks.
  for (let x = blockX(LOMBARD.column) - 2; x < blockX(LOMBARD.column) + BLOCK_W + 2; x += 1) {
    for (let y = blockY(LOMBARD.row) + 8; y < blockY(LOMBARD.row) + BLOCK_H - 8; y += 1) {
      const away = toLine(CROOKED, x, y);
      if (away < 10.5) r(away > 9 ? "#d8d2c6" : (x + (y % 6 < 3 ? 0 : 3)) % 6 === 0 || y % 3 === 0 ? "#8a4433" : "#b0604a", x, y, 1, 1);
    }
  }
}

const MINI = 46;
function drawMini() {
  const canvas = makeCanvas(Math.ceil(WORLD_W / MINI), Math.ceil(WORLD_H / MINI));
  const ctx = canvas.getContext("2d")!;
  const r = (color: string, { x, y, w, h }: Rect) =>
    rect(ctx, color, Math.round(x / MINI), Math.round(y / MINI), Math.max(1, Math.round(w / MINI)), Math.max(1, Math.round(h / MINI)));
  rect(ctx, "#2f5a8c", 0, 0, canvas.width, canvas.height);
  for (let y = Math.floor(GOLDEN.south / MINI); y < canvas.height; y += 1) {
    const { left, right } = shoreAt(OUTLINE, (y + 0.5) * MINI);
    r("#c9c1b2", { x: left, y: y * MINI, w: right - left, h: MINI });
  }
  r("#7f9a50", MARIN);
  r("#5c8a48", park);
  for (const [column, row] of GREEN) r("#5c8a48", { x: blockX(column), y: blockY(row), w: BLOCK_W, h: BLOCK_H });
  r("#d1492e", { x: GOLDEN.x, y: GOLDEN.north, w: ROAD, h: GOLDEN.south - GOLDEN.north });
  r("#e8e4da", { x: BAY.shore, y: BAY.y, w: WORLD_W - BAY.shore, h: ROAD });
  r("#8f8878", { x: ROCK.x - ROCK.rx, y: ROCK.y - 46, w: ROCK.rx * 2, h: 92 });
  const [[ax, ay], [bx, by], [cx, cy]] = MARKET;
  for (let t = 0; t < 1; t += 0.03) {
    r("#7d7668", { x: ax + (bx - ax) * t, y: ay + (by - ay) * t, w: 1, h: 1 });
    r("#7d7668", { x: bx + (cx - bx) * t, y: by + (cy - by) * t, w: 1, h: 1 });
  }
  return canvas;
}

/** Golden hour, with fog in the distance. */
export const GOLDEN_HOUR: Theme = {
  sky: [[72, 92, 158], [138, 116, 172], [212, 138, 150], [246, 176, 130], [255, 212, 160]],
  haze: [250, 208, 172],
  far: [214, 158, 148],
  skyline: "hills",
};

/** A piece of bridge road to lay end to end, and two smaller copies for far away. */
function deckArt(edge: string) {
  const [w, h] = [ROAD + EDGE * 2, 280];
  const canvas = makeCanvas(w, h);
  const ctx = canvas.getContext("2d")!;
  const random = seeded(1937);
  rect(ctx, edge, 0, 0, w, h);
  rect(ctx, "#b5b0a8", 2, 0, EDGE - 2, h);
  rect(ctx, "#b5b0a8", w - EDGE, 0, EDGE - 2, h);
  rect(ctx, "#50525c", EDGE, 0, ROAD, h);
  for (let i = 0; i < 90; i += 1) rect(ctx, random() > 0.4 ? "#5a5d68" : "#464852", EDGE + Math.floor(random() * (ROAD - 4)), Math.floor(random() * h), 3, 1);
  for (let y = 0; y < h; y += 14) rect(ctx, "#e6bf52", w / 2 - 1, y, 2, 8);
  for (const x of [EDGE + 2, w - EDGE - 3]) rect(ctx, "#e8e4da", x, 0, 1, h);
  // Joints between the slabs.
  for (let y = 0; y < h; y += 70) rect(ctx, "#33353d", EDGE, y, ROAD, 1);
  return [1, 2, 4].map((step) => {
    const small = makeCanvas(w / step, h / step);
    small.getContext("2d")!.drawImage(canvas, 0, 0, w / step, h / step);
    return toTex(small);
  });
}

const styleOf = (row: number, column: number): Style => (column >= 7 && row >= 2 && row <= 5 ? "high" : column >= 5 && row >= 2 && row <= 7 ? "mid" : "low");

export function buildSanFrancisco(): World {
  const roads = buildRoads();
  const ground = buildGround(WORLD_W, WORLD_H, (ctx, top, height) => drawGround(ctx, roads, top, height), ["#3d6b9c", "#4f7fae", "#f0b98c"]);
  ground.stretch = STRETCH;
  const { walls, cutouts, solids, buildings, random, box, rail, row, tower, plant, planted, gantry } = createBuilder({
    seed: 1906,
    heights: { low: [64, 92], mid: [100, 150], high: [150, 225] },
    building: (style, w, h, seed) => (style === "low" ? rowHouse(w, h, seed) : cityBuilding(w, h, seed, false)),
    tree: cypress,
    toDiagonal,
    rise,
    footing,
    bay: houseBay,
  });
  const found: Landmark[] = [];
  const palmTex = toTex(render(palm));
  const redwoodTex = toTex(render(redwood));
  const scatter = (area: Rect, count: number, gap: number, free: (x: number, y: number) => boolean) => {
    for (let i = 0; i < count; i += 1) {
      const x = area.x + 10 + random() * (area.w - 20);
      const y = area.y + 10 + random() * (area.h - 20);
      if (free(x, y) && planted.every((other) => Math.hypot(other.x - x, other.y - y) > gap)) plant(x, y, random() > 0.6 ? redwoodTex : undefined);
    }
  };

  for (let r = 0; r < ROWS; r += 1) {
    for (let column = 0; column < COLUMNS; column += 1) {
      if (!hasBlock(r, column) || inPark(r, column) || (column === LOMBARD.column && r === LOMBARD.row)) continue;
      const block = { x: blockX(column), y: blockY(r), w: BLOCK_W, h: BLOCK_H };
      if (isGreen(r, column)) {
        if (column === 7) {
          for (const [x, y] of [[20, 24], [76, 24], [132, 24], [20, 96], [76, 96], [132, 96]]) plant(block.x + x, block.y + y, palmTex);
          found.push({ name: "Union Square", x: block.x + 76, y: block.y + 60 });
        } else scatter(block, column === 4 ? 14 : 40, 24, () => true);
        continue;
      }
      const style = styleOf(r, column);
      const left = block.x + SIDEWALK;
      const right = block.x + BLOCK_W - SIDEWALK;
      const front = block.y + BLOCK_H - SIDEWALK;
      row(left, right, front - LOT, style);
      let x = left;
      for (const { name, art, x: offset } of sfLandmarks.filter((entry) => entry.column === column && entry.row === r)) {
        const at = block.x + offset;
        row(x, at, front, style);
        tower(art, at, front);
        found.push({ name, x: at + art.w / 2, y: front });
        x = Math.max(x, at + art.w);
      }
      row(x, right, front, style);
    }
  }

  // Lombard Street: flower beds between the turns.
  const bed = toTex(render(flowers));
  const crooked = { x: blockX(LOMBARD.column), y: blockY(LOMBARD.row) };
  for (let x = 6; x < BLOCK_W - 4; x += 7) {
    for (let y = 14; y < BLOCK_H - 8; y += 9) {
      if (toLine(CROOKED, crooked.x + x, crooked.y + y) > 13) cutouts.push({ x: crooked.x + x, y: crooked.y + y, z: rise(crooked.x + x, crooked.y + y), tex: bed });
    }
  }
  found.push({ name: "Lombard Street", x: crooked.x + 76, y: crooked.y + 60 });

  // Golden Gate Park.
  tower(greenhouse, park.x + 600, park.y + 190);
  found.push({ name: "Conservatory of Flowers", x: park.x + 666, y: park.y + 196 }, { name: "Golden Gate Park", x: park.x + 330, y: park.y + 66 });
  solids.push({ x: LAKE.x - 31, y: LAKE.y - 31, w: 62, h: 62 });
  scatter(park, 520, 22, (x, y) =>
    parkPaths.every((path) => !within({ x: path.x - 10, y: path.y - 10, w: path.w + 20, h: path.h + 20 }, x, y)) &&
    Math.hypot(x - LAKE.x, y - LAKE.y) > LAKE.r + 10 && !within({ x: park.x + 590, y: park.y + 126, w: 152, h: 84 }, x, y));

  // Marin: hills behind, redwoods around the turnaround.
  const hillTex = toTex(render(hill));
  for (const [x, y] of [[600, 100], [1130, 100], [1260, 120]]) cutouts.push({ x, y: y - STRETCH.length, z: 0, tex: hillTex });
  scatter({ ...MARIN, y: MARIN.y - STRETCH.length }, 60, 26, (x, y) => Math.abs(x - middle(GOLDEN.x)) > 62 && y > MOUTH - STRETCH.length + 14);
  buildTunnel(walls, (along, across) => [middle(GOLDEN.x) - across, SEAM + along], "to");
  for (const side of [-1, 1]) solids.push({ x: middle(GOLDEN.x) + (side > 0 ? tunnelHalf(TUNNEL.to) : -tunnelHalf(TUNNEL.to) - 240), y: MOUTH - STRETCH.length - 14, w: 240, h: 14 });

  // Golden Gate Bridge.
  const red = whole(toTex(render(paint("#d1492e"))));
  const gate = whole(toTex(render(goldenGate)));
  const steel = whole(toTex(render(paint("#a9b2bd"))));
  const frame = whole(toTex(render(bayGate)));
  const lights = toTex(render(streetlight));
  const decks: Deck[] = [];
  /** Lays a bridge between two spots: road, side beams and railings. Short pieces where it climbs, long ones where it is level. */
  const lay = (along: "x" | "y", line: number, from: number, to: number, height: (at: number) => number, skin: typeof red, tex: Deck["tex"]) => {
    const wide = ROAD + EDGE * 2;
    let at = from;
    while (at < to) {
      let next = Math.min(to, at + 28);
      while (next < to && height(next) === height(at) && height(next + 28) === height(at)) next = Math.min(to, next + 28);
      const [z0, z1] = [height(at), height(next)];
      const spot = (where: number, side: number, z: number): [number, number, number] => (along === "x" ? [where, line - EDGE + side, z] : [line - EDGE + side, where, z]);
      const [ox, oy, oz] = spot(at, 0, z0);
      decks.push({ o: [ox, oy, oz], u: along === "x" ? [0, wide, 0] : [wide, 0, 0], v: along === "x" ? [next - at, 0, z1 - z0] : [0, next - at, z1 - z0], start: (((at - from) % 280) + 280) % 280, tex });
      for (const side of [1, wide - 1]) {
        const [[ax, ay], [bx, by]] = [spot(at, side, 0), spot(next, side, 0)];
        walls.push(
          { x1: ax, y1: ay, x2: bx, y2: by, z0: z0 - 8, z1: z0 + 5, climb: z1 - z0, light: 0.88, ...skin },
          { x1: bx, y1: by, x2: ax, y2: ay, z0: z1 - 8, z1: z1 + 5, climb: z0 - z1, light: 0.88, ...skin },
        );
      }
      at = next;
    }
  };
  lay("y", GOLDEN.x, NORTH, GOLDEN.south, goldenDeck, red, deckArt("#d1492e"));
  lay("x", BAY.y, BAY.shore, BAY.end, bayDeck, steel, deckArt("#a9b2bd"));
  /** Long cables in short pieces, so only the near ones are drawn, hung from the height of the deck. */
  const string = (points: [number, number, number][], height: (x: number, y: number) => number, color: number) =>
    Array.from({ length: Math.ceil(points.length / 700) }, (_, i) => ({ points: points.slice(i * 700, (i + 1) * 700).map(([x, y, z]): [number, number, number] => [x, y, z + height(x, y)]), color }));

  // Two towers, each on its own legs in the water.
  const towers = [NORTH + 640, 190];
  for (const y of towers) {
    const deck = goldenDeck(y);
    box(GOLDEN.x - 15, y, 78, 12, deck, deck + goldenGate.h, gate, { ...red, u1: 1 });
    for (const x of [GOLDEN.x - 15, GOLDEN.x + ROAD + 3]) box(x, y, 12, 12, -WATER_DROP, deck, red, red);
    for (const z of [12, 40]) box(GOLDEN.x - 3, y - 3, 54, 6, z, z + 5, red, red);
    box(GOLDEN.x - 22, y + 8, 92, 28, -WATER_DROP, -2, whole(toTex(render(paint("#b5ada0")))), whole(toTex(render(paint("#b5ada0")))));
    walls.push(
      { x1: GOLDEN.x - 1, y1: y, x2: GOLDEN.x - 1, y2: y - 12, z0: deck, z1: deck + 46, light: 0.7, ...red },
      { x1: GOLDEN.x + ROAD + 1, y1: y - 12, x2: GOLDEN.x + ROAD + 1, y2: y, z0: deck, z1: deck + 46, light: 0.7, ...red },
    );
  }
  found.push({ name: "Golden Gate Bridge", x: middle(GOLDEN.x), y: 420 });
  for (let y = NORTH + 90, i = 0; y < GOLDEN.south; y += 170, i += 1) cutouts.push({ x: i % 2 ? GOLDEN.x - 4 : GOLDEN.x + ROAD + 4, y, z: goldenDeck(y), tex: lights });
  const boat = toTex(render(sailboat));
  for (let y = NORTH + 300, i = 0; y < 300; y += 240, i += 1) cutouts.push({ x: middle(GOLDEN.x) + (i % 2 ? 1 : -1) * (130 + random() * 260), y: y + random() * 160, z: -WATER_DROP, tex: boat });

  // Bay Bridge.
  for (const x of BAY.towers) {
    const deck = bayDeck(x);
    box(x, BAY.y + ROAD + 15, 12, 78, deck, deck + bayGate.h, steel, frame);
    for (const y of [BAY.y - 3, BAY.y + ROAD + 15]) box(x, y, 12, 12, -WATER_DROP, deck, steel, steel);
    box(x + 3, BAY.y + ROAD + 3, 6, 54, 14, 19, steel, steel);
  }
  const concrete = whole(toTex(render(paint("#b5ada0"))));
  box(BAY.middle - 18, BAY.y + ROAD + 12, 36, 72, -WATER_DROP, BAY.high - 8, concrete, concrete);
  for (let x = BAY.shore + 90, i = 0; x < 3500; x += 150, i += 1) cutouts.push({ x, y: i % 2 ? BAY.y - 4 : BAY.y + ROAD + 4, z: bayDeck(x), tex: lights });
  for (const [x, y] of [[2560, 1480], [2720, 1880], [2900, 1420], [3080, 1980], [2480, 1990]]) cutouts.push({ x, y, z: -WATER_DROP, tex: boat });
  found.push({ name: "Bay Bridge", x: 2750, y: middle(BAY.y) });
  gantry(2440, middle(BAY.y), 28, ["WELCOME TO", "SAN FRANCISCO"], "east");
  gantry(2380, middle(BAY.y), 28, ["HIGHWAY EAST", "NEW YORK"]);

  // Alcatraz. The inside is still closed.
  tower(cellhouse, ROCK.x - 59, ROCK.y + 26);
  for (const [art, x, y] of [[beacon, 64, 22], [waterTower, -74, -4], [islandSign, 54, 58]] as const) {
    const [at, front] = [ROCK.x + x, ROCK.y + y];
    cutouts.push({ x: at, y: front, z: rise(at, front), tex: toTex(render(art)) });
    solids.push({ x: at - 5, y: front - 4, w: 10, h: 8 });
  }
  for (const [x, y] of [[-88, 20], [-80, 34], [-40, 46], [84, -8], [74, -26], [-20, -48], [30, -46]]) plant(ROCK.x + x, ROCK.y + y);
  found.push({ name: "Alcatraz Island", x: ROCK.x, y: ROCK.y + 34 }, { name: "Alcatraz view", x: 1960, y: STREETS[0] - 10 });

  // Railings all the way around, open at the bridges.
  const gaps = [{ x: GOLDEN.x - 8, y: NORTH - 300, w: ROAD + 16, h: GOLDEN.south + 300 - NORTH + 100 }, { x: BAY.shore - 20, y: BAY.y - 8, w: 40, h: ROAD + 16 }];
  const [first, last] = [OUTLINE[0], OUTLINE[OUTLINE.length - 1]];
  rail([...[...OUTLINE].reverse().map(({ y, left }): [number, number] => [left + 2, y]), [first.left + 2, first.y + 2], [first.right - 2, first.y + 2], ...OUTLINE.map(({ y, right }): [number, number] => [right - 2, y]), [last.right - 2, last.y]], gaps);
  rail([[MARIN.x + 1, NORTH - 80], [MARIN.x + 1, NORTH - 1], [MARIN.x + MARIN.w - 1, NORTH - 1], [MARIN.x + MARIN.w - 1, NORTH - 80]], gaps);

  // Palms along the Embarcadero, streetlights on the corners.
  for (let y = STREETS[1] + 70; y < STREETS[ROWS]; y += 42) if (Math.abs(y - middle(BAY.y)) > 50) plant(AVENUES[COLUMNS] + ROAD + 12, y, palmTex);
  const lamp = toTex(render(streetlight));
  AVENUES.forEach((x, a) => STREETS.forEach((y, k) => {
    if (k < ROWS && hasAvenue(a, k) && toDiagonal(x - 4, y + ROAD + 4) > 27) cutouts.push({ x: x - 4, y: y + ROAD + 4, z: rise(x - 4, y + ROAD + 4), tex: lamp });
  }));

  // Trees along the sidewalks where people live.
  const leafy = toTex(render(streetTree));
  for (let r = 0; r < ROWS; r += 1) {
    for (let column = 0; column < COLUMNS; column += 1) {
      if (!hasBlock(r, column) || inPark(r, column) || isGreen(r, column) || styleOf(r, column) === "high" || (column === LOMBARD.column && r === LOMBARD.row)) continue;
      const [x, y] = [blockX(column), blockY(r)];
      for (const [dx, dy] of [[34, 3], [76, 3], [118, 3], [34, BLOCK_H - 3], [76, BLOCK_H - 3], [118, BLOCK_H - 3], [3, 40], [3, 82], [BLOCK_W - 3, 40], [BLOCK_W - 3, 82]]) {
        if (random() < 0.62 && toDiagonal(x + dx, y + dy) > 30) plant(x + dx, y + dy, leafy);
      }
    }
  }

  // Muni's overhead wires, following the hills.
  const wires: World["cables"] = [];
  const wire = (along: "x" | "y", line: number, from: number, to: number) => {
    for (let at = from; at < to; at += 300) {
      const points: [number, number, number][] = [];
      for (let step = at; step < Math.min(to, at + 300); step += 0.7) {
        for (const off of [13, 35]) {
          const [x, y] = along === "x" ? [step, line + off] : [line + off, step];
          points.push([x, y, rise(x, y) + 39]);
        }
      }
      wires.push({ points, color: 0xff3a2f33 });
    }
  };
  wire("x", STREETS[3], AVENUES[1], AVENUES[8]);
  wire("x", STREETS[7], AVENUES[4], AVENUES[8]);
  wire("x", STREETS[10], AVENUES[1], AVENUES[8]);
  wire("y", AVENUES[4], STREETS[1], STREETS[11]);

  const grid = { avenues: AVENUES, streets: STREETS };
  const traffic = gridTraffic(grid, 1849, ["black", "white", "gray", "blue", "white", "cab", "bus"]);
  for (const [avenue, from, to, count] of [[9, 1, 12, 10], [5, 1, 12, 11], [8, 2, 9, 6], [7, 1, 9, 5], [4, 1, 11, 5], [3, 1, 12, 5], [1, 1, 7, 3]]) traffic.down(avenue, from, to, count);
  for (const [street, from, to, count] of [[1, 3, 8, 3], [2, 0, 9, 6], [4, 0, 9, 7], [6, 0, 9, 5], [9, 0, 9, 6], [11, 0, 9, 4]]) traffic.across(street, from, to, count);
  traffic.down(6, 0, 5, 3, "cable");
  traffic.across(3, 3, 9, 4, "cable");
  // Bridge traffic, in no hurry.
  const before = traffic.cars.length;
  traffic.down(2, 0, 1, 10);
  traffic.cars.slice(before).forEach((car, i) => {
    [car.from, car.to] = [NORTH - 60, GOLDEN.south - 20];
    car.at = car.from + ((i + 0.4) * (car.to - car.from)) / 10;
    car.cruise = 78 + ((i * 17) % 30);
  });
  const already = traffic.cars.length;
  traffic.across(4, 8, 9, 6);
  traffic.cars.slice(already).forEach((car, i) => {
    [car.from, car.to] = [BAY.shore + 20, 3900];
    car.at = car.from + ((i + 0.4) * (car.to - car.from)) / 6;
    car.cruise = 70 + ((i * 17) % 30);
  });

  const paved = [...roads, ...parkPaths];
  return {
    start: { x: WORLD_W - 200, y: BAY.y + 13, angle: -Math.PI / 2 },
    ground,
    rise,
    land,
    decks,
    swim: { name: "Alcatraz", shore: { x: 1480, y: GOLDEN.south - 10, w: 640, h: STREETS[0] - GOLDEN.south + 10 }, x: ROCK.x, y: ROCK.y, landing: ROCK.dock, door: { x: ROCK.x, y: ROCK.y + 42 }, on: (x, y) => outOnRock(x, y) < 1 },
    shade,
    mini: drawMini(),
    // The long bridge is squeezed onto the short one on the map.
    onMap: (x, y) => [x / MINI, (y > GOLDEN.south || (y > STRETCH.from && Math.abs(x - middle(GOLDEN.x)) > 60) ? y : y > NORTH ? GOLDEN.north + ((y - NORTH) / (GOLDEN.south - NORTH)) * (GOLDEN.south - GOLDEN.north) : Math.max(60, y + STRETCH.length)) / MINI],
    mapTurn: 0,
    walls,
    cutouts,
    screens: null,
    solids,
    buildings,
    cables: [
      ...wires,
      ...string(hangCables("y", [GOLDEN.x - 9, GOLDEN.x + ROAD + 9], NORTH, [towers[0] - 6, towers[1] - 6], GOLDEN.south, 152), (_, y) => goldenDeck(y), 0xff2e49d1),
      ...[0, 2].flatMap((i) =>
        string(hangCables("x", [BAY.y - 9, BAY.y + ROAD + 9], i ? BAY.middle : BAY.shore, [BAY.towers[i] + 6, BAY.towers[i + 1] + 6], i ? BAY.end : BAY.middle, 134), (x) => bayDeck(x), 0xffc9beb4),
      ),
    ],
    isRoad: (x, y) => paved.some((road) => within(road, x, rowOf(STRETCH, y))) || toDiagonal(x, y) < 25 || onLombard(x, y),
    street: (x, y, angle) => {
      if (y < MOUTH - STRETCH.length) return "Tunnel";
      if (outOnRock(x, y) < 1.05) return "Alcatraz Island";
      if (y < GOLDEN.south - 8 && Math.abs(x - middle(GOLDEN.x)) > 60 && y > NORTH) return "San Francisco Bay";
      if (y < GOLDEN.south) return y < NORTH ? "Marin Headlands" : "Golden Gate Bridge";
      if (x > BAY.shore) return "Bay Bridge";
      if (toLine(CROOKED, x, y) < 16) return "Lombard St";
      const lane = parkPaths.find((path) => within(path, x, y));
      if (lane) return lane.name;
      if (within(park, x, y)) return "Golden Gate Park";
      // On a diagonal, unless the car is pointed straight down a street that crosses it.
      const lean = Math.sin(angle) * Math.cos(angle);
      if (toLine(MARKET, x, y) < 25 && lean > 0.2) return "Market St";
      if (toLine(COLUMBUS, x, y) < 25 && lean < -0.2) return "Columbus Ave";
      const name = gridStreet(grid, AVENUE_NAMES, STREET_NAMES, x, y, angle);
      if (name === "16th St" && x < AVENUES[4]) return "Lincoln Way";
      return name === "Divisadero St" && y > STREETS[9] ? "Castro St" : name;
    },
    contain,
    landmarks: found,
    exits: [{ zone: { x: WORLD_W - 60, y: BAY.y - 30, w: 60, h: ROAD + 60 }, to: "road", arrive: { x: 7800, y: 266, angle: -Math.PI / 2 } }],
    traffic: traffic.cars,
    place: traffic.place,
    grid,
    walkers: makeWalkers(140, 9, false, (_, pick) => {
      const at = 1 + Math.floor(pick() * 9);
      const from = AVENUES[(at === 7 || at === 8 ? 4 : 3) + Math.floor(pick() * 5)] + ROAD + 4;
      return { from, y: pick() > 0.5 ? STREETS[at] + ROAD + 4 : STREETS[at] - 4 };
    }),
    theme: () => GOLDEN_HOUR,
    skyline: { tex: toTex(farSanFrancisco()), x: middle(GOLDEN.x) + 60, y: 2500, from: 6400, near: 2000 },
    seam: { x: middle(GOLDEN.x), y: SEAM, angle: Math.PI, to: "road" },
    // Only the city itself gets a clear signal, not the bridges into it.
    crackle: (x, y) => (y < GOLDEN.south && Math.abs(x - middle(GOLDEN.x)) < 120) || y < NORTH || x > BAY.shore,
    snow: () => 0,
  };
}
