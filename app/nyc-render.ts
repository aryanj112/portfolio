import { makeCanvas } from "./nyc-art";

/** A tiny software 3D renderer: textured walls, a flat ground, cutout sprites and flat-colored cars, all depth-tested. */
export type Tex = { w: number; h: number; data: Uint32Array };
/** Upright rectangle from (x1, y1) to (x2, y2), left to right as seen from outside. */
export type Wall = {
  x1: number; y1: number; x2: number; y2: number; z0: number; z1: number;
  tex: Tex; u0: number; u1: number; v0: number; v1: number; light: number;
  /** How much higher the second end is than the first. */
  climb?: number;
};
/** A flat piece of bridge with nothing under it: a corner, the way across and the way along. `start` is the first row of the drawing. */
export type Deck = { o: Point; u: Point; v: Point; start: number; tex: Tex[] };
export type Point = [x: number, y: number, z: number];
export type Camera = { x: number; y: number; z: number; yaw: number; focal: number; horizon: number };
export type Beam = { x: number; y: number; angle: number };

const NEAR = 4;
const FAR = 1300;
/** The mood of a place: sky bands from top to bottom, the color far things fade into, and what is on the horizon. */
export type Theme = { sky: number[][]; haze: number[]; far: number[]; skyline: "towers" | "hills" };
const pack = ([r, g, b]: number[]) => (0xff000000 | (b << 16) | (g << 8) | r) >>> 0;

export function toTex(canvas: HTMLCanvasElement): Tex {
  const { width: w, height: h } = canvas;
  return { w, h, data: new Uint32Array(canvas.getContext("2d")!.getImageData(0, 0, w, h).data.buffer) };
}

/**
 * The ground is huge, so up close it is stored as one byte per pixel into a list of colors, with two smaller
 * full-color copies for the distance so far-away street markings don't sparkle.
 */
export type Ground = { w: number; h: number; cells: Uint8Array; colors: Uint32Array; far: Tex[]; water: Uint8Array; stretch?: Stretch };
/** A piece of road that goes on for `length` more by repeating the `loop` rows below `from`. */
export type Stretch = { from: number; length: number; loop: number };
/** The row of the drawing that a spot on a stretched ground shows. */
export function rowOf(stretch: Stretch | undefined, y: number) {
  if (!stretch || y >= stretch.from) return y;
  const into = y - stretch.from + stretch.length;
  return into < 0 ? stretch.from + into : stretch.from + (into % stretch.loop);
}
/** How far the water lies below the streets. */
export const WATER_DROP = 10;
/** A beach slopes into the water instead of ending in a wall. */
const WET_SAND = 0xff7cb0cb;
/** Colors past this one are the same colors with a tire track over them. */
export const TRACK = 128;
const STRIP = 1000;

/** The most similar color in the list, and how far off it is. */
function closest(colors: Uint32Array, count: number, pixel: number): [number, number] {
  let [best, gap] = [0, Infinity];
  for (let i = 0; i < count; i += 1) {
    const off = Math.abs((colors[i] & 255) - (pixel & 255)) + Math.abs(((colors[i] >> 8) & 255) - ((pixel >> 8) & 255)) + Math.abs(((colors[i] >> 16) & 255) - ((pixel >> 16) & 255));
    if (off < gap) [best, gap] = [i, off];
  }
  return [best, gap];
}

export function buildGround(w: number, h: number, paint: (ctx: CanvasRenderingContext2D, top: number, height: number) => void, waterColors: string[] = []): Ground {
  const water = new Uint8Array(256);
  // Canvas pixels are stored back to front: alpha, blue, green, red.
  const wet = new Set(waterColors.map((hex) => (0xff000000 | (parseInt(hex.slice(5), 16) << 16) | (parseInt(hex.slice(3, 5), 16) << 8) | parseInt(hex.slice(1, 3), 16)) >>> 0));
  const cells = new Uint8Array(w * h);
  const colors = new Uint32Array(256);
  const known = new Map<number, number>();
  let used = 0;
  const far = [2, 4].map((step) => ({ w: w / step, h: h / step, data: new Uint32Array((w / step) * (h / step)) }));
  const strip = makeCanvas(w, STRIP);
  const ctx = strip.getContext("2d", { willReadFrequently: true })!;
  const small = far.map((level) => {
    const canvas = makeCanvas(level.w, (STRIP * level.w) / w);
    return { level, canvas, ctx: canvas.getContext("2d", { willReadFrequently: true })! };
  });
  for (let top = 0; top < h; top += STRIP) {
    const height = Math.min(STRIP, h - top);
    ctx.setTransform(1, 0, 0, 1, 0, -top);
    paint(ctx, top, height);
    const pixels = new Uint32Array(ctx.getImageData(0, 0, w, height).data.buffer);
    let last = -1;
    let index = 0;
    for (let i = 0, at = top * w; i < pixels.length; i += 1, at += 1) {
      const pixel = pixels[i];
      if (pixel !== last) {
        last = pixel;
        let entry = known.get(pixel);
        if (entry === undefined) {
          // Soft edges make lots of in-between colors. Once the list fills up, those share the closest one there is.
          const [near, gap] = used > 56 && !wet.has(pixel) ? closest(colors, used, pixel) : [0, Infinity];
          if (gap < (used < TRACK - 1 ? 40 : Infinity)) {
            known.set(pixel, near);
            cells[at] = near;
            index = near;
            continue;
          }
          entry = used;
          used += 1;
          known.set(pixel, entry);
          colors[entry] = pixel;
          if (wet.has(pixel)) water[entry] = 1;
          // Never darker than wet asphalt.
          colors[entry + TRACK] = (pixel & 255) > 60 ? (0xff000000 | (((pixel >> 1) & 0x7f7f7f) + 0x1c1610)) >>> 0 : pixel;
        }
        index = entry;
      }
      cells[at] = index;
    }
    for (const { level, canvas, ctx: smallCtx } of small) {
      smallCtx.drawImage(strip, 0, 0, canvas.width, canvas.height);
      const rows = Math.round((height * level.w) / w);
      level.data.set(new Uint32Array(smallCtx.getImageData(0, 0, level.w, rows).data.buffer), Math.round((top * level.w) / w) * level.w);
    }
  }
  return { w, h, cells, colors, far, water };
}

const haze = (z: number) => Math.min(0.92, Math.max(0, (z - 170) / 900));
/** Darken or brighten a pixel, then fade it into the haze. */
function tint(pixel: number, keep: number, r: number, g: number, b: number) {
  const nr = ((pixel & 255) * keep + r) >> 8;
  const ng = (((pixel >> 8) & 255) * keep + g) >> 8;
  const nb = (((pixel >> 16) & 255) * keep + b) >> 8;
  return (0xff000000 | ((nb > 255 ? 255 : nb) << 16) | ((ng > 255 ? 255 : ng) << 8) | (nr > 255 ? 255 : nr)) >>> 0;
}

export class Renderer {
  image = new ImageData(1, 1);
  private w = 1;
  private h = 1;
  private color = new Uint32Array(1);
  private depth = new Float32Array(1);
  private cam: Camera = { x: 0, y: 0, z: 1, yaw: 0, focal: 1, horizon: 0 };
  private sin = 0;
  private cos = 1;
  private readonly towers: number[] = [];
  private readonly hills: number[] = [];
  private theme: Theme = { sky: [[0, 0, 0]], haze: [0, 0, 0], far: [0, 0, 0], skyline: "towers" };

  constructor() {
    // Hazy towers all the way around the horizon.
    let tall = 10;
    for (let i = 0; i < 1024; i += 1) {
      if (i % 9 === 0) tall = 6 + ((i * 7919) % 23) + ((i * 31) % 11 === 0 ? 16 : 0);
      this.towers.push(tall);
      const turn = (i / 1024) * Math.PI * 2;
      this.hills.push(17 + Math.round(Math.sin(turn * 5) * 7 + Math.sin(turn * 13 + 1) * 4 + Math.sin(turn * 31) * 1.5));
    }
  }

  begin(w: number, h: number, cam: Camera, theme: Theme) {
    this.theme = theme;
    if (w !== this.w || h !== this.h) {
      this.w = w;
      this.h = h;
      this.image = new ImageData(w, h);
      this.color = new Uint32Array(this.image.data.buffer);
      this.depth = new Float32Array(w * h);
    }
    this.cam = cam;
    this.sin = Math.sin(cam.yaw);
    this.cos = Math.cos(cam.yaw);
    this.depth.fill(Infinity);
    this.drawSky();
  }

  /** World position to [sideways, ahead] from the camera. */
  private toCamera(x: number, y: number): [number, number] {
    const dx = x - this.cam.x;
    const dy = y - this.cam.y;
    return [dx * this.cos + dy * this.sin, dx * this.sin - dy * this.cos];
  }

  private drawSky() {
    const { w, h, color, cam, theme } = this;
    const skyline = this[theme.skyline];
    const far = pack(theme.far);
    // Looking up or down a hill moves the sky too, instead of squeezing it.
    const horizon = Math.ceil(cam.horizon) + 1;
    const tallSky = h * 0.45;
    for (let y = 0; y < Math.min(h, horizon); y += 1) {
      const band = theme.sky[Math.max(0, Math.min(theme.sky.length - 1, Math.floor(((y - cam.horizon) / tallSky + 1) * theme.sky.length)))];
      color.fill(pack(band), y * w, (y + 1) * w);
    }
    for (let x = 0; x < w; x += 1) {
      const angle = cam.yaw + Math.atan((x - w / 2) / cam.focal);
      const tall = Math.round((skyline[Math.floor((angle / (Math.PI * 2)) * 1024) & 1023] * cam.focal) / 260);
      for (let y = Math.max(0, horizon - tall); y < Math.min(h, horizon); y += 1) color[y * w + x] = far;
    }
  }

  /** Something huge and very far off, standing on the horizon behind everything else. `haze` is how faded it is. */
  backdrop(tex: Tex, x: number, y: number, haze: number) {
    const { cam, w, color } = this;
    const [cx, cz] = this.toCamera(x, y);
    if (cz < 50) return;
    const size = cam.focal / cz;
    const [across, tall] = [tex.w * size, tex.h * size];
    const left = w / 2 + cx * size - across / 2;
    const bottom = Math.ceil(cam.horizon) + 1;
    const [red, green, blue] = this.theme.haze;
    const mix = (from: number, to: number) => Math.round(from + (to - from) * haze);
    for (let py = Math.max(0, Math.ceil(bottom - tall)); py < bottom; py += 1) {
      const row = Math.min(tex.h - 1, Math.floor((py - bottom + tall) / size)) * tex.w;
      for (let px = Math.max(0, Math.ceil(left)); px < Math.min(w, left + across); px += 1) {
        const pixel = tex.data[row + Math.min(tex.w - 1, Math.floor((px - left) / size))];
        if (pixel >>> 24 < 128) continue;
        color[py * w + px] = pack([mix(pixel & 255, red), mix((pixel >> 8) & 255, green), mix((pixel >> 16) & 255, blue)]);
      }
    }
  }

  /**
   * Hills: walks outward along every column of the screen and paints whatever part of the slope rises into view.
   * Level ground at 0 is left for `ground`, which also knows about water. `shade` is how the light falls on a slope.
   */
  terrain({ w: gw, h: gh, cells, colors, far }: Ground, beam: Beam, rise: (x: number, y: number) => number, shade: (x: number, y: number) => number) {
    const { w, h, color, depth, cam, sin, cos } = this;
    const beamSin = Math.sin(beam.angle);
    const beamCos = Math.cos(beam.angle);
    const [hazeR, hazeG, hazeB] = this.theme.haze;
    for (let x = 0; x < w; x += 1) {
      const side = (x + 0.5 - w / 2) / cam.focal;
      const goX = sin + cos * side;
      const goY = sin * side - cos;
      let z0 = 8;
      let h0 = rise(cam.x + goX * z0, cam.y + goY * z0);
      let top = h;
      while (z0 < 2000 && top > 0) {
        const z1 = z0 + Math.max(2.5, z0 * 0.028);
        const h1 = rise(cam.x + goX * z1, cam.y + goY * z1);
        const screen = cam.horizon - (cam.focal * (h1 - cam.z)) / z1;
        const first = Math.max(0, Math.ceil(screen - 0.5));
        if (first < top) {
          if (h0 > 0 || h1 > 0) {
            const slope = (h1 - h0) / (z1 - z0);
            const fog = haze(z1);
            const keep = 256 * (1 - fog) * shade(cam.x + goX * z1, cam.y + goY * z1);
            const [r, g, b] = [hazeR * 256 * fog, hazeG * 256 * fog, hazeB * 256 * fog];
            const blur = Math.max((z1 - z0) / Math.max(1, top - screen), z1 / cam.focal) / 1.6;
            const level = blur < 1 ? 0 : blur < 2.5 ? 1 : 2;
            const size = 1 << level;
            const small = level ? far[level - 1] : null;
            const [tw, th] = small ? [small.w, small.h] : [gw, gh];
            for (let y = top - 1, at = y * w + x; y >= first; y -= 1, at -= w) {
              // Where this pixel's line of sight meets the slope.
              const z = Math.max(z0, Math.min(z1, (cam.z - h0 + slope * z0) / ((y + 0.5 - cam.horizon) / cam.focal + slope)));
              if (depth[at] <= z) continue;
              const wx = cam.x + goX * z;
              const wy = cam.y + goY * z;
              const cell = Math.max(0, Math.min(th - 1, Math.floor(wy / size))) * tw + Math.max(0, Math.min(tw - 1, Math.floor(wx / size)));
              const pixel = small ? small.data[cell] : colors[cells[cell]];
              let bright = keep;
              if (z < 260) {
                const ahead = (wx - beam.x) * beamSin - (wy - beam.y) * beamCos;
                const off = Math.abs((wx - beam.x) * beamCos + (wy - beam.y) * beamSin);
                if (ahead > 12 && ahead < 120 && off < 4 + ahead * 0.3) bright *= ahead < 70 ? 1.45 : 1.2;
              }
              color[at] = tint(pixel, bright, r, g, b);
              depth[at] = z;
            }
          }
          top = first;
        }
        z0 = z1;
        h0 = h1;
      }
    }
  }

  ground({ w: gw, h: gh, cells, colors, far, water, stretch }: Ground, beam: Beam) {
    const { w, h, color, depth, cam, sin, cos } = this;
    const beamSin = Math.sin(beam.angle);
    const beamCos = Math.cos(beam.angle);
    const deeper = (cam.z + WATER_DROP) / cam.z;
    const cellAt = (x: number, y: number) => cells[Math.max(0, Math.min(gh - 1, Math.floor(rowOf(stretch, y)))) * gw + Math.max(0, Math.min(gw - 1, Math.floor(x)))];
    for (let y = Math.max(0, Math.floor(cam.horizon) + 1); y < h; y += 1) {
      const z = (cam.z * cam.focal) / (y + 0.5 - cam.horizon);
      const fog = haze(z);
      const keep = Math.round(256 * (1 - fog));
      const [r, g, b] = this.theme.haze.map((value) => value * 256 * fog);
      const blur = (z * z) / (cam.focal * cam.z) / 2;
      const level = blur < 1 ? 0 : blur < 2.5 ? 1 : 2;
      const { w: tw, h: th } = level ? far[level - 1] : { w: gw, h: gh };
      const data = level ? far[level - 1].data : null;
      const step = z / cam.focal;
      const size = 1 << level;
      let side = (0.5 - w / 2) * step;
      for (let x = 0, at = y * w; x < w; x += 1, at += 1, side += step) {
        if (depth[at] <= z) continue;
        let deep = z;
        let wx = cam.x + sin * z + cos * side;
        let wy = cam.y - cos * z + sin * side;
        if (water[cellAt(wx, wy)]) {
          // Water is lower down, so look past the street level to where it really is.
          const [edgeX, edgeY] = [wx, wy];
          const [goX, goY] = [((sin * z + cos * side) * (deeper - 1)) / 5, ((sin * side - cos * z) * (deeper - 1)) / 5];
          let bank = false;
          for (let i = 0; i < 5 && !bank; i += 1) {
            wx += goX;
            wy += goY;
            bank = !water[cellAt(wx, wy)];
            deep += (z * (deeper - 1)) / 5;
          }
          // Boats and bridge legs stand in it, so they can be in front.
          if (depth[at] <= deep) continue;
          if (bank) {
            // The far bank gets in the way first: a stone seawall.
            color[at] = tint(colors[cells[Math.max(0, Math.min(gh - 1, Math.floor(rowOf(stretch, wy)))) * gw + Math.max(0, Math.min(gw - 1, Math.floor(wx)))]] === WET_SAND ? 0xff70a2bd : (Math.floor(edgeX / 9) + Math.floor(edgeY / 9)) % 2 ? 0xff6f6964 : 0xff7d7670, keep, r, g, b);
            depth[at] = deep;
            continue;
          }
        }
        // Past the edge the last bit of ground repeats, so roads and rivers run on out of sight.
        const tx = Math.max(0, Math.min(tw - 1, Math.floor(wx / size)));
        const ty = Math.max(0, Math.min(th - 1, Math.floor(rowOf(stretch, wy) / size)));
        const pixel = data ? data[ty * tw + tx] : colors[cells[ty * tw + tx]];
        let bright = keep;
        if (z < 260) {
          // Headlights on the road.
          const ahead = (wx - beam.x) * beamSin - (wy - beam.y) * beamCos;
          const off = Math.abs((wx - beam.x) * beamCos + (wy - beam.y) * beamSin);
          if (ahead > 12 && ahead < 120 && off < 4 + ahead * 0.3) bright = ahead < 70 ? 370 : 310;
        }
        color[at] = tint(pixel, bright, r, g, b);
        depth[at] = deep;
      }
    }
  }

  /** The road surface of a bridge, seen from above or below. */
  deck({ o, u, v, start, tex }: Deck, beam: Beam) {
    const { w, h, color, depth, cam, sin, cos } = this;
    const { focal, horizon } = cam;
    const turn = ([x, y, z]: Point): Point => [x * cos + y * sin, -z, x * sin - y * cos];
    const O = turn([o[0] - cam.x, o[1] - cam.y, o[2] - cam.z]);
    const [U, V] = [turn(u), turn(v)];
    const corners = [[0, 0], [1, 0], [1, 1], [0, 1]].map(([a, b]) => O.map((value, i) => value + U[i] * a + V[i] * b));
    const flat: [number, number][] = [];
    corners.forEach((a, i) => {
      const b = corners[(i + 1) % 4];
      if (a[2] >= NEAR) flat.push([w / 2 + (focal * a[0]) / a[2], horizon + (focal * a[1]) / a[2]]);
      if (a[2] >= NEAR !== b[2] >= NEAR) {
        const t = (NEAR - a[2]) / (b[2] - a[2]);
        flat.push([w / 2 + (focal * (a[0] + (b[0] - a[0]) * t)) / NEAR, horizon + (focal * (a[1] + (b[1] - a[1]) * t)) / NEAR]);
      }
    });
    if (flat.length < 3) return;
    const cross = (a: Point, b: Point): Point => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
    const VO = cross(V, O);
    const det = U[0] * VO[0] + U[1] * VO[1] + U[2] * VO[2];
    if (Math.abs(det) < 1e-6) return;
    const [A, B, C] = [VO, cross(O, U), cross(U, V)].map((plane) => plane.map((value) => value / det));
    const [wide, long] = [Math.hypot(...u), Math.hypot(...v)];
    // Below the slope the piece lies on, not just below where it starts.
    const under = cam.z < o[2] + (v[2] * ((cam.x - o[0]) * v[0] + (cam.y - o[1]) * v[1])) / (v[0] * v[0] + v[1] * v[1]);
    const [beamSin, beamCos] = [Math.sin(beam.angle), Math.cos(beam.angle)];
    const ys = flat.map(([, y]) => y);
    const last = Math.min(h - 1, Math.ceil(Math.max(...ys) - 0.5) - 1);
    for (let y = Math.max(0, Math.ceil(Math.min(...ys) - 0.5)); y <= last; y += 1) {
      const at = y + 0.5;
      let [from, to] = [Infinity, -Infinity];
      for (let i = 0; i < flat.length; i += 1) {
        const [x1, y1] = flat[i];
        const [x2, y2] = flat[(i + 1) % flat.length];
        if (y1 <= at === y2 <= at) continue;
        const x = x1 + ((at - y1) / (y2 - y1)) * (x2 - x1);
        from = Math.min(from, x);
        to = Math.max(to, x);
      }
      const sy = (at - horizon) / focal;
      const end = Math.min(w - 1, Math.ceil(to - 0.5) - 1);
      for (let x = Math.max(0, Math.ceil(from - 0.5)), cell = y * w + x; x <= end; x += 1, cell += 1) {
        const sx = (x + 0.5 - w / 2) / focal;
        const z = 1 / (C[0] * sx + C[1] * sy + C[2]);
        if (z <= 0 || z >= depth[cell]) continue;
        const a = (A[0] * sx + A[1] * sy + A[2]) * z;
        const b = (B[0] * sx + B[1] * sy + B[2]) * z;
        const fog = haze(z);
        const blur = (z * z) / (focal * Math.max(6, Math.abs(cam.z - o[2]))) / 2;
        const level = blur < 1 ? 0 : blur < 2.5 ? 1 : 2;
        const { w: tw, h: th, data } = tex[level];
        const size = 1 << level;
        let bright = 256 * (1 - fog);
        const [wx, wy] = [o[0] + u[0] * a + v[0] * b, o[1] + u[1] * a + v[1] * b];
        if (z < 260 && !under) {
          const ahead = (wx - beam.x) * beamSin - (wy - beam.y) * beamCos;
          const off = Math.abs((wx - beam.x) * beamCos + (wy - beam.y) * beamSin);
          if (ahead > 12 && ahead < 120 && off < 4 + ahead * 0.3) bright *= ahead < 70 ? 1.45 : 1.2;
        }
        const pixel = under ? (Math.floor((b * long) / 12) % 2 ? 0xff34363e : 0xff292b32) : data[(Math.floor((start + b * long) / size) % th) * tw + Math.min(tw - 1, Math.max(0, Math.floor((a * wide) / size)))];
        color[cell] = tint(pixel, bright, this.theme.haze[0] * 256 * fog, this.theme.haze[1] * 256 * fog, this.theme.haze[2] * 256 * fog);
        depth[cell] = z;
      }
    }
  }

  wall(wall: Wall) {
    const { w, h, color, depth, cam } = this;
    let [ax, az] = this.toCamera(wall.x1, wall.y1);
    let [bx, bz] = this.toCamera(wall.x2, wall.y2);
    if ((az < NEAR && bz < NEAR) || ax * bz >= bx * az || (az > FAR && bz > FAR)) return;
    let { u0, u1 } = wall;
    let [up0, up1] = [0, wall.climb ?? 0];
    if (az < NEAR) {
      const t = (NEAR - az) / (bz - az);
      ax += (bx - ax) * t;
      u0 += (u1 - u0) * t;
      up0 += (up1 - up0) * t;
      az = NEAR;
    } else if (bz < NEAR) {
      const t = (NEAR - bz) / (az - bz);
      bx += (ax - bx) * t;
      u1 += (u0 - u1) * t;
      up1 += (up0 - up1) * t;
      bz = NEAR;
    }
    const left = w / 2 + (cam.focal * ax) / az;
    const right = w / 2 + (cam.focal * bx) / bz;
    const from = Math.max(0, Math.ceil(left - 0.5));
    const to = Math.min(w - 1, Math.ceil(right - 0.5) - 1);
    const { tex, v0, v1 } = wall;
    for (let x = from; x <= to; x += 1) {
      const t = (x + 0.5 - left) / (right - left);
      const inverse = (1 - t) / az + t / bz;
      const z = 1 / inverse;
      const u = Math.min(tex.w - 1, Math.max(0, Math.floor((((1 - t) * u0) / az + (t * u1) / bz) * z)));
      const up = up1 || up0 ? (((1 - t) * up0) / az + (t * up1) / bz) * z : 0;
      const top = cam.horizon - (cam.focal * (wall.z1 + up - cam.z)) / z;
      const bottom = cam.horizon - (cam.focal * (wall.z0 + up - cam.z)) / z;
      const step = (v1 - v0) / (bottom - top);
      const fog = haze(z);
      const keep = Math.round(256 * (1 - fog) * wall.light);
      const [r, g, b] = this.theme.haze.map((value) => value * 256 * fog);
      const first = Math.max(0, Math.ceil(top - 0.5));
      const last = Math.min(h - 1, Math.ceil(bottom - 0.5) - 1);
      let v = v0 + (first + 0.5 - top) * step;
      for (let y = first, at = first * w + x; y <= last; y += 1, at += w, v += step) {
        if (z >= depth[at]) continue;
        const pixel = tex.data[Math.min(tex.h - 1, Math.floor(v)) * tex.w + u];
        if (pixel >>> 24 < 128) continue;
        color[at] = tint(pixel, keep, r, g, b);
        depth[at] = z;
      }
    }
  }

  /** Flat cutout that always faces the camera, standing on (x, y) at height z. */
  sprite(tex: Tex, x: number, y: number, z: number, scale = 1, nearest = NEAR) {
    const { w, h, color, depth, cam } = this;
    const [cx, cz] = this.toCamera(x, y);
    if (cz < nearest || cz > FAR) return;
    const size = (cam.focal / cz) * scale;
    const left = w / 2 + (cam.focal * cx) / cz - (tex.w * size) / 2;
    const bottom = cam.horizon - (cam.focal * (z - cam.z)) / cz;
    const top = bottom - tex.h * size;
    const fog = haze(cz);
    const keep = Math.round(256 * (1 - fog));
    const [r, g, b] = this.theme.haze.map((value) => value * 256 * fog);
    const lastX = Math.min(w - 1, Math.ceil(left + tex.w * size - 0.5) - 1);
    const lastY = Math.min(h - 1, Math.ceil(bottom - 0.5) - 1);
    for (let py = Math.max(0, Math.ceil(top - 0.5)); py <= lastY; py += 1) {
      const row = Math.min(tex.h - 1, Math.floor((py + 0.5 - top) / size)) * tex.w;
      for (let px = Math.max(0, Math.ceil(left - 0.5)); px <= lastX; px += 1) {
        const at = py * w + px;
        if (cz >= depth[at]) continue;
        const pixel = tex.data[row + Math.min(tex.w - 1, Math.floor((px + 0.5 - left) / size))];
        if (pixel >>> 24 < 128) continue;
        color[at] = tint(pixel, keep, r, g, b);
        depth[at] = cz;
      }
    }
  }

  /** Flat four-sided face. `shadow` darkens whatever is already there instead. */
  face(points: Point[], [red, green, blue]: number[], light: number, shadow = false) {
    const { w, h, color, depth, cam } = this;
    const flat: [number, number, number][] = [];
    for (const [x, y, z] of points) {
      const [cx, cz] = this.toCamera(x, y);
      if (cz < 2 || cz > FAR) return;
      flat.push([w / 2 + (cam.focal * cx) / cz, cam.horizon - (cam.focal * (z - cam.z)) / cz, 1 / cz]);
    }
    let area = 0;
    flat.forEach(([x, y], i) => {
      const [nx, ny] = flat[(i + 1) % flat.length];
      area += x * ny - nx * y;
    });
    if (area <= 0.01) return;
    // 1/z is a plane across the screen.
    const [[x0, y0, q0], [x1, y1, q1], [x2, y2, q2]] = flat;
    const [x3, y3, q3] = flat[3];
    let det = (x1 - x0) * (y2 - y0) - (x2 - x0) * (y1 - y0);
    let [ex, ey, eq] = [x1, y1, q1];
    if (Math.abs(det) < 0.01) {
      [ex, ey, eq] = [x3, y3, q3];
      det = (ex - x0) * (y2 - y0) - (x2 - x0) * (ey - y0);
      if (Math.abs(det) < 0.01) return;
    }
    const slopeX = ((eq - q0) * (y2 - y0) - (q2 - q0) * (ey - y0)) / det;
    const slopeY = ((q2 - q0) * (ex - x0) - (eq - q0) * (x2 - x0)) / det;
    const fog = haze(1 / q0);
    const mix = (value: number, i: number) => Math.min(255, Math.round(value * light * (1 - fog) + this.theme.haze[i] * fog));
    const fill = (0xff000000 | (mix(blue, 2) << 16) | (mix(green, 1) << 8) | mix(red, 0)) >>> 0;
    const xs = flat.map((point) => point[0]);
    const ys = flat.map((point) => point[1]);
    const lastY = Math.min(h - 1, Math.floor(Math.max(...ys)));
    const lastX = Math.min(w - 1, Math.floor(Math.max(...xs)));
    for (let y = Math.max(0, Math.floor(Math.min(...ys))); y <= lastY; y += 1) {
      for (let x = Math.max(0, Math.floor(Math.min(...xs))); x <= lastX; x += 1) {
        const px = x + 0.5;
        const py = y + 0.5;
        let inside = true;
        for (let i = 0; i < 4 && inside; i += 1) {
          const [ax, ay] = flat[i];
          const [bx, by] = flat[(i + 1) % 4];
          inside = (bx - ax) * (py - ay) - (by - ay) * (px - ax) >= 0;
        }
        if (!inside) continue;
        const at = y * w + x;
        const z = 1 / (q0 + (px - x0) * slopeX + (py - y0) * slopeY);
        if (shadow) {
          if (z < depth[at] + 3) color[at] = tint(color[at], 130, 0, 0, 0);
        } else if (z < depth[at]) {
          color[at] = fill;
          depth[at] = z;
        }
      }
    }
  }

  /** Square speck: snow, sparks, dust. */
  speck(x: number, y: number, z: number, size: number, pixel: number, biggest = 4) {
    const { w, h, color, depth, cam } = this;
    const [cx, cz] = this.toCamera(x, y);
    if (cz < 5) return;
    const px = Math.floor(w / 2 + (cam.focal * cx) / cz);
    const py = Math.floor(cam.horizon - (cam.focal * (z - cam.z)) / cz);
    const wide = Math.min(biggest, Math.max(1, Math.round((cam.focal * size) / cz)));
    for (let dy = 0; dy < wide; dy += 1) {
      for (let dx = 0; dx < wide; dx += 1) {
        if (px + dx < 0 || py + dy < 0 || px + dx >= w || py + dy >= h) continue;
        const at = (py + dy) * w + px + dx;
        if (cz < depth[at]) color[at] = pixel;
      }
    }
  }
}
