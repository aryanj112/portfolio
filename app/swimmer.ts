import { block, type Block, drawBlocks } from "./nyc-cars";
import type { Camera, Renderer } from "./nyc-render";
import { WATER_DROP } from "./nyc-render";

/** Swimming across the bay to Alcatraz, filmed from just over the water. */
export type Lap = { from: { x: number; y: number }; to: { x: number; y: number }; time: number; back: boolean };
export const LAP_MS = 12500;
export const LAP_FADE = 450;
const DEEP = -WATER_DROP;
const smooth = (t: number) => t * t * (3 - 2 * t);

export function swimAt({ from, to, time }: Lap, length: number) {
  const t = Math.min(1, time / length);
  return { x: from.x + (to.x - from.x) * t, y: from.y + (to.y - from.y) * t, angle: Math.atan2(to.x - from.x, from.y - to.y), t };
}

/** Three shots: following behind, alongside with the bridge behind him, then closing in on the shore. */
export function filmSwim(lap: Lap, length: number, still: boolean): Pick<Camera, "x" | "y" | "z" | "yaw"> {
  const { x, y, angle, t } = swimAt(lap, length);
  const [sin, cos] = [Math.sin(angle), Math.cos(angle)];
  const bob = still ? 0 : Math.sin(lap.time / 620) * 0.8;
  const from = (ahead: number, side: number, z: number, lookAhead: number, lookSide: number) => {
    const [cx, cy] = [x + sin * ahead + cos * side, y - cos * ahead + sin * side];
    const [tx, ty] = [x + sin * lookAhead + cos * lookSide, y - cos * lookAhead + sin * lookSide];
    return { x: cx, y: cy, z: z + bob, yaw: Math.atan2(tx - cx, cy - ty) };
  };
  if (still || t < 0.34) return from(-52, 15, 5, 60, 0);
  if (t < 0.67) {
    const slide = smooth((t - 0.34) / 0.33);
    return from(16 - slide * 26, 52, 3, 4 - slide * 8, -30);
  }
  return from(-50, -14, 4 + smooth((t - 0.67) / 0.33) * 3, 70, 0);
}

/** Front crawl. */
export function drawSwimmer(renderer: Renderer, lap: Lap, length: number, still: boolean) {
  const { x, y, angle } = swimAt(lap, length);
  const beat = still ? 0.6 : lap.time / 230;
  const [skin, shirt, hair] = ["#b0764e", "#2f4a86", "#17131a"];
  const body: Block[] = [
    block(shirt, [-2.6, 2.6], [-5, 2.4], [-1, 1.7]),
    block(skin, [-1.6, 1.6], [2.6, 6], [0, 3]),
    block(hair, [-1.8, 1.8], [2.4, 5], [1.5, 3.7]),
  ];
  for (const side of [-1, 1]) {
    // One arm reaches over while the other pulls through the water.
    const turn = beat + (side > 0 ? Math.PI : 0);
    for (const [i, out] of [1.6, 3.4, 5.2, 7].entries()) {
      const [py, pz] = [1.4 + Math.cos(turn) * out, 0.7 + Math.sin(turn) * out * 0.8];
      body.push(block(i ? skin : shirt, [side * 3.4 - 0.9, side * 3.4 + 0.9], [py - 1.1, py + 1.1], [pz - 0.8, pz + 0.8]));
    }
    const kick = Math.sin(beat * 2.6 + (side > 0 ? Math.PI : 0)) * 0.9;
    body.push(block("#1b1d27", [side * 1.4 - 1, side * 1.4 + 1], [-11, -5], [kick - 0.4, kick + 1]));
  }
  const roll = still ? 0 : Math.sin(beat) * 0.16;
  drawBlocks(renderer, body, { x, y, z: DEEP + 0.4, angle, pitch: 0.04, roll, scale: 1 });

  // Splashes at the hands and feet, and a wake spreading out behind.
  const [sin, cos] = [Math.sin(angle), Math.cos(angle)];
  const drop = (ahead: number, side: number, up: number, size: number, color = 0xffffffff) =>
    renderer.speck(x + sin * ahead + cos * side, y - cos * ahead + sin * side, DEEP + up, size, color, 3);
  for (let i = 0; i < 22; i += 1) {
    const life = still ? 0.4 : (lap.time / 420 + i * 0.137) % 1;
    const spread = Math.sin(i * 2.4) * (1 + life * 3);
    if (i % 2) drop(-11 - life * 5, spread, 0.4 + Math.sin(life * Math.PI) * 3.4, 0.6);
    else drop(7 + Math.cos(i) * 2, (i % 4 ? 3.4 : -3.4) + spread * 0.6, 0.4 + Math.sin(life * Math.PI) * 2.6, 0.5, 0xfffff0d8);
  }
  for (let i = 0; i < 46; i += 1) {
    const behind = 6 + i * 1.7;
    for (const side of [-1, 1]) if ((i + Math.floor(lap.time / 120)) % 3) drop(-behind, side * (2 + behind * 0.2), 0.3, 0.7, i % 2 ? 0xfff3dcc4 : 0xffe0c09a);
  }
}
