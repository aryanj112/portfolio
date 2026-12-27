import {
  BLOCK_H, BLOCK_W, createBuilder, gridStreet, gridTraffic, hangCables, type Landmark, LOT, makeWalkers, ROAD, shoreAt, SIDEWALK, type Style,
  toLine, whole, within, type World,
} from "./drive-world";
import { type Ctx, disc, rect, type Rect, seeded, shape } from "./nook-pixels";
import { cityBuilding, makeCanvas, render, streetlight } from "./nyc-art";
import { buildGround, type Theme, rowOf, type Stretch, toTex, WATER_DROP } from "./nyc-render";
import { buildTunnel, TUNNEL, tunnelHalf } from "./golden-tunnel";
import { alcatraz, bayGate, cypress, flowers, farSanFrancisco, goldenGate, greenhouse, hill, paint, palm, redwood, rowHouse, sailboat, sfLandmarks } from "./sf-art";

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
/** Blocks that are grass and trees: the Presidio, Alamo Square and Union Square. */
const GREEN = [[1, 0], [2, 0], [1, 1], [2, 1], [4, 7], [7, 4]];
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
const GOLDEN = { x: AVENUES[2], north: 232, south: 890, towers: [420, 720] as [number, number] };
const MARIN: Rect = { x: 560, y: 0, w: 720, h: GOLDEN.north };
/** The bridge goes on for miles: the drawing's plain stretch of deck and water repeats, and Marin sits at the far end. */
const STRETCH: Stretch = { from: 400, length: 18200, loop: 280 };
const NORTH = GOLDEN.north - STRETCH.length;
/** Where the tunnel comes out in the Marin hills, on the drawing. */
const MOUTH = 150;
const SEAM = MOUTH - STRETCH.length - TUNNEL.to;
/** The local station comes in clear once the car is this far along the bridge. */
const CLEAR = NORTH + 2300;
const BAY = { y: STREETS[4], shore: 2322, towers: [2600, 2900] as [number, number] };
const ROCK = { x: 1790, y: 560 };

function contain(x: number, worldY: number): [number, number] {
  const y = rowOf(STRETCH, worldY);
  const clamp = (value: number, low: number, high: number) => Math.max(low, Math.min(high, value)) - value;
  const onBridge = Math.abs(x - middle(GOLDEN.x)) < 40;
  if (y < MOUTH) {
    const half = tunnelHalf(y - MOUTH + TUNNEL.to) - 6;
    return [clamp(x, middle(GOLDEN.x) - half, middle(GOLDEN.x) + half), 0];
  }
  if (y < GOLDEN.north && !(onBridge && y > GOLDEN.north - 30)) return [clamp(x, MARIN.x + 14, MARIN.x + MARIN.w - 14), clamp(y, 40, GOLDEN.north - 8)];
  if (y < GOLDEN.south + 6) {
    if (onBridge) return [clamp(x, GOLDEN.x + 6, GOLDEN.x + ROAD - 6), 0];
    return [0, (y < 560 ? GOLDEN.north - 10 : GOLDEN.south + 6) - y];
  }
  if (x > BAY.shore - 14 && y > BAY.y - 14 && y < BAY.y + ROAD + 14) return [clamp(x, 0, WORLD_W - 8), clamp(y, BAY.y + 6, BAY.y + ROAD - 6)];
  const { left, right } = shoreAt(OUTLINE, y);
  return [clamp(x, left + 8, right - 8), clamp(y, 0, WORLD_H - 40)];
}

const park: Rect = { x: blockX(0), y: blockY(7), w: BLOCK_W * 4 + ROAD * 3, h: BLOCK_H * 2 + ROAD };
const LAKE = { x: park.x + 390, y: park.y + 144, r: 42 };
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
  r("#8a5a4a", GOLDEN.x - 8, GOLDEN.north - 4, ROAD + 16, GOLDEN.south - GOLDEN.north + 8);
  r("#8d949e", BAY.shore - 6, BAY.y - 8, WORLD_W - BAY.shore + 6, ROAD + 16);

  for (const { x, y, w, h } of roads) {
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
  r("#8f8878", { x: ROCK.x - 60, y: ROCK.y, w: 120, h: 40 });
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
      if (toLine(CROOKED, crooked.x + x, crooked.y + y) > 13) cutouts.push({ x: crooked.x + x, y: crooked.y + y, z: 0, tex: bed });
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
  const towers: number[] = [];
  for (let y = GOLDEN.towers[1]; y > NORTH + 260; y -= 760) towers.unshift(y);
  for (const y of towers) {
    box(GOLDEN.x - 15, y, 78, 12, 0, goldenGate.h, gate, { ...red, u1: 1 });
    box(GOLDEN.x - 15, y, 78, 12, -WATER_DROP, 0, red, red);
    walls.push(
      { x1: GOLDEN.x - 1, y1: y, x2: GOLDEN.x - 1, y2: y - 12, z0: 0, z1: 46, light: 0.7, ...red },
      { x1: GOLDEN.x + ROAD + 1, y1: y - 12, x2: GOLDEN.x + ROAD + 1, y2: y, z0: 0, z1: 46, light: 0.7, ...red },
    );
  }
  const span = GOLDEN.south - NORTH;
  for (const x of [GOLDEN.x - 7, GOLDEN.x + ROAD + 4]) box(x, GOLDEN.south, 3, span, 0, 5, red, red);
  found.push({ name: "Golden Gate Bridge", x: middle(GOLDEN.x), y: 570 });

  // Bay Bridge.
  const lights = toTex(render(streetlight));
  for (let y = NORTH + 90, i = 0; y < GOLDEN.south; y += 170, i += 1) cutouts.push({ x: i % 2 ? GOLDEN.x - 4 : GOLDEN.x + ROAD + 4, y, z: 0, tex: lights });
  const boat = toTex(render(sailboat));
  for (let y = NORTH + 500, i = 0; y < 0; y += 620, i += 1) cutouts.push({ x: middle(GOLDEN.x) + (i % 2 ? 1 : -1) * (150 + random() * 260), y: y + random() * 300, z: -WATER_DROP, tex: boat });
  const steel = whole(toTex(render(paint("#a9b2bd"))));
  const frame = whole(toTex(render(bayGate)));
  for (const x of BAY.towers) {
    box(x, BAY.y + ROAD + 15, 12, 78, 0, bayGate.h, steel, frame);
    box(x, BAY.y + ROAD + 15, 12, 78, -WATER_DROP, 0, steel, steel);
  }
  for (const y of [BAY.y - 4, BAY.y + ROAD + 7]) box(BAY.shore - 4, y, WORLD_W - BAY.shore + 4, 3, 0, 5, steel, steel);
  found.push({ name: "Bay Bridge", x: 2750, y: middle(BAY.y) });
  gantry(2440, middle(BAY.y), 36, ["WELCOME TO", "SAN FRANCISCO"], "east");
  gantry(2380, middle(BAY.y), 36, ["HIGHWAY EAST", "NEW YORK"]);

  cutouts.push({ x: ROCK.x, y: ROCK.y, z: -WATER_DROP, tex: toTex(render(alcatraz)) });
  found.push({ name: "Alcatraz view", x: 1960, y: STREETS[0] - 10 });

  // Railings all the way around, open at the bridges.
  const gaps = [{ x: GOLDEN.x - 8, y: NORTH - 300, w: ROAD + 16, h: 1300 - NORTH }, { x: BAY.shore - 20, y: BAY.y - 8, w: 40, h: ROAD + 16 }];
  const [first, last] = [OUTLINE[0], OUTLINE[OUTLINE.length - 1]];
  rail([...[...OUTLINE].reverse().map(({ y, left }): [number, number] => [left + 2, y]), [first.left + 2, first.y + 2], [first.right - 2, first.y + 2], ...OUTLINE.map(({ y, right }): [number, number] => [right - 2, y]), [last.right - 2, last.y]], gaps);
  rail([[MARIN.x + 1, NORTH - 80], [MARIN.x + 1, NORTH - 1], [MARIN.x + MARIN.w - 1, NORTH - 1], [MARIN.x + MARIN.w - 1, NORTH - 80]], gaps);

  // Palms along the Embarcadero, streetlights on the corners.
  for (let y = STREETS[1] + 70; y < STREETS[ROWS]; y += 42) if (Math.abs(y - middle(BAY.y)) > 50) plant(AVENUES[COLUMNS] + ROAD + 12, y, palmTex);
  const lamp = toTex(render(streetlight));
  AVENUES.forEach((x, a) => STREETS.forEach((y, k) => {
    if (k < ROWS && hasAvenue(a, k) && toDiagonal(x - 4, y + ROAD + 4) > 27) cutouts.push({ x: x - 4, y: y + ROAD + 4, z: 0, tex: lamp });
  }));

  const grid = { avenues: AVENUES, streets: STREETS };
  const traffic = gridTraffic(grid, 1849, ["black", "white", "gray", "blue", "white", "cab", "bus"]);
  for (const [avenue, from, to, count] of [[9, 1, 12, 10], [5, 1, 12, 11], [8, 2, 9, 6], [7, 1, 9, 5], [4, 1, 11, 5], [3, 1, 12, 5], [1, 1, 7, 3]]) traffic.down(avenue, from, to, count);
  for (const [street, from, to, count] of [[1, 3, 8, 3], [2, 0, 9, 6], [4, 0, 9, 7], [6, 0, 9, 5], [9, 0, 9, 6], [11, 0, 9, 4]]) traffic.across(street, from, to, count);
  traffic.down(6, 0, 5, 3, "cable");
  traffic.across(3, 3, 9, 4, "cable");
  // Bridge traffic, in no hurry.
  const before = traffic.cars.length;
  traffic.down(2, 0, 1, 44);
  traffic.cars.slice(before).forEach((car, i) => {
    [car.from, car.to] = [NORTH - 60, GOLDEN.south - 20];
    car.at = car.from + ((i + 0.4) * (car.to - car.from)) / 44;
    car.cruise = 78 + ((i * 17) % 30);
  });

  const paved = [...roads, ...parkPaths];
  return {
    start: { x: WORLD_W - 200, y: BAY.y + 13, angle: -Math.PI / 2 },
    ground,
    mini: drawMini(),
    // The long bridge is squeezed onto the short one on the map.
    onMap: (x, y) => [x / MINI, (y > GOLDEN.south ? y : y > NORTH ? GOLDEN.north + ((y - NORTH) / (GOLDEN.south - NORTH)) * (GOLDEN.south - GOLDEN.north) : Math.max(60, y + STRETCH.length)) / MINI],
    mapTurn: 0,
    walls,
    cutouts,
    screens: null,
    solids,
    buildings,
    cables: [
      ...towers.slice(1).map((y, i) => ({
        points: hangCables("y", [GOLDEN.x - 9, GOLDEN.x + ROAD + 9], i ? towers[i] - 6 : NORTH, [towers[i] - 6, y - 6], i === towers.length - 2 ? GOLDEN.south : y - 6, 152),
        color: 0xff2e49d1,
      })),
      { points: hangCables("x", [BAY.y - 9, BAY.y + ROAD + 9], BAY.shore, [BAY.towers[0] + 6, BAY.towers[1] + 6], WORLD_W, 134), color: 0xffc9beb4 },
    ],
    isRoad: (x, y) => paved.some((road) => within(road, x, rowOf(STRETCH, y))) || toDiagonal(x, y) < 25 || onLombard(x, y),
    street: (x, y, angle) => {
      if (y < MOUTH - STRETCH.length) return "Tunnel";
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
    crackle: (_, y) => y < CLEAR,
    snow: () => 0,
  };
}
