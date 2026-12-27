/** Shared pixel-art helpers for the nook's rooms. */
export const SCENE_W = 320;
export const SCENE_H = 170;
export const FLOOR_Y = 146;
export const FEET_Y = 157;

export type Ctx = CanvasRenderingContext2D;
/** How far a room's walls and floor reach, so it fills any screen shape. */
export type Extent = { left: number; right: number; top: number; bottom: number };
export type Rect = { x: number; y: number; w: number; h: number };

export function rect(ctx: Ctx, color: string, x: number, y: number, w: number, h: number) {
  ctx.fillStyle = color;
  ctx.fillRect(x, y, w, h);
}

export function sprite(
  ctx: Ctx,
  palette: Record<string, string>,
  rows: string[],
  x: number,
  y: number,
  flip = false,
) {
  rows.forEach((row, dy) => {
    for (let dx = 0; dx < row.length; dx += 1) {
      const color = palette[row[flip ? row.length - 1 - dx : dx]];
      if (color) rect(ctx, color, x + dx, y + dy, 1, 1);
    }
  });
}

/** Small repeatable random generator so the rooms look the same on every visit. */
export function seeded(seed: number) {
  let state = seed;
  return () => {
    state = (state * 16807) % 2147483647;
    return state / 2147483647;
  };
}

export function woodGrain(ctx: Ctx, random: () => number, x: number, y: number, w: number, h: number) {
  for (let i = 0; i < (w * h) / 40; i += 1) {
    const color = random() > 0.5 ? "rgba(255,190,120,0.10)" : "rgba(40,12,4,0.16)";
    const length = 2 + Math.floor(random() * 5);
    const gx = x + Math.floor(random() * w);
    const gy = y + Math.floor(random() * Math.max(1, h - length));
    rect(ctx, color, gx, gy, 1, Math.min(length, h));
  }
}

export function drawFloor(ctx: Ctx, { left, right, bottom }: Extent) {
  rect(ctx, "#4a200e", left, FLOOR_Y, right - left, bottom - FLOOR_Y);
  for (let y = FLOOR_Y; y < bottom; y += 5) {
    rect(ctx, "#6d3418", left, y, right - left, 4);
    for (let x = left + ((y * 13) % 37); x < right; x += 41) rect(ctx, "#4a200e", x, y, 1, 4);
  }
  rect(ctx, "rgba(0,0,0,0.28)", left, FLOOR_Y, right - left, 1);
}

type Points = [number, number][];

/** Fill a polygon with whole pixels. */
export function shape(ctx: Ctx, color: string, ox: number, oy: number, points: Points) {
  const ys = points.map(([, y]) => y);
  for (let y = Math.min(...ys); y < Math.max(...ys); y += 1) {
    const at = y + 0.5;
    const xs = points
      .flatMap(([x1, y1], i) => {
        const [x2, y2] = points[(i + 1) % points.length];
        return y1 <= at !== y2 <= at ? [x1 + ((at - y1) / (y2 - y1)) * (x2 - x1)] : [];
      })
      .sort((a, b) => a - b);
    for (let i = 0; i + 1 < xs.length; i += 2) {
      const from = Math.round(xs[i]);
      rect(ctx, color, ox + from, oy + y, Math.round(xs[i + 1]) - from, 1);
    }
  }
}

/** Filled circle. */
export function disc(ctx: Ctx, color: string, cx: number, cy: number, r: number) {
  for (let y = -r; y < r; y += 1) {
    const half = Math.round(Math.sqrt(r * r - (y + 0.5) ** 2));
    rect(ctx, color, cx - half, cy + y, half * 2, 1);
  }
}
