import { whole } from "./drive-world";
import { rect, shape } from "./nook-pixels";
import { makeCanvas } from "./nyc-art";
import { type Tex, toTex, type Wall } from "./nyc-render";

/**
 * The tunnel out of the hills and onto the Golden Gate. The highway and San Francisco each hold a copy, so the car can
 * hop from one to the other in the middle of it without anyone noticing. `along` is measured from that spot, toward
 * San Francisco; `across` is to the driver's right on the way there.
 */
export const TUNNEL = { from: -400, to: 500 };
const TALL = 42;
const WIDE = 52;
const NARROW = 34;
/** Half the width, squeezing from the highway's lanes down to the bridge's. */
export const tunnelHalf = (along: number) => WIDE - (WIDE - NARROW) * Math.max(0, Math.min(1, (along - 360) / 125));

const FACE = { w: 520, h: 150 };

function hillside(half: number): Tex {
  const canvas = makeCanvas(FACE.w, FACE.h);
  const ctx = canvas.getContext("2d")!;
  const middle = FACE.w / 2;
  shape(ctx, "#8f8a4e", 0, 0, [[0, 150], [0, 92], [60, 60], [130, 34], [200, 12], [260, 4], [330, 14], [400, 42], [470, 70], [520, 96], [520, 150]]);
  shape(ctx, "#a89a58", 0, 0, [[60, 60], [130, 34], [200, 12], [260, 4], [236, 40], [190, 70], [120, 84]]);
  shape(ctx, "#767c44", 0, 0, [[330, 14], [400, 42], [470, 70], [520, 96], [520, 120], [420, 90], [350, 60]]);
  for (let i = 0; i < 260; i += 1) {
    const [x, y] = [(i * 97) % FACE.w, 40 + ((i * 53) % 106)];
    if (Math.abs(x - middle) < half + 18 && y > 92) continue;
    if (y > 24 + Math.abs(x - middle) * 0.32) rect(ctx, i % 3 ? "#7f8448" : "#b3a45e", x, y, 5, 1);
  }
  // Concrete mouth, then the hole itself.
  const top = FACE.h - TALL;
  rect(ctx, "#9b9489", middle - half - 9, top - 10, half * 2 + 18, TALL + 10);
  rect(ctx, "#c2baac", middle - half - 9, top - 10, half * 2 + 18, 3);
  rect(ctx, "#d1492e", middle - half - 2, top - 2, half * 2 + 4, 2);
  ctx.clearRect(middle - half, top, half * 2, TALL);
  return toTex(canvas);
}

function tiles(): Tex {
  const canvas = makeCanvas(60, TALL);
  const ctx = canvas.getContext("2d")!;
  rect(ctx, "#4b4a55", 0, 0, 60, TALL);
  rect(ctx, "#2e2d38", 0, 0, 60, 10);
  rect(ctx, "#ffd98a", 8, 6, 26, 3);
  rect(ctx, "#fff3c4", 10, 7, 22, 1);
  rect(ctx, "#6a6470", 0, 14, 60, 1);
  for (let x = 0; x < 60; x += 12) rect(ctx, "#403f4a", x, 15, 1, 25);
  for (let y = 21; y < 40; y += 6) rect(ctx, "#403f4a", 0, y, 60, 1);
  rect(ctx, "#8c8478", 0, 39, 60, 3);
  return toTex(canvas);
}

/** What daylight looks like from deep inside. */
function daylight(): Tex {
  const canvas = makeCanvas(60, TALL);
  const ctx = canvas.getContext("2d")!;
  ["#f6b082", "#ffd4a0", "#fad0ac"].forEach((color, i) => rect(ctx, color, 0, i * 8, 60, 8));
  rect(ctx, "#a08c80", 0, 23, 60, TALL - 23);
  return toTex(canvas);
}

/** `spot` turns along and across into a place in that world. `end` is where that world really comes out. */
export function buildTunnel(walls: Wall[], spot: (along: number, across: number) => [number, number], end: "from" | "to") {
  const both = (a: [number, number], b: [number, number], rest: Omit<Wall, "x1" | "y1" | "x2" | "y2">) => {
    walls.push({ x1: a[0], y1: a[1], x2: b[0], y2: b[1], ...rest }, { x1: b[0], y1: b[1], x2: a[0], y2: a[1], ...rest });
  };
  const tile = whole(tiles());
  const roof = toTex((() => {
    const canvas = makeCanvas(2, 2);
    rect(canvas.getContext("2d")!, "#24232d", 0, 0, 2, 2);
    return canvas;
  })());
  for (let at = TUNNEL.from; at < TUNNEL.to; at += 25) {
    const next = at + 25;
    const u = ((at - TUNNEL.from) % 50) + 0;
    for (const side of [-1, 1]) both(spot(at, side * tunnelHalf(at)), spot(next, side * tunnelHalf(next)), { ...tile, u0: u, u1: u + 25, z0: 0, z1: TALL, light: side > 0 ? 1 : 0.86 });
    // There is no ceiling to draw, so a row of beams stands in for it.
    if (at > TUNNEL.from) both(spot(at, -WIDE - 60), spot(at, WIDE + 60), { ...whole(roof), z0: TALL, z1: 116, light: 1 });
  }
  const blind = end === "to" ? TUNNEL.from : TUNNEL.to;
  both(spot(blind, -tunnelHalf(blind)), spot(blind, tunnelHalf(blind)), { ...whole(daylight()), z0: 0, z1: TALL, light: 1 });
  const mouth = TUNNEL[end];
  both(spot(mouth, -FACE.w / 2), spot(mouth, FACE.w / 2), { ...whole(hillside(tunnelHalf(mouth))), z0: 0, z1: FACE.h, light: 1 });
}
