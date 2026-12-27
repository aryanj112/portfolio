import { whole, writeText } from "./drive-world";
import { rect } from "./nook-pixels";
import { makeCanvas } from "./nyc-art";
import { type Block, block, drawBlocks, glow, pair } from "./nyc-cars";
import { type Renderer, type Tex, toTex } from "./nyc-render";

/** Pop-up concerts on a barge by the Brooklyn Bridge, while that singer's station is on. */
export type Star = "bieber" | "adele";
type Pen = (color: string, x: number, y: number, w: number, h: number) => void;

const SHOW: Record<Star, { name: string; wash: [string, string]; lights: string[] }> = {
  bieber: { name: "JUSTIN BIEBER", wash: ["#5a2a86", "#2a4fa0"], lights: ["#ff5fc4", "#6fd8ff", "#ffe066"] },
  adele: { name: "ADELE", wash: ["#6a1626", "#3a1030"], lights: ["#ffcf7a", "#ff9a5c", "#fff0d0"] },
};

const paint = (w: number, h: number, draw: (r: Pen) => void) => {
  const canvas = makeCanvas(w, h);
  const ctx = canvas.getContext("2d")!;
  draw((color, x, y, rw, rh) => rect(ctx, color, x, y, rw, rh));
  return toTex(canvas);
};

/** Swept sandy hair, a big lilac hoodie over a white tee, baggy jeans and white sneakers. */
const bieber = (beat: number) =>
  paint(34, 50, (r) => {
    const [up, sway] = beat ? [1, 2] : [0, 0];
    const [skin, hair, light] = ["#f0c4a2", "#a8743f", "#cf9c5c"];
    r("#6f8fb5", 9 - sway, 31, 7, 15);
    r("#6f8fb5", 18, 31, 7, 15);
    r("#54749a", 15 - sway, 33, 1, 13);
    r("#54749a", 24, 33, 1, 13);
    r("#ffffff", 7 - sway, 46, 9, 3);
    r("#ffffff", 18, 46, 9, 3);
    r("#b79ae0", 7, 16 - up, 20, 17);
    r("#9a7cc8", 7, 31 - up, 20, 2);
    r("#ffffff", 14, 16 - up, 6, 14);
    r("#9a7cc8", 11, 14 - up, 12, 3);
    r("#e6c24a", 15, 18 - up, 4, 1);
    r("#e6c24a", 16, 19 - up, 2, 1);
    // One arm up to the crowd, one on the mic.
    if (beat) {
      r("#b79ae0", 25, 6, 5, 13);
      r(skin, 26, 2, 4, 4);
    } else {
      r("#b79ae0", 26, 17, 5, 12);
      r(skin, 27, 29, 4, 3);
    }
    r("#b79ae0", 4, 18 - up, 5, 6);
    r("#b79ae0", 6, 14 - up, 6, 5);
    r(skin, 12, 12 - up, 3, 3);
    r(skin, 13, 4 - up, 9, 10);
    r(hair, 11, 1 - up, 13, 4);
    r(hair, 11, 4 - up, 2, 4);
    r(hair, 22, 4 - up, 2, 3);
    r(light, 13, 0 - up, 9, 2);
    r(light, 18, 2 - up, 6, 2);
    r(light, 21, 4 - up, 2, 1);
    r("#7a5230", 14, 7 - up, 2, 1);
    r("#7a5230", 19, 7 - up, 2, 1);
    r("#3a2a20", 15, 8 - up, 1, 1);
    r("#3a2a20", 19, 8 - up, 1, 1);
    r("#c9736a", 16, 11 - up, 3, 1);
    r("#17171c", 11, 11 - up, 4, 2);
    r("#8b9099", 9, 12 - up, 2, 2);
  });

/** Long honey-blonde waves, winged eyeliner, red lips and a floor-length black gown that sparkles. */
const adele = (beat: number) =>
  paint(34, 50, (r) => {
    const [skin, hair, light] = ["#f4cdb0", "#c98f45", "#edc277"];
    // The gown spreads out toward the floor.
    r("#15131c", 10, 17, 14, 14);
    for (let i = 0; i < 18; i += 1) r("#15131c", 11 - Math.floor(i / 3.4), 31 + i, 12 + Math.floor(i / 3.4) * 2, 1);
    for (let i = 0; i < 26; i += 1) r((i + beat) % 2 ? "#8d86a8" : "#4a4560", 10 + ((i * 7) % 14), 18 + ((i * 11) % 30), 1, 1);
    r(skin, 12, 15, 10, 3);
    r(skin, 14, 18, 6, 1);
    // Big waves over both shoulders.
    r(hair, 9, 2, 16, 8);
    r(hair, 7, 6, 5, 16);
    r(hair, 22, 6, 5, 16);
    r(light, 10, 1, 11, 3);
    r(light, 8, 8, 2, 5);
    r(light, 24, 10, 2, 6);
    r(light, 9, 16, 2, 4);
    r(skin, 13, 4, 8, 11);
    r(light, 12, 3, 5, 2);
    r("#3a2418", 14, 7, 2, 1);
    r("#3a2418", 18, 7, 2, 1);
    r("#17131a", 13, 9, 3, 1);
    r("#17131a", 18, 9, 3, 1);
    r("#5a8a7a", 15, 9, 1, 1);
    r("#5a8a7a", 18, 9, 1, 1);
    r("#e6c24a", 12, 11, 1, 2);
    r("#e6c24a", 21, 11, 1, 2);
    r("#c4202e", 15, 12, 4, beat ? 2 : 1);
    // One hand out, one on the stand.
    r("#15131c", 22, 18, 4, 5);
    if (beat) {
      r(skin, 25, 13, 7, 3);
      r(skin, 31, 11, 2, 3);
    } else {
      r(skin, 24, 22, 3, 8);
    }
    r("#15131c", 8, 18, 4, 5);
    r(skin, 5, 21, 5, 3);
    r("#aeb4c0", 5, 14, 1, 35);
    r("#aeb4c0", 2, 48, 7, 1);
    r("#17171c", 5, 12, 6, 2);
    r("#e6c24a", 11, 12, 2, 2);
  });

/** A band player or dancer in the shadows. */
const backup = (coat: string) => (beat: number) =>
  paint(20, 44, (r) => {
    r("#22232c", 5 - beat, 28, 4, 14);
    r("#22232c", 11 + beat, 28, 4, 14);
    r(coat, 4, 13, 12, 16);
    r(coat, beat ? 0 : 1, beat ? 8 : 15, 4, 11);
    r(coat, beat ? 16 : 15, beat ? 15 : 8, 4, 11);
    r("#b98258", 7, 4, 6, 8);
    r("#1c1410", 6, 2, 8, 4);
  });

/** Fans from behind, arms up and phones out. */
const fan = (coat: string, hair: string, phone: boolean) => (beat: number) =>
  paint(14, 24, (r) => {
    r("#22252e", 5, 19, 2, 5);
    r("#22252e", 8, 19, 2, 5);
    r(coat, 3, 11, 8, 9);
    r(hair, 4, 4, 6, 8);
    r(coat, 1, beat ? 3 : 6, 2, 9);
    r("#d9a27e", 1, beat ? 1 : 4, 2, 2);
    if (!phone) return;
    r(coat, 11, 4, 2, 8);
    r("#cfeaff", 11, 1, 2, 3);
  });

const BARGE: Block[] = [
  ...[-75, -25, 25].map((x) => block("#5b4a3a", [x, x + 50], [-44, 44], [-10, 1])),
  ...[-75, -25, 25].map((x) => block("#c8323c", [x, x + 50], [-44.4, -44], [-5, -2])),
  block("#22232c", [-50, 0], [2, 40], [1, 9]),
  block("#22232c", [0, 50], [2, 40], [1, 9]),
  // Speakers, then the frame the lights hang on.
  ...pair((x) => block("#17171c", x, [4, 16], [9, 32]), 42, 51),
  ...pair((x) => block("#3a3d48", x, [3.6, 4], [11, 19]), 43.5, 49.5),
  ...pair((x) => block("#3a3d48", x, [3.6, 4], [21, 30]), 43.5, 49.5),
  ...pair((x) => block("#8b9099", x, [2, 5], [1, 58]), 54, 57),
  block("#8b9099", [-57, 0], [2, 5], [55, 58]),
  block("#8b9099", [0, 57], [2, 5], [55, 58]),
];

const backdrop = (star: Star, beat: number) => {
  const { name, wash, lights } = SHOW[star];
  const canvas = makeCanvas(84, 44);
  const ctx = canvas.getContext("2d")!;
  rect(ctx, "#101018", 0, 0, 84, 44);
  for (let y = 0; y < 40; y += 4) rect(ctx, wash[(y / 4 + beat) % 2], 2, y + 2, 80, 4);
  for (let i = 0; i < 40; i += 1) rect(ctx, lights[(i + beat) % 3], 4 + ((i * 29) % 76), 4 + ((i * 17) % 36), 1, 1);
  const wide = makeCanvas(84, 12);
  const pen = wide.getContext("2d")!;
  writeText(pen, "#ffffff", name, 1, 2);
  // Center whatever got written, as large as fits.
  const pixels = pen.getImageData(0, 0, 84, 12).data;
  let end = 0;
  for (let i = 3; i < pixels.length; i += 4) if (pixels[i]) end = Math.max(end, ((i - 3) / 4) % 84);
  const scale = Math.min(2, Math.floor(76 / end) || 1);
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(wide, 0, 0, end + 1, 12, Math.round(42 - (end * scale) / 2), 5, (end + 1) * scale, 12 * scale);
  return toTex(canvas);
};

type Cast = { lead: Tex[]; backups: Tex[][]; screens: Tex[] };
const casts = new Map<Star, Cast>();
let fans: Tex[][] | null = null;
const frames = (make: (beat: number) => Tex) => [make(0), make(1)];

function castOf(star: Star) {
  let cast = casts.get(star);
  if (!cast) {
    cast = {
      lead: frames(star === "bieber" ? bieber : adele),
      backups: (star === "bieber" ? ["#3b6ea5", "#c8323c"] : ["#2b2d35", "#3a2740"]).map((coat) => frames(backup(coat))),
      screens: [0, 1].map((beat) => backdrop(star, beat)),
    };
    casts.set(star, cast);
  }
  return cast;
}

const abgr = (hex: string) => (0xff000000 | (parseInt(hex.slice(5), 16) << 16) | (parseInt(hex.slice(3, 5), 16) << 8) | parseInt(hex.slice(1, 3), 16)) >>> 0;

/** The barge sits north of the bridge with the crowd between the road and the stage. */
export function drawConcert(renderer: Renderer, { x, y }: { x: number; y: number }, star: Star, time: number, nearest: number) {
  const { lead, backups, screens } = castOf(star);
  const { lights } = SHOW[star];
  // Bieber's crowd jumps; Adele's sways.
  const tempo = star === "bieber" ? 260 : 620;
  const beat = Math.floor(time / tempo) % 2;
  const bulbs = Array.from({ length: 9 }, (_, i) => glow(lights[(i + Math.floor(time / tempo)) % 3], [-50 + i * 11.8, -45 + i * 11.8], [0.6, 2], [51.5, 55]));
  const strip = Array.from({ length: 10 }, (_, i) => glow(lights[(i + beat) % 3], [-50 + i * 10, -41 + i * 10], [1.4, 2], [7.4, 8.8]));
  const at = { x, y, z: 0, angle: 0, pitch: 0, roll: 0, scale: 1 };
  drawBlocks(renderer, [...BARGE, ...strip, ...bulbs], at);
  const screen = { ...whole(screens[Math.floor(time / (tempo * 2)) % 2]), z0: 9, z1: 53, light: 1.1 };
  renderer.wall({ x1: x - 42, y1: y - 38, x2: x + 42, y2: y - 38, ...screen });
  const pace = star === "bieber" ? 9 : 4;
  const stroll = Math.sin(time / (star === "bieber" ? 900 : 2600)) * pace;
  const hop = star === "bieber" ? Math.abs(Math.sin((time / tempo) * Math.PI)) * 2.4 : 0;
  backups.forEach((look, i) => renderer.sprite(look[star === "bieber" ? beat : Math.floor(time / 1240) % 2], x + (i ? 26 : -26), y - 28, 9, 0.44, nearest));
  renderer.sprite(lead[beat], x + stroll, y - 13, 9 + hop, 0.56, nearest);
  fans ??= [["#c8323c", "#2a1a12", false], ["#3b6ea5", "#c98f45", true], ["#d9a441", "#17120f", false], ["#2f7043", "#6b3f22", true], ["#8a5aa8", "#2a1a12", false], ["#e8e2d4", "#8a4a2a", true]].map(
    ([coat, hair, phone]) => frames(fan(coat as string, hair as string, phone as boolean)),
  );
  for (let i = 0; i < 66; i += 1) {
    const row = i % 6;
    const place = Math.floor(i / 6);
    const bounce = star === "bieber" ? Math.max(0, Math.sin((time / tempo) * Math.PI + i * 1.3)) * 2.2 : 0;
    const sway = star === "adele" ? Math.sin(time / 900 + row) * 1.6 : 0;
    renderer.sprite(fans[(place * 5 + row * 2) % 6][Math.floor(time / tempo + i * 0.37) % 2], x - 64 + place * 12.6 + (row % 2) * 6 + sway, y + 6 + row * 6.4, 1 + bounce, 0.6, nearest);
  }
  // Beams sweeping down from the lights, and confetti over everyone.
  for (let i = 0; i < 5; i += 1) {
    const aim = Math.sin(time / 1100 + i * 1.7) * 26;
    for (let step = 0; step < 16; step += 1) {
      const t = step / 16;
      renderer.speck(x - 40 + i * 20 + aim * t, y - 3 + 30 * t, 51 - 34 * t, 0.7, abgr(lights[i % 3]), 4);
    }
  }
  for (let i = 0; i < 70; i += 1) {
    const fall = (time * 0.012 + i * 13.7) % 60;
    renderer.speck(x - 70 + ((i * 31) % 140) + Math.sin(time / 500 + i) * 3, y - 30 + ((i * 17) % 70), 62 - fall, 0.7, abgr(lights[i % 3]), 4);
  }
}
