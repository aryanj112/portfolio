import { art, doorArt, mat } from "./basement-art";
import { Builder } from "./basement-world";
import { writeText } from "./drive-world";
import type { Indoor, Local } from "./indoor-scene";
import type { Ctx } from "./nook-pixels";

/** The trading floor, in inches. The door is at 0 and the bell is at the far end. */
const WIDE = 250;
const DEEP = 620;
const HIGH = 190;
type Rect = [x0: number, x1: number, y0: number, y1: number];
const POSTS: Rect[] = [[-170, -90, 190, 270], [90, 170, 190, 270], [-170, -90, 390, 470], [90, 170, 390, 470]];
const STAGE: Rect = [-90, 90, 560, DEEP];
const inside = (x: number, y: number, [x0, x1, y0, y1]: Rect, grow = 0) => x > x0 - grow && x < x1 + grow && y > y0 - grow && y < y1 + grow;
const onFloor = (x: number, y: number) => inside(x, y, [-WIDE + 14, WIDE - 14, 12, DEEP - 14]) && ![...POSTS, STAGE].some((solid) => inside(x, y, solid, 11));

const TRADERS: Local[] = [
  {
    id: "dex", name: "Dex, a trader", guard: false, x: 0, y: 150, yaw: Math.PI, look: { skin: "#c08a62", hair: "#1c1512", suit: "#1f7d78", tie: "#ffd257" },
    hello: "You look like somebody who hates long drives. See this? It's a teleporter. It drops you and your car at the start of the Golden Gate Bridge. Want to go?",
    asks: [
      { ask: "Yes! Send me and my car", reply: "Sold! Arms in, eyes shut, and think about fog.", beam: true },
      { ask: "Where did you get that?", reply: "I traded a guy two bagels and a parking spot for it. Best deal on this floor all year." },
      { ask: "Is it safe?", reply: "I sent my lunch to San Francisco this morning. It came back as sourdough. So, basically." },
      { ask: "What's the catch?", reply: "It only goes one way. If you want to come back, you're driving." },
    ],
  },
  {
    id: "gus", name: "Gus, 41 years on the floor", guard: false, x: -60, y: 330, yaw: 2.6, look: { skin: "#e3b592", hair: "#d8d4cc", suit: "#4a4f63", tie: "#a3252f" },
    hello: "Careful where you step, kid. That's forty years of paper.",
    asks: [
      { ask: "What do you trade?", reply: "Pigeons. Not real ones. I think. Nobody has ever asked to see one." },
      { ask: "Is it always this loud?", reply: "This is lunch. At four o'clock they ring the bell and grown men cry." },
      { ask: "How do I get to San Francisco?", reply: "Drive for three days, or go talk to Dex by the front door. He's got a gadget." },
    ],
  },
  {
    id: "nia", name: "Nia, on two phones", guard: false, x: 62, y: 330, yaw: -2.5, waves: true, look: { skin: "#8a5a3c", hair: "#17131a", suit: "#7a2f56", tie: "#f0e6cc" },
    hello: "Hold on. No, you hold on. No, not you, the other phone. Hi!",
    asks: [
      { ask: "Who are you talking to?", reply: "My left ear is buying hot dogs. My right ear is selling the same hot dogs. I'm up nine dollars." },
      { ask: "Can I help?", reply: "Yes. Look worried and point at that screen. Perfect. You're hired. You're fired. Great work." },
    ],
  },
  {
    id: "benny", name: "Benny, first day", guard: false, x: 200, y: 110, yaw: -2, look: { skin: "#f0c8a4", hair: "#8a5a2c", suit: "#35507a", tie: "#58c0a0" },
    hello: "Do you work here? Please say you work here. I pressed a button.",
    asks: [
      { ask: "What did the button do?", reply: "I think I own a ferry now." },
      { ask: "Just press it again", reply: "Okay. ...Now I own two ferries." },
    ],
  },
  { id: "a", name: "", guard: false, x: -200, y: 300, yaw: 1.4, patrol: [140, 520], look: { skin: "#c98f68", hair: "#2a1c16", suit: "#2f6f9a" }, hello: "", asks: [] },
  { id: "b", name: "", guard: false, x: 206, y: 420, yaw: -1.4, patrol: [170, 530], look: { skin: "#6b4630", hair: "#15110f", suit: "#c8683c" }, hello: "", asks: [] },
  { id: "c", name: "", guard: false, x: -130, y: 170, yaw: 0, waves: true, look: { skin: "#e8bd98", hair: "#b98a3e", suit: "#3c7a4a" }, hello: "", asks: [] },
  { id: "d", name: "", guard: false, x: 130, y: 370, yaw: 0.2, waves: true, look: { skin: "#d9a67e", hair: "#3a2a1c", suit: "#c9a24a" }, hello: "", asks: [] },
  { id: "e", name: "", guard: false, x: -130, y: 492, yaw: Math.PI, look: { skin: "#a9744e", hair: "#1c1512", suit: "#5a4a8a" }, hello: "", asks: [] },
  { id: "f", name: "", guard: false, x: 40, y: 520, yaw: 0.3, waves: true, look: { skin: "#f0c8a4", hair: "#5a3a20", suit: "#a3252f" }, hello: "", asks: [] },
];

const large = (ctx: Ctx, color: string, text: string, x: number, y: number, size: number) => {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(size, size);
  writeText(ctx, color, text, 0, 0);
  ctx.restore();
};
const [UP, DOWN, AMBER, NIGHT] = ["#4ff08a", "#ff6a5c", "#ffd257", "#0d1420"];

/** Every company in town, all made up. */
const STOCKS: [string, string, boolean][] = [
  ["BAGEL", "4.25", true], ["SLICE", "2.75", true], ["PIGEON", "0.08", false], ["HOTDOG", "3.50", true], ["FERRY", "9.10", false], ["CURLS", "88.8", true],
  ["SUBWAY RAT", "1.00", true], ["FOG", "12.4", false], ["VINYL", "33.3", true], ["SNOWMAN", "7.70", false],
];
function tape() {
  const parts = STOCKS.map(([name, price, up]) => ({ text: `${name} ${price}`, up }));
  const w = parts.reduce((sum, { text }) => sum + text.length * 8 + 26, 0);
  return art(w, 16, (r, ctx) => {
    r(NIGHT, 0, 0, w, 16);
    let x = 4;
    for (const { text, up } of parts) {
      large(ctx, up ? UP : DOWN, text, x, 3, 2);
      x += text.length * 8 + 2;
      for (let i = 0; i < 4; i += 1) r(up ? UP : DOWN, x + (up ? 3 - i : i), 5 + i, up ? i * 2 + 1 : 7 - i * 2, 1);
      x += 24;
    }
  });
}

const chart = (seed: number, up: boolean) =>
  art(96, 56, (r, ctx, random) => {
    r(NIGHT, 0, 0, 96, 56);
    for (let y = 10; y < 56; y += 11) r("#1c2a3c", 0, y, 96, 1);
    for (let x = 12; x < 96; x += 14) r("#1c2a3c", x, 0, 1, 56);
    let y = up ? 44 : 18;
    for (let x = 4; x < 90; x += 4) {
      const next = Math.max(14, Math.min(50, y + (random() - (up ? 0.66 : 0.34)) * 9));
      r(next < y ? UP : DOWN, x, Math.min(y, next), 3, Math.abs(next - y) + 2);
      r(next < y ? UP : DOWN, x + 1, Math.min(y, next) - 2, 1, Math.abs(next - y) + 6);
      y = next;
    }
    large(ctx, AMBER, STOCKS[seed % STOCKS.length][0].slice(0, 6), 4, 3, 1);
  }, seed);

const list = (seed: number) =>
  art(64, 52, (r, ctx, random) => {
    r(NIGHT, 0, 0, 64, 52);
    for (let i = 0; i < 6; i += 1) {
      const up = random() > 0.4;
      writeText(ctx, "#cfe3ff", STOCKS[(seed + i) % STOCKS.length][0].slice(0, 6), 3, 4 + i * 8);
      writeText(ctx, up ? UP : DOWN, `${1 + Math.floor(random() * 88)}.${Math.floor(random() * 9)}`, 40, 4 + i * 8);
    }
  }, seed);

function buildFloor() {
  const b = new Builder();
  const ticker = tape();
  const stone = art(120, HIGH, (r) => {
    r("#d8d0bc", 0, 0, 120, HIGH);
    r("#c5bda9", 0, HIGH - 40, 120, 40);
    r("#a59d8a", 0, HIGH - 42, 120, 2);
    r("#eae3d2", 6, 0, 16, HIGH);
    r("#b9b09b", 21, 0, 3, HIGH);
    r("#c9a24a", 0, 26, 120, 2);
  });
  // Paper all over the floor.
  const boards = art(160, 160, (r, _, random) => {
    r("#8a5f3a", 0, 0, 160, 160);
    for (let y = 0; y < 160; y += 10) {
      r("#6f4a2b", 0, y, 160, 1);
      r("#7a5232", (y * 7) % 150, y, 1, 10);
    }
    for (let i = 0; i < 46; i += 1) r(["#f4efe4", "#ffe9a0", "#cfe3ff"][i % 3], Math.floor(random() * 152), Math.floor(random() * 154), 5, 4);
  });
  const wood = mat("#5a3420", 0.08);
  const brass = mat("#c9a24a", 0.06);
  b.flat(true, [-WIDE, WIDE, 0, DEEP], 0, boards);
  b.flat(false, [-WIDE, WIDE, 0, DEEP], HIGH, mat("#e6dfcd", 0.04), { light: 0.85 });
  b.board("n", 0, -WIDE, WIDE, 0, HIGH, stone);
  b.board("s", DEEP, -WIDE, WIDE, 0, HIGH, stone);
  b.board("e", -WIDE, 0, DEEP, 0, HIGH, stone);
  b.board("w", WIDE, 0, DEEP, 0, HIGH, stone);
  b.board("n", 0.6, -28, 28, 0, 86, doorArt("#6b4a30", "#3b2415"), { fit: true });
  b.board("n", 0.7, -20, 20, 90, 106, art(35, 13, (r, ctx) => {
    r("#1d8a4a", 0, 0, 35, 13);
    large(ctx, "#eafff0", "EXIT", 2, 2, 2);
  }), { fit: true, glow: true });
  // Prices running around the whole room.
  for (const [side, at, from, to] of [["n", 1, -WIDE, WIDE], ["s", DEEP - 1, -WIDE, WIDE], ["e", -WIDE + 1, 0, DEEP], ["w", WIDE - 1, 0, DEEP]] as const) b.board(side, at, from, to, 128, 144, ticker, { glow: true });
  for (const [i, y] of [70, 220, 370, 520].entries()) {
    b.board("e", -WIDE + 0.8, y - 46, y + 46, 58, 112, chart(i + 3, i % 2 === 0), { fit: true, glow: true });
    b.board("w", WIDE - 0.8, y - 46, y + 46, 58, 112, chart(i + 11, i % 2 === 1), { fit: true, glow: true });
  }
  for (const x of [-170, 170]) b.board("s", DEEP - 0.8, x - 56, x + 56, 50, 116, chart(x > 0 ? 21 : 27, x > 0), { fit: true, glow: true });
  // The flag, over the bell.
  b.board("s", DEEP - 0.9, -62, 62, 62, 122, art(62, 30, (r) => {
    for (let y = 0; y < 30; y += 1) r(Math.floor(y / 2.31) % 2 ? "#f4efe4" : "#c8323c", 0, y, 62, 1);
    r("#2f4f8a", 0, 0, 26, 16);
    for (let y = 2; y < 15; y += 3) for (let x = 2 + (y % 2) * 2; x < 25; x += 4) r("#ffffff", x, y, 1, 1);
  }), { fit: true });
  b.box(STAGE, 0, 16, wood, "#7a4a2a");
  b.box([-34, 34, 566, 580], 16, 52, wood, "#8f6038");
  b.box([-5, 5, 568, 576], 52, 60, brass);
  b.board("s", 559.4, -44, 44, 3, 14, art(75, 11, (r, ctx) => {
    r("#c9a24a", 0, 0, 75, 11);
    writeText(ctx, "#3a180a", "RING AT FOUR", 14, 3);
  }), { fit: true });
  // Trading posts, with screens on every side.
  POSTS.forEach(([x0, x1, y0, y1], i) => {
    b.box([x0, x1, y0, y1], 0, 36, wood, "#8f6038");
    b.box([x0 + 12, x1 - 12, y0 + 12, y1 - 12], 36, 92, mat("#2b313d", 0.05));
    b.box([x0 - 4, x1 + 4, y0 - 4, y1 + 4], 100, 116, brass, "#e2bd62");
    for (const [x, y] of [[x0 + 14, y0 + 14], [x1 - 18, y0 + 14], [x0 + 14, y1 - 18], [x1 - 18, y1 - 18]]) b.box([x, x + 4, y, y + 4], 92, 100, brass);
    const [cx, cy] = [(x0 + x1) / 2, (y0 + y1) / 2];
    b.board("s", y0 + 11.4, cx - 26, cx + 26, 42, 88, list(i * 4 + 1), { fit: true, glow: true });
    b.board("n", y1 - 11.4, cx - 26, cx + 26, 42, 88, chart(i * 4 + 2, i % 2 === 0), { fit: true, glow: true });
    b.board("e", x1 - 11.4, cy - 26, cy + 26, 42, 88, list(i * 4 + 5), { fit: true, glow: true });
    b.board("w", x0 + 11.4, cy - 26, cy + 26, 42, 88, chart(i * 4 + 4, i % 2 === 1), { fit: true, glow: true });
    for (const [side, at, from, to] of [["s", y0 - 4.4, x0 - 4, x1 + 4], ["n", y1 + 4.4, x0 - 4, x1 + 4], ["e", x1 + 4.4, y0 - 4, y1 + 4], ["w", x0 - 4.4, y0 - 4, y1 + 4]] as const) b.board(side, at, from, to, 101, 115, ticker, { glow: true });
    // Phones and coffee on the counter.
    b.box([x0 + 2, x0 + 9, y0 + 2, y0 + 8], 36, 40, "#c8323c");
    b.box([x1 - 8, x1 - 4, y0 + 3, y0 + 7], 36, 41, "#f4efe4");
  });
  const lamp = mat("#fff3cf", 0);
  for (const y of [120, 330, 520]) for (const x of [-130, 0, 130]) b.flat(false, [x - 26, x + 26, y - 10, y + 10], HIGH - 1, lamp, { glow: true });
  return { panels: b.panels, tape: ticker };
}

export const WALL_STREET: Indoor = { build: buildFloor, people: TRADERS, free: onFloor, greeting: "Psst! You, with the car. Over here.", light: [1, 0.98, 0.94], gadget: "dex" };
