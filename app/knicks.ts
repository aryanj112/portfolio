import { whole, writeText } from "./drive-world";
import { rect } from "./nook-pixels";
import { type Art, makeCanvas, render } from "./nyc-art";
import { type Block, block, drawBlocks, pair } from "./nyc-cars";
import { type Renderer, type Tex, toTex } from "./nyc-render";

/** The Knicks lined up in Central Park to shake hands with Mayor Mamdani. */
const TEAM = [
  { number: "1", skin: "#9a6440", hair: "#1c1410", tall: 0 },
  { number: "2", skin: "#b98258", hair: "#1c1410", tall: 5 },
  { number: "3", skin: "#7d4f33", hair: "#120d0b", tall: 1 },
  { number: "5", skin: "#8a5838", hair: "#17100d", tall: 3 },
  { number: "8", skin: "#6b422b", hair: "#120d0b", tall: 4 },
  { number: "9", skin: "#7a4c30", hair: "#17100d", tall: 6 },
];

const figure = (draw: (r: (color: string, x: number, y: number, w: number, h: number) => void) => void) => {
  const canvas = makeCanvas(30, 50);
  const ctx = canvas.getContext("2d")!;
  draw((color, x, y, w, h) => rect(ctx, color, x, y, w, h));
  return canvas;
};

/** Everyone is built from blocks, feet on the ground and facing ahead, so they have real sides and backs. */
type Pose = { stride: number; reach: number };

const legs = (color: string, shoe: string, stride: number, top: number): Block[] =>
  [-1, 1].flatMap((side) => {
    const swing = side * stride * 3;
    const x: [number, number] = side < 0 ? [-4.6, -0.8] : [0.8, 4.6];
    const lift = Math.max(0, swing) * 0.4;
    return [block(color, x, [-1.8 + swing, 1.8 + swing], [2 + lift, top]), block(shoe, x, [-2.2 + swing, 3.4 + swing], [lift, 2.4 + lift])];
  });

/** The left arm hangs and swings; the right one can reach out in front. */
const arms = (sleeve: string, skin: string, shoulder: number, { stride, reach }: Pose, sleeved: boolean): Block[] => {
  const upper = sleeved ? sleeve : skin;
  const swing = stride * 2;
  const left = [block(upper, [-9.2, -6.4], [-1.5 - swing, 1.5 - swing], [shoulder - 12, shoulder]), block(skin, [-9, -6.6], [-1.3 - swing, 1.3 - swing], [shoulder - 15, shoulder - 12])];
  if (!reach) return [...left, block(upper, [6.4, 9.2], [-1.5 + swing, 1.5 + swing], [shoulder - 12, shoulder]), block(skin, [6.6, 9], [-1.3 + swing, 1.3 + swing], [shoulder - 15, shoulder - 12])];
  const hand = shoulder - 9 + reach;
  return [...left, block(upper, [6.4, 9.2], [-1.5, 1.5], [hand, shoulder]), block(upper, [5.4, 8.2], [1.5, 9], [hand, hand + 2.8]), block(skin, [4.6, 7.2], [9, 12], [hand, hand + 2.6])];
};

const playerBlocks = ({ skin, hair, tall }: (typeof TEAM)[number], pose: Pose): Block[] => {
  const hip = 15 + tall * 0.4;
  const shoulder = hip + 18 + tall * 0.4;
  return [
    ...legs(skin, "#f4f4f4", pose.stride, hip),
    ...pair((x) => block("#1d5fae", x, [-3, 3], [hip - 5, hip + 3]), 0.3, 6),
    ...pair((x) => block("#f58426", x, [-2.8, 2.8], [hip - 5, hip + 3]), 5.8, 6.3),
    block("#1d5fae", [-6.2, 6.2], [-3, 3], [hip + 3, shoulder], { side: 0.4 }),
    block("#f58426", [-6.3, 6.3], [-3.1, 3.1], [hip + 2.4, hip + 3.4]),
    ...arms("#1d5fae", skin, shoulder - 0.6, pose, false),
    block(skin, [-1.8, 1.8], [-1.6, 1.6], [shoulder, shoulder + 2]),
    block(skin, [-3.6, 3.6], [-3.4, 3.4], [shoulder + 2, shoulder + 10.6]),
    block(hair, [-3.9, 3.9], [-3.8, 3.7], [shoulder + 9.6, shoulder + 12.4], { side: 0.6, front: 0.6, back: 0.6 }),
    block(hair, [-3.9, 3.9], [-3.8, -1], [shoulder + 5, shoulder + 9.8]),
    block("#f4f4f4", [-4, 4], [-4, 4], [shoulder + 8.4, shoulder + 9.8]),
    block(hair, [-3.7, 3.7], [1, 3.8], [shoulder + 1.8, shoulder + 4]),
    ...pair((x) => block("#1b1210", x, [3.4, 3.7], [shoulder + 6, shoulder + 7.2]), 1, 2.2),
  ];
};

const mayorBlocks = (pose: Pose): Block[] => [
  ...legs("#1c2238", "#120f12", pose.stride, 14),
  block("#262e4a", [-7, 7], [-3.4, 3.4], [12, 30], { side: 0.5 }),
  block("#f7f5ee", [-2, 2], [3.2, 3.6], [19, 30]),
  block("#2f6fb5", [-0.9, 0.9], [3.5, 3.9], [18, 29.6]),
  ...arms("#262e4a", "#c98f66", 29.6, pose, true),
  block("#c98f66", [-1.8, 1.8], [-1.6, 1.6], [30, 32]),
  block("#c98f66", [-4, 4], [-3.6, 3.6], [32, 41.4]),
  // Short dark hair, a neat beard and a big smile.
  block("#17120f", [-4.4, 4.4], [-4, 4], [40.4, 43.8], { side: 0.6, front: 0.3, back: 0.8 }),
  block("#17120f", [-4.4, 4.4], [-4, -1], [34.5, 41]),
  ...pair((x) => block("#241a15", x, [-1, 3.8], [31.8, 36]), 3.8, 4.3),
  block("#241a15", [-4.1, 4.1], [1, 4], [31.6, 35.4]),
  block("#ffffff", [-1.9, 1.9], [3.9, 4.2], [33.6, 34.6]),
  ...pair((x) => block("#17120f", x, [3.5, 3.9], [37, 38.2]), 1, 2.1),
  ...pair((x) => block("#17120f", x, [3.5, 3.9], [39, 39.7]), 0.8, 2.6),
];

/** His jersey number, front and back. */
const numberTex = (number: string) => {
  const canvas = makeCanvas(5, 7);
  writeText(canvas.getContext("2d")!, "#ffffff", number, 0, 0);
  return toTex(canvas);
};

/** Drawn flat, for the conversation box. */
const mayorCanvas = () =>
  figure((r) => {
    r("#1c2238", 9, 33, 5, 13);
    r("#1c2238", 16, 33, 5, 13);
    r("#120f12", 8, 46, 6, 2);
    r("#120f12", 16, 46, 6, 2);
    r("#262e4a", 7, 19, 16, 16);
    r("#f7f5ee", 13, 19, 4, 9);
    r("#2f6fb5", 14, 20, 2, 9);
    r("#1c2238", 14, 29, 1, 6);
    r("#262e4a", 4, 20, 3, 12);
    r("#c98f66", 4, 32, 3, 3);
    r("#262e4a", 23, 20, 3, 12);
    r("#c98f66", 23, 32, 3, 3);
    // Short dark hair, a neat beard and a big smile.
    r("#c98f66", 11, 8, 8, 9);
    r("#17120f", 10, 5, 10, 4);
    r("#17120f", 10, 8, 1, 7);
    r("#17120f", 19, 8, 1, 7);
    r("#241a15", 11, 14, 8, 4);
    r("#ffffff", 13, 15, 4, 1);
    r("#c98f66", 11, 10, 8, 4);
    r("#17120f", 12, 10, 2, 1);
    r("#17120f", 16, 10, 2, 1);
    r("#17120f", 13, 12, 1, 1);
    r("#17120f", 16, 12, 1, 1);
  });

const banner = (back: boolean): Art => ({
  w: 78,
  h: 54,
  draw: (r, ctx) => {
    r("#4a4f5c", 2, 4, 2, 50);
    r("#4a4f5c", 74, 4, 2, 50);
    r("#f58426", 0, 0, 78, 24);
    r("#1d5fae", 2, 2, 74, 20);
    if (back) return;
    writeText(ctx, "#ffffff", "GO NEW YORK", 18, 5);
    writeText(ctx, "#ffb066", "GO KNICKS", 22, 13);
  },
});

const MEETUP_SCALE = 0.42;
const TURN_MS = 2400;
const GAP = 13;

/** Waiting in line, shaking hands, or done, with the mayor off on a walk. */
export type MeetAct = "wait" | "shake" | "stroll";
export type Meetup = {
  x: number;
  y: number;
  /** Draws everyone. While he strolls, the mayor is wherever `mayor` says, facing `angle`. */
  draw: (renderer: Renderer, time: number, act: MeetAct, mayor: { x: number; y: number; angle: number; moving: boolean }) => void;
};

/** The mayor's walk: a loop past the line and back, `seconds` in. */
export function strollAt(meetup: { x: number; y: number }, seconds: number) {
  const turn = Math.PI + seconds * 0.16;
  const loop = { x: meetup.x + 30 + Math.cos(turn) * 78, y: meetup.y + 36 + Math.sin(turn) * 17 };
  const start = Math.min(1, seconds / 3);
  return { x: meetup.x - 5 + (loop.x - meetup.x + 5) * start, y: meetup.y + (loop.y - meetup.y) * start };
}

/** His face, for the conversation box. */
export function mayorPortrait() {
  const canvas = makeCanvas(18, 20);
  canvas.getContext("2d")!.drawImage(mayorCanvas(), -6, -4);
  return canvas.toDataURL();
}

const SOUTH = Math.PI;
const WEST = -Math.PI / 2;
const EAST = Math.PI / 2;

export function makeMeetup(x: number, y: number): Meetup & { banner: Tex; bannerBack: Tex } {
  const front = TEAM.length - 2;
  const numbers = TEAM.map(({ number }) => numberTex(number));
  // Where each of them is turned right now, so they turn around instead of flipping. The mayor is last.
  const facing: number[] = [...TEAM.map(() => SOUTH), SOUTH];
  const turn = (i: number, to: number) => {
    const off = Math.atan2(Math.sin(to - facing[i]), Math.cos(to - facing[i]));
    facing[i] += off * 0.14;
    return facing[i];
  };
  return {
    x,
    y,
    banner: toTex(render(banner(false))),
    bannerBack: toTex(render(banner(true))),
    // Until he walks up they just wait in line. Then everyone shuffles up the line, shakes hands, then walks around the back to line up again.
    draw: (renderer, time, act, mayor) => {
      const live = act === "shake";
      const pump = live ? Math.sin(time / 90) * 1.2 + 0.2 : 0;
      const stride = live ? Math.sin(time / 110) : 0;
      let shaking = false;
      const person = (blocks: Block[], px: number, py: number, angle: number) => drawBlocks(renderer, blocks, { x: px, y: py, z: 0, angle, pitch: 0, roll: 0, scale: MEETUP_SCALE });
      TEAM.forEach((who, i) => {
        const at = (time / TURN_MS + i) % TEAM.length;
        const place = Math.floor(at);
        const moving = Math.max(0, (at - place - 0.7) / 0.3);
        let [px, py, to] = [x + 6 + GAP * front, y, SOUTH];
        let pose: Pose = { stride: 0, reach: 0 };
        if (at < front + 0.7) {
          const greet = place === front;
          px = x + 6 + GAP * (front - place - (greet ? 0 : moving));
          if (greet && live) [shaking, pose, to] = [true, { stride: 0, reach: pump }, WEST];
          else if (moving && live) [pose, to] = [{ stride, reach: 0 }, WEST];
        } else {
          const back = (at - front - 0.7) / 1.3;
          px = x + 6 + GAP * front * back;
          py = y - Math.sin(back * Math.PI) * 14;
          if (live) [pose, to] = [{ stride, reach: 0 }, EAST];
        }
        const angle = turn(i, to);
        person(playerBlocks(who, pose), px, py, angle);
        // Numbers sit just off the jersey, chest and back.
        const base = (21 + who.tall * 0.4) * MEETUP_SCALE;
        const [rx, ry, ax, ay] = [Math.cos(angle), Math.sin(angle), Math.sin(angle), -Math.cos(angle)];
        for (const side of [1, -1]) {
          const [out, half] = [3.25 * MEETUP_SCALE * side, 3.6 * MEETUP_SCALE * side];
          const [cx, cy] = [px + ax * out, py + ay * out];
          renderer.wall({ x1: cx + rx * half, y1: cy + ry * half, x2: cx - rx * half, y2: cy - ry * half, z0: base, z1: base + 10 * MEETUP_SCALE, light: 1, ...whole(numbers[i]) });
        }
      });
      const host = TEAM.length;
      if (act === "stroll") person(mayorBlocks({ stride: mayor.moving ? Math.sin(performance.now() / 130) : 0, reach: 0 }), mayor.x, mayor.y, turn(host, mayor.angle));
      else person(mayorBlocks({ stride: 0, reach: shaking ? pump : 0 }), x - 5, y, turn(host, live ? EAST : SOUTH));
    },
  };
}
