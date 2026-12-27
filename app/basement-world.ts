import * as art from "./basement-art";
import { MOVIES } from "./movies";
import type { Tex } from "./nyc-render";
import type { Panel, Vec } from "./room-render";

/** One unit is an inch. The stairs come down along +y and end at y = 0. */
export const STEPS = 14;
export const RUN = 11;
export const RISE = 8;
export const TOP_Y = -STEPS * RUN;
export const TOP_Z = STEPS * RISE;
export const START_Y = TOP_Y - 24;
const BACK_Y = TOP_Y - 40;
const HALF = 19;
/** The big room. */
const [WEST, EAST, SOUTH, NORTH, CEILING] = [-200, 330, 14, 250, 92];
/** The theater behind the white door. */
const [T_WEST, T_EAST, T_SOUTH, T_NORTH, T_CEILING] = [334, 604, -60, 132, 118];
export const DOOR = { x: 331, y0: 20, y1: 52, z: 76 };
export const SCREEN: Pick<Panel, "o" | "u" | "v"> = { o: [T_EAST - 1.5, 104, 106], u: [0, -136, 0], v: [0, 0, -76] };
export const SCREEN_X = T_EAST;
export const AISLE_Y = 36;

/** The bathroom, behind the other door in the same wall. */
export const BATH = { x: 331, y0: 70, y1: 102, z: 76 };
export const [B_WEST, B_EAST, B_SOUTH, B_NORTH, B_CEILING] = [334, 440, 44, 150, 88];
/** The mirror over the sink. */
const GLASS = { y0: 72, y1: 102, z0: 38, z1: 74 };
/** The tub's curtain hangs here. */
export const CURTAIN = { y: 65, x0: 344, x1: 434, z0: 15, z1: 80 };
/** On the bar: where the taps stand and where the glass goes. */
export const TAPS = [-122, -113, -104];
export const TAP_Y = 58;
export const GLASS_AT = { x: -113, y: 65.5, z: 43 };
/** The middle of its belt. He runs toward +y. */
export const TREADMILL = { x: -168, y: 161 };
/** Posters down both sides of the theater. */
const POSTER_X = [346, 404, 462, 520];

export type Zone = "stairs" | "room" | "theater" | "bath";
/** The two rooms share the space behind the wall, so only one of their doors is ever open. */
export type Beyond = "theater" | "bath";
/** Something he can use: its size, and from how far away. */
export type Thing = { id: string; zone: Zone; box: [x0: number, x1: number, y0: number, y1: number, z0: number, z1: number]; reach: number };
const thing = (id: string, zone: Zone, box: Thing["box"], reach = 66): Thing => ({ id, zone, box, reach });
export const THINGS: Thing[] = [
  ...TAPS.map((x, i) => thing(`tap${i}`, "room", [x - 3.5, x + 3.5, TAP_Y - 3, TAP_Y + 3, 43, 62], 74)),
  thing("treadmill", "room", [TREADMILL.x - 16, TREADMILL.x + 18, TREADMILL.y - 31, TREADMILL.y + 37, 0, 62]),
  thing("glass", "room", [GLASS_AT.x - 4, GLASS_AT.x + 4, GLASS_AT.y - 3, GLASS_AT.y + 4, 43, 51], 74),
  thing("sink", "bath", [420, 440, 72, 102, 24, 74]),
  thing("duck", "bath", [424, 432, 99, 106, 31, 39]),
  thing("toilet", "bath", [395, 415, 122, 150, 0, 38]),
  thing("shower", "bath", [344, 434, 60, 68, 0, 80]),
  thing("switch", "bath", [333, 336, 106, 112, 42, 52]),
  ...MOVIES.flatMap((_, i) => [
    thing(`movie${i}`, "theater", [POSTER_X[i], POSTER_X[i] + 44, T_NORTH - 2, T_NORTH, 24, 88], 260),
    thing(`movie${i}`, "theater", [POSTER_X[i], POSTER_X[i] + 44, T_SOUTH, T_SOUTH + 2, 24, 88], 260),
  ]),
];
type Rect = [x0: number, x1: number, y0: number, y1: number];
/** Which way a flat board faces. */
type Side = "n" | "s" | "e" | "w";
/** Things have six sides, each a little lighter or darker. */
const SHADE = { n: 0.92, s: 0.96, e: 0.84, w: 0.88, top: 1.08, bottom: 0.6 };

export class Builder {
  readonly panels: Panel[] = [];

  add(o: Vec, u: Vec, v: Vec, tex: Tex, light: number, n?: Vec, fit = false, glow = false) {
    const size = (d: Vec) => Math.hypot(...d);
    this.panels.push({ o, u, v, tex, across: fit ? tex.w : size(u), down: fit ? tex.h : size(v), light, n, glow });
  }

  /** An upright board. `at` is where it stands, `from` to `to` runs along it. */
  board(side: Side, at: number, from: number, to: number, z0: number, z1: number, tex: Tex, { fit = false, glow = false, light = 1 } = {}) {
    const down: Vec = [0, 0, z0 - z1];
    const shade = SHADE[side] * light;
    if (side === "s") this.add([from, at, z1], [to - from, 0, 0], down, tex, shade, [0, -1, 0], fit, glow);
    else if (side === "n") this.add([to, at, z1], [from - to, 0, 0], down, tex, shade, [0, 1, 0], fit, glow);
    else if (side === "e") this.add([at, from, z1], [0, to - from, 0], down, tex, shade, [1, 0, 0], fit, glow);
    else this.add([at, to, z1], [0, from - to, 0], down, tex, shade, [-1, 0, 0], fit, glow);
  }

  /** Facing up (floors, table tops) or down (ceilings). */
  flat(up: boolean, [x0, x1, y0, y1]: Rect, z: number, tex: Tex, { fit = false, glow = false, light = 1 } = {}) {
    if (up) this.add([x0, y1, z], [x1 - x0, 0, 0], [0, y0 - y1, 0], tex, SHADE.top * light, [0, 0, 1], fit, glow);
    else this.add([x0, y0, z], [x1 - x0, 0, 0], [0, y1 - y0, 0], tex, light, [0, 0, -1], fit, glow);
  }

  box([x0, x1, y0, y1]: Rect, z0: number, z1: number, tex: Tex | string, top: Tex | string = tex) {
    const side = typeof tex === "string" ? art.mat(tex) : tex;
    this.board("s", y0, x0, x1, z0, z1, side);
    this.board("n", y1, x0, x1, z0, z1, side);
    this.board("e", x1, y0, y1, z0, z1, side);
    this.board("w", x0, y0, y1, z0, z1, side);
    this.flat(true, [x0, x1, y0, y1], z1, typeof top === "string" ? art.mat(top) : top, { fit: typeof top !== "string" });
    if (z0 > 8) this.flat(false, [x0, x1, y0, y1], z0, side, { light: SHADE.bottom });
  }

  legs([x0, x1, y0, y1]: Rect, z: number, color: string, size = 2) {
    for (const x of [x0, x1 - size]) for (const y of [y0, y1 - size]) this.box([x, x + size, y, y + size], 0, z, color);
  }
}

/** On tap at the bar. */
export const DRINKS = [
  { name: "root beer", color: "#6b3415" },
  { name: "mango lassi", color: "#f2a83a" },
  { name: "orange soda", color: "#f0681e" },
];

export type Prop = { tex: Tex; x: number; y: number; z: number; scale: number };

/** How each step sits: some have sunk, some have come loose. */
export const treads = Array.from({ length: STEPS }, (_, i) => ({
  tilt: [1.4, -0.8, 0.5, -1.9, 1.1, -0.4, 2.1, -1.3, 0.7, -2.2, 1.6, -0.6, 1.2, -1][i],
  sag: (i * 5) % 3 === 0 ? 1.4 : 0.4,
  twist: [0.4, -0.7, 0.2, 0.9, -0.4, 0.6, -1.1, 0.3, 0.8, -0.5, 1, -0.8, 0.3, 0.5][i],
  broken: i === 4 || i === 9,
  tex: art.plank,
}));

export function buildBasement() {
  const yellow = art.yellowWall();
  const grime = art.grimyWall();
  const trim = art.mat("#ece6d8");
  const wood = art.floorboards();
  const white = art.mat("#d9d4ca", 0.03);
  const cherry = art.mat("#7c3a1e", 0.08);
  const black = art.mat("#17181c", 0.04);
  const metal = art.mat("#4c5159", 0.05);

  /* ---------- stairs ---------- */
  const s = new Builder();
  const old = art.mat("#4a2c18", 0.1);
  s.board("e", -HALF, BACK_Y, SOUTH, 0, TOP_Z + 92, grime);
  s.board("w", HALF, BACK_Y, SOUTH, 0, TOP_Z + 92, grime);
  s.board("n", BACK_Y, -HALF, HALF, TOP_Z, TOP_Z + 92, grime);
  s.board("n", BACK_Y + 0.5, -16, 16, TOP_Z, TOP_Z + 76, art.doorArt("#6b4a30", "#3b2415"), { fit: true });
  s.flat(true, [-HALF, HALF, BACK_Y, TOP_Y], TOP_Z, old);
  s.flat(false, [-HALF, HALF, BACK_Y, TOP_Y], TOP_Z + 92, grime, { light: 0.8 });
  // The ceiling follows the stairs down to a low beam.
  s.add([-HALF, TOP_Y, TOP_Z + 92], [HALF * 2, 0, 0], [0, 4 - TOP_Y, 100 - TOP_Z - 92], grime, 0.75, undefined);
  s.board("s", 4, -HALF, HALF, 80, 101, grime);
  s.flat(false, [-HALF, HALF, 4, SOUTH], 80, grime, { light: 0.6 });
  s.flat(true, [-HALF, HALF, 0, SOUTH], 0, wood);
  // Crooked side boards the steps hang from.
  for (const [x, side] of [[-HALF + 1.2, 1], [HALF - 1.2, -1]] as const) {
    const down: Vec = [0, -TOP_Y, -TOP_Z];
    s.add([x, TOP_Y, TOP_Z + 5], down, [0, 0, -9], old, 0.9);
    s.add([x - side * 1.2, TOP_Y, TOP_Z + 5], down, [side * 1.2, 0, 0], trim, 0.6);
  }
  // A handrail that has come off the wall halfway down.
  const rail = art.mat("#6a3a1e", 0.12);
  const railZ = (y: number) => 34 - (y / RUN) * RISE;
  const pieces: [number, number, number, number][] = [
    [TOP_Y, railZ(TOP_Y), -96, railZ(-96)],
    [-84, railZ(-84), -48, railZ(-48) - 19],
    [-40, railZ(-40), -2, railZ(-2)],
  ];
  for (const [y0, z0, y1, z1] of pieces) {
    s.add([15.4, y0, z0], [0, y1 - y0, z1 - z0], [0, 0, -3], rail, 0.9);
    s.add([15.4, y0, z0], [0, y1 - y0, z1 - z0], [2.4, 0, 0], rail, 1.2);
    s.board("s", y0 + 3, 16, HALF, Math.min(z0, z1) - 2, z0 - 3, metal);
  }
  s.board("e", -HALF + 0.4, -4, 1, 44, 51, art.mat("#efeadd"), {});
  // The cutout in the wall near the bottom.
  s.board("w", HALF - 0.4, -26, -12, 40, 62, art.mat("#6d4c17"), {});
  const web = art.cobweb(4);
  s.add([-HALF + 0.6, TOP_Y + 6, TOP_Z + 84], [22, 0, 0], [0, 2, -22], web, 0.9, undefined, true);
  s.add([HALF - 0.6, -58, 128], [-20, 0, 0], [0, 2, -20], web, 0.9, undefined, true);
  s.add([-HALF + 0.6, 3, 99], [15, 0, 0], [0, -1, -15], art.cobweb(9), 0.9, undefined, true);

  /* ---------- the room ---------- */
  const r = new Builder();
  r.flat(true, [WEST, EAST + 4, SOUTH, NORTH], 0, wood);
  r.flat(false, [WEST, EAST, SOUTH, NORTH], CEILING, white);
  r.board("s", NORTH, WEST, EAST, 0, CEILING, yellow);
  r.board("e", WEST, SOUTH, NORTH, 0, CEILING, yellow);
  r.board("n", SOUTH, WEST, -HALF, 0, CEILING, yellow);
  r.board("n", SOUTH, HALF, EAST, 0, CEILING, yellow);
  r.board("n", SOUTH, -HALF, HALF, 80, CEILING, yellow);
  r.board("w", EAST, BATH.y1, NORTH, 0, CEILING, yellow);
  r.board("w", EAST, DOOR.y1, BATH.y0, 0, CEILING, yellow);
  r.board("w", EAST, BATH.y0, BATH.y1, BATH.z, CEILING, yellow);
  r.board("w", EAST, SOUTH, DOOR.y0, 0, CEILING, yellow);
  r.board("w", EAST, DOOR.y0, DOOR.y1, DOOR.z, CEILING, yellow);
  // White baseboards.
  r.board("s", NORTH - 0.5, WEST, EAST, 0, 4, trim);
  r.board("e", WEST + 0.5, SOUTH, NORTH, 0, 4, trim);
  r.board("n", SOUTH + 0.5, WEST, -HALF, 0, 4, trim);
  r.board("n", SOUTH + 0.5, HALF, EAST, 0, 4, trim);
  r.board("w", EAST - 0.5, DOOR.y1, BATH.y0, 0, 4, trim);
  r.board("w", EAST - 0.5, BATH.y1, NORTH, 0, 4, trim);
  // The low part of the ceiling, held up by the yellow column.
  r.board("w", 14, SOUTH, NORTH, 80, CEILING, white);
  r.board("e", 60, SOUTH, NORTH, 80, CEILING, white);
  r.flat(false, [14, 60, SOUTH, NORTH], 80, white, { light: 0.9 });
  r.box([26, 36, 82, 92], 0, 80, yellow);
  r.box([25, 37, 81, 93], 0, 6, trim);
  // Lights.
  const lamp = art.mat("#fff6dd", 0);
  for (const [x, y] of [[-150, 60], [-150, 200], [-40, 60], [-30, 210], [110, 70], [110, 200], [210, 60], [210, 215], [300, 130]]) {
    r.flat(false, [x - 4, x + 4, y - 4, y + 4], CEILING - 0.5, lamp, { glow: true });
  }
  r.box([-104, -80, 118, 142], CEILING - 6, CEILING, "#fff1cf");

  // The bar. Shelves and a mirror on the wall, then room to stand and pour, then the counter and its stools.
  const brass = art.mat("#c9a24a", 0.08);
  r.box([-192, -78, SOUTH, 27], 0, 33, cherry);
  r.box([-193, -77, SOUTH, 28], 33, 35, "#1b1b20");
  r.board("n", SOUTH + 0.6, -191, -79, 35, 81, art.backBar(), { fit: true, light: 1.2 });
  for (const [z, seed] of [[35, 3], [50, 8], [65, 21]]) {
    if (z > 35) r.box([-191, -79, SOUTH, 21], z - 1.5, z, "#6b311a");
    r.board("n", 19, -189, -81, z, z + 13, art.bottles(seed), { fit: true, light: 1.15 });
  }
  r.board("n", SOUTH + 0.8, -164, -106, 81, 91.5, art.neon(), { fit: true, glow: true });
  r.box([WEST, -76, 54, 69], 0, 40, art.barFront());
  r.box([WEST, -73, 51, 73], 40, 43, "#1b1b20", "#2b2a30");
  r.box([WEST, -73, 72.6, 73.4], 40.4, 42.4, brass);
  r.box([-196, -78, 74, 75.6], 7, 8.6, brass);
  for (const x of [-190, -152, -114, -80]) r.box([x, x + 1.6, 69, 75.6], 7, 8.6, brass);
  // Taps on a brass tower, a tray to catch drips.
  r.box([-128, -98, 55, 70], 43, 43.7, "#8d9298", "#3a3d44");
  r.box([-117, -109, TAP_Y - 2, TAP_Y + 2], 43, 53, brass);
  r.box([-126, -100, TAP_Y - 2.4, TAP_Y + 2.4], 53, 57, brass);
  DRINKS.forEach(({ color }, i) => {
    const x = TAPS[i];
    r.box([x - 0.8, x + 0.8, TAP_Y + 2, TAP_Y + 6], 53, 54.6, "#d9dde2");
    r.box([x - 1.2, x + 1.2, TAP_Y - 1.2, TAP_Y + 1.2], 57, 64, color);
    r.box([x - 1.6, x + 1.6, TAP_Y - 1.6, TAP_Y + 1.6], 64, 66, "#f4efe4");
  });
  // Peanuts, coasters, glasses that are waiting and a stack of napkins.
  r.box([-170, -160, 58, 67], 43, 46, "#7a4a2a", "#d9a86a");
  for (const x of [-150, -86]) r.box([x - 3, x + 3, 62, 68], 43, 43.6, "#a8323a");
  for (const x of [-94, -89, -84]) r.box([x, x + 3.4, 54, 57.4], 43, 48.5, "#bcd0d8", "#dfeaee");
  r.box([-184, -177, 57, 64], 43, 47, "#f4efe4");
  // Lamps hanging over the counter.
  for (const x of [-168, -132, -96]) {
    r.box([x - 0.4, x + 0.4, 61.6, 62.4], 89, CEILING, black);
    r.box([x - 5, x + 5, 57, 67], 83, 88, "#1f5a46");
    r.box([x - 2, x + 2, 60, 64], 88, 89.5, brass);
    r.flat(false, [x - 4, x + 4, 58, 66], 82.8, lamp, { glow: true });
  }
  for (const x of [-172, -146, -120, -94]) {
    r.box([x - 5, x + 5, 79, 89], 0, 1.4, metal);
    r.box([x - 1, x + 1, 83, 85], 1.4, 27, brass);
    r.box([x - 4, x + 4, 80, 88], 10, 11, brass);
    r.box([x - 6.5, x + 6.5, 77.5, 90.5], 27, 31, "#8a1f2c", "#a82a38");
  }

  // Gym side: the treadmill, the fridge and everything along the wall.
  // The treadmill has its own corner, with room to walk between it and the bar stools.
  const [tx, ty] = [TREADMILL.x - 14, TREADMILL.y - 31];
  r.flat(true, [tx - 8, tx + 38, ty - 8, ty + 78], 0.4, art.mat("#2b2d33", 0.08));
  r.box([tx, tx + 28, ty, ty + 66], 0.5, 7, "#26272c", art.treadmillBelt());
  for (const x of [tx - 2, tx + 27]) {
    r.box([x, x + 3, ty + 57, ty + 62], 7, 48, metal);
    r.box([x + 0.4, x + 2.6, ty + 32, ty + 57], 42, 44, black);
  }
  r.box([tx - 4, tx + 33, ty + 56, ty + 68], 48, 53, black);
  r.add([tx - 2, ty + 68, 63], [33, 0, 0], [0, -8, -11], black, 1.1);
  r.box([-190, -168, 226, 248], 0, 34, "#8d8f92", "#6d6f73");
  r.board("s", NORTH - 0.6, -158, -138, 46, 80, art.panelDoor(), { fit: true });
  r.flat(true, [-134, -100, 208, 242], 0.4, art.mat("#5b2f8f"));
  for (const [x, y] of [[-66, 238], [-56, 242], [-46, 237]]) {
    r.box([x, x + 7, y, y + 2], 1, 2.4, metal);
    r.box([x - 2, x + 1, y - 1, y + 3], 0, 4, black);
    r.box([x + 6, x + 9, y - 1, y + 3], 0, 4, black);
  }
  r.legs([-36, -22, 230, 244], 52, "#17181c", 1.5);
  r.box([-36, -22, 230, 244], 22, 23, black);
  r.box([-38, -20, 228, 246], 52, 72, "#f3eee0");

  // Ping pong, with the column in front of it like at home.
  r.legs([4, 88, 124, 176], 29, "#1b1d22", 2.5);
  r.box([2, 90, 148, 151], 14, 16, "#b3202c");
  r.box([-8, 100, 120, 180], 28.5, 30, "#1e2230", art.tableTop());
  r.add([46, 120, 36], [0, 60, 0], [0, 0, -6], art.net(), 1.1, undefined, true);
  r.box([6, 12, 132, 138], 30, 30.8, "#26201f");
  r.box([1, 6, 134, 136], 30, 30.8, "#b98f63");
  r.box([30, 31.6, 160, 161.6], 30, 31.6, "#fff7ea");
  r.box([110, 124, 104, 118], 26, 29, "#2a1c18");
  r.legs([111, 123, 105, 117], 26, "#2a1c18", 1.8);
  r.box([112, 122, 106, 116], 10, 11, "#2a1c18");

  // Along the far wall: air purifier, the shelf of photos, the curtains.
  r.box([72, 90, 236, 246], 0, 24, "#e9ebec");
  r.box([98, 128, 240, 249], 0, 2, black);
  r.board("s", 240, 98, 128, 0, 78, art.shelf(), { fit: true });
  r.board("s", NORTH - 1, 140, 192, 2, 82, art.curtain("#4b423e", "#38302d", "#5b504b"), { fit: true });
  r.box([136, 196, 247, 248.5], 82, 83.5, black);

  // The living room.
  r.box([200, 278, NORTH - 3, NORTH], 38, 82, "#0b0c0f");
  r.board("s", NORTH - 3.3, 202, 276, 40, 80, art.mat("#15171d", 0.02), { light: 1.1 });
  r.box([198, 282, 232, 249], 0, 24, "#3b2417", "#4a2c1b");
  r.board("s", 231.6, 198, 282, 0, 24, art.stand(), { fit: true });
  r.box([222, 252, 236, 240], 24, 27, black);
  r.board("s", NORTH - 0.6, 288, 314, 30, 82, art.blinds(), { fit: true });
  r.board("s", NORTH - 0.8, 281, 287, 50, 60, art.mat("#141418"));
  r.board("w", EAST - 0.8, 214, 234, 48, 78, art.trophies(), { fit: true });
  r.board("w", EAST - 0.6, 116, 142, 36, 78, art.lighthouse(), { fit: true });
  r.box([286, 328, 164, 246], 0, 13, "#b98f63");
  r.box([284, 329, 162, 246], 13, 23, "#4d5043", "#585b4d");
  r.box([296, 322, 226, 242], 23, 28, "#5e6153");
  r.flat(true, [178, 282, 98, 196], 0.4, art.rug(), { fit: true });
  for (const [x, y] of [[214, 206], [238, 212], [270, 150]]) {
    r.box([x - 10, x + 10, y - 7, y + 7], 0, 13, "#1d3f5e", "#28557c");
    r.box([x - 7, x + 7, y - 10, y + 10], 0, 13, "#1a3a58", "#28557c");
  }
  r.legs([252, 274, 186, 204], 14, "#1c1d22", 1.5);
  r.box([250, 276, 184, 206], 14, 17, "#1d2348");
  r.add([250, 206, 36], [26, 0, 0], [0, -3, -20], art.mat("#232a58"), 1);
  // Two gray recliners: one looks at the TV, the other across the rug.
  const [sofa, seat] = ["#8f9094", "#9fa0a4"];
  r.box([194, 270, 62, 88], 0, 17, sofa, seat);
  r.box([194, 270, 54, 66], 0, 36, sofa, seat);
  for (const x of [188, 266]) r.box([x, x + 10, 56, 90], 0, 24, sofa, seat);
  r.board("w", 187.8, 70, 76, 14, 17, black);
  r.box([146, 172, 106, 178], 0, 17, sofa, seat);
  r.box([138, 150, 106, 178], 0, 36, sofa, seat);
  for (const y of [100, 174]) r.box([140, 174, y, y + 10], 0, 24, sofa, seat);
  r.box([152, 166, 112, 126], 17, 24, "#e7ded2");

  // Around the theater door.
  r.board("w", EAST - 0.6, DOOR.y1, DOOR.y1 + 3, 0, DOOR.z + 3, trim);
  r.board("w", EAST - 0.6, DOOR.y0 - 3, DOOR.y0, 0, DOOR.z + 3, trim);
  r.board("w", EAST - 0.6, DOOR.y0 - 3, DOOR.y1 + 3, DOOR.z, DOOR.z + 3, trim);
  r.board("w", EAST - 0.6, BATH.y1, BATH.y1 + 3, 0, BATH.z + 3, trim);
  r.board("w", EAST - 0.6, BATH.y0 - 3, BATH.y0, 0, BATH.z + 3, trim);
  r.board("w", EAST - 0.6, BATH.y0 - 3, BATH.y1 + 3, BATH.z, BATH.z + 3, trim);
  for (const { y0, y1, z } of [DOOR, BATH]) {
    r.board("s", y1, EAST, T_WEST, 0, z, trim);
    r.board("n", y0, EAST, T_WEST, 0, z, trim);
    r.flat(false, [EAST, T_WEST, y0, y1], z, trim);
  }
  r.board("w", EAST - 0.8, 10, 62, 79.5, 91.5, art.theaterSign(), { fit: true, glow: true });

  /* ---------- the theater ---------- */
  const t = new Builder();
  const plush = art.theaterWall();
  const carpet = art.carpet();
  t.flat(true, [T_WEST, T_EAST, T_SOUTH, T_NORTH], 0, carpet);
  t.flat(false, [T_WEST, T_EAST, T_SOUTH, T_NORTH], T_CEILING, art.starry(), { glow: true });
  t.board("s", T_NORTH, T_WEST, T_EAST, 0, T_CEILING, plush);
  t.board("n", T_SOUTH, T_WEST, T_EAST, 0, T_CEILING, plush);
  t.board("w", T_EAST, T_SOUTH, T_NORTH, 0, T_CEILING, art.mat("#1c0a10"));
  t.board("e", T_WEST, DOOR.y1, T_NORTH, 0, T_CEILING, plush);
  t.board("e", T_WEST, T_SOUTH, DOOR.y0, 0, T_CEILING, plush);
  t.board("e", T_WEST, DOOR.y0, DOOR.y1, DOOR.z, T_CEILING, plush);
  // Red curtains either side of the screen.
  const drape = art.curtain("#8a1523", "#5f0d18", "#a92534");
  t.board("w", T_EAST - 3, 104, T_NORTH, 4, 114, drape, { fit: true });
  t.board("w", T_EAST - 3, T_SOUTH, -32, 4, 114, drape, { fit: true });
  t.board("w", T_EAST - 4, T_SOUTH, T_NORTH, 107, T_CEILING, drape);
  t.box([T_EAST - 24, T_EAST - 4, T_SOUTH, T_NORTH], 0, 10, "#2a1712", "#3b2119");
  const bulb = art.mat("#ffcf7a", 0);
  for (const x of [397, 455, 513]) {
    t.box([x - 3, x + 3, T_NORTH - 4, T_NORTH], 64, 74, "#a47a32");
    t.box([x - 3, x + 3, T_SOUTH, T_SOUTH + 4], 64, 74, "#a47a32");
    t.board("s", T_NORTH - 4.3, x - 2, x + 2, 66, 73, bulb, { glow: true });
    t.board("n", T_SOUTH + 4.3, x - 2, x + 2, 66, 73, bulb, { glow: true });
  }
  MOVIES.forEach(({ poster }, i) => {
    const [x, tex, frame] = [POSTER_X[i], art.poster(poster), art.mat("#c9a24a", 0.08)];
    for (const [side, y] of [["s", T_NORTH - 0.6], ["n", T_SOUTH + 0.6]] as const) {
      const out = side === "s" ? 0.3 : -0.3;
      t.board(side, y + out, x - 2, x + 46, 26, 90, frame);
      t.board(side, y, x, x + 44, 28, 88, tex, { fit: true, light: 1.7 });
    }
  });
  // Two rows of recliners with an aisle down the middle.
  for (const [x, lift] of [[404, 8], [470, 0]]) {
    for (const side of [-1, 1]) {
      const inner = AISLE_Y + side * 16;
      const [y0, y1] = side > 0 ? [inner, inner + 76] : [inner - 76, inner];
      if (lift) t.box([x - 16, x + 34, y0 - 2, y1 + 2], 0, lift, "#2a0f18", carpet);
      for (let i = 0; i < 3; i += 1) {
        const y = y0 + 4 + i * 24;
        t.box([x - 6, x + 20, y, y + 20], lift, lift + 16, "#5e1420", "#7c1d2c");
        t.box([x - 12, x - 4, y, y + 20], lift, lift + 36, "#4d101a", "#7c1d2c");
      }
      for (let i = 0; i < 4; i += 1) t.box([x - 10, x + 20, y0 + i * 24, y0 + 4 + i * 24], lift, lift + 23, "#2a0b12", "#3b1019");
    }
  }
  t.board("e", T_WEST + 5, 84, 112, 0, 52, art.popcorn(), { fit: true });
  t.box([T_WEST, T_WEST + 4.8, 84, 112], 0, 52, "#a81e2a");

  /* ---------- the bathroom ---------- */
  const b = new Builder();
  const tiles = art.tileWall();
  const china = art.mat("#f4f5f2", 0.02);
  const chrome = art.mat("#b9c2c9", 0.08);
  b.flat(true, [B_WEST, B_EAST, B_SOUTH, B_NORTH], 0, art.tileFloor());
  b.flat(false, [B_WEST, B_EAST, B_SOUTH, B_NORTH], B_CEILING, white);
  b.board("s", B_NORTH, B_WEST, B_EAST, 0, B_CEILING, tiles);
  b.board("n", B_SOUTH, B_WEST, B_EAST, 0, B_CEILING, tiles);
  b.board("e", B_WEST, B_SOUTH, BATH.y0, 0, B_CEILING, tiles);
  b.board("e", B_WEST, BATH.y1, B_NORTH, 0, B_CEILING, tiles);
  b.board("e", B_WEST, BATH.y0, BATH.y1, BATH.z, B_CEILING, tiles);
  // The wall with the mirror is built around a hole. The room behind it is this one, backwards.
  b.board("w", B_EAST, B_SOUTH, GLASS.y0, 0, B_CEILING, tiles);
  b.board("w", B_EAST, GLASS.y1, B_NORTH, 0, B_CEILING, tiles);
  b.board("w", B_EAST, GLASS.y0, GLASS.y1, 0, GLASS.z0, china);
  b.board("w", B_EAST, GLASS.y0, GLASS.y1, GLASS.z1, B_CEILING, art.mat("#c9dcd6"));
  for (const [y0, y1, z0, z1] of [[70, 104, 36, 38], [70, 104, 74, 76], [70, 72, 36, 76], [102, 104, 36, 76]]) b.box([B_EAST - 1.5, B_EAST, y0, y1], z0, z1, "#8a5a34");
  b.box([B_EAST - 5, B_EAST, 76, 98], 78, 82, "#d9dde2");
  b.board("w", B_EAST - 5.2, 77, 97, 78.5, 81.5, lamp, { glow: true });
  // Sink.
  b.box([421, B_EAST, 70, 107], 0, 29, art.vanity());
  b.box([419, B_EAST, 69, 108], 29, 31, china);
  b.flat(true, [420, B_EAST, 70, 104], 31.1, art.basin(), { fit: true });
  b.box([435, 437, 86, 88], 31, 37, chrome);
  b.box([429, 437, 86, 88], 37, 38.4, chrome);
  for (const y of [82, 90]) b.box([434.5, 437.5, y, y + 2.4], 31, 33.4, chrome);
  b.box([434, 438, 73, 77], 31, 37, "#3f8fb8");
  b.box([435.4, 436.6, 74.4, 75.6], 37, 39.4, "#f4efe4");
  // Rubber duck.
  b.box([425, 431, 100, 105], 31, 34.4, "#ffd23f");
  b.box([425, 428.6, 101, 104], 34.4, 37.6, "#ffd23f");
  b.box([423.6, 425, 101.7, 103.3], 35, 36, "#f08a24");
  b.box([424.8, 425.6, 100.9, 101.6], 36, 36.8, "#17171b");
  // Toilet, its lid up against the tank.
  b.box([395, 415, 142, B_NORTH], 15, 36, china);
  b.box([394, 416, 141, B_NORTH], 36, 38, china);
  b.box([397, 400, 140.6, 142], 31, 32.4, chrome);
  b.box([400, 410, 126, 146], 0, 9, china);
  b.box([397, 413, 122, 142], 9, 15, china);
  b.board("s", 140.4, 397, 413, 15, 33, art.mat("#e3e6e2", 0.02));
  b.box([420, 424, 146, B_NORTH], 24, 28, "#fbfaf5");
  // Tub, rail and shower head.
  b.box([344, 434, B_SOUTH, 68], 0, 16, china);
  b.flat(true, [344, 434, B_SOUTH, 68], 16.1, art.tubTop(), { fit: true });
  b.box([B_WEST, B_EAST, 64.5, 65.5], 80, 81, chrome);
  b.box([411, 413, B_SOUTH, 54], 77, 78.4, chrome);
  b.box([408, 416, 50, 58], 74, 77, chrome);
  b.board("s", B_NORTH - 0.6, 352, 370, 34, 60, art.towel(), { fit: true });
  b.flat(true, [376, 416, 76, 106], 0.4, art.mat("#3f7f74", 0.12));
  b.flat(false, [378, 394, 90, 106], B_CEILING - 0.5, lamp, { glow: true });

  const props: Record<"room", Prop[]> = {
    room: [
      { tex: art.fan(), x: -152, y: 236, z: 0, scale: 1 },
      { tex: art.stepper(), x: -118, y: 226, z: 0, scale: 1.05 },
      { tex: art.bands(), x: -92, y: 238, z: 0, scale: 1.05 },
      { tex: art.floorLamp(), x: -76, y: 232, z: 0, scale: 1.05 },
      { tex: art.floorLamp(), x: 134, y: 240, z: 0, scale: 1.15 },
    ],
  };
  const solids: Rect[] = [
    [26, 36, 82, 92], [-193, -77, 14, 28], [-200, -73, 51, 73], [-179, -87, 77, 90], [TREADMILL.x - 18, TREADMILL.x + 19, TREADMILL.y - 31, TREADMILL.y + 37], [-190, -168, 226, 248], [-166, -82, 222, 250], [-72, -40, 236, 250], [-38, -20, 228, 246],
    [-8, 100, 120, 180], [110, 124, 104, 118], [72, 140, 236, 250], [198, 282, 230, 250], [284, 330, 162, 250], [204, 248, 198, 230],
    [262, 280, 142, 158], [250, 276, 184, 206], [188, 276, 54, 90], [138, 174, 100, 184],
  ];
  const theaterSolids: Rect[] = [
    [388, 438, 50, 132], [388, 438, -60, 22], [456, 490, 50, 132], [456, 490, -60, 22], [580, 604, -60, 132], [334, 340, 84, 112],
  ];
  const bathSolids: Rect[] = [[419, 440, 69, 108], [395, 416, 122, 150], [334, 440, 44, 68]];
  return { stairs: s.panels, room: r.panels, theater: t.panels, bath: b.panels, props: props.room, solids: { theater: [...solids, ...theaterSolids], bath: [...solids, ...bathSolids] } };
}

/** The same thing seen in the bathroom mirror. */
export const mirrored = <T extends Pick<Panel, "o" | "u" | "v" | "n">>(panel: T): T => ({
  ...panel,
  o: [2 * B_EAST - panel.o[0], panel.o[1], panel.o[2]],
  u: [-panel.u[0], panel.u[1], panel.u[2]],
  v: [-panel.v[0], panel.v[1], panel.v[2]],
  n: panel.n && [-panel.n[0], panel.n[1], panel.n[2]],
});

const inside = (x: number, y: number, [x0, x1, y0, y1]: Rect) => x > x0 && x < x1 && y > y0 && y < y1;
const BODY = 8;
/** Where he can stand. */
export function canStand(x: number, y: number, solids: Rect[], doorOpen: boolean, beyond: Beyond) {
  const door = beyond === "bath" ? BATH : DOOR;
  const free =
    inside(x, y, [-9, 9, BACK_Y + 6, SOUTH + 12]) ||
    inside(x, y, [WEST + BODY, EAST - BODY, SOUTH + BODY, NORTH - BODY]) ||
    (doorOpen && inside(x, y, [EAST - 12, T_WEST + 12, door.y0 + 7, door.y1 - 7])) ||
    inside(x, y, beyond === "bath" ? [B_WEST + BODY, B_EAST - BODY, B_SOUTH + BODY, B_NORTH - BODY] : [T_WEST + BODY, T_EAST - 30, T_SOUTH + BODY, T_NORTH - BODY]);
  return free && !solids.some(([x0, x1, y0, y1]) => inside(x, y, [x0 - BODY + 2, x1 + BODY - 2, y0 - BODY + 2, y1 + BODY - 2]));
}

export const zoneAt = (x: number, y: number, beyond: Beyond): Zone => (y < SOUTH ? (x > 100 ? "theater" : "stairs") : x > EAST + 2 ? beyond : "room");
export const floorAt = (y: number, zone: Zone) => (zone !== "stairs" ? 0 : y < TOP_Y ? TOP_Z : Math.max(0, (-y / RUN) * RISE));
