import { art, mat } from "./basement-art";
import { writeText } from "./drive-world";
import type { Tex } from "./nyc-render";
import type { Panel, Vec } from "./room-render";

/** Something to say, and what comes back. `secret` is what nobody is supposed to hear. */
export type Line = { ask: string; reply: string; secret?: boolean; then?: Line[] };
type Look = { skin: string; hair: string; glowing?: boolean; number?: string };
export type Person = {
  id: string; name: string; guard: boolean;
  x: number; y: number; yaw: number;
  /** Walks up and down between here and there. */
  patrol?: [from: number, to: number];
  sits?: boolean;
  look: Look;
  hello: string;
  asks: Line[];
};

/** The middle of a ground floor cell, behind its bars. */
export const CELL = 100;
export const HALL = 110;
const inCell = (side: 1 | -1, cell: number) => ({ x: side * (HALL + 19), y: cell * CELL + 50, yaw: (-side * Math.PI) / 2 });

export const PEOPLE: Person[] = [
  {
    id: "reyes", name: "Officer Reyes", guard: true, x: 66, y: -122, yaw: -Math.PI / 2, look: { skin: "#b9805a", hair: "#2a1c16" },
    hello: "Whoa whoa whoa. Where did you come from?",
    asks: [
      {
        ask: "I thought this was abandoned", reply: "Yes, it is. That's what the sign says. But this is a secret operation, so you never saw me.",
        then: [
          { ask: "What kind of operation?", reply: "The secret kind. It's in the name." },
          { ask: "Can I look around?", reply: "Five minutes. Stay in the hall, and do NOT talk to the prisoners." },
        ],
      },
      { ask: "I swam here", reply: "In that water? In December? ...Okay, I respect that." },
      { ask: "Who else is here?", reply: "Nobody. It's abandoned. Ignore the guy in cell four." },
    ],
  },
  {
    id: "dunn", name: "Officer Dunn", guard: true, x: 34, y: 420, yaw: 0, patrol: [260, 930], look: { skin: "#e2b08c", hair: "#8a5a2c" },
    hello: "Keep it moving. Nothing to see in here.",
    asks: [
      {
        ask: "Isn't this place abandoned?", reply: "Yes it is. Since 1963. This is a secret operation, so officially I'm at home right now.",
        then: [
          { ask: "Why are there prisoners?", reply: "What prisoners? Oh. Those prisoners. Next question." },
          { ask: "Does it pay well?", reply: "Officially I'm not paid at all. It's a problem." },
        ],
      },
      { ask: "What's upstairs?", reply: "More of nothing. Three floors of nothing." },
    ],
  },
  {
    id: "park", name: "Sergeant Park", guard: true, x: 226, y: 1342, yaw: -Math.PI / 2, look: { skin: "#d9a67e", hair: "#15131a" },
    hello: "Step away from the steel door, please.",
    asks: [
      { ask: "What's behind the door?", reply: "Storage." , then: [{ ask: "Why is it glowing green?", reply: "It's very well lit storage." }] },
      { ask: "I thought this was abandoned", reply: "It is. Secret operation. Eat your lunch and forget this." },
    ],
  },
  {
    id: "marcus", name: "Marcus, 0117", guard: false, ...inCell(-1, 3), look: { skin: "#8a5a3c", hair: "#17131a", glowing: true, number: "0117" },
    hello: "Psst. You're not one of them. Come closer.",
    asks: [
      { ask: "Are you okay?", reply: "I haven't slept in nine days. And I'm not even tired. That's not normal, right?" },
      { ask: "What do they do to you?", reply: "They're experimenting on us, man. Needles, every night. Look at my eyes. They didn't use to glow.", secret: true },
    ],
  },
  {
    id: "sal", name: "Old Sal, 0042", guard: false, ...inCell(1, 5), look: { skin: "#e4b898", hair: "#d8d8d8", glowing: true, number: "0042" },
    hello: "Shh. Keep your voice down, kid. The walls have microphones.",
    asks: [
      { ask: "Is that spoon floating?", reply: "Yeah. It does that now. Forks too. Soup night is a disaster." },
      { ask: "How did that happen?", reply: "Experiments. They put something in my arm, and now metal comes when I call it. I just wanted to do my time.", secret: true },
    ],
  },
  {
    id: "theo", name: "Theo, 0203", guard: false, ...inCell(-1, 9), look: { skin: "#c78f68", hair: "#5a2f1c", glowing: true, number: "0203" },
    hello: "You walked in 61 steps ago. I counted. I can hear everything now.",
    asks: [
      { ask: "Everything?", reply: "Your heart is going really fast. You should drink more water." },
      { ask: "Since when can you do that?", reply: "Since they started experimenting on me. They told me it was vitamins.", secret: true },
    ],
  },
  {
    id: "cookie", name: "Cookie, 0088", guard: false, ...inCell(1, 1), look: { skin: "#f0c8a6", hair: "#a8432c", number: "0088" },
    hello: "A visitor! Did you bring snacks?",
    asks: [
      { ask: "What are you in for?", reply: "I borrowed a cable car. The whole thing. It didn't fit in my garage." },
      { ask: "What's going on in here?", reply: "I don't know anything. Go ask the ones whose eyes glow." },
    ],
  },
  {
    id: "lou", name: "Lefty Lou, 0151", guard: false, ...inCell(1, 8), look: { skin: "#a56c48", hair: "#2a2024", number: "0151" },
    hello: "If you see a spoon and a tunnel, no you didn't.",
    asks: [
      { ask: "Are you digging out?", reply: "Eleven years with a spoon. Then old Sal took my spoon. With his mind." },
      { ask: "Why are you called Lefty?", reply: "I always turn left. That's how they caught me." },
    ],
  },
  {
    id: "benny", name: "Benny, 0099", guard: false, x: -100, y: 1398, yaw: 0, sits: true, look: { skin: "#d49a72", hair: "#3a2a1c", number: "0099" },
    hello: "Don't eat the green jello.",
    asks: [
      { ask: "Why not?", reply: "It hummed at me." },
      { ask: "How's the food?", reply: "Mondays are fine. On Tuesdays they watch you eat and write things down." },
    ],
  },
  {
    id: "gus", name: "Gus, 0130", guard: false, x: 62, y: 1398, yaw: 0, sits: true, look: { skin: "#7a4e36", hair: "#17131a", number: "0130" },
    hello: "You're new. No stripes. Lucky.",
    asks: [
      { ask: "Did they do anything to you?", reply: "Not yet. My turn is Thursday. Ask Marcus or Theo what happens on Thursdays." },
      { ask: "How do I get out of here?", reply: "Same way you came in, front door. If you hear the alarm, run." },
    ],
  },
];

/* ---------- bodies ---------- */

type Part = { x: [number, number]; y: [number, number]; z: [number, number]; tex: Tex; front?: Tex; back?: Tex; limb?: "legL" | "legR" | "armL" | "armR"; glow?: boolean };
const HIP = 32;
const SHOULDER = 55;

function face({ skin, hair, glowing }: Look, guard: boolean) {
  return art(11, 12, (r) => {
    r(skin, 0, 0, 11, 12);
    if (!guard) r(hair, 0, 0, 11, 2);
    r(hair, 2, 3, 2, 1);
    r(hair, 7, 3, 2, 1);
    r("#ffffff", 2, 5, 2, 2);
    r("#ffffff", 7, 5, 2, 2);
    r(glowing ? "#3dff6e" : "#1b1420", 2, 5, glowing ? 2 : 1, 2);
    r(glowing ? "#3dff6e" : "#1b1420", 7, 5, glowing ? 2 : 1, 2);
    r("rgba(60,20,10,0.35)", 5, 6, 1, 2);
    r("rgba(90,25,20,0.8)", 4, 9, 3, 1);
  });
}

function chest(guard: boolean, number = "") {
  return art(18, 26, (r, ctx) => {
    if (guard) {
      r("#26355e", 0, 0, 18, 26);
      r("#1b2747", 8, 0, 2, 26);
      r("#14141a", 8, 2, 2, 9);
      r("#f0c648", 3, 6, 3, 3);
      r("#fff0b0", 4, 7, 1, 1);
      r("#14141a", 0, 22, 18, 4);
      r("#d9b04a", 8, 23, 2, 2);
      r("#3b4a78", 12, 5, 4, 1);
      return;
    }
    for (let y = 0; y < 26; y += 6) {
      r("#ece7da", 0, y, 18, 3);
      r("#2a2a33", 0, y + 3, 18, 3);
    }
    r("#ece7da", 0, 5, 18, 8);
    writeText(ctx, "#2a2a33", number, 1, 6);
  });
}
const makeStripes = () => art(12, 12, (r) => {
  for (let y = 0; y < 12; y += 6) {
    r("#ece7da", 0, y, 12, 3);
    r("#2a2a33", 0, y + 3, 12, 3);
  }
});

export function buildBody({ guard, look }: Pick<Person, "guard" | "look">): Part[] {
  const stripes = makeStripes();
  const cloth = guard ? mat("#26355e", 0.04) : stripes;
  const legs = guard ? mat("#1a2442", 0.04) : stripes;
  const skin = mat(look.skin, 0.03);
  const hair = mat(look.hair, 0.05);
  const shoe = mat("#15151a", 0.04);
  const parts: Part[] = [
    { x: [-9, 9], y: [-4.5, 4.5], z: [HIP - 1, 57], tex: cloth, front: chest(guard, look.number) },
    { x: [-2.6, 2.6], y: [-2.6, 2.6], z: [57, 59], tex: skin },
    { x: [-5.5, 5.5], y: [-5, 5.5], z: [59, 71], tex: skin, front: face(look, guard), back: hair },
  ];
  for (const [side, leg, arm] of [[-1, "legL", "armL"], [1, "legR", "armR"]] as const) {
    const [from, to] = side < 0 ? [-8.2, -0.8] : [0.8, 8.2];
    const [inner, outer] = side < 0 ? [-13.4, -9.2] : [9.2, 13.4];
    parts.push(
      { x: [from, to], y: [-3.6, 3.6], z: [3, HIP], tex: legs, limb: leg },
      { x: [from, to], y: [-3.6, 5.6], z: [0, 3], tex: shoe, limb: leg },
      { x: [inner, outer], y: [-2.6, 2.6], z: [36, 57], tex: cloth, limb: arm },
      { x: [inner, outer], y: [-2.6, 2.6], z: [31.5, 36], tex: skin, limb: arm },
    );
  }
  if (guard) {
    const cap = mat("#1a2442", 0.03);
    parts.push(
      { x: [-6.4, 6.4], y: [-6, 6.2], z: [70, 74.5], tex: cap },
      { x: [-5.6, 5.6], y: [6.2, 9.4], z: [69.6, 70.8], tex: shoe },
      { x: [-1.6, 1.6], y: [6.2, 6.8], z: [71.4, 74], tex: mat("#f0c648", 0.02) },
    );
  } else parts.push({ x: [-5.9, 5.9], y: [-5.5, 5], z: [69.5, 73], tex: hair });
  return parts;
}

export type Pose = { x: number; y: number; yaw: number; swing: number; sits?: boolean; breath?: number };

/** Every side of every part, turned the way they stand. */
export function drawBody(parts: Part[], { x, y, yaw, swing, sits, breath = 0 }: Pose, put: (panel: Panel) => void, light = 1) {
  const [sin, cos] = [Math.sin(yaw), Math.cos(yaw)];
  const drop = sits ? -14 : 0;
  for (const { x: [x0, x1], y: [y0, y1], z: [z0, z1], tex, front, back, limb, glow } of parts) {
    const leg = limb === "legL" || limb === "legR";
    const way = limb === "legL" || limb === "armR" ? 1 : -1;
    const angle = !limb ? 0 : leg && sits ? 1.5 : sits ? 0.7 : way * swing * (leg ? 1 : 0.9);
    const pivot = leg ? HIP : SHOULDER;
    const [ts, tc] = [Math.sin(angle), Math.cos(angle)];
    const lift = drop + (limb && leg ? 0 : breath);
    const spin = (lx: number, ly: number, lz: number): Vec => [lx * cos + ly * sin, -lx * sin + ly * cos, lz];
    const turn = (lx: number, ly: number, lz: number) => spin(lx, ly * tc - lz * ts, ly * ts + lz * tc);
    const at = (lx: number, ly: number, lz: number): Vec => {
      const [px, py, pz] = turn(lx, ly, lz - pivot);
      return [x + px, y + py, pz + pivot + lift];
    };
    const [w, d, h] = [x1 - x0, y1 - y0, z1 - z0];
    const side = (o: Vec, u: Vec, v: Vec, n: Vec, wide: number, tall: number, shade: number, skin: Tex) => {
      const fit = skin !== tex && skin !== undefined;
      put({ o, u, v, n, tex: skin, across: fit ? skin.w : wide, down: fit ? skin.h : tall, light: shade * light, glow });
    };
    const down = turn(0, 0, -h);
    side(at(x1, y1, z1), turn(-w, 0, 0), down, turn(0, 1, 0), w, h, 1.04, front ?? tex);
    side(at(x0, y0, z1), turn(w, 0, 0), down, turn(0, -1, 0), w, h, 0.92, back ?? tex);
    side(at(x1, y0, z1), turn(0, d, 0), down, turn(1, 0, 0), d, h, 0.84, tex);
    side(at(x0, y1, z1), turn(0, -d, 0), down, turn(-1, 0, 0), d, h, 0.84, tex);
    side(at(x0, y1, z1), turn(w, 0, 0), turn(0, -d, 0), turn(0, 0, 1), w, d, 1.14, tex);
  }
}
