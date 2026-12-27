import { art, mat } from "./basement-art";
import { writeText } from "./drive-world";
import type { Tex } from "./nyc-render";
import type { Panel, Vec } from "./room-render";

/** Something to say, and what comes back. `secret` is what nobody is supposed to hear, `beam` switches on a teleporter. */
export type Line = { ask: string; reply: string; secret?: boolean; beam?: boolean; then?: Line[] };
type Look = { skin: string; hair: string; glowing?: boolean; number?: string; suit?: string; tie?: string };
export type Person = {
  id: string; name: string; guard: boolean;
  x: number; y: number; yaw: number;
  /** Walks up and down between here and there. */
  patrol?: [from: number, to: number];
  sits?: boolean;
  /** Never turns around, whatever you say. */
  away?: boolean;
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
    id: "reyes", name: "Officer Reyes", guard: true, x: 0, y: -92, yaw: Math.PI, look: { skin: "#b9805a", hair: "#2a1c16" },
    hello: "Hey. HEY. How did you get in here? We sank the boats.",
    asks: [
      {
        ask: "I thought this place was abandoned", reply: "It is. Closed in 1963, it's on the sign. This is a secret operation. So you didn't see me, and I didn't see somebody dripping on my floor.",
        then: [
          { ask: "What kind of secret operation?", reply: "If I tell you, I have to give you a uniform and a cell. Pick a different question." },
          { ask: "Can I look around?", reply: "Five minutes. Stay on the yellow line. If somebody in a cell says your name, you keep walking." },
        ],
      },
      { ask: "I swam here", reply: "Through that water? The last guy who tried that is still trying." },
      { ask: "Are you out here alone?", reply: "There are three of us on nights. Some nights I count four." },
    ],
  },
  {
    id: "dunn", name: "Officer Dunn", guard: true, x: 34, y: 420, yaw: 0, patrol: [260, 930], look: { skin: "#e2b08c", hair: "#8a5a2c" },
    hello: "Don't stop walking. It notices when you stop.",
    asks: [
      {
        ask: "Isn't this place abandoned?", reply: "Yep. Officially it's a museum, and I'm at home asleep. My wife thinks I sell boats.",
        then: [
          { ask: "Then who are the prisoners?", reply: "What prisoners? ...Okay, those. They volunteered. Mostly. Move along." },
          { ask: "What notices when you stop?", reply: "Did I say that out loud? Forget it. Please." },
        ],
      },
      { ask: "What's on the top floor?", reply: "Nothing. We locked it in 1963, and every morning the doors are open again." },
    ],
  },
  {
    id: "park", name: "Sergeant Park", guard: true, x: 226, y: 1342, yaw: -Math.PI / 2, look: { skin: "#d9a67e", hair: "#15131a" },
    hello: "That's close enough to the door.",
    asks: [
      { ask: "What's behind it?", reply: "A mop.", then: [{ ask: "Why is the mop glowing?", reply: "It's a very good mop. Are you done?" }] },
      { ask: "I thought this was abandoned", reply: "It is. It's a secret operation, and you're the worst kept part of it. Eat something, then leave." },
    ],
  },
  {
    id: "marcus", name: "Marcus, 0117", guard: false, ...inCell(-1, 3), look: { skin: "#8a5a3c", hair: "#17131a", glowing: true, number: "0117" },
    hello: "Hey. You're real, right? Touch the bars so I know.",
    asks: [
      { ask: "I'm real. Are you okay?", reply: "I haven't slept in nine days. I lie down and close my eyes, and I can still see the ceiling." },
      { ask: "What are they doing to you?", reply: "They're experimenting on us, man. They come with the needles after lights out. My eyes were brown when I got here.", secret: true },
    ],
  },
  {
    id: "sal", name: "Old Sal, 0042", guard: false, ...inCell(1, 5), look: { skin: "#e4b898", hair: "#d8d8d8", glowing: true, number: "0042" },
    hello: "Keep your voice down, kid. And hold on to your keys.",
    asks: [
      { ask: "Is that spoon floating?", reply: "Don't stare at it, it gets shy. You should see Tuesdays. Tuesday is fork day." },
      { ask: "How long have you been able to do that?", reply: "Since the experiments. They put something in my arm, and next morning the bed was on the ceiling. I was still in it.", secret: true },
    ],
  },
  {
    id: "theo", name: "Theo, 0203", guard: false, ...inCell(-1, 9), look: { skin: "#c78f68", hair: "#5a2f1c", glowing: true, number: "0203" },
    hello: "Sixty one steps from the front door. You limp a little on the left.",
    asks: [
      { ask: "You counted my steps?", reply: "I count everybody's. Three guards. Nine of us. And one that never makes a sound." },
      { ask: "How can you hear all that?", reply: "They're experimenting on me. They said it was vitamins. Now I can hear your heart, and it just sped up.", secret: true },
    ],
  },
  {
    id: "cookie", name: "Cookie, 0088", guard: false, ...inCell(1, 1), look: { skin: "#f0c8a6", hair: "#a8432c", number: "0088" },
    hello: "A visitor! Please tell me you brought snacks.",
    asks: [
      { ask: "What are you in for?", reply: "I stole a cable car. Top speed nine miles an hour. It was the longest police chase in city history." },
      { ask: "What's really going on here?", reply: "See the ones with the green eyes? They used to have normal eyes. I stopped eating the jello and look at me, gorgeous." },
    ],
  },
  {
    id: "lou", name: "Lefty Lou, 0151", guard: false, ...inCell(1, 8), look: { skin: "#a56c48", hair: "#2a2024", number: "0151" },
    hello: "You didn't see a tunnel. There's no tunnel. How's my tunnel look?",
    asks: [
      { ask: "You're digging out?", reply: "Eleven years with one spoon. Then Sal sneezes and it flies out of my hand. Eleven years!" },
      { ask: "Where does the tunnel go?", reply: "The gift shop. I was so close." },
    ],
  },
  {
    id: "nobody", name: "???, 0000", guard: false, ...inCell(-1, 7), yaw: -Math.PI / 2, away: true, look: { skin: "#a9a49c", hair: "#0d0b10", number: "0000" },
    hello: "...don't say anything. Just stand there.",
    asks: [
      { ask: "Why are you facing the wall?", reply: "Because if I can't see it, it stays where it is." },
      { ask: "What are you talking about?", reply: "It came in with you. It's standing right behind you." },
    ],
  },
  {
    id: "benny", name: "Benny, 0099", guard: false, x: -100, y: 1398, yaw: 0, sits: true, look: { skin: "#d49a72", hair: "#3a2a1c", number: "0099" },
    hello: "Sit anywhere. Not there. That's its seat.",
    asks: [
      { ask: "Whose seat?", reply: "You'll know. It never eats. It just watches you chew." },
      { ask: "How's the food?", reply: "The jello hummed at me. I hummed back. Now we're kind of friends." },
    ],
  },
  {
    id: "gus", name: "Gus, 0130", guard: false, x: 62, y: 1398, yaw: 0, sits: true, look: { skin: "#7a4e36", hair: "#17131a", number: "0130" },
    hello: "No stripes. You can still leave. Must be nice.",
    asks: [
      { ask: "Did they do anything to you?", reply: "Not yet. They come for me Thursday. What day is it? ...Actually, don't tell me." },
      { ask: "How do I get out of here?", reply: "Front door, same way you came. When you hear that alarm, you run, and you don't look back to see who's behind the guards." },
    ],
  },
];

/** Waiting outside, behind a tree, for whoever gets thrown out. */
export const STRANGER: Person = {
  id: "stranger", name: "???", guard: false, x: 0, y: 0, yaw: 0, look: { skin: "#b98a68", hair: "#1a1518" },
  hello: "Shh. Get down. Don't look at me, look at the water.",
  asks: [
    { ask: "Who are you?", reply: "I got out of cell B108 last winter. You saw somebody standing in there, didn't you? Facing the wall? That cell is supposed to be empty." },
    { ask: "What are they doing in there?", reply: "They think they're running experiments. They're not. They're feeding it. The tall one." },
    { ask: "What do I do now?", reply: "Swim. Don't stop until you touch the city. And never come back here again. It knows what you look like now." },
  ],
};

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

function chest(guard: boolean, { number = "", suit, tie = "#a3252f" }: Look) {
  return art(18, 26, (r, ctx) => {
    if (suit) {
      r(suit, 0, 0, 18, 26);
      for (let y = 0; y < 12; y += 1) r("#f4efe4", 5 + Math.floor(y / 3), y, 8 - Math.floor(y / 3) * 2, 1);
      r(tie, 8, 1, 2, 11);
      r("rgba(0,0,0,0.3)", 8, 13, 1, 13);
      r("#ffe9a0", 10, 16, 1, 1);
      r("#f4efe4", 13, 7, 3, 2);
      return;
    }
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
  const cloth = guard ? mat("#26355e", 0.04) : look.suit ? mat(look.suit, 0.04) : stripes;
  const legs = guard ? mat("#1a2442", 0.04) : look.suit ? mat("#2a2c38", 0.04) : stripes;
  const skin = mat(look.skin, 0.03);
  const hair = mat(look.hair, 0.05);
  const shoe = mat("#15151a", 0.04);
  const parts: Part[] = [
    { x: [-9, 9], y: [-4.5, 4.5], z: [HIP - 1, 57], tex: cloth, front: chest(guard, look) },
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

export type Pose = { x: number; y: number; yaw: number; swing: number; sits?: boolean; breath?: number; /** How far the right arm is up. */ wave?: number };

/** Too tall, too thin, and nothing in the face but two eyes. */
export function buildShade(): Part[] {
  const black = mat("#08070b", 0);
  const eyes = art(11, 14, (r) => {
    r("#08070b", 0, 0, 11, 14);
    r("#f3f6ee", 2, 5, 2, 2);
    r("#f3f6ee", 7, 5, 2, 2);
  });
  return [
    { x: [-8, 8], y: [-3.5, 3.5], z: [HIP - 1, 66], tex: black },
    { x: [-2, 2], y: [-2, 2], z: [66, 71], tex: black },
    { x: [-5, 5], y: [-4.5, 4.5], z: [71, 85], tex: black, front: eyes, glow: true },
    { x: [-7, -1.4], y: [-3, 3], z: [0, HIP], tex: black, limb: "legL" },
    { x: [1.4, 7], y: [-3, 3], z: [0, HIP], tex: black, limb: "legR" },
    { x: [-11.6, -8.2], y: [-2, 2], z: [17, 66], tex: black, limb: "armL" },
    { x: [8.2, 11.6], y: [-2, 2], z: [17, 66], tex: black, limb: "armR" },
  ];
}

/** Every side of every part, turned the way they stand. */
export function drawBody(parts: Part[], { x, y, yaw, swing, sits, breath = 0, wave = 0 }: Pose, put: (panel: Panel) => void, light = 1) {
  const [sin, cos] = [Math.sin(yaw), Math.cos(yaw)];
  const drop = sits ? -14 : 0;
  for (const { x: [x0, x1], y: [y0, y1], z: [z0, z1], tex, front, back, limb, glow } of parts) {
    const leg = limb === "legL" || limb === "legR";
    const way = limb === "legL" || limb === "armR" ? 1 : -1;
    const angle = !limb ? 0 : limb === "armR" && wave ? wave : leg && sits ? 1.5 : sits ? 0.7 : way * swing * (leg ? 1 : 0.9);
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
