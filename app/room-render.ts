import type { Tex } from "./nyc-render";

/** Draws indoor places: flat textured panels at any slant, seen by a camera that can look up and down, lit by a flashlight. */
export type Vec = [x: number, y: number, z: number];
export type Panel = {
  /** Top left corner, then the way along the top edge and down the side. */
  o: Vec;
  u: Vec;
  v: Vec;
  tex: Tex;
  /** How many texture pixels fit across and down. */
  across: number;
  down: number;
  /** 1 is normal. */
  light: number;
  /** Shines by itself. */
  glow?: boolean;
  /** Which way it faces, if it can only be seen from one side. */
  n?: Vec;
};
/** `yaw` 0 looks along +y and turns toward +x. `pitch` above 0 looks up. */
export type Eye = { x: number; y: number; z: number; yaw: number; pitch: number; roll: number; focal: number };
export type Lighting = {
  /** Light everywhere, as red, green and blue. */
  ambient: Vec;
  /** How quickly the dark closes in, or 0 for a lit room. */
  gloom: number;
  /** Flashlight: where it points on screen (0 to 1), and how strong it is. */
  torch: { x: number; y: number; power: number } | null;
};

const NEAR = 1.5;
const dot = (a: Vec, b: Vec) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a: Vec, b: Vec): Vec => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const GLOWS = 255;

export class RoomRenderer {
  image = new ImageData(1, 1);
  private w = 1;
  private h = 1;
  private color = new Uint32Array(1);
  private depth = new Float32Array(1);
  private lit = new Uint8Array(1);
  private eye: Eye = { x: 0, y: 0, z: 0, yaw: 0, pitch: 0, roll: 0, focal: 1 };
  private right: Vec = [1, 0, 0];
  private low: Vec = [0, 0, -1];
  private ahead: Vec = [0, 1, 0];

  begin(w: number, h: number, eye: Eye) {
    if (w !== this.w || h !== this.h) {
      [this.w, this.h] = [w, h];
      this.image = new ImageData(w, h);
      this.color = new Uint32Array(this.image.data.buffer);
      this.depth = new Float32Array(w * h);
      this.lit = new Uint8Array(w * h);
    }
    this.eye = eye;
    const [sy, cy, sp, cp] = [Math.sin(eye.yaw), Math.cos(eye.yaw), Math.sin(eye.pitch), Math.cos(eye.pitch)];
    this.ahead = [sy * cp, cy * cp, sp];
    const right: Vec = [cy, -sy, 0];
    const low: Vec = [sy * sp, cy * sp, -cp];
    const [sr, cr] = [Math.sin(eye.roll), Math.cos(eye.roll)];
    this.right = right.map((value, i) => value * cr + low[i] * sr) as Vec;
    this.low = low.map((value, i) => value * cr - right[i] * sr) as Vec;
    this.color.fill(0xff000000);
    this.depth.fill(Infinity);
    this.lit.fill(0);
  }

  private turn(p: Vec): Vec {
    return [dot(p, this.right), dot(p, this.low), dot(p, this.ahead)];
  }

  /** A panel's corner and edges as the camera sees them: right, down and ahead. */
  frame({ o, u, v }: Pick<Panel, "o" | "u" | "v">): [Vec, Vec, Vec] {
    const { x, y, z } = this.eye;
    return [this.turn([o[0] - x, o[1] - y, o[2] - z]), this.turn(u), this.turn(v)];
  }

  /** The way a spot on the screen looks out into the world. Straight ahead is 1 long. */
  ray(px: number, py: number): Vec {
    const [a, b] = [(px - this.w / 2) / this.eye.focal, (py - this.h / 2) / this.eye.focal];
    return this.ahead.map((value, i) => value + this.right[i] * a + this.low[i] * b) as Vec;
  }

  panel(panel: Panel) {
    const { w, h, color, depth, lit, eye } = this;
    const { n, o, tex } = panel;
    if (n && (eye.x - o[0]) * n[0] + (eye.y - o[1]) * n[1] + (eye.z - o[2]) * n[2] <= 0) return;
    const [O, U, V] = this.frame(panel);
    const corners: Vec[] = [
      O,
      [O[0] + U[0], O[1] + U[1], O[2] + U[2]],
      [O[0] + U[0] + V[0], O[1] + U[1] + V[1], O[2] + U[2] + V[2]],
      [O[0] + V[0], O[1] + V[1], O[2] + V[2]],
    ];
    if (corners.every((c) => c[2] < NEAR)) return;
    // Cut off whatever is behind the camera, then flatten.
    const flat: [number, number][] = [];
    const [midX, midY, focal] = [w / 2, h / 2, eye.focal];
    corners.forEach((a, i) => {
      const b = corners[(i + 1) % 4];
      if (a[2] >= NEAR) flat.push([midX + (focal * a[0]) / a[2], midY + (focal * a[1]) / a[2]]);
      if (a[2] >= NEAR !== b[2] >= NEAR) {
        const t = (NEAR - a[2]) / (b[2] - a[2]);
        flat.push([midX + (focal * (a[0] + (b[0] - a[0]) * t)) / NEAR, midY + (focal * (a[1] + (b[1] - a[1]) * t)) / NEAR]);
      }
    });
    let [top, bottom, left, right] = [Infinity, -Infinity, Infinity, -Infinity];
    for (const [x, y] of flat) {
      top = Math.min(top, y);
      bottom = Math.max(bottom, y);
      left = Math.min(left, x);
      right = Math.max(right, x);
    }
    if (bottom < 0 || top > h || right < 0 || left > w) return;

    const VO = cross(V, O);
    const det = dot(U, VO);
    if (Math.abs(det) < 1e-6) return;
    // How far across and down the panel a pixel is, both over its distance, change evenly over the screen.
    const A = VO.map((value) => value / det) as Vec;
    const B = cross(O, U).map((value) => value / det) as Vec;
    const C = cross(U, V).map((value) => value / det) as Vec;
    const { w: tw, h: th, data } = tex;
    const shade = panel.glow ? GLOWS : Math.max(0, Math.min(250, Math.round(panel.light * 128)));
    const [aStep, bStep, qStep] = [A[0] / focal, B[0] / focal, C[0] / focal];
    const last = Math.min(h - 1, Math.ceil(bottom - 0.5) - 1);
    for (let y = Math.max(0, Math.ceil(top - 0.5)); y <= last; y += 1) {
      const at = y + 0.5;
      let [from, to] = [Infinity, -Infinity];
      for (let i = 0; i < flat.length; i += 1) {
        const [x1, y1] = flat[i];
        const [x2, y2] = flat[(i + 1) % flat.length];
        if (y1 <= at === y2 <= at) continue;
        const x = x1 + ((at - y1) / (y2 - y1)) * (x2 - x1);
        if (x < from) from = x;
        if (x > to) to = x;
      }
      const start = Math.max(0, Math.ceil(from - 0.5));
      const end = Math.min(w - 1, Math.ceil(to - 0.5) - 1);
      const sx = (start + 0.5 - midX) / focal;
      const sy = (at - midY) / focal;
      let a = A[0] * sx + A[1] * sy + A[2];
      let b = B[0] * sx + B[1] * sy + B[2];
      let q = C[0] * sx + C[1] * sy + C[2];
      for (let x = start, cell = y * w + start; x <= end; x += 1, cell += 1, a += aStep, b += bStep, q += qStep) {
        const z = 1 / q;
        if (z >= depth[cell] || z <= 0) continue;
        const tx = Math.max(0, Math.min(panel.across - 0.01, a * z * panel.across));
        const ty = Math.max(0, Math.min(panel.down - 0.01, b * z * panel.down));
        const pixel = data[(Math.floor(ty) % th) * tw + (Math.floor(tx) % tw)];
        if (pixel >>> 24 < 128) continue;
        color[cell] = pixel;
        depth[cell] = z;
        lit[cell] = shade;
      }
    }
  }

  /** A flat cutout that always faces the camera, standing at (x, y, z). `lean` tips it over sideways. */
  cutout(tex: Tex, x: number, y: number, z: number, scale: number, light = 1, glow = false, lean = 0) {
    const { yaw } = this.eye;
    const [sin, cos] = [Math.sin(lean), Math.cos(lean)];
    const [w, h] = [tex.w * scale, tex.h * scale];
    const u: Vec = [Math.cos(yaw) * w * cos, -Math.sin(yaw) * w * cos, -w * sin];
    const v: Vec = [-Math.cos(yaw) * h * sin, Math.sin(yaw) * h * sin, -h * cos];
    this.panel({ o: [x - u[0] / 2 - v[0], y - u[1] / 2 - v[1], z - u[2] / 2 - v[2]], u, v, tex, across: tex.w, down: tex.h, light, glow });
  }

  /** Turns the plain colors into light and dark. */
  light({ ambient, gloom, torch }: Lighting) {
    const { w, h, color, depth, lit } = this;
    const reach = Math.min(w * 0.47, h * 0.4);
    for (let y = 0, at = 0; y < h; y += 1) {
      const dy = torch ? (y - torch.y * h) / reach : 0;
      for (let x = 0; x < w; x += 1, at += 1) {
        const shade = lit[at];
        if (shade === GLOWS) continue;
        const z = depth[at];
        const near = gloom ? 1 / (1 + z * gloom) : 1;
        let beam = 0;
        if (torch) {
          const dx = (x - torch.x * w) / reach;
          const off = dx * dx + dy * dy;
          // A bright middle, a ring, and a faint spill around it.
          if (off < 1.9) beam = (off < 0.32 ? 1 : off < 1 ? 1.12 - off * 0.62 : (1.9 - off) * 0.2) * torch.power * Math.min(1.25, 95 / (z + 38));
        }
        // Coarse steps of light, with a checkerboard between them.
        const step = Math.floor((beam * 14 + ((x + y) & 1) * 0.5)) / 14;
        const base = shade / 128;
        const pixel = color[at];
        const r = (pixel & 255) * base * (ambient[0] * near + step);
        const g = ((pixel >> 8) & 255) * base * (ambient[1] * near + step * 0.95);
        const b = ((pixel >> 16) & 255) * base * (ambient[2] * near + step * 0.8);
        color[at] = (0xff000000 | ((b > 255 ? 255 : b) << 16) | ((g > 255 ? 255 : g) << 8) | (r > 255 ? 255 : r)) >>> 0;
      }
    }
  }
}
