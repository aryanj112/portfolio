import { art, mat } from "./basement-art";
import { Builder } from "./basement-world";
import { writeText } from "./drive-world";
import type { Indoor, Local } from "./indoor-scene";

/** The market hall inside the Ferry Building, in inches: stalls down both sides, daylight from above. */
const WIDE = 165;
const DEEP = 780;
const HIGH = 210;
const STALL = 120;
const COUNTER = 84;
const stallAt = (i: number) => 90 + i * 220;

type Stall = { side: 1 | -1; spot: number; sign: string; color: string; goods: string[] };
const STALLS: Stall[] = [
  { side: -1, spot: 0, sign: "FOG CITY SOURDOUGH", color: "#c8683c", goods: ["#c9904a", "#b87a38", "#dba85e"] },
  { side: 1, spot: 0, sign: "PEARL OYSTERS", color: "#2f6f9a", goods: ["#cfd6da", "#aab4ba", "#f4efe4"] },
  { side: -1, spot: 1, sign: "GOAT HILL CHEESE", color: "#d9a43a", goods: ["#f2d36a", "#f4e8c0", "#e0a63a"] },
  { side: 1, spot: 1, sign: "KARL COFFEE", color: "#5a3a24", goods: ["#3b2415", "#f4efe4", "#7a4a2a"] },
  { side: -1, spot: 2, sign: "HAIGHT ST FLOWERS", color: "#a8437a", goods: ["#e85a8a", "#ffd257", "#b06ae0"] },
  { side: 1, spot: 2, sign: "SUNNY FARM FRUIT", color: "#3c8a5a", goods: ["#e8552e", "#ffa52e", "#9ac83c"] },
];

const PEOPLE: Local[] = [
  {
    id: "rosa", name: "Rosa, bread", guard: false, x: -118, y: 150, yaw: Math.PI / 2, look: { skin: "#d9a67e", hair: "#3a2a1c", suit: "#f4efe4", tie: "#c8683c" },
    hello: "Warm sourdough! Take a piece, nobody is counting. I am counting a little.",
    asks: [
      { ask: "What makes it sour?", reply: "The starter. Ours is older than the bridge. We named it Gary, and Gary is having a good week." },
      { ask: "Can I try some?", reply: "Here, the heel. Best part. Anyone who tells you different is hiding the heel from you." },
      { ask: "A guy sent his lunch here", reply: "So THAT'S whose sandwich landed in my dough. Tell Dex he owes me a loaf." },
    ],
  },
  {
    id: "pearl", name: "Pearl, oysters", guard: false, x: 118, y: 150, yaw: -Math.PI / 2, look: { skin: "#f0c8a4", hair: "#d8d4cc", suit: "#2f6f9a", tie: "#f4efe4" },
    hello: "First oyster? Don't think about it. Thinking is where people go wrong.",
    asks: [
      { ask: "Are they fresh?", reply: "They were in the water this morning. They still think they are." },
      { ask: "What do you know about Alcatraz?", reply: "I see lights out there some nights. Been closed since 1963. I shuck my oysters and I mind my business." },
    ],
  },
  {
    id: "otis", name: "Otis, cheese", guard: false, x: -118, y: 370, yaw: Math.PI / 2, look: { skin: "#8a5a3c", hair: "#17131a", suit: "#d9a43a", tie: "#5a3420" },
    hello: "Smell this one. Sorry. I should have warned you. Now smell this one.",
    asks: [
      { ask: "Which one is the best?", reply: "The one with ash on it. Looks like a rock, tastes like a holiday." },
      { ask: "Where is Goat Hill?", reply: "That's the old name for Potrero Hill. There were real goats. They ran the place, and rents were lower." },
    ],
  },
  {
    id: "june", name: "June, coffee", guard: false, x: 118, y: 370, yaw: -Math.PI / 2, look: { skin: "#e8bd98", hair: "#1c1512", suit: "#5a3a24", tie: "#f0e6cc" },
    hello: "It takes four minutes. That's not slow, that's San Francisco.",
    asks: [
      { ask: "Who is Karl?", reply: "The fog! He's a regular. Never orders, just stands in the doorway and makes everyone put a jacket on." },
      { ask: "Where should I go next?", reply: "Walk out to Rincon Park and look up at the Bay Bridge. Then grab a cable car. Not a red one. Trust me." },
    ],
  },
  {
    id: "wren", name: "Wren, flowers", guard: false, x: -118, y: 590, yaw: Math.PI / 2, look: { skin: "#f0c8a4", hair: "#a8437a", suit: "#3c7a4a", tie: "#ffd257" },
    hello: "You look like a sunflower person. Don't argue, it's a gift.",
    asks: [
      { ask: "What's in season?", reply: "Dahlias. The park grows a whole garden of them, as big as your head." },
      { ask: "I'm looking for something for my mom", reply: "These. And then call her. The flowers are optional, the call isn't." },
    ],
  },
  {
    id: "manny", name: "Manny, fruit", guard: false, x: 118, y: 590, yaw: -Math.PI / 2, look: { skin: "#a9744e", hair: "#2a1c16", suit: "#3c8a5a", tie: "#ffa52e" },
    hello: "Peach? Lean forward when you bite. I've seen good shirts lost.",
    asks: [
      { ask: "Where is it all from?", reply: "My cousin's farm, two hours over the bridge. I drive in at four every morning, just me and the lights." },
      { ask: "Is it always this busy?", reply: "Saturdays, you can't see the floor. A pigeon got in line once. He waited his turn." },
    ],
  },
  { id: "s1", name: "", guard: false, x: -28, y: 300, yaw: 0, patrol: [120, 690], look: { skin: "#c98f68", hair: "#5a3a20", suit: "#8a5aa8", tie: "#8a5aa8" }, hello: "", asks: [] },
  { id: "s2", name: "", guard: false, x: 34, y: 520, yaw: 0, patrol: [160, 710], look: { skin: "#f0c8a4", hair: "#b98a3e", suit: "#c8323c", tie: "#c8323c" }, hello: "", asks: [] },
  { id: "s3", name: "", guard: false, x: -52, y: 480, yaw: -1.3, look: { skin: "#6b4630", hair: "#15110f", suit: "#d9a441", tie: "#d9a441" }, hello: "", asks: [] },
];

const sign = (text: string, color: string) =>
  art(text.length * 4 + 9, 13, (r, ctx) => {
    r("#3a180a", 0, 0, text.length * 4 + 9, 13);
    r(color, 1, 1, text.length * 4 + 7, 11);
    writeText(ctx, "#fff8e4", text, 5, 4);
  });
const awning = (color: string) =>
  art(120, 20, (r) => {
    for (let i = 0; i < 10; i += 1) {
      r(i % 2 ? "#f4efe4" : color, i * 12, 0, 12, 16);
      r(i % 2 ? "#f4efe4" : color, i * 12 + 2, 16, 8, 4);
    }
    r("rgba(0,0,0,0.18)", 0, 14, 120, 2);
  });

function build() {
  const b = new Builder();
  const brick = art(96, 96, (r, _, random) => {
    r("#d9cdb6", 0, 0, 96, 96);
    for (let y = 0; y < 96; y += 8) {
      r("#c4b79e", 0, y, 96, 1);
      for (let x = (y / 8) % 2 ? 8 : 0; x < 96; x += 16) r("#c4b79e", x, y, 1, 8);
      if (random() > 0.4) r("#cfc0a4", Math.floor(random() * 80), y + 1, 14, 7);
    }
  });
  // Little tiles, with a border down the middle walk.
  const tiles = art(48, 48, (r) => {
    r("#cfc8ba", 0, 0, 48, 48);
    for (let y = 0; y < 48; y += 8) for (let x = 0; x < 48; x += 8) if ((x + y) % 16) r("#bdb4a3", x, y, 8, 8);
  });
  const steel = mat("#4d5a63", 0.05);
  const wood = mat("#8a5a34", 0.08);
  b.flat(true, [-WIDE, WIDE, 0, DEEP], 0, tiles);
  for (const x of [-62, 58]) b.flat(true, [x, x + 4, 20, DEEP - 20], 0.4, mat("#7a3b2c", 0.05));
  b.board("n", 0, -WIDE, WIDE, 0, HIGH, brick);
  b.board("e", -WIDE, 0, DEEP, 0, HIGH, brick);
  b.board("w", WIDE, 0, DEEP, 0, HIGH, brick);
  b.board("n", 0.6, -34, 34, 0, 92, art(34, 46, (r) => {
    r("#4d5a63", 0, 0, 34, 46);
    for (const x of [2, 18]) r("#ffe2b0", x, 3, 14, 26);
    for (const x of [2, 18]) r("#39444c", x, 31, 14, 12);
    r("#d9a43a", 15, 24, 1, 6);
    r("#d9a43a", 18, 24, 1, 6);
  }), { fit: true, light: 1.15 });
  b.board("n", 0.7, -20, 20, 98, 114, art(35, 13, (r, ctx) => {
    r("#1d8a4a", 0, 0, 35, 13);
    ctx.save();
    ctx.translate(2, 2);
    ctx.scale(2, 2);
    writeText(ctx, "#eafff0", "EXIT", 0, 0);
    ctx.restore();
  }), { fit: true, glow: true });
  // The far wall is one big window onto the bay, bridge and all.
  b.board("s", DEEP, -WIDE, WIDE, 0, HIGH, art(165, 105, (r) => {
    r("#d9cdb6", 0, 0, 165, 105);
    ["#8a74ac", "#d48a96", "#f6b082", "#ffd4a0"].forEach((color, i) => r(color, 12, 10 + i * 13, 141, 13));
    r("#4f7fae", 12, 62, 141, 33);
    for (let i = 0; i < 40; i += 1) r(i % 3 ? "#6d97bf" : "#ffd4a0", 14 + ((i * 37) % 130), 64 + ((i * 13) % 30), 6, 1);
    r("#a9b2bd", 12, 54, 141, 2);
    for (const x of [44, 104]) {
      r("#a9b2bd", x, 24, 3, 42);
      for (let k = 1; k < 30; k += 1) for (const way of [-1, 1]) if (x + way * k > 12 && x + way * k < 152) r("#8f99a5", x + way * k, 24 + Math.round(30 - 30 * (1 - k / 30) ** 2), 1, 1);
    }
    r("#f4efe4", 120, 60, 18, 5);
    r("#1f5a8a", 120, 63, 18, 1);
    for (const x of [12, 46, 81, 116, 151]) r("#4d5a63", x, 10, 2, 85);
    for (const y of [10, 40, 94]) r("#4d5a63", 12, y, 141, 2);
  }), { fit: true, glow: true });
  // Skylights the whole way, between steel arches.
  const glass = art(60, 60, (r) => {
    r("#f8c79a", 0, 0, 60, 60);
    r("#ffe0b8", 6, 4, 20, 52);
    for (const x of [0, 29, 58]) r("#4d5a63", x, 0, 2, 60);
    r("#4d5a63", 0, 0, 60, 2);
  });
  b.flat(false, [-WIDE, -70, 0, DEEP], HIGH, brick, { light: 0.72 });
  b.flat(false, [70, WIDE, 0, DEEP], HIGH, brick, { light: 0.72 });
  b.flat(false, [-70, 70, 0, DEEP], HIGH, glass, { glow: true });
  for (let y = 60; y < DEEP; y += 110) {
    b.box([-WIDE, WIDE, y, y + 5], HIGH - 12, HIGH - 5, steel);
    for (const x of [-WIDE + 1, WIDE - 7]) b.box([x, x + 6, y, y + 5], 0, HIGH - 12, steel);
  }
  for (const { side, spot, sign: name, color, goods } of STALLS) {
    const y0 = stallAt(spot);
    const y1 = y0 + STALL;
    const [front, back] = [side * COUNTER, side * (COUNTER + 18)];
    const [x0, x1] = side < 0 ? [back, front] : [front, back];
    b.box([x0, x1, y0, y1], 0, 36, wood, "#d8c49a");
    const facing = side < 0 ? ("e" as const) : ("w" as const);
    b.board(facing, front - side * 0.6, y0, y1, 4, 32, mat(color, 0.06));
    // Awning over the counter, sign above it.
    const lip = front - side * 6;
    b.board(facing, lip, y0 - 4, y1 + 4, 92, 108, awning(color), { fit: true });
    b.flat(false, side < 0 ? [-WIDE, lip, y0 - 4, y1 + 4] : [lip, WIDE, y0 - 4, y1 + 4], 107, mat(color, 0.04), { light: 0.7 });
    b.board(facing, lip - side * 0.6, y0 + 4, y1 - 4, 112, 126, sign(name, color), { fit: true, light: 1.2 });
    for (const y of [y0 - 3, y1]) b.box(side < 0 ? [lip, lip + 3, y, y + 3] : [lip - 3, lip, y, y + 3], 0, 108, steel);
    // Crates of whatever they sell, leaving room to see who is behind them.
    for (let i = 0; i < 4; i += 1) {
      const y = y0 + 4 + [0, 25, 66, 91][i];
      b.box([x0 + 2, x1 - 2, y, y + 22], 36, 41, "#a87a48", goods[i % goods.length]);
      for (let k = 0; k < 5; k += 1) b.box([x0 + 3 + (k % 2) * 7, x0 + 8 + (k % 2) * 7, y + 1 + k * 4, y + 5 + k * 4], 41, 44 + (k % 3), goods[(i + k) % goods.length]);
    }
    // Shelves behind.
    const wall = side * (WIDE - 1);
    for (const z of [48, 70]) for (let i = 0; i < 7; i += 1) b.board(facing, wall, y0 + 6 + i * 16, y0 + 17 + i * 16, z, z + 11, mat(goods[(i + z) % goods.length], 0.08));
    for (const z of [46, 68]) b.board(facing, wall - side * 0.4, y0, y1, z, z + 2, wood);
  }
  return { panels: b.panels, tape: null };
}

export const FERRY: Indoor = {
  build,
  people: PEOPLE,
  free: (x, y) => Math.abs(x) < COUNTER - 13 && y > 12 && y < DEEP - 14,
  greeting: "Smells like bread in here",
  light: [1, 0.96, 0.9],
};
