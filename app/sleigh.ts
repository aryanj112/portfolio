import { type Block, block, drawBlocks, glow, pair } from "./nyc-cars";
import type { Renderer } from "./nyc-render";

/** Santa, his sleigh and seven reindeer, built from blocks like the cars so they turn, climb and bank for real. */
export type Place3d = { x: number; y: number; z: number; angle: number; pitch: number; roll: number };

export const SLEIGH_SCALE = 2;
const SLEIGH: Block[] = [
  // Runners, curling up at the front.
  ...pair((x) => block("#e8b830", x, [-8, 8], [0, 0.8]), 3.6, 4.4),
  ...pair((x) => block("#e8b830", x, [7.6, 8.6], [0.4, 3.4]), 3.6, 4.4),
  ...pair((x) => block("#c98f1c", x, [-5, -4.2], [0.8, 2.6]), 3.6, 4.3),
  ...pair((x) => block("#c98f1c", x, [3.8, 4.6], [0.8, 2.6]), 3.6, 4.3),
  block("#a8182a", [-4.4, 4.4], [-7, 6.4], [2.4, 6.2], { front: -1 }),
  block("#e8b830", [-4.6, 4.6], [-7.2, 7.4], [6.2, 6.8]),
  block("#8a1322", [-4.4, 4.4], [-7.6, -6], [6.2, 11], { side: 0.8 }),
  block("#e8b830", [-3.8, 3.8], [-7.8, -5.8], [11, 11.6]),
  // The sack, and what won't fit in it.
  block("#7a4a24", [-3.4, 3.4], [-5.8, -1.4], [6.6, 11], { side: 0.7, front: 0.6, back: 0.6 }),
  block("#8d5930", [-2.2, 2.2], [-5, -2.2], [11, 12.4], { side: 0.6 }),
  block("#2f8f4e", [-2.6, -0.4], [-4.8, -2.8], [12, 14]),
  block("#f4efe4", [-1.7, -1.3], [-4.9, -2.7], [12, 14.1]),
  block("#3b6ea5", [0.3, 2.4], [-4.6, -2.8], [11.8, 13.4]),
  // Santa: coat, belt, beard and hat.
  block("#c8202c", [-2.7, 2.7], [-0.6, 3.4], [6, 11], { side: 0.4 }),
  block("#17171c", [-2.8, 2.8], [-0.7, 3.5], [7.4, 8.2]),
  block("#f7f5ee", [-2.4, 2.4], [-0.8, 3.6], [10.4, 11.2]),
  ...pair((x) => block("#c8202c", x, [1.4, 5.4], [8.6, 10.2]), 2.4, 3.6),
  ...pair((x) => block("#17171c", x, [5.4, 6.4], [8.6, 10]), 2.4, 3.6),
  block("#e0aa88", [-1.6, 1.6], [0, 3], [11.2, 14]),
  block("#f7f5ee", [-1.8, 1.8], [2, 3.6], [10.4, 12.6]),
  block("#f7f5ee", [-2, 2], [-0.4, 3.4], [13.8, 14.8]),
  block("#c8202c", [-1.7, 1.7], [-0.2, 3.1], [14.8, 17.4], { front: 2, side: 1, back: 0.2 }),
  block("#f7f5ee", [-0.8, 0.8], [-1.2, 0.4], [16.8, 18.2]),
  // A lantern on the back.
  glow("#ffcf5a", [-0.9, 0.9], [-8.4, -7.6], [8, 9.8]),
];

/** `stride` runs from 0 to 1 through one gallop: front legs reach out as the back legs push off. */
function reindeer(stride: number, leader: boolean): Block[] {
  const reach = Math.sin(stride * Math.PI * 2) * 2.4;
  const tuck = Math.max(0, Math.cos(stride * Math.PI * 2)) * 1.3;
  const [coat, dark, cream] = ["#8a5a34", "#5f3b20", "#d8bd94"];
  return [
    ...pair((x) => block(dark, x, [2.4 + reach, 3.4 + reach], [tuck, 4.8], { front: reach * 0.6, back: -reach * 0.6 }), 0.7, 1.5),
    ...pair((x) => block(dark, x, [-3.8 - reach, -2.8 - reach], [tuck, 4.8], { front: -reach * 0.6, back: reach * 0.6 }), 0.7, 1.5),
    block(coat, [-1.9, 1.9], [-4.4, 4], [4.4, 7.8], { side: 0.4, back: 0.5 }),
    block(cream, [-1.3, 1.3], [-3.6, 3.4], [4, 4.6]),
    block("#f4efe4", [-0.7, 0.7], [-5.2, -4.2], [6.4, 8]),
    block("#c8202c", [-2, 2], [2.4, 3.2], [4.2, 8]),
    glow("#ffd34d", [-0.4, 0.4], [3.2, 3.6], [4.6, 5.4]),
    block(coat, [-1.2, 1.2], [3, 5.4], [6.6, 11], { back: 1 }),
    block(coat, [-1.2, 1.2], [4, 7.6], [10, 12.4], { front: 0.6 }),
    block(cream, [-0.9, 0.9], [7.2, 8.4], [10, 11.4]),
    leader ? glow("#ff2a2a", [-0.7, 0.7], [8.3, 9.4], [10.7, 11.9]) : block("#17171c", [-0.5, 0.5], [8.3, 8.8], [10.8, 11.5]),
    ...pair((x) => block(dark, x, [4, 4.8], [12, 13]), 1.1, 2),
    ...pair((x) => block(cream, x, [4.6, 5.1], [12.4, 16.6], { side: -0.3 }), 0.7, 1.1),
    ...pair((x) => block(cream, x, [4.6, 5.1], [14.2, 14.8]), 1, 2.8),
    ...pair((x) => block(cream, x, [4.6, 5.1], [14.8, 16.4]), 2.3, 2.8),
  ];
}

const TEAM = [1, 2, 3].flatMap((row) => [-1, 1].map((side) => ({ lead: 6 + row * 11.5, side: side * 3.2, leader: false }))).concat({ lead: 53, side: 0, leader: true });
const STRIDES = 8;
let herd: Block[][][] | null = null;

export function drawSanta(renderer: Renderer, spot: (lead: number) => Place3d, time: number) {
  herd ??= [false, true].map((leader) => Array.from({ length: STRIDES }, (_, i) => reindeer(i / STRIDES, leader)));
  const beat = time / 520;
  drawBlocks(renderer, SLEIGH, { ...spot(0), scale: SLEIGH_SCALE });
  TEAM.forEach(({ lead, side, leader }, i) => {
    const place = spot(lead * SLEIGH_SCALE);
    const stride = (beat + i * 0.23) % 1;
    const [sin, cos] = [Math.sin(place.angle), Math.cos(place.angle)];
    const shift = side * SLEIGH_SCALE;
    const hop = time ? Math.sin(stride * Math.PI * 2) * 0.8 : 0;
    const at = { x: place.x + cos * shift, y: place.y + sin * shift, z: place.z + hop - shift * place.roll };
    drawBlocks(renderer, herd![Number(leader)][Math.floor(stride * STRIDES)], { ...place, ...at, scale: SLEIGH_SCALE });
  });
  // Reins from Santa's hands to the leader.
  const from = spot(6 * SLEIGH_SCALE);
  for (const side of [-1, 1]) {
    for (let lead = 6; lead < 54; lead += 1) {
      const { x, y, z, angle } = spot(lead * SLEIGH_SCALE);
      const across = (lead > 48 ? 1.2 : 1.4) * side * SLEIGH_SCALE;
      const height = 8.6 - Math.min(1, (lead - 6) / 12) * 1.4;
      renderer.speck(x + Math.cos(angle) * across, y + Math.sin(angle) * across, (lead < 8 ? from.z : z) + height * SLEIGH_SCALE, 0.5, 0xff22365a, 4);
    }
  }
}
