import { createBuilder, type PlaceId, type Traffic, type World } from "./drive-world";
import { type Ctx, rect, seeded, shape } from "./nook-pixels";
import { cityBuilding, makeCanvas, render, tree } from "./nyc-art";
import type { TrafficId } from "./nyc-cars";
import { buildGround, type Theme, toTex } from "./nyc-render";
import { BROOKLYN_GATE, NIGHT } from "./nyc-world";
import { barn, cactus, cypress, farSanFrancisco, hill, mesa, palm, redwood, windmill } from "./sf-art";
import { buildTunnel, TUNNEL, tunnelHalf } from "./golden-tunnel";
import { GOLDEN_HOUR } from "./sf-world";

/** The whole country in under a minute: snow, farmland, desert, then California. It runs left to right on the inside. */
const LENGTH = 8600;
const WIDTH = 600;
const HALF = 50;
const SHOULDER = 150;
/** The tunnel to the Golden Gate starts here, and carries on in San Francisco from the seam. */
const PORTAL = LENGTH - 380;
const SEAM = PORTAL - TUNNEL.from;
const SECTIONS = [0, 2100, 4300, 6500];

/** Where the middle of the road is. Straight at both ends, so the cities line up with it. */
function center(x: number) {
  const ease = Math.max(0, Math.min(1, (x - 400) / 700, (LENGTH - 400 - x) / 700));
  return 300 + ease * ease * (3 - 2 * ease) * (Math.sin(x / 520) * 66 + Math.sin(x / 233 + 1) * 24);
}
const slope = (x: number) => Math.atan(center(x + 1) - center(x));

const LAND = [
  ["#c9d6ea", "#dce6f4", "#b7c6de"],
  ["#a9a252", "#bdb564", "#8d8f48"],
  ["#cf9560", "#dea874", "#b87e4e"],
  ["#7f9a50", "#97ad5e", "#b9a659"],
];
function drawGround(ctx: Ctx) {
  const random = seeded(80);
  // Each kind of country breaks up into the next.
  for (let x = 0; x < LENGTH; x += 10) {
    for (let y = 0; y < WIDTH; y += 10) {
      const at = x + (random() - 0.5) * 420;
      const land = LAND[SECTIONS.filter((from) => at >= from).length - 1] ?? LAND[0];
      rect(ctx, land[0], x, y, 10, 10);
      for (const tone of [1, 2]) if (random() > 0.5) rect(ctx, land[tone], x + Math.floor(random() * 6), y + Math.floor(random() * 9), 4, 1);
    }
  }
  for (let x = 0; x < LENGTH; x += 2) {
    const y = Math.round(center(x));
    rect(ctx, "#8b8578", x, y - HALF - 5, 2, HALF * 2 + 10);
    rect(ctx, "#50525c", x, y - HALF, 2, HALF * 2);
    if (random() > 0.3) rect(ctx, random() > 0.4 ? "#5a5d68" : "#464852", x, y - HALF + Math.floor(random() * HALF * 2), 2, 1);
    for (const side of [-1, 1]) {
      rect(ctx, "#e6bf52", x, y + side * 2 - 0.5, 2, 1);
      rect(ctx, "#e8e4da", x, y + side * 45, 2, 1);
      if (x % 36 < 16 || x > PORTAL - 60) rect(ctx, "#e8e4da", x, y + side * 24, 2, 2);
    }
  }
}

/** Rough outline of the United States, with the route across it. */
const USA: [number, number][] = [
  [3, 6], [20, 4], [45, 5], [58, 8], [64, 12], [70, 11], [76, 15], [84, 11], [92, 5], [95, 9], [90, 16], [88, 22], [84, 27], [85, 33], [80, 39], [78, 44],
  [82, 53], [80, 56], [76, 49], [70, 46], [62, 47], [57, 48], [53, 56], [46, 50], [40, 46], [34, 47], [24, 44], [14, 42], [8, 34], [4, 26], [2, 16],
];
const MAP_SCALE = 0.78;
const ENDS = [[88, 20], [6, 27]];
const onRoute = (t: number): [number, number] => [
  (ENDS[0][0] + (ENDS[1][0] - ENDS[0][0]) * t) * MAP_SCALE,
  (ENDS[0][1] + (ENDS[1][1] - ENDS[0][1]) * t + Math.sin(t * Math.PI * 2) * 2) * MAP_SCALE,
];
function drawMini() {
  const canvas = makeCanvas(76, 48);
  const ctx = canvas.getContext("2d")!;
  rect(ctx, "#2f5a8c", 0, 0, 76, 48);
  shape(ctx, "#c9c1b2", 0, 0, USA.map(([x, y]): [number, number] => [x * MAP_SCALE, y * MAP_SCALE]));
  for (let t = 0; t <= 1; t += 0.03) rect(ctx, "#7d7668", ...(onRoute(t).map(Math.round) as [number, number]), 1, 1);
  for (const end of [0, 1]) rect(ctx, "#ffd34d", ...(onRoute(end).map((value) => Math.round(value) - 1) as [number, number]), 3, 3);
  return canvas;
}

const DAWN: Theme = { sky: [[58, 74, 138], [112, 104, 168], [198, 138, 170], [240, 170, 150], [250, 204, 170]], haze: [226, 190, 190], far: [156, 130, 164], skyline: "hills" };
const DAY: Theme = { sky: [[74, 142, 208], [98, 164, 220], [128, 186, 230], [164, 208, 236], [204, 228, 240]], haze: [212, 222, 226], far: [150, 158, 178], skyline: "hills" };
const HOURS = [NIGHT, DAWN, DAY, DAY, GOLDEN_HOUR];
/** The sky turns from night to day to golden hour along the way. */
function theme(x: number): Theme {
  const at = Math.max(0, Math.min(HOURS.length - 1.001, (x / LENGTH) * (HOURS.length - 1)));
  const [a, b, t] = [HOURS[Math.floor(at)], HOURS[Math.floor(at) + 1], at % 1];
  const mix = (from: number[], to: number[]) => from.map((value, i) => Math.round(value + (to[i] - value) * t));
  return { sky: a.sky.map((band, i) => mix(band, b.sky[i])), haze: mix(a.haze, b.haze), far: mix(a.far, b.far), skyline: "hills" };
}

function makeTraffic(): Traffic[] {
  const random = seeded(101);
  const kinds: TrafficId[] = ["semi", "white", "gray", "blue", "black", "semi", "white"];
  return Array.from({ length: 34 }, (_, i) => {
    const id = kinds[Math.floor(random() * kinds.length)];
    // Trucks keep right.
    const line = id === "semi" ? 1 : i % 4 < 2 ? 0 : 1;
    return {
      id, across: true, line, from: 0, to: PORTAL + 250,
      at: 420 + ((i + random() * 0.6) * (LENGTH - 500)) / 34,
      heading: i % 2 ? (1 as const) : (-1 as const),
      speed: 90,
      cruise: line ? 82 + random() * 14 : 104 + random() * 18,
      half: id === "semi" ? 28 : 14,
      x: 0, y: 0, angle: 0,
    };
  });
}

export function buildHighway(): World {
  const ground = buildGround(LENGTH, WIDTH, (ctx) => drawGround(ctx));
  const { walls, cutouts, solids, buildings, random, plant, gantry } = createBuilder({
    seed: 66,
    heights: { low: [60, 90], mid: [60, 90], high: [60, 90] },
    building: (_, w, h, seed) => cityBuilding(w, h, seed),
    tree,
    toDiagonal: () => Infinity,
  });
  const tex = { barn, windmill, cactus, mesa, palm, redwood, cypress, hill };
  const art = Object.fromEntries(Object.entries(tex).map(([name, drawing]) => [name, toTex(render(drawing))])) as Record<keyof typeof tex, ReturnType<typeof toTex>>;
  const pick = <T,>(options: T[]) => options[Math.floor(random() * options.length)];
  for (let x = 40; x < PORTAL - 20; x += 19) {
    const section = SECTIONS.filter((from) => x + (random() - 0.5) * 300 >= from).length - 1;
    const side = random() > 0.5 ? 1 : -1;
    const y = center(x) + side * (72 + random() * 130);
    if (section <= 0) plant(x, y);
    else if (section === 1) {
      if (random() < 0.35) plant(x, y, art.cypress);
    } else if (section === 2) {
      if (random() < 0.5) plant(x, y, art.cactus);
    } else plant(x, y, pick([art.palm, art.redwood, art.cypress]));
  }
  // Big things farther from the road.
  for (let x = 2250; x < LENGTH - 200; x += 150) {
    const side = Math.round(x / 150) % 2 ? 1 : -1;
    const far = center(x) + side * (178 + random() * 60);
    if (x < SECTIONS[2]) cutouts.push({ x, y: far, z: 0, tex: pick([art.barn, art.windmill, art.barn]) });
    else if (x < SECTIONS[3]) cutouts.push({ x, y: center(x) + side * (260 + random() * 120), z: 0, tex: art.mesa });
    else cutouts.push({ x, y: center(x) + side * (270 + random() * 90), z: 0, tex: art.hill });
  }
  const sign = (x: number, lines: string[], from: "west" | "east" = "west") => gantry(x, center(x), HALF + 6, lines, from);
  sign(620, ["INTERSTATE 80", "WEST"]);
  sign(2300, ["CHICAGO", "NEBRASKA"]);
  sign(4450, ["SALT LAKE CITY", "NEVADA"]);
  sign(6650, ["WELCOME TO", "CALIFORNIA"]);
  sign(7960, ["GOLDEN GATE", "BRIDGE"]);
  buildTunnel(walls, (along, across) => [SEAM + along, 300 + across], "from");
  solids.push({ x: PORTAL, y: 40, w: 14, h: 300 - tunnelHalf(TUNNEL.from) - 40 }, { x: PORTAL, y: 300 + tunnelHalf(TUNNEL.from), w: 14, h: 210 });
  sign(7700, ["INTERSTATE 80 EAST", "NEW YORK 2906"], "east");
  sign(900, ["BROOKLYN BRIDGE", "NEW YORK"], "east");

  const exit = (x: number, to: PlaceId, arrive: World["start"]) => ({ zone: { x, y: 0, w: 150, h: WIDTH }, to, arrive });
  return {
    start: { x: 170, y: 334, angle: Math.PI / 2 },
    ground,
    mini: drawMini(),
    onMap: (x) => onRoute(x / LENGTH),
    // The map has west on the left, but the road runs to the right.
    mapTurn: Math.PI,
    walls,
    cutouts,
    screens: null,
    skyline: { tex: toTex(farSanFrancisco()), x: LENGTH + 520, y: 300, from: 3600 },
    solids,
    buildings,
    cables: [],
    isRoad: (x, y) => Math.abs(y - center(x)) < HALF,
    street: (x, _, angle) => (x > PORTAL ? "Tunnel" : Math.sin(angle) >= 0 ? "Interstate 80 West" : "Interstate 80 East"),
    seam: { x: SEAM, y: 300, angle: Math.PI / 2, to: "sf" },
    crackle: (x) => x > PORTAL,
    contain: (x, y) => [
      Math.max(8, Math.min(SEAM + 60, x)) - x,
      Math.max(center(x) - (x > PORTAL + 10 ? HALF - 6 : SHOULDER), Math.min(center(x) + (x > PORTAL + 10 ? HALF - 6 : SHOULDER), y)) - y,
    ],
    landmarks: [],
    exits: [exit(0, "ny", BROOKLYN_GATE)],
    traffic: makeTraffic(),
    place: (car) => {
      car.x = car.at;
      car.y = center(car.at) + car.heading * (car.line ? 34 : 13);
      car.angle = (car.heading * Math.PI) / 2 + slope(car.at);
    },
    grid: null,
    walkers: [],
    theme,
    snow: (x) => Math.max(0, 1 - x / 2300),
  };
}
