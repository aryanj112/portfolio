import {
  BLOCK_H, BLOCK_W, createBuilder, gridStreet, gridTraffic, hangCables, type Landmark, LOT, makeWalkers, shoreAt, SIDEWALK, type Style,
  toLine, whole, within, type World,
} from "./drive-world";
import { type Ctx, disc, rect, type Rect, seeded, shape } from "./nook-pixels";
import { type Art, cityBuilding, makeCanvas, render, streetlight } from "./nyc-art";
import { buildGround, type Deck, type Theme, rowOf, type Stretch, toTex, WATER_DROP } from "./nyc-render";
import { buildTunnel, TUNNEL, tunnelHalf } from "./golden-tunnel";
import { makeHills } from "./sf-hills";
import { bayGate, beacon, cellhouse, cypress, flowers, farSanFrancisco, ferryBuilding, footing, goldenGate, greenhouse, hill, houseBay, islandSign, paint, palm, redwood, rowHouse, sailboat, sfLandmarks, streetTree, waterTower } from "./sf-art";

/**
 * San Francisco, shrunk: the Golden Gate at the top, the Bay Bridge coming in from the right, Golden Gate Park on the
 * left, and Market Street cutting across to the Ferry Building.
 */
const WORLD_W = 4080;
const WORLD_H = 3800;
/** Wider streets than New York. */
const ROAD = 60;
const WET_SAND = "#cbb07c";
const ROWS = 15;
const COLUMNS = 12;
const AVENUES = Array.from({ length: COLUMNS + 1 }, (_, i) => 440 + i * (ROAD + BLOCK_W));
const STREETS = Array.from({ length: ROWS + 1 }, (_, i) => 960 + i * (ROAD + BLOCK_H));
const blockX = (column: number) => AVENUES[column] + ROAD;
const blockY = (row: number) => STREETS[row] + ROAD;
const middle = (at: number) => at + ROAD / 2;

const AVENUE_NAMES = ["Great Hwy", "19th Ave", "Presidio Blvd", "Lyon St", "Baker St", "Broderick St", "Divisadero St", "Fillmore St", "Van Ness Ave", "Hyde St", "Powell St", "Kearny St", "The Embarcadero"];
const STREET_NAMES = ["Jefferson St", "Bay St", "Broadway", "California St", "Geary St", "Turk St", "Grove St", "Fulton St", "Haight St", "16th St", "18th St", "24th St", "Cesar Chavez St", "Cortland Ave", "Silver Ave", "Geneva Ave"];

const inPark = (row: number, column: number) => (row === 7 || row === 8) && column <= 6;
/** Blocks that are grass and trees: the Presidio, Alta Plaza, Alamo Square, Union Square, Twin Peaks, Bernal Heights and McLaren Park. */
const GREEN = [[1, 0], [2, 0], [1, 1], [2, 1], [1, 2], [2, 2], [6, 3], [7, 7], [10, 4], [2, 9], [1, 10], [7, 12], [9, 13], [10, 13]];
const isGreen = (row: number, column: number) => GREEN.some(([c, r]) => c === column && r === row);
const LOMBARD = { column: 8, row: 1 };
const hasBlock = (row: number, column: number) => row >= 0 && row < ROWS && column >= 0 && column < COLUMNS && (row > 0 || (column > 0 && column < COLUMNS - 1));
const hasAvenue = (avenue: number, row: number) => (hasBlock(row, avenue - 1) || hasBlock(row, avenue)) && !(inPark(row, avenue) && avenue > 0);
const hasStreet = (street: number, column: number) => (hasBlock(street - 1, column) || hasBlock(street, column)) && !(street === 8 && column <= 6);

const MARKET: [number, number][] = [[middle(AVENUES[12]), middle(STREETS[4])], [middle(AVENUES[8]), middle(STREETS[8])], [middle(AVENUES[7]), middle(STREETS[10])]];
const COLUMBUS: [number, number][] = [[middle(AVENUES[11]), middle(STREETS[2])], [middle(AVENUES[10]), middle(STREETS[1])]];
const DIAGONALS = [MARKET, COLUMBUS];
const toDiagonal = (x: number, y: number) => Math.min(...DIAGONALS.map((line) => toLine(line, x, y)));
/** The crooked block of Lombard Street. */
const CROOKED: [number, number][] = [[-4, 60], [10, 60], ...Array.from({ length: 6 }, (_, i): [number, number] => [21 + i * 22, i % 2 ? 94 : 26]), [142, 60], [156, 60]].map(
  ([x, y]) => [blockX(LOMBARD.column) + x, blockY(LOMBARD.row) + y],
);
const onLombard = (x: number, y: number) => toLine(CROOKED, x, y) < 9;

/** The east side of the city, where the water starts. */
const EAST = AVENUES[COLUMNS] + ROAD + 150;
/** The walk along the water, and where the Ferry Building stands on it: right at the end of Market Street. */
const PIERS = AVENUES[COLUMNS] + ROAD;
const FERRY = { x: PIERS + 52, y: middle(STREETS[4]) - 68, deep: 52 };
const RINCON: Rect = { x: PIERS + 24, y: STREETS[4] + 140, w: 108, h: STREETS[6] - STREETS[4] - 180 };
const OUTLINE = [
  { y: 884, left: 606, right: EAST - 200 },
  { y: 1120, left: 406, right: EAST },
  { y: WORLD_H, left: 406, right: EAST },
];
const GOLDEN = { x: AVENUES[2], north: 232, south: 890, high: 64 };
const MARIN: Rect = { x: 590, y: 0, w: 720, h: GOLDEN.north };
/** The bridge is longer than the drawing: a plain stretch of water repeats, and Marin sits at the far end. Under 30 seconds in the slowest car. */
const STRETCH: Stretch = { from: 240, length: 2350, loop: 150 };
const NORTH = GOLDEN.north - STRETCH.length;
/** Where the tunnel comes out in the Marin hills, on the drawing. */
const MOUTH = 150;
const SEAM = MOUTH - STRETCH.length - TUNNEL.to;
/** Two hanging bridges in a row with a block of concrete between them, like the real one. It runs on past the edge of the map. */
const BAY = { y: STREETS[6], shore: EAST, end: EAST + 2118, high: 56, towers: [378, 738, 1418, 1778].map((x) => EAST + x), middle: EAST + 1078 };
/** Alcatraz: a wide, low oval, level on top with an easy slope down to the water. */
const ROCK = { x: EAST + 8, y: 470, rx: 290, ry: 180, high: 13, dock: { x: EAST + 30, y: 630 } };
const outOnRock = (x: number, y: number) => Math.hypot((x - ROCK.x) / ROCK.rx, (y - ROCK.y) / ROCK.ry);

/** Crissy Field: a beach along the water, right next to the Golden Gate Bridge. */
const BEACH = { from: 948, to: 2080, deep: 112 };
const onBeach = (x: number) => x > BEACH.from && x < BEACH.to;
/** Where the sand meets the water. */
const waterline = (x: number) =>
  GOLDEN.south - (BEACH.deep + Math.sin(x / 47) * 6) * Math.min(slope((x - BEACH.from) / 130), slope((BEACH.to - x) / 170));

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
  const onBridge = Math.abs(x - middle(GOLDEN.x)) < ROAD / 2 + 16;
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
    if (onBeach(x) && y > 600) return [0, Math.max(0, waterline(x) + 7 - y)];
    return [0, (y < 400 ? GOLDEN.north - 10 : GOLDEN.south + 6) - y];
  }
  if (x > BAY.shore - 14 && y > BAY.y - 14 && y < BAY.y + ROAD + 14) return [clamp(x, 0, WORLD_W - 8), clamp(y, BAY.y + 6, BAY.y + ROAD - 6)];
  const { left, right } = shoreAt(OUTLINE, y);
  return [clamp(x, left + 8, right - 8), clamp(y, 0, WORLD_H - 40)];
}

const park: Rect = { x: blockX(0), y: blockY(7), w: BLOCK_W * 7 + ROAD * 6, h: BLOCK_H * 2 + ROAD };
const LAKE = { x: park.x + 620, y: park.y + 146, r: 42 };
const hills = makeHills({ avenues: AVENUES, streets: STREETS, road: ROAD }, LAKE);
const land = (x: number, y: number) => {
  if (y >= STREETS[0]) return hills(x, y);
  const out = outOnRock(x, y);
  return out < 1 ? ROCK.high * slope((1 - out) / 0.32) + 0.01 : 0;
};
const rise = (x: number, y: number) => {
  if (y < GOLDEN.south) return y > NORTH && Math.abs(x - middle(GOLDEN.x)) < ROAD / 2 + EDGE ? goldenDeck(y) : land(x, y);
  return x > BAY.shore && Math.abs(y - middle(BAY.y)) < ROAD / 2 + EDGE ? bayDeck(x) : land(x, y);
};
/** The sun is going down in the west, so slopes that face it glow and the others are in shade. */
const shade = (x: number, y: number) => Math.max(0.6, Math.min(1.4, 1 + (land(x + 5, y) - land(x - 5, y)) * 0.075 - (land(x, y + 5) - land(x, y - 5)) * 0.03));
const parkPaths: (Rect & { name: string })[] = [
  { x: park.x, y: park.y + 50, w: park.w, h: 30, name: "JFK Drive" },
  { x: park.x, y: park.y + 222, w: park.w, h: 30, name: "MLK Drive" },
  { x: AVENUES[2] + 10, y: park.y, w: ROAD - 20, h: park.h, name: "Crossover Drive" },
  { x: AVENUES[4] + 10, y: park.y, w: ROAD - 20, h: park.h, name: "Transverse Drive" },
  { x: AVENUES[6] + 4, y: park.y, w: ROAD - 8, h: park.h, name: "Stanyan St" },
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
  for (let i = 0; i < 17000; i += 1) r(random() > 0.4 ? "#4f7fae" : "#f0b98c", Math.floor(random() * WORLD_W), Math.floor(random() * WORLD_H), 5 + Math.floor(random() * 9), 1);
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
  grass(RINCON.x, RINCON.y, RINCON.w, RINCON.h);
  r("#c9a765", RINCON.x + 48, RINCON.y, 12, RINCON.h);
  // Alcatraz: rock around the edge, weeds on top, and a path up from the landing.
  for (let y = ROCK.y - ROCK.ry; y < ROCK.y + ROCK.ry; y += 1) {
    const half = Math.round(ROCK.rx * Math.sqrt(1 - ((y + 0.5 - ROCK.y) / ROCK.ry) ** 2));
    r("#7a6f60", ROCK.x - half, y, half * 2, 1);
    const top = Math.round(ROCK.rx * 0.9 * Math.sqrt(Math.max(0, 1 - ((y + 0.5 - ROCK.y) / (ROCK.ry * 0.9)) ** 2)));
    if (top) r("#6f8a4c", ROCK.x - top, y, top * 2, 1);
    for (let i = 0; i < top / 9; i += 1) r(["#86a05a", "#5d7a40", "#7d9650"][i % 3], ROCK.x - top + Math.floor(random() * Math.max(1, top * 2 - 6)), y, 2 + Math.floor(random() * 4), 1);
    for (let i = 0; i < 8; i += 1) {
      const at = Math.floor(random() * Math.max(1, half - top - 5));
      r(random() > 0.5 ? "#93866f" : "#5f564a", i % 2 ? ROCK.x - half + at : ROCK.x + half - at - 5, y, 5, 1);
    }
  }
  // A dirt trail all the way around.
  for (let i = 0; i < 2200; i += 1) {
    const turn = (i / 2200) * Math.PI * 2;
    r(i % 5 ? "#c9a765" : "#b39f58", Math.round(ROCK.x + Math.cos(turn) * ROCK.rx * 0.64) - 5, Math.round(ROCK.y + Math.sin(turn) * ROCK.ry * 0.64) - 4, 10, 8);
  }
  r("#a39d94", ROCK.x - 66, ROCK.y + 28, 132, 12);
  r("#a39d94", ROCK.dock.x - 7, ROCK.y + 30, 14, ROCK.dock.y - ROCK.y - 14);

  // Crissy Field: wet sand at the water, dry sand, then the lawn and its path.
  for (let x = BEACH.from; x < BEACH.to; x += 1) {
    const edge = Math.round(waterline(x));
    r(WET_SAND, x, edge, 1, 9);
    r("#ecd7a6", x, edge + 9, 1, Math.max(0, GOLDEN.south + 6 - edge - 9));
  }
  for (let i = 0; i < 3400; i += 1) {
    const x = BEACH.from + 8 + Math.floor(random() * (BEACH.to - BEACH.from - 20));
    const y = GOLDEN.south - BEACH.deep + Math.floor(random() * (BEACH.deep + 4));
    if (y > waterline(x) + 11) r(random() > 0.5 ? "#e6cf9c" : WET_SAND, x, y, 4, 1);
  }
  for (const [x, y, color] of [[1040, 838, "#c8323c"], [1118, 822, "#2f6f9a"], [1236, 846, "#d9a43a"], [1300, 832, "#3c8a5a"], [1402, 826, "#d9a43a"], [1486, 844, "#c8323c"], [1590, 828, "#3c8a5a"], [1688, 840, "#2f6f9a"], [1774, 824, "#c8323c"], [1866, 842, "#d9a43a"]] as const) {
    r(color, x, y, 12, 22);
    r("#f4efe4", x, y + 4, 12, 3);
    r("#f4efe4", x, y + 14, 12, 3);
  }
  grass(BEACH.from + 16, GOLDEN.south + 6, BEACH.to - BEACH.from - 40, 48);
  r("#c9a765", BEACH.from + 16, GOLDEN.south + 26, BEACH.to - BEACH.from - 40, 9);
  for (const x of [1010, 1170, 1330, 1490, 1650, 1810, 1970]) r("#c9a765", x, GOLDEN.south + 4, 14, 56);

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
  for (const off of [13, 20, 40, 47]) {
    r("#8f939e", AVENUES[9] + off, STREETS[0], 1, STREETS[5] + ROAD - STREETS[0]);
    r("#8f939e", AVENUES[3], STREETS[3] + off, AVENUES[12] - AVENUES[3], 1);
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

const umbrella: Art = {
  w: 26,
  h: 30,
  draw: (r) => {
    r("#e8e4da", 12, 6, 2, 24);
    for (const [y, half] of [[0, 3], [2, 7], [4, 10], [6, 12], [8, 13]]) for (let x = -half; x < half; x += 1) r(Math.floor((x + 13) / 5) % 2 ? "#f4efe4" : "#d8423c", 13 + x, y, 1, 2);
  },
};
const anchor: Art = {
  w: 44,
  h: 56,
  draw: (r) => {
    r("#8f8a80", 6, 52, 32, 4);
    r("#c2492e", 20, 8, 4, 40);
    r("#c2492e", 17, 0, 10, 3);
    r("#c2492e", 17, 0, 3, 10);
    r("#c2492e", 24, 0, 3, 10);
    r("#c2492e", 17, 8, 10, 3);
    r("#e0694a", 20, 11, 1, 36);
    r("#c2492e", 9, 15, 26, 4);
    for (let i = 0; i < 12; i += 1) for (const x of [20 - i, 23 + i]) r("#c2492e", x, 47 - Math.floor((i * i) / 9), 2, 5);
    r("#c2492e", 3, 30, 5, 5);
    r("#c2492e", 36, 30, 5, 5);
  },
};
const picnic: Art = {
  w: 26,
  h: 13,
  draw: (r) => {
    r("#8a5a34", 3, 0, 20, 3);
    r("#a8713f", 3, 0, 20, 1);
    r("#6b4326", 0, 6, 26, 2);
    r("#6b4326", 6, 3, 2, 10);
    r("#6b4326", 18, 3, 2, 10);
  },
};

const MINI = 56;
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
  r("#ecd7a6", { x: BEACH.from + 60, y: GOLDEN.south - 90, w: BEACH.to - BEACH.from - 180, h: MINI * 2 });
  r("#7f9a50", MARIN);
  r("#5c8a48", park);
  for (const [column, row] of GREEN) r("#5c8a48", { x: blockX(column), y: blockY(row), w: BLOCK_W, h: BLOCK_H });
  r("#5c8a48", RINCON);
  r("#d1492e", { x: GOLDEN.x, y: GOLDEN.north, w: ROAD, h: GOLDEN.south - GOLDEN.north });
  r("#e8e4da", { x: BAY.shore, y: BAY.y, w: WORLD_W - BAY.shore, h: ROAD });
  r("#8f8878", { x: ROCK.x - ROCK.rx * 0.8, y: ROCK.y - ROCK.ry * 0.7, w: ROCK.rx * 1.6, h: ROCK.ry * 1.4 });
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

const styleOf = (row: number, column: number): Style => (column >= 10 && row >= 2 && row <= 5 ? "high" : column >= 8 && row >= 2 && row <= 7 ? "mid" : "low");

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
        if (column === 10 && r === 4) {
          for (const [x, y] of [[20, 24], [76, 24], [132, 24], [20, 96], [76, 96], [132, 96]]) plant(block.x + x, block.y + y, palmTex);
          found.push({ name: "Union Square", x: block.x + 76, y: block.y + 60 });
        } else {
          scatter(block, column === 7 || column === 6 ? 14 : 40, 24, () => true);
          if (column === 9) found.push({ name: "McLaren Park", x: block.x + 76, y: block.y + 60 });
          if (r === 12) found.push({ name: "Bernal Heights", x: block.x + 76, y: block.y + 60 });
        }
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
  tower(greenhouse, park.x + 950, park.y + 190);
  found.push({ name: "Conservatory of Flowers", x: park.x + 1016, y: park.y + 196 }, { name: "Golden Gate Park", x: park.x + 330, y: park.y + 66 });
  solids.push({ x: LAKE.x - 31, y: LAKE.y - 31, w: 62, h: 62 });
  scatter(park, 900, 22, (x, y) =>
    parkPaths.every((path) => !within({ x: path.x - 10, y: path.y - 10, w: path.w + 20, h: path.h + 20 }, x, y)) &&
    Math.hypot(x - LAKE.x, y - LAKE.y) > LAKE.r + 10 && !within({ x: park.x + 940, y: park.y + 126, w: 152, h: 84 }, x, y));

  // Marin: hills behind, redwoods around the turnaround.
  const hillTex = toTex(render(hill));
  for (const [x, y] of [[630, 100], [1160, 100], [1290, 120]]) cutouts.push({ x, y: y - STRETCH.length, z: 0, tex: hillTex });
  scatter({ ...MARIN, y: MARIN.y - STRETCH.length }, 60, 26, (x, y) => Math.abs(x - middle(GOLDEN.x)) > 70 && y > MOUTH - STRETCH.length + 14);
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
    box(GOLDEN.x - 15, y, ROAD + 30, 12, deck, deck + goldenGate.h, gate, { ...red, u1: 1 });
    for (const x of [GOLDEN.x - 15, GOLDEN.x + ROAD + 3]) box(x, y, 12, 12, -WATER_DROP, deck, red, red);
    for (const z of [12, 40]) box(GOLDEN.x - 3, y - 3, ROAD + 6, 6, z, z + 5, red, red);
    box(GOLDEN.x - 22, y + 8, ROAD + 44, 28, -WATER_DROP, -2, whole(toTex(render(paint("#b5ada0")))), whole(toTex(render(paint("#b5ada0")))));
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
    box(x, BAY.y + ROAD + 15, 12, ROAD + 30, deck, deck + bayGate.h, steel, frame);
    for (const y of [BAY.y - 3, BAY.y + ROAD + 15]) box(x, y, 12, 12, -WATER_DROP, deck, steel, steel);
    box(x + 3, BAY.y + ROAD + 3, 6, ROAD + 6, 14, 19, steel, steel);
  }
  const concrete = whole(toTex(render(paint("#b5ada0"))));
  box(BAY.middle - 18, BAY.y + ROAD + 12, 36, ROAD + 24, -WATER_DROP, BAY.high - 8, concrete, concrete);
  for (let x = BAY.shore + 90, i = 0; x < BAY.middle + 100; x += 150, i += 1) cutouts.push({ x, y: i % 2 ? BAY.y - 4 : BAY.y + ROAD + 4, z: bayDeck(x), tex: lights });
  for (const [x, y] of [[238, 1480], [398, 1830], [578, 1420], [758, 2330], [158, 2340], [300, 2700], [520, 3100]]) cutouts.push({ x: EAST + x, y, z: -WATER_DROP, tex: boat });
  found.push({ name: "Bay Bridge", x: EAST + 428, y: middle(BAY.y) });
  gantry(EAST + 118, middle(BAY.y), 28, ["WELCOME TO", "SAN FRANCISCO"], "east");
  gantry(EAST + 58, middle(BAY.y), 28, ["HIGHWAY EAST", "NEW YORK"]);

  // Alcatraz. The inside is still closed.
  tower(cellhouse, ROCK.x - 59, ROCK.y + 26);
  for (const [art, x, y] of [[beacon, 64, 22], [waterTower, -74, -4], [islandSign, 62, 104]] as const) {
    const [at, front] = [ROCK.x + x, ROCK.y + y];
    cutouts.push({ x: at, y: front, z: rise(at, front), tex: toTex(render(art)) });
    solids.push({ x: at - 5, y: front - 4, w: 10, h: 8 });
  }
  for (const [x, y] of [[-96, 20], [-88, 36], [-46, 56], [96, -8], [88, -30], [-20, -54], [40, -52], [-158, 6], [156, 14], [-70, 94], [96, 76], [-104, -72], [110, -70], [0, -100], [-128, -20], [132, -26], [-60, 78], [66, -88], [-54, -90]]) plant(ROCK.x + x * 1.5, ROCK.y + y * 1.45);
  found.push({ name: "Alcatraz Island", x: ROCK.x, y: ROCK.y + 34 }, { name: "Alcatraz view", x: EAST - 262, y: STREETS[0] - 10 });

  // Crissy Field.
  const shorePine = toTex(render(cypress));
  const [parasol, table] = [toTex(render(umbrella)), toTex(render(picnic))];
  for (const [x, y] of [[1034, 842], [1136, 828], [1230, 850], [1318, 838], [1420, 846], [1512, 830], [1610, 850], [1706, 836], [1800, 848], [1894, 832]]) {
    cutouts.push({ x, y, z: 0, tex: parasol });
    solids.push({ x: x - 2, y: y - 2, w: 4, h: 4 });
  }
  for (const [x, y] of [[1090, 936], [1250, 936], [1410, 936], [1570, 936], [1730, 936], [1890, 936]]) {
    cutouts.push({ x, y, z: 0, tex: table });
    solids.push({ x: x - 11, y: y - 4, w: 22, h: 8 });
  }
  for (const x of [984, 1132, 1212, 1296, 1384, 1452, 1536, 1616, 1696, 1776, 1856, 1936, 2016]) plant(x, 908, shorePine);
  found.push({ name: "Crissy Field", x: 1480, y: 860 });

  // Railings all the way around, open at the bridges.
  const gaps = [{ x: GOLDEN.x - 8, y: NORTH - 300, w: ROAD + 16, h: GOLDEN.south + 300 - NORTH + 100 }, { x: BAY.shore - 20, y: BAY.y - 8, w: 40, h: ROAD + 16 }, { x: BEACH.from + 30, y: GOLDEN.south - 20, w: BEACH.to - BEACH.from - 70, h: 40 }];
  const [first, last] = [OUTLINE[0], OUTLINE[OUTLINE.length - 1]];
  rail([...[...OUTLINE].reverse().map(({ y, left }): [number, number] => [left + 2, y]), [first.left + 2, first.y + 2], [first.right - 2, first.y + 2], ...OUTLINE.map(({ y, right }): [number, number] => [right - 2, y]), [last.right - 2, last.y]], gaps);
  rail([[MARIN.x + 1, NORTH - 80], [MARIN.x + 1, NORTH - 1], [MARIN.x + MARIN.w - 1, NORTH - 1], [MARIN.x + MARIN.w - 1, NORTH - 80]], gaps);

  // The Ferry Building, turned to face the city: the drawing goes on its long sides.
  {
    const tex = toTex(render(ferryBuilding));
    const { w, h } = ferryBuilding;
    const span = (y: number) => {
      const row = Array.from({ length: w }, (_, i) => i).filter((i) => tex.data[y * w + i] >>> 24 > 128);
      return [row[0], row[row.length - 1] + 1];
    };
    for (let y = 0; y < h; ) {
      const [from, to] = span(y);
      let end = y + 1;
      while (end < h && span(end)[0] === from && span(end)[1] === to) end += 1;
      const deep = Math.min(FERRY.deep, to - from);
      const rows = { tex, v0: y, v1: end };
      box(FERRY.x + (FERRY.deep - deep) / 2, FERRY.y + to, deep, to - from, h - end, h - y, { ...rows, u0: from, u1: from + Math.min(deep, to - from) }, { ...rows, u0: from, u1: to });
      y = end;
    }
    const lot = { x: FERRY.x, y: FERRY.y, w: FERRY.deep, h: w };
    solids.push(lot);
    buildings.push(lot);
    found.push({ name: "Ferry Building", x: FERRY.x - 6, y: FERRY.y + w / 2 });
  }
  // Rincon Park: palms, benches, and an old ship's anchor.
  const bench = toTex(render(picnic));
  for (let y = RINCON.y + 20; y < RINCON.y + RINCON.h; y += 44) {
    plant(RINCON.x + 16, y, palmTex);
    plant(RINCON.x + 92, y + 20, shorePine);
    cutouts.push({ x: RINCON.x + 76, y: y + 8, z: 0, tex: bench });
    solids.push({ x: RINCON.x + 65, y: y + 4, w: 22, h: 8 });
  }
  const heart = { x: RINCON.x + 34, y: RINCON.y + RINCON.h / 2 };
  cutouts.push({ ...heart, z: 0, tex: toTex(render(anchor)) });
  solids.push({ x: heart.x - 8, y: heart.y - 5, w: 16, h: 10 });
  found.push({ name: "Rincon Park", x: RINCON.x + 54, y: heart.y });

  // Palms along the Embarcadero, streetlights on the corners.
  for (let y = STREETS[1] + 70; y < STREETS[ROWS]; y += 42) if (Math.abs(y - middle(BAY.y)) > 50) {
    // Nothing in front of the Ferry Building's door.
    if (Math.abs(y - middle(STREETS[4])) > 34) plant(PIERS + 12, y, palmTex);
  }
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
        for (const off of [16, 44]) {
          const [x, y] = along === "x" ? [step, line + off] : [line + off, step];
          points.push([x, y, rise(x, y) + 39]);
        }
      }
      wires.push({ points, color: 0xff3a2f33 });
    }
  };
  wire("x", STREETS[3], AVENUES[1], AVENUES[11]);
  wire("x", STREETS[7], AVENUES[7], AVENUES[11]);
  wire("x", STREETS[10], AVENUES[1], AVENUES[11]);
  wire("y", AVENUES[7], STREETS[1], STREETS[14]);

  const grid = { avenues: AVENUES, streets: STREETS, road: ROAD };
  const traffic = gridTraffic(grid, 1849, ["black", "white", "gray", "blue", "white", "cab", "bus"]);
  for (const [avenue, from, to, count] of [[12, 1, 15, 13], [8, 1, 15, 14], [11, 2, 12, 9], [10, 1, 12, 7], [7, 1, 14, 7], [6, 1, 15, 7], [1, 1, 7, 3], [3, 1, 7, 4], [5, 1, 7, 4], [4, 9, 15, 4]]) traffic.down(avenue, from, to, count);
  for (const [street, from, to, count] of [[1, 3, 11, 5], [2, 0, 12, 8], [4, 0, 12, 9], [6, 0, 12, 7], [9, 0, 12, 8], [11, 0, 12, 6], [13, 0, 12, 7]]) traffic.across(street, from, to, count);
  traffic.down(9, 0, 5, 3, "cable");
  traffic.across(3, 3, 12, 6, "cable");
  // Bridge traffic, in no hurry.
  const before = traffic.cars.length;
  traffic.down(2, 0, 1, 10);
  traffic.cars.slice(before).forEach((car, i) => {
    [car.from, car.to] = [NORTH - 60, GOLDEN.south - 20];
    car.at = car.from + ((i + 0.4) * (car.to - car.from)) / 10;
    car.cruise = 78 + ((i * 17) % 30);
  });
  const already = traffic.cars.length;
  traffic.across(6, 11, 12, 6);
  traffic.cars.slice(already).forEach((car, i) => {
    [car.from, car.to] = [BAY.shore + 20, EAST + 1578];
    car.at = car.from + ((i + 0.4) * (car.to - car.from)) / 6;
    car.cruise = 70 + ((i * 17) % 30);
  });

  const paved = [...roads, ...parkPaths];
  return {
    start: { x: WORLD_W - 200, y: BAY.y + 13, angle: -Math.PI / 2 },
    // The Marin end of the bridge, in the lane that heads into the city.
    drop: { x: middle(GOLDEN.x) - 14, y: NORTH + 24, angle: Math.PI },
    door: { x: FERRY.x - 7, y: middle(STREETS[4]), angle: Math.PI / 2, to: "ferry", note: "The Ferry Building! Get out and go inside" },
    ground,
    rise,
    land,
    decks,
    swim: { name: "Alcatraz", shore: { x: BEACH.to + 40, y: GOLDEN.south - 10, w: EAST - 200 - BEACH.to - 40, h: STREETS[0] - GOLDEN.south + 10 }, x: ROCK.x, y: ROCK.y, landing: ROCK.dock, door: { x: ROCK.x, y: ROCK.y + 42 }, on: (x, y) => outOnRock(x, y) < 1 },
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
      if (onBeach(x) && y > waterline(x) - 4 && y < STREETS[0] - 6) return "Crissy Field";
      if (y < GOLDEN.south - 8 && Math.abs(x - middle(GOLDEN.x)) > 60 && y > NORTH) return "San Francisco Bay";
      if (y < GOLDEN.south) return y < NORTH ? "Marin Headlands" : "Golden Gate Bridge";
      if (x > BAY.shore) return "Bay Bridge";
      if (within(RINCON, x, y)) return "Rincon Park";
      if (toLine(CROOKED, x, y) < 16) return "Lombard St";
      const lane = parkPaths.find((path) => within(path, x, y));
      if (lane) return lane.name;
      if (within(park, x, y)) return "Golden Gate Park";
      // On a diagonal, unless the car is pointed straight down a street that crosses it.
      const lean = Math.sin(angle) * Math.cos(angle);
      if (toLine(MARKET, x, y) < 25 && lean > 0.2) return "Market St";
      if (toLine(COLUMBUS, x, y) < 25 && lean < -0.2) return "Columbus Ave";
      const name = gridStreet(grid, AVENUE_NAMES, STREET_NAMES, x, y, angle);
      if (name === "16th St" && x < AVENUES[7]) return "Lincoln Way";
      if (x > PIERS && y > STREETS[1]) return "The Embarcadero";
      return name === "Divisadero St" && y > STREETS[9] ? "Castro St" : name;
    },
    contain,
    landmarks: found,
    exits: [{ zone: { x: WORLD_W - 60, y: BAY.y - 30, w: 60, h: ROAD + 60 }, to: "road", arrive: { x: 7800, y: 266, angle: -Math.PI / 2 } }],
    traffic: traffic.cars,
    place: traffic.place,
    grid,
    walkers: makeWalkers(230, 9, false, (i, pick) => {
      // A few of them are out on the beach.
      if (i < 18) return { from: 1030 + pick() * 800, y: 826 + pick() * 44 };
      const at = 1 + Math.floor(pick() * 13);
      const from = AVENUES[at === 7 || at === 8 ? 7 + Math.floor(pick() * 4) : 3 + Math.floor(pick() * 8)] + ROAD + 4;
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
