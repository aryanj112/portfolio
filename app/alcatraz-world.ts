import { CELL, HALL, PEOPLE } from "./alcatraz-people";
import { art, doorArt, mat } from "./basement-art";
import { Builder } from "./basement-world";
import { writeText } from "./drive-world";
import type { Ctx } from "./nook-pixels";

/** The cell house, in inches: a lobby, one very long hall of cells three floors high, and the mess hall at the end. */
export const DOOR_Y = -300;
export const CELLS = 12;
export const END = CELLS * CELL;
const DEEP = 82;
const FLOOR = 100;
const TOP = 312;
const LOBBY = 130;
/** Half as wide again as the hall behind it. */
const WIDE = 170;
const GATE = 34;
const ARCH = 44;
const MESS = { x: 260, south: END + 8, north: END + 360, high: 150 };
export const LAB = { x: MESS.x, y0: 1366, y1: 1408 };

type Rect = [x0: number, x1: number, y0: number, y1: number];
const BODY = 12;
/** Where he can walk: the rooms, and the openings between them. */
const FREE: Rect[] = [
  [-WIDE + BODY, WIDE - BODY, DOOR_Y + 10, -BODY],
  [-GATE + 6, GATE - 6, -20, 20],
  [-HALL + BODY, HALL - BODY, BODY, END - BODY],
  [-ARCH + 6, ARCH - 6, END - 20, MESS.south + 20],
  [-MESS.x + BODY, MESS.x - BODY, MESS.south + BODY, MESS.north - BODY],
];
const TABLES: Rect[] = [[-190, -30, 1420, 1450], [10, 150, 1420, 1450]];
const BENCHES: Rect[] = TABLES.flatMap(([x0, x1, y0, y1]): Rect[] => [[x0, x1, y0 - 30, y0 - 14], [x0, x1, y1 + 14, y1 + 30]]);
/** Straight ahead of the front door, so nobody walks past it. */
export const DESK: Rect = [-28, 28, -136, -112];
const COUNTER: Rect = [-250, -90, 1520, 1560];
const CABINETS: Rect = [120, 168, -60, -30];
const PEWS: Rect[] = [[-166, -146, -270, -170], [146, 166, -270, -170]];
const PILLARS: Rect[] = [[-127, -113, -222, -208], [113, 127, -222, -208]];
const SOLIDS = [CABINETS, ...PEWS, ...PILLARS, ...TABLES, ...BENCHES, DESK, COUNTER];
const inside = (x: number, y: number, [x0, x1, y0, y1]: Rect, grow = 0) => x > x0 - grow && x < x1 + grow && y > y0 - grow && y < y1 + grow;
export const canWalk = (x: number, y: number) => FREE.some((room) => inside(x, y, room)) && !SOLIDS.some((solid) => inside(x, y, solid, 9));

const big = (ctx: Ctx, color: string, text: string, x: number, y: number, size: number) => {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(size, size);
  writeText(ctx, color, text, 0, 0);
  ctx.restore();
};
const signs = (lines: string[], ink: string, paper: string, size = 1) => {
  const w = Math.max(...lines.map((line) => line.length)) * 4 * size + 7;
  return art(w, lines.length * 8 * size + 5, (r, ctx) => {
    r(ink, 0, 0, w, lines.length * 8 * size + 5);
    r(paper, 1, 1, w - 2, lines.length * 8 * size + 3);
    lines.forEach((line, i) => big(ctx, ink, line, Math.round((w - line.length * 4 * size + size) / 2), 4 + i * 8 * size, size));
  });
};

/** Green below, cream above, and years of neglect all over. */
const wall = (h: number, seed: number) =>
  art(160, h, (r, _, random) => {
    r("#c9c4ae", 0, 0, 160, h);
    r("#7f9a88", 0, h - 46, 160, 46);
    r("#5f7a6a", 0, h - 47, 160, 2);
    for (let i = 0; i < h * 4; i += 1) r(random() > 0.5 ? "rgba(255,255,240,0.07)" : "rgba(40,50,40,0.09)", Math.floor(random() * 160), Math.floor(random() * h), 3 + Math.floor(random() * 8), 1);
    for (let i = 0; i < 11; i += 1) {
      const [x, y] = [Math.floor(random() * 156), Math.floor(random() * h * 0.7)];
      r("rgba(116,74,44,0.28)", x, y, 2, 14 + Math.floor(random() * 30));
      r("#a39d88", (x * 3) % 150, h - 40 + (i * 7) % 30, 6 + (i % 5) * 2, 3 + (i % 3));
    }
  }, seed);
const concrete = () =>
  art(128, 128, (r, _, random) => {
    r("#8b8f8e", 0, 0, 128, 128);
    for (let i = 0; i < 700; i += 1) r(random() > 0.5 ? "rgba(255,255,255,0.06)" : "rgba(20,30,30,0.08)", Math.floor(random() * 128), Math.floor(random() * 128), 4 + Math.floor(random() * 10), 1);
    for (const at of [0, 64]) {
      r("#747877", at, 0, 1, 128);
      r("#747877", 0, at, 128, 1);
    }
  }, 5);

/** The front of one cell. On the ground floor you can see through the bars. */
const cellFront = (open: boolean, number: string) =>
  art(CELL, FLOOR, (r, ctx, random) => {
    if (!open) {
      r("#20242a", 0, 0, CELL, FLOOR);
      r("#2f353b", 14, 20, 72, 50);
      r("#4a4f52", 18, 62, 44, 6);
      if (random() > 0.55) {
        // Someone up there, looking down.
        r("#0f1115", 44, 34, 12, 12);
        r("#0f1115", 40, 46, 20, 30);
      }
    }
    r("#bdb8a2", 0, 0, 10, FLOOR);
    r("#bdb8a2", CELL - 10, 0, 10, FLOOR);
    r("#bdb8a2", 0, 0, CELL, 9);
    r("#a7a28d", 0, 8, CELL, 1);
    r("#8f8b78", 9, 9, 1, FLOOR);
    r("#8f8b78", CELL - 10, 9, 1, FLOOR);
    r("#6d8a78", 0, FLOOR - 5, 10, 5);
    r("#6d8a78", CELL - 10, FLOOR - 5, 10, 5);
    for (let x = 13; x < CELL - 11; x += 7) {
      r("#59636a", x, 9, 2, FLOOR);
      r("#8d989e", x, 9, 1, FLOOR);
    }
    for (const y of [9, 38, 66, FLOOR - 3]) r("#59636a", 10, y, CELL - 20, 3);
    // The sliding door and its lock.
    r("#48525a", 34, 9, 3, FLOOR);
    r("#48525a", 66, 9, 3, FLOOR);
    r("#39424a", 62, 48, 9, 12);
    r("#c9a24a", 65, 52, 3, 4);
    r("#2c3035", 40, 1, 21, 7);
    writeText(ctx, "#f0ead6", number, 43, 2);
  }, number.charCodeAt(number.length - 1) * 13 + number.charCodeAt(0));

const cellBack = (seed: number, strange: boolean) =>
  art(CELL, FLOOR, (r, ctx, random) => {
    r("#8f9486", 0, 0, CELL, FLOOR);
    r("#66776c", 0, 56, CELL, 44);
    for (let i = 0; i < 160; i += 1) r("rgba(20,24,20,0.12)", Math.floor(random() * CELL), Math.floor(random() * FLOOR), 6, 1);
    r("#d8dad6", 66, 62, 16, 8);
    r("#aeb2ae", 70, 70, 8, 6);
    r("#d8dad6", 68, 82, 13, 18);
    r("#5a5f66", 12, 42, 34, 2);
    ["#b3402c", "#3d6a8a", "#c9a24a", "#4f7a4a"].forEach((color, i) => r(color, 14 + i * 5, 33 + (i % 2), 4, 9 - (i % 2)));
    // Days, scratched into the wall.
    for (let i = 0; i < 4 + (seed % 5); i += 1) {
      for (let k = 0; k < 4; k += 1) r("#dcd8c6", 54 + (i % 4) * 11 + k * 2, 16 + Math.floor(i / 4) * 9, 1, 6);
      r("#dcd8c6", 53 + (i % 4) * 11, 19 + Math.floor(i / 4) * 9, 9, 1);
    }
    if (strange) big(ctx, "#58f07a", "HELP", 14, 14, 2);
  }, seed);

const railing = () =>
  art(100, 34, (r) => {
    for (const y of [0, 16]) {
      r("#6b7479", 0, y, 100, 2);
      r("#9aa4a8", 0, y, 100, 1);
    }
    for (let x = 0; x < 100; x += 10) r("#59636a", x, 0, 1, 34);
    for (const x of [0, 50]) r("#59636a", x, 0, 3, 34);
  });

const steelDoor = () =>
  art(42, 84, (r, ctx) => {
    r("#5c656c", 0, 0, 42, 84);
    r("#79848b", 1, 1, 40, 2);
    r("#454d53", 3, 5, 36, 76);
    r("#5c656c", 4, 6, 34, 74);
    r("#1d2a22", 11, 14, 20, 14);
    r("#48f074", 13, 16, 16, 10);
    r("#b6ffc8", 15, 17, 4, 7);
    r("#f0c648", 4, 40, 34, 11);
    for (let x = 4; x < 38; x += 8) r("#17181c", x, 40, 4, 11);
    r("#17181c", 33, 58, 3, 9);
    big(ctx, "#e8e4d4", "D", 17, 58, 3);
  });
const mugshots = () =>
  art(70, 40, (r) => {
    r("#6b4a2e", 0, 0, 70, 40);
    r("#b98f63", 2, 2, 66, 36);
    PEOPLE.filter(({ guard }) => !guard).slice(0, 6).forEach(({ look }, i) => {
      const [x, y] = [5 + (i % 3) * 21, 4 + Math.floor(i / 3) * 17];
      r("#f4efe4", x, y, 17, 15);
      r("#8d989e", x + 1, y + 1, 15, 11);
      r(look.skin, x + 5, y + 4, 7, 7);
      r(look.hair, x + 5, y + 3, 7, 2);
      r("#17131a", x + 6, y + 7, 1, 1);
      r("#17131a", x + 10, y + 7, 1, 1);
    });
  });
const clock = () =>
  art(20, 20, (r) => {
    r("#17181c", 3, 0, 14, 20);
    r("#17181c", 0, 3, 20, 14);
    r("#f4efe4", 4, 2, 12, 16);
    r("#f4efe4", 2, 4, 16, 12);
    r("#17181c", 9, 4, 2, 7);
    r("#17181c", 9, 9, 6, 2);
  });

/** Scratched into the paint by someone in a hurry. */
const scrawl = (lines: string[]) => {
  const w = Math.max(...lines.map((line) => line.length)) * 8 + 10;
  return art(w, lines.length * 17 + 14, (r, ctx, random) => {
    lines.forEach((line, i) => {
      for (const [dx, dy, ink] of [[1, 1, "rgba(30,4,6,0.7)"], [0, 0, "#8e1620"]] as const) [...line].forEach((letter, k) => big(ctx, ink, letter, 3 + k * 8 + dx, 2 + i * 17 + dy + ((k * 7 + i) % 3), 2));
    });
    for (let i = 0; i < w / 9; i += 1) r("#8e1620", Math.floor(random() * w), lines.length * 17 - 5, 1, 4 + Math.floor(random() * 12));
  }, lines[0].length);
};

export function buildAlcatraz() {
  const b = new Builder();
  const lobbyWall = wall(LOBBY, 3);
  const hallWall = wall(TOP, 9);
  const messWall = wall(MESS.high, 15);
  const floor = concrete();
  const ceiling = mat("#a9a797", 0.05);
  const steel = mat("#59636a", 0.05);
  const dark = mat("#30363b", 0.05);
  const wood = mat("#7a4f2e", 0.08);
  const lamp = mat("#fff3cf", 0);
  const exit = signs(["EXIT"], "#eafff0", "#1d8a4a", 3);

  /* ---------- lobby ---------- */
  b.flat(true, [-WIDE, WIDE, DOOR_Y, 0], 0, floor);
  b.flat(false, [-WIDE, WIDE, DOOR_Y, 0], LOBBY, ceiling, { light: 0.8 });
  b.board("n", DOOR_Y, -WIDE, WIDE, 0, LOBBY, lobbyWall);
  b.board("n", DOOR_Y + 0.6, -26, 26, 0, 84, doorArt("#6b4a30", "#3b2415"), { fit: true });
  b.board("n", DOOR_Y + 0.7, -20, 20, 88, 105, exit, { fit: true, glow: true });
  b.board("e", -WIDE, DOOR_Y, 0, 0, LOBBY, lobbyWall);
  b.board("w", WIDE, DOOR_Y, 0, 0, LOBBY, lobbyWall);
  b.board("s", -4, -WIDE, -GATE, 0, LOBBY, lobbyWall);
  b.board("s", -4, GATE, WIDE, 0, LOBBY, lobbyWall);
  b.board("s", -4, -GATE, GATE, 86, LOBBY, lobbyWall);
  b.board("s", -4.6, -31, 31, 89, 105, signs(["CELL HOUSE"], "#f4efe4", "#39424a", 1), { fit: true, light: 1.2 });
  b.board("e", -GATE, -4, 4, 0, 86, steel);
  b.board("w", GATE, -4, 4, 0, 86, steel);
  // The gate, left wide open.
  b.add([-GATE, 4, 86], [0, 54, 0], [0, 0, -86], art(54, 86, (r) => {
    for (let x = 0; x < 54; x += 7) r("#59636a", x, 0, 2, 86);
    for (const y of [0, 28, 56, 83]) r("#6b7479", 0, y, 54, 3);
  }), 1);
  b.box(DESK, 0, 31, wood, "#8f6038");
  b.box([-20, -6, -132, -120], 31, 32, "#f4efe4");
  b.box([12, 24, -128, -116], 31, 42, dark);
  b.board("s", -128.4, 13, 23, 33, 41, signs(["OFF"], "#30363b", "#58c0a0"), { fit: true, glow: true });
  b.box([2, 8, -132, -127], 31, 36, "#c8323c");
  b.board("s", -136.6, -22, 22, 10, 25, signs(["VISITORS", "NONE"], "#f4efe4", "#39424a"), { fit: true, light: 1.2 });
  b.box(CABINETS, 0, 56, steel, dark);
  for (const z of [6, 24, 42]) for (const x of [121, 145]) b.board("s", -60.6, x, x + 22, z, z + 13, mat("#6f7a81", 0.05));
  for (const pew of PEWS) b.box(pew, 0, 18, wood);
  b.board("e", -WIDE + 0.6, -150, -70, 44, 90, mugshots(), { fit: true, light: 1.15 });
  b.board("s", -4.6, 48, 116, 48, 84, signs(["DO NOT TALK", "TO THE", "PRISONERS"], "#b3202c", "#f4efe4"), { fit: true, light: 1.15 });
  b.board("s", -4.6, -112, -48, 50, 78, signs(["CLOSED", "SINCE 1963"], "#2c3035", "#e6dcc0"), { fit: true, light: 1.15 });
  b.board("w", WIDE - 0.6, -190, -120, 40, 84, scrawl(["GO", "BACK"]), { fit: true });
  for (const x of [-120, 120]) b.box([x - 7, x + 7, -222, -208], 0, LOBBY, "#8b8f8e");
  for (const y of [-240, -110]) b.flat(false, [-50, 50, y, y + 24], LOBBY - 1, lamp, { glow: true });

  /* ---------- the hall ---------- */
  for (let y = 0; y < END; y += 50) {
    // Pools of light under the lamps.
    const light = 0.88 + 0.2 * Math.cos(((y + 25 - 100) / 200) * Math.PI * 2);
    b.flat(true, [-HALL, HALL, y, y + 50], 0, floor, { light });
  }
  b.flat(true, [-6, 6, 60, END - 60], 0.4, mat("#c9a24a", 0.1), { light: 0.8 });
  b.flat(false, [-HALL, HALL, 0, END], TOP, ceiling, { light: 0.6 });
  b.flat(false, [-34, 34, 40, END - 40], TOP - 1, art(68, 60, (r) => {
    r("#8fa6c8", 0, 0, 68, 60);
    r("#b9c8dc", 4, 6, 26, 48);
    for (const x of [0, 32, 64]) r("#4a5258", x, 0, 4, 60);
    r("#4a5258", 0, 0, 68, 4);
  }), { glow: true });
  for (const [from, to, low] of [[-HALL, -GATE, 0], [GATE, HALL, 0], [-GATE, GATE, 86]]) b.board("n", 4, from, to, low, TOP, hallWall);
  b.board("n", 4.6, -26, 26, 92, 114, exit, { fit: true, glow: true });
  for (const [from, to, low] of [[-HALL, -ARCH, 0], [ARCH, HALL, 0], [-ARCH, ARCH, 96]]) b.board("s", END, from, to, low, TOP, hallWall);
  b.board("s", END - 0.6, 48, 106, 34, 76, scrawl(["IT ONLY", "MOVES IN", "THE DARK"]), { fit: true });
  b.board("s", END - 0.6, -106, -50, 40, 72, scrawl(["DONT", "SLEEP"]), { fit: true });
  b.board("s", END - 0.6, -34, 34, 102, 118, signs(["MESS HALL"], "#f4efe4", "#39424a"), { fit: true, light: 1.2 });
  b.board("s", END - 0.6, -14, 14, 132, 160, clock(), { fit: true, light: 1.2 });
  const back = railing();
  const strange = new Set(PEOPLE.filter(({ look }) => look.glowing).map(({ x, y }) => `${Math.sign(x)}${Math.floor(y / CELL)}`));
  for (const side of [-1, 1] as const) {
    const front = side * HALL;
    const [facing, rear] = side < 0 ? (["e", "e"] as const) : (["w", "w"] as const);
    const far = side * (HALL + DEEP);
    const [x0, x1] = side < 0 ? [far, front] : [front, far];
    for (let cell = 0; cell < CELLS; cell += 1) {
      const [y0, y1] = [cell * CELL, (cell + 1) * CELL];
      const odd = strange.has(`${side}${cell}`);
      const name = (floorAt: number) => `${side < 0 ? "B" : "C"}${floorAt}${String(cell + 1).padStart(2, "0")}`;
      b.board(facing, front, y0, y1, 0, FLOOR, cellFront(true, name(1)), { fit: true });
      b.board(rear, far, y0, y1, 0, FLOOR, cellBack(cell * 7 + side + 3, odd), { fit: true, light: 0.62 });
      b.board("n", y0 + 0.1, x0, x1, 0, FLOOR, mat("#7c8478", 0.07), { light: 0.55 });
      b.board("s", y1 - 0.1, x0, x1, 0, FLOOR, mat("#7c8478", 0.07), { light: 0.5 });
      b.flat(true, [x0, x1, y0, y1], 0.1, floor, { light: 0.55 });
      b.flat(false, [x0, x1, y0, y1], FLOOR - 1, ceiling, { light: 0.4 });
      // A bunk along one wall.
      const [bx0, bx1] = side < 0 ? [far, far + 58] : [far - 58, far];
      b.box([bx0, bx1, y0 + 2, y0 + 24], 14, 17, "#4a5258");
      b.box([bx0 + 1, bx1 - 1, y0 + 3, y0 + 23], 17, 21, "#8f8a78", "#a8a390");
      if (odd) {
        // Somebody left a tray of something green.
        const tray = far - side * 14;
        b.box([tray - 6, tray + 6, y0 + 76, y0 + 90], 26, 27, "#aeb6ba");
        for (const at of [79, 85]) b.board(facing, tray - side * 3, y0 + at, y0 + at + 3, 27, 35, mat("#58f07a", 0), { glow: true });
      }
      for (const level of [1, 2]) {
        const z = level * FLOOR + 6;
        b.board(facing, front, y0, y1, z, z + FLOOR, cellFront(false, name(level + 1)), { fit: true, light: 0.92 - level * 0.1 });
        // The walkway in front of it.
        const lip = front - side * 24;
        b.board(facing, lip, y0, y1, z - 6, z, steel);
        b.board(facing, lip, y0, y1, z, z + 34, back, { fit: true });
      }
    }
    for (const level of [1, 2]) {
      const z = level * FLOOR;
      b.flat(false, side < 0 ? [front, front + 24, 0, END] : [front - 24, front, 0, END], z, dark, { light: 0.7 });
    }
  }
  for (let y = 100; y < END; y += 200) {
    b.box([-0.5, 0.5, y - 0.5, y + 0.5], 236, TOP, dark);
    b.box([-11, 11, y - 11, y + 11], 228, 236, "#2f5a48");
    b.flat(false, [-10, 10, y - 10, y + 10], 227.6, lamp, { glow: true });
  }

  /* ---------- the mess hall ---------- */
  const { x, south, north, high } = MESS;
  b.flat(true, [-ARCH, ARCH, END, south], 0, floor);
  b.board("e", -ARCH, END, south, 0, 96, steel);
  b.board("w", ARCH, END, south, 0, 96, steel);
  b.flat(true, [-x, x, south, north], 0, floor);
  b.flat(false, [-x, x, south, north], high, ceiling, { light: 0.75 });
  for (const [from, to, low] of [[-x, -ARCH, 0], [ARCH, x, 0], [-ARCH, ARCH, 96]]) b.board("n", south, from, to, low, high, messWall);
  b.board("n", south + 0.6, -26, 26, 102, 124, exit, { fit: true, glow: true });
  b.board("s", north, -x, x, 0, high, messWall);
  b.board("e", -x, south, north, 0, high, messWall);
  b.board("w", x, south, north, 0, high, messWall);
  for (const [x0, x1, y0, y1] of TABLES) {
    b.box([x0, x1, y0, y1], 27, 30, "#8d9298", "#aab0b5");
    for (const at of [x0 + 12, x1 - 18]) b.box([at, at + 6, y0 + 12, y1 - 12], 0, 27, steel);
  }
  for (const [x0, x1, y0, y1] of BENCHES) {
    b.box([x0, x1, y0, y1], 15, 18, wood);
    for (const at of [x0 + 12, x1 - 16]) b.box([at, at + 4, y0 + 4, y1 - 4], 0, 15, steel);
  }
  for (const at of [-108, 54, -160, 110]) {
    b.box([at, at + 18, 1424, 1436], 30, 31, "#c9a878");
    b.box([at + 2, at + 8, 1427, 1433], 31, 35, "#58d870");
    b.box([at + 11, at + 16, 1427, 1433], 31, 33, "#d9a86a");
  }
  b.box(COUNTER, 0, 38, "#a9b0b4", "#d3d8da");
  for (const [at, color] of [[-236, "#7a4a2a"], [-196, "#58d870"], [-156, "#d9a43a"], [-116, "#b3402c"]] as const) b.box([at, at + 24, 1526, 1546], 38, 42, "#59636a", color);
  b.board("s", north - 0.6, -220, -130, 76, 110, signs(["TODAY", "GREEN JELLO"], "#f4efe4", "#2c4a3a", 1), { fit: true, light: 1.2 });
  b.board("s", north - 0.6, 60, 170, 62, 96, signs(["NOTHING IS", "HAPPENING HERE"], "#b3202c", "#f4efe4"), { fit: true, light: 1.15 });
  for (const at of [-170, 0, 170]) b.flat(false, [at - 30, at + 30, 1370, 1394], high - 1, lamp, { glow: true });
  b.board("e", -MESS.x + 0.6, 1290, 1400, 46, 92, scrawl(["THEY HEAR", "EVERYTHING"]), { fit: true });
  // D block. Shut, for now.
  b.board("w", x - 0.6, LAB.y0, LAB.y1, 0, 84, steelDoor(), { fit: true, light: 1.1 });
  b.board("w", x - 0.8, LAB.y0 + 13, LAB.y0 + 29, 58, 68, art(16, 10, (r) => {
    r("#48f074", 0, 0, 16, 10);
    r("#b6ffc8", 9, 1, 4, 7);
  }), { fit: true, glow: true });
  b.flat(true, [x - 46, x - 1, LAB.y0 - 4, LAB.y1 + 4], 0.5, mat("#5a9c70", 0.08));
  return b.panels;
}
