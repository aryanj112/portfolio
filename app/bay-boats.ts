import { block, type Block, drawBlocks, glow, pair } from "./nyc-cars";
import { type Renderer, WATER_DROP } from "./nyc-render";

/** Everything afloat between the city and Alcatraz. x is right, y is forward, z is up from the water. */
const hull = (color: string, wide: number, long: number, high: number) => [
  block(color, [-wide, wide], [-long, long * 0.6], [0, high]),
  block(color, [-wide, wide], [long * 0.6, long], [0, high], { front: -long * 0.08, side: wide * 0.5 }),
];
const row = (color: string, x: number, from: number, to: number, step: number, z: [number, number]) =>
  Array.from({ length: Math.floor((to - from) / step) }, (_, i) => pair((side) => block(color, side, [from + i * step, from + i * step + step * 0.6], z), x - 0.3, x + 0.2)).flat();

const sailboat = (color: string, sail: string): Block[] => [
  ...hull(color, 4, 13, 4),
  block("#c9a072", [-3.4, 3.4], [-12, 7], [4, 4.6]),
  block("#f4efe4", [-2.4, 2.4], [-3, 4], [4.6, 7]),
  block("#7a5a3a", [-0.4, 0.4], [1.6, 2.4], [4, 42]),
  block("#7a5a3a", [-0.3, 0.3], [-11, 2], [8, 8.8]),
  block(sail, [-0.25, 0.25], [-10.5, 1.4], [9, 40], { back: 11 }),
  block("#f7f2e6", [-0.25, 0.25], [2.8, 12], [7, 34], { front: 8.8 }),
];
const lion = (color: string, x: number, y: number, up: number): Block[] => [
  block(color, [x - 1.6, x + 1.6], [y - 6, y + 1], [up, up + 2.6], { back: 3, side: 0.5 }),
  block(color, [x - 1.3, x + 1.3], [y, y + 2.6], [up + 1, up + 6]),
  block(color, [x - 1.2, x + 1.2], [y + 0.6, y + 4], [up + 5, up + 7.4]),
  block("#17131a", [x - 0.5, x + 0.5], [y + 3.8, y + 4.4], [up + 5.8, up + 6.6]),
];
const buoy = (color: string): Block[] => [
  block(color, [-2.6, 2.6], [-2.6, 2.6], [0, 3.4]),
  block("#f4efe4", [-2.7, 2.7], [-2.7, 2.7], [1.4, 2.2]),
  block(color, [-1.6, 1.6], [-1.6, 1.6], [3.4, 11], { front: 1, back: 1, side: 1 }),
  glow("#ffe9a0", [-0.9, 0.9], [-0.9, 0.9], [11, 12.8]),
];

const MODELS = {
  ferry: [
    ...hull("#f4efe4", 11, 38, 7),
    block("#1f5a8a", [-11.2, 11.2], [-38.2, 23], [2, 4]),
    block("#f7f5ee", [-9.6, 9.6], [-33, 20], [7, 15]),
    ...row("#27415c", 9.6, -31, 19, 5, [9.5, 13]),
    block("#1f5a8a", [-10.4, 10.4], [-35, 21], [15, 16]),
    block("#f7f5ee", [-7, 7], [-20, 14], [16, 22]),
    ...row("#27415c", 7, -18, 13, 5, [17.6, 20.6]),
    block("#27415c", [-6, 6], [13.8, 14.4], [18, 21]),
    block("#1f5a8a", [-7.6, 7.6], [-21, 15], [22, 23]),
    block("#c8323c", [-2.6, 2.6], [-13, -7], [23, 31]),
    block("#17171c", [-2.7, 2.7], [-13.1, -6.9], [29, 31.2]),
  ],
  fisher: [
    ...hull("#2f6f6a", 6, 17, 6),
    block("#e8dcc0", [-6.2, 6.2], [-17.2, 10], [5, 6.2]),
    block("#f4efe4", [-3.8, 3.8], [0, 8], [6, 15]),
    block("#27415c", [-3.9, 3.9], [2, 8.2], [10.6, 13.4]),
    block("#c8323c", [-4.4, 4.4], [-1, 9], [15, 16.2]),
    block("#6b4a2e", [-0.5, 0.5], [-5, -4], [6, 27]),
    block("#6b4a2e", [-0.4, 0.4], [-15, -4], [19, 20]),
    ...pair((x) => block("#d98a2b", x, [-13, -9], [6, 9]), 1, 4.6),
  ],
  speedboat: [
    ...hull("#f4efe4", 4.4, 12, 4),
    block("#c8323c", [-4.5, 4.5], [-12.1, 7], [2, 3]),
    block("#1b2533", [-3.4, 3.4], [1, 4], [4, 6.6], { front: 2 }),
    block("#7a4a2a", [-3, 3], [-7, -3], [4, 5.6]),
    block("#17171c", [-1.4, 1.4], [-13.6, -11.6], [1, 6]),
  ],
  kayak: [
    block("#e0702c", [-1.8, 1.8], [-10, 10], [0, 2], { front: 3, back: 3, side: 0.6 }),
    block("#2f7a4a", [-1.5, 1.5], [-1.4, 1.2], [1.6, 6]),
    block("#c98a62", [-1, 1], [-1, 1], [6, 8.2]),
    block("#e8c23c", [-1.3, 1.3], [-1.3, 1.3], [7.8, 9]),
    block("#f4efe4", [-8, 8], [1.4, 2], [4.6, 5.2]),
  ],
  freighter: [
    ...hull("#7a2430", 20, 105, 17),
    block("#2b2f3a", [-20.2, 20.2], [-105.2, 63], [12, 17.5]),
    ...[-62, -36, -10, 16, 42].flatMap((y, i) => [
      block(["#d98a2b", "#2f6f9a", "#3c8a5a", "#c8323c", "#8a8f98"][i], [-18, 0], [y, y + 23], [17, 35 - (i % 2) * 6]),
      block(["#3c8a5a", "#c8323c", "#d98a2b", "#8a8f98", "#2f6f9a"][i], [0, 18], [y, y + 23], [17, 29 + (i % 2) * 6]),
    ]),
    block("#f4efe4", [-17, 17], [-98, -72], [17, 50]),
    block("#27415c", [-17.2, 17.2], [-80, -71.6], [42, 46]),
    block("#c8323c", [-5, 5], [-96, -86], [50, 62]),
  ],
  white: sailboat("#f4efe4", "#fffaf0"),
  red: sailboat("#27415c", "#d8543c"),
  gold: sailboat("#6b3a2a", "#f0c25a"),
  redBuoy: buoy("#c8323c"),
  greenBuoy: buoy("#2f8a55"),
  // The sea lions took over a raft, like at Pier 39.
  raft: [
    block("#8a6a48", [-14, 14], [-11, 11], [0, 2.4]),
    ...[-7, 0, 7].map((y) => block("#6b4f34", [-14.1, 14.1], [y - 0.3, y + 0.3], [2.2, 2.6])),
    ...lion("#7a5238", -8, 2, 2.4),
    ...lion("#5d4030", 0, -2, 2.4),
    ...lion("#8a6244", 8, 4, 2.4),
  ],
  lion: lion("#6b4a34", 0, 0, -3.4),
} satisfies Record<string, Block[]>;

/** Each goes around its own loop, well clear of the others. `lap` is seconds, below zero for the other way. */
type Craft = { id: keyof typeof MODELS; x: number; y: number; rx: number; ry: number; lap: number; from: number; wide: number; long: number; wake?: number };
const FLEET: Craft[] = [
  { id: "ferry", x: 2572, y: 560, rx: 240, ry: 105, lap: 80, from: 0.1, wide: 11, long: 38, wake: 26 },
  { id: "freighter", x: 2400, y: 120, rx: 900, ry: 60, lap: 370, from: 0.2, wide: 20, long: 105, wake: 30 },
  { id: "speedboat", x: 1170, y: 560, rx: 190, ry: 130, lap: -22, from: 0.4, wide: 4.4, long: 12, wake: 30 },
  { id: "red", x: 1170, y: 560, rx: 60, ry: 50, lap: 50, from: 0, wide: 4, long: 13, wake: 8 },
  { id: "gold", x: 3142, y: 765, rx: 120, ry: 50, lap: 64, from: 0.55, wide: 4, long: 13, wake: 8 },
  { id: "white", x: 3650, y: 640, rx: 70, ry: 130, lap: -70, from: 0.3, wide: 4, long: 13, wake: 8 },
  { id: "white", x: 570, y: 600, rx: 130, ry: 150, lap: 75, from: 0.7, wide: 4, long: 13, wake: 8 },
  { id: "fisher", x: 2572, y: 790, rx: 60, ry: 30, lap: 90, from: 0.2, wide: 6, long: 17, wake: 6 },
  { id: "kayak", x: 2752, y: 780, rx: 36, ry: 30, lap: -40, from: 0.3, wide: 2, long: 10, wake: 5 },
  { id: "redBuoy", x: 2882, y: 760, rx: 0, ry: 0, lap: 1, from: 0, wide: 2.6, long: 2.6 },
  { id: "greenBuoy", x: 2982, y: 825, rx: 0, ry: 0, lap: 1, from: 0.4, wide: 2.6, long: 2.6 },
  { id: "redBuoy", x: 2972, y: 670, rx: 0, ry: 0, lap: 1, from: 0.7, wide: 2.6, long: 2.6 },
  { id: "greenBuoy", x: 3097, y: 690, rx: 0, ry: 0, lap: 1, from: 0.2, wide: 2.6, long: 2.6 },
  { id: "raft", x: 3082, y: 856, rx: 0, ry: 0, lap: 1, from: 0.6, wide: 14, long: 11 },
  { id: "lion", x: 2962, y: 750, rx: 20, ry: 14, lap: 13, from: 0, wide: 1.6, long: 4, wake: 4 },
  { id: "lion", x: 2892, y: 670, rx: 16, ry: 18, lap: -15, from: 0.5, wide: 1.6, long: 4, wake: 4 },
  // Tied up behind the Ferry Building.
  { id: "ferry", x: 3225, y: 1710, rx: 0, ry: 0, lap: 1, from: 0, wide: 11, long: 38 },
  // Off the long beach.
  { id: "white", x: 1620, y: 590, rx: 190, ry: 90, lap: 95, from: 0.1, wide: 4, long: 13, wake: 8 },
  { id: "gold", x: 1960, y: 600, rx: 100, ry: 110, lap: -72, from: 0.8, wide: 4, long: 13, wake: 8 },
  { id: "kayak", x: 1420, y: 735, rx: 60, ry: 16, lap: 60, from: 0.2, wide: 2, long: 10, wake: 5 },
  { id: "kayak", x: 1780, y: 738, rx: 50, ry: 14, lap: -52, from: 0.6, wide: 2, long: 10, wake: 5 },
  { id: "redBuoy", x: 1590, y: 730, rx: 0, ry: 0, lap: 1, from: 0.3, wide: 2.6, long: 2.6 },
  { id: "greenBuoy", x: 1930, y: 745, rx: 0, ry: 0, lap: 1, from: 0.5, wide: 2.6, long: 2.6 },
  { id: "lion", x: 1660, y: 725, rx: 18, ry: 12, lap: 14, from: 0.2, wide: 1.6, long: 4, wake: 4 },
];

const TAU = Math.PI * 2;
function where({ x, y, rx, ry, lap, from }: Craft, time: number) {
  if (!rx) return { x, y, angle: from };
  const turn = (from + time / 1000 / lap) * TAU;
  const [dx, dy] = [-Math.sin(turn) * rx * Math.sign(lap), Math.cos(turn) * ry * Math.sign(lap)];
  return { x: x + Math.cos(turn) * rx, y: y + Math.sin(turn) * ry, angle: Math.atan2(dx, -dy) };
}

export function drawBay(renderer: Renderer, time: number, eye: { x: number; y: number }, still: boolean) {
  for (const craft of FLEET) {
    const { x, y, angle } = where(craft, time);
    if (Math.hypot(x - eye.x, y - eye.y) > 1300) continue;
    const light = craft.long < 30;
    const rock = still ? 0 : Math.sin(time / 900 + craft.from * 20) * (light ? 0.05 : 0.012);
    const lift = still ? 0 : Math.sin(time / 1100 + craft.from * 31) * (light ? 0.6 : 0.3);
    drawBlocks(renderer, MODELS[craft.id], { x, y, z: lift - WATER_DROP, angle, pitch: rock * 0.6, roll: rock, scale: 1 });
    const [sin, cos] = [Math.sin(angle), Math.cos(angle)];
    for (let i = 0; i < (craft.wake ?? 0); i += 1) {
      const behind = craft.long * 0.7 + i * 2.6;
      for (const side of [-1, 1]) {
        const out = side * (craft.wide * 0.8 + i * 0.7);
        if ((i + (still ? 0 : Math.floor(time / 160))) % 3) renderer.speck(x - sin * behind + cos * out, y + cos * behind + sin * out, 0.3 - WATER_DROP, 0.9, i % 2 ? 0xfff3dcc4 : 0xffffffff, 3);
      }
    }
  }
}

/** How far a swimmer has to move so nothing afloat is on top of them. */
export function clearOfBoats(time: number, px: number, py: number): [number, number] {
  let [x, y] = [px, py];
  for (const craft of FLEET) {
    const at = where(craft, time);
    const [sin, cos] = [Math.sin(at.angle), Math.cos(at.angle)];
    const [dx, dy] = [x - at.x, y - at.y];
    const [side, ahead] = [dx * cos + dy * sin, dx * sin - dy * cos];
    const [wide, long] = [craft.wide + 5 - Math.abs(side), craft.long + 6 - Math.abs(ahead)];
    if (wide <= 0 || long <= 0) continue;
    if (wide < long) {
      const push = side < 0 ? -wide : wide;
      [x, y] = [x + cos * push, y + sin * push];
    } else {
      const push = ahead < 0 ? -long : long;
      [x, y] = [x + sin * push, y - cos * push];
    }
  }
  return [x, y];
}
