import type { CarId } from "./driveway";
import type { Point, Renderer } from "./nyc-render";

/** Cars built from blocks. x is right, y is forward, z is up; blocks can lean in toward the top. */
type Lean = { front?: number; back?: number; side?: number };
export type Block = { x: [number, number]; y: [number, number]; z: [number, number]; color: number[]; lean?: Lean; glow?: boolean };

const hex = (color: string) => [1, 3, 5].map((at) => parseInt(color.slice(at, at + 2), 16));
export const block = (color: string, x: [number, number], y: [number, number], z: [number, number], lean?: Lean): Block => ({ x, y, z, color: hex(color), lean });
export const glow = (color: string, x: [number, number], y: [number, number], z: [number, number]): Block => ({ x, y, z, color: hex(color), glow: true });
/** The same block on both sides. */
export const pair = (make: (x: [number, number]) => Block, from: number, to: number) => [make([-to, -from]), make([from, to])];

const wheels = (outer: number, front: number, back: number, size: number) =>
  [front, back].flatMap((y) => [
    ...pair((x) => block("#121216", x, [y - size / 2, y + size / 2], [0, size]), outer - 2.4, outer),
    ...pair((x) => block("#a9b0bb", x, [y - size / 4, y + size / 4], [size / 4, (size * 3) / 4]), outer - 2, outer + 0.15),
  ]);

export type TrafficId = "cab" | "black" | "white" | "gray" | "blue" | "bus" | "semi" | CableId;
export const CABLE_CARS = ["cableRed", "cableBlue", "cableGreen", "cableGold"] as const;
export type CableId = (typeof CABLE_CARS)[number];
export const isCable = (id: string) => id.startsWith("cable");
/** Regular cars are small enough to leave room on the street, and a cable car towers over them. */
export const sizeOf = (id: string) => (isCable(id) ? 1.25 : id === "bus" ? 0.95 : id === "semi" ? 0.9 : 0.78);
const sedan = (color: string): Block[] => [
  ...wheels(6.6, 8, -8, 4.6),
  block(color, [-6.2, 6.2], [-13, 13], [1.8, 6.8], { front: 0.8, back: 0.4 }),
  block("#1b2533", [-5.6, 5.6], [-9, 5], [6.8, 10.6], { front: 3.4, back: 2.6, side: 0.9 }),
  block(color, [-4.7, 4.7], [-6.4, 1.6], [10.6, 11.1]),
  ...pair((x) => glow("#ff3b30", x, [-13.3, -12.9], [4.2, 5.8]), 4, 6),
  ...pair((x) => glow("#fff6d8", x, [12.8, 13.2], [4, 5.4]), 4, 6),
  block("#f4efe4", [-1.8, 1.8], [-13.3, -12.9], [3, 4.2]),
];

/** A San Francisco cable car: a cabin with windows at the back, open benches and brass poles at the front. */
function cableCar(paint: string, light: string): Block[] {
  const [cream, brass, wood, dark, warm] = ["#f0e6cc", "#d9a441", "#8a5a34", "#1b1a20", "#ffdf96"];
  return [
    block(dark, [-5, 5], [-16, 16], [0.6, 2.4]),
    block(paint, [-6.4, 6.4], [-18, 18], [2.4, 3.8]),
    // Boards to stand on, down both sides.
    ...pair((x) => block(wood, x, [-8, 15.6], [2.5, 3.2]), 6.4, 8.6),
    // The cabin.
    block(paint, [-6.2, 6.2], [-17, 3.6], [3.8, 7.6]),
    ...pair((x) => block(cream, x, [-15.6, 2.4], [4.5, 6.8]), 6.2, 6.3),
    block(cream, [-5, 5], [-17.12, -17], [4.5, 6.8]),
    block(brass, [-6.35, 6.35], [-17.2, 3.8], [7.6, 8.1]),
    glow(warm, [-5.7, 5.7], [-16.6, 3.2], [8.1, 12.5]),
    ...[-17, -12.8, -8.7, -4.6, -0.5, 2.8].flatMap((y) => pair((x) => block(paint, x, [y, y + 0.8], [8.1, 12.5]), 5.6, 6.2)),
    ...[-6.2, -2.4, 1.5, 5.3].map((x) => block(paint, [x, x + 0.9], [-17.05, -16.5], [8.1, 12.5])),
    block(paint, [-6.3, 6.3], [-17.1, 3.7], [12.5, 13.5]),
    block(cream, [-4, 4], [-17.3, -17.1], [12.4, 13.5]),
    // Benches facing out, and people on them.
    ...pair((x) => block(wood, x, [5.2, 14.8], [3.8, 6]), 1.2, 4.8),
    block(wood, [-0.9, 0.9], [5.2, 14.8], [3.8, 9.4]),
    ...([[3, 7, "#3b6ea5"], [3.1, 12, "#d8d2c6"], [-3, 9.6, "#c8683c"]] as const).flatMap(([x, y, coat]) => [
      block(coat, [x - 1.2, x + 1.2], [y - 1.1, y + 1.1], [6, 9.2]),
      block("#c08a64", [x - 0.8, x + 0.8], [y - 0.8, y + 0.8], [9.2, 11]),
      block("#2a1c17", [x - 0.9, x + 0.9], [y - 0.9, y + 0.9], [10.7, 11.5]),
    ]),
    ...[5, 9.8, 14.6, 17].flatMap((y) => pair((x) => block(brass, x, [y, y + 0.5], [3.8, 13.5]), 5.7, 6.2)),
    block(paint, [-5.8, 5.8], [16.6, 17.6], [3.8, 7.6]),
    block(brass, [-5.9, 5.9], [16.5, 17.7], [7.6, 8.1]),
    glow("#fff6d8", [-1.3, 1.3], [17.6, 18.2], [4.8, 6.9]),
    // Two roofs, with a row of little windows between them.
    block(cream, [-7, 7], [-18.8, 18.8], [13.5, 14.3]),
    block(light, [-3.8, 3.8], [-15.4, 15.4], [14.3, 14.9]),
    glow(warm, [-3.4, 3.4], [-15, 15], [14.9, 15.8]),
    ...[-15.2, -9, -3, 3, 9, 14.4].flatMap((y) => pair((x) => block(paint, x, [y, y + 0.8], [14.9, 15.8]), 3.1, 3.6)),
    block(cream, [-4.2, 4.2], [-16, 16], [15.8, 16.5]),
    block(brass, [-0.8, 0.8], [13.4, 15], [16.5, 18]),
    ...pair((x) => glow("#ff3b30", x, [-18.3, -17.9], [2.7, 3.7]), 4.8, 6),
  ];
}

const MODELS: Record<CarId | TrafficId, Block[]> = {
  porsche: [
    ...wheels(6.9, 8, -8, 4.6),
    block("#c81f2c", [-6.4, 6.4], [-13, 13], [1.5, 5], { front: 0.6 }),
    block("#dd2f3b", [-6.2, 6.2], [-12.8, 12], [5, 6.8], { front: 4, back: 1.4, side: 0.8 }),
    block("#172334", [-5.2, 5.2], [-10, 5], [6.8, 10], { front: 5, back: 6, side: 1.1 }),
    block("#c81f2c", [-4, 4], [-4, 0.2], [10, 10.5], { side: 0.3 }),
    // A wide wing, low enough to see over.
    ...pair((x) => block("#17171c", x, [-12.4, -10.8], [6, 7.9]), 3.4, 4.2),
    block("#c81f2c", [-7.4, 7.4], [-14.4, -10.4], [7.9, 8.7], { front: 0.6 }),
    ...pair((x) => block("#17171c", x, [-14.8, -10], [7, 9.6]), 7.4, 8),
    glow("#ff3b30", [-6, 6], [-13.2, -13], [4.4, 5.2]),
    block("#17171c", [-5.8, 5.8], [-13.3, -12.8], [1.2, 2.7]),
    block("#f4efe4", [-1.8, 1.8], [-13.4, -13], [2.8, 4]),
    ...pair((x) => block("#c9ced4", x, [-13.7, -13], [1.4, 2.4]), 2, 3.4),
    ...pair((x) => glow("#fff6d8", x, [12.6, 13.1], [3.6, 5]), 4, 5.8),
  ],
  jeep: [
    ...wheels(7.6, 7.6, -7.6, 6.2),
    ...pair((x) => block("#17171c", x, [4, 11.4], [6.2, 7]), 4.8, 7.6),
    ...pair((x) => block("#17171c", x, [-11.4, -4], [6.2, 7]), 4.8, 7.6),
    block("#2c2e36", [-5.8, 5.8], [-11.6, 2], [3, 9]),
    block("#2c2e36", [-5, 5], [2, 11.6], [3, 8.8], { side: 0.4 }),
    block("#1b2a3a", [-5.5, 5.5], [1.4, 2.6], [9, 13.4], { front: 1 }),
    block("#17181c", [-5.7, 5.7], [-11.4, 2], [9, 14], { side: 0.5 }),
    block("#5b7188", [-3.8, 3.8], [-11.7, -11.3], [10.2, 13]),
    block("#17171c", [-6, 6], [-12.8, -11.6], [2.6, 4]),
    block("#121216", [-2.9, 2.9], [-13.6, -11.6], [4.8, 10.6]),
    block("#8b9099", [-1.4, 1.4], [-13.8, -13.5], [6.3, 9.1]),
    ...pair((x) => glow("#ff3b30", x, [-11.9, -11.5], [5.6, 7.8]), 4.3, 5.7),
    ...pair((x) => glow("#fff6d8", x, [11.5, 11.9], [5.4, 7.6]), 2.4, 4.4),
  ],
  rivian: [
    ...wheels(7.8, 9.8, -9.8, 5.6),
    block("#3f7199", [-7.2, 7.2], [-4, 15.4], [2.6, 8.4], { front: 0.6 }),
    // Truck bed: a floor, two sides and a tailgate.
    block("#1a2833", [-7, 7], [-15, -4], [2.6, 6]),
    ...pair((x) => block("#3f7199", x, [-15.4, -4], [2.6, 8.8]), 6.2, 7.2),
    block("#3f7199", [-7.2, 7.2], [-15.4, -14.6], [2.6, 8.8]),
    block("#172334", [-6.6, 6.6], [-4, 9], [8.4, 13], { front: 4, back: 0.8, side: 0.9 }),
    block("#4d86b2", [-5.7, 5.7], [-3.2, 5], [13, 13.6], { side: 0.3 }),
    glow("#ff3b30", [-7, 7], [-15.6, -15.3], [7.6, 8.4]),
    block("#17171c", [-7, 7], [-16, -15.2], [2.2, 3.8]),
    block("#f4efe4", [-1.8, 1.8], [-15.7, -15.3], [4.6, 5.9]),
    glow("#fff6d8", [-6.8, 6.8], [15.2, 15.6], [7, 7.6]),
  ],
  cab: [...sedan("#f0b920"), glow("#fff3b0", [-2.4, 2.4], [-3.2, -1.8], [11.1, 12.7])],
  black: sedan("#2b2d35"),
  white: sedan("#dfe3e8"),
  gray: sedan("#7d8794"),
  blue: sedan("#34568c"),
  cableRed: cableCar("#8e2230", "#a83340"),
  cableBlue: cableCar("#1f4b86", "#2f66a8"),
  cableGreen: cableCar("#1f6242", "#2f8058"),
  cableGold: cableCar("#c98a1e", "#e0a63a"),
  semi: [
    ...wheels(7.8, 24, -12, 5.4),
    ...wheels(7.8, 14, -19, 5.4),
    block("#d8dde4", [-7.6, 7.6], [-26, 12], [4.6, 23]),
    block("#c8323c", [-7.7, 7.7], [-26.1, 12.1], [12, 15]),
    block("#23262e", [-6.8, 6.8], [-26, 26], [2, 4.6]),
    block("#c8323c", [-7, 7], [14, 27], [4.6, 11]),
    block("#c8323c", [-7, 7], [14, 23], [11, 18], { front: 1.4 }),
    block("#1b2533", [-6.2, 6.2], [15, 22.6], [12, 16], { front: 0.8 }),
    ...pair((x) => glow("#ff3b30", x, [-26.4, -26], [5, 7]), 5, 7),
    ...pair((x) => glow("#fff6d8", x, [26.9, 27.3], [5.4, 7.4]), 4.4, 6.6),
  ],
  bus: [
    ...wheels(7.8, 14, -13, 5),
    block("#e4e8ee", [-7.4, 7.4], [-23, 23], [2, 7]),
    block("#2f5fa8", [-7.5, 7.5], [-23.1, 23.1], [7, 8.4]),
    block("#1b2533", [-7.4, 7.4], [-23, 23], [8.4, 14.6]),
    block("#e4e8ee", [-7.4, 7.4], [-23, 23], [14.6, 17.4], { side: 0.6 }),
    ...pair((x) => glow("#ff3b30", x, [-23.3, -22.9], [3.6, 5.8]), 5, 7),
    glow("#ffb03a", [-4.5, 4.5], [22.9, 23.3], [15, 16.8]),
    ...pair((x) => glow("#fff6d8", x, [22.9, 23.3], [3.6, 5.4]), 4.6, 6.8),
  ],
};

/** Any stack of blocks, anywhere in the air: `pitch` lifts the nose and `roll` drops the right side. */
export function drawBlocks(renderer: Renderer, blocks: Block[], { x, y, z, angle, pitch, roll, scale }: { x: number; y: number; z: number; angle: number; pitch: number; roll: number; scale: number }) {
  const [sin, cos] = [Math.sin(angle), Math.cos(angle)];
  const at = (px: number, py: number, pz: number): Point => {
    const [right, ahead] = [(px + pz * roll) * scale, (py - pz * pitch) * scale];
    return [x + right * cos + ahead * sin, y + right * sin - ahead * cos, z + (pz + py * pitch - px * roll) * scale];
  };
  for (const part of blocks) paintBlock(renderer, part, at);
}

/** How a car sits on a hill: how high, and how steep the ground is to the front and to the right. */
export type Stance = { z: number; pitch: number; bank: number; /** Rolled over sideways, in radians. */ tumble?: number };
const LEVEL: Stance = { z: 0, pitch: 0, bank: 0 };

/** `squash` goes from 0 to 1, a pancake. */
export function drawCar3d(renderer: Renderer, id: CarId | TrafficId, x: number, y: number, angle: number, roll = 0, squash = 0, { z, pitch, bank, tumble = 0 }: Stance = LEVEL) {
  const sin = Math.sin(angle);
  const cos = Math.cos(angle);
  const wide = 1 + squash * 0.35;
  const tall = 1 - squash * 0.72;
  const size = sizeOf(id);
  const [ts, tc] = [Math.sin(tumble), Math.cos(tumble)];
  /** Halfway up, which is what it rolls around. */
  const core = 11;
  const at = (rawX: number, rawY: number, rawZ: number): Point => {
    const [flatX, py, flatZ] = [rawX * size, rawY * size, rawZ * size];
    const [px, pz] = tumble ? [flatX * tc + (flatZ - core) * ts, core - flatX * ts + (flatZ - core) * tc] : [flatX, flatZ];
    const up = Math.max(0, pz * tall + (pz > 1 ? px * roll : 0));
    // Tipped with the hill, so the roof leans away from the slope.
    const [right, ahead] = [px - up * bank, py - up * pitch];
    return [x + (right * cos + ahead * sin) * wide, y + (right * sin - ahead * cos) * wide, z + up + py * pitch + px * bank];
  };
  for (const part of MODELS[id]) paintBlock(renderer, part, at);
}

function paintBlock(renderer: Renderer, { x: [x0, x1], y: [y0, y1], z: [z0, z1], color, lean = {}, glow: lit }: Block, at: (x: number, y: number, z: number) => Point) {
  const { front = 0, back = 0, side = 0 } = lean;
  const [a, b, c, d] = [at(x0, y0, z0), at(x1, y0, z0), at(x1, y1, z0), at(x0, y1, z0)];
  const [e, f, g, h] = [
    at(x0 + side, y0 + back, z1), at(x1 - side, y0 + back, z1), at(x1 - side, y1 - front, z1), at(x0 + side, y1 - front, z1),
  ];
  const light = (value: number) => (lit ? 1.1 : value);
  renderer.face([e, f, b, a], color, light(0.92));
  renderer.face([f, g, c, b], color, light(0.74));
  renderer.face([g, h, d, c], color, light(0.85));
  renderer.face([h, e, a, d], color, light(0.74));
  renderer.face([h, g, f, e], color, light(1.12));
}

export function drawShadow3d(renderer: Renderer, x: number, y: number, angle: number, half = 15, rise: (x: number, y: number) => number = () => 0) {
  const sin = Math.sin(angle);
  const cos = Math.cos(angle);
  const at = (px: number, py: number): Point => {
    const [wx, wy] = [x + px * cos + py * sin, y + px * sin - py * cos];
    return [wx, wy, rise(wx, wy)];
  };
  const wide = Math.min(9.5, half * 0.55);
  renderer.face([at(-wide, half), at(wide, half), at(wide, -half), at(-wide, -half)], [0, 0, 0], 1, true);
}
