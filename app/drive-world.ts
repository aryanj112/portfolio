import type { Meetup } from "./knicks";
import { type Ctx, rect, type Rect, seeded } from "./nook-pixels";
import { type Art, drawPerson, makeCanvas, render } from "./nyc-art";
import { CABLE_CARS, isCable, sizeOf, type TrafficId } from "./nyc-cars";
import type { Deck, Ground, Point, Tex, Theme, Wall } from "./nyc-render";
import { toTex } from "./nyc-render";

/** What every place you can drive in is made of, and the tools for building one. */
export type PlaceId = "ny" | "road" | "sf";
export type Spot = { x: number; y: number; angle: number };
/** Flat cutout that turns to face the camera. `z` is how high it stands. */
export type Cutout = { x: number; y: number; z: number; tex: Tex };
export type Landmark = { name: string; x: number; y: number };

/** A car keeping to its lane. In a city `line` is an avenue or (when `across`) a street; on the highway it is a lane. */
export type Traffic = {
  id: TrafficId; across: boolean; line: number; at: number; from: number; to: number;
  heading: 1 | -1; speed: number; cruise: number; half: number; x: number; y: number; angle: number;
};
export type Walker = { x: number; y: number; from: number; to: number; way: 1 | -1; scared: number; frames: Tex[] };
/** `road` is how wide the streets are, if not the usual. */
export type Grid = { avenues: number[]; streets: number[]; road?: number };

export type World = {
  start: Spot;
  ground: Ground;
  mini: HTMLCanvasElement;
  /** Where something is on the small map, and how far the map is turned from the real thing. */
  onMap: (x: number, y: number) => [number, number];
  mapTurn: number;
  walls: Wall[];
  cutouts: Cutout[];
  /** Times Square, redrawn as its billboards change. */
  screens: { tex: Tex; canvas: HTMLCanvasElement; x: number; y: number } | null;
  solids: Rect[];
  /** Solids tall enough to block the camera. */
  buildings: Rect[];
  cables: { points: Point[]; color: number }[];
  /** Height of the ground, in a place with hills. */
  rise?: (x: number, y: number) => number;
  /** The same without the bridges, which have air under them. */
  land?: (x: number, y: number) => number;
  decks?: Deck[];
  /** An island to swim to: where to look at it from, and where he climbs out. */
  swim?: { name: string; shore: Rect; x: number; y: number; landing: { x: number; y: number }; door: { x: number; y: number }; on: (x: number, y: number) => boolean };
  /** How bright a slope is, from which way it faces. */
  shade?: (x: number, y: number) => number;
  isRoad: (x: number, y: number) => boolean;
  /** Get out and walk here. */
  park?: Rect;
  /** A building he can walk into, and which way he faces to go in. */
  door?: { x: number; y: number; angle: number; to: "wall" | "ferry"; note: string };
  /** Where the teleporter drops him. */
  drop?: Spot;
  /** Where a barge can pull up for a concert. */
  concert?: { x: number; y: number };
  /** People to drive up to; the radio makes way for them. */
  meetup?: Meetup;
  /** A city on the horizon, seen once you are `from` away. */
  skyline?: { tex: Tex; x: number; y: number; from: number; near?: number };
  /** Halfway through a tunnel that carries on in another place: cross it and the car is there. */
  seam?: { x: number; y: number; angle: number; to: PlaceId };
  /** Whether the local station is still out of reach here. */
  crackle?: (x: number, y: number) => boolean;
  /** Name of the street at a spot. At a corner it goes by the way the car is pointing. */
  street: (x: number, y: number, angle: number) => string | null;
  /** How far a point has to move to be back where cars can go. */
  contain: (x: number, y: number) => [number, number];
  landmarks: Landmark[];
  /** Drive in here to end up somewhere else. */
  exits: { zone: Rect; to: PlaceId; arrive: Spot }[];
  traffic: Traffic[];
  /** Puts a car where its lane is. */
  place: (car: Traffic) => void;
  /** Street corners with traffic lights. */
  grid: Grid | null;
  walkers: Walker[];
  theme: (x: number) => Theme;
  /** From 0 (clear) to 1 (snowing). */
  snow: (x: number) => number;
};

export const ROAD = 48;
export const BLOCK_W = 152;
export const BLOCK_H = 120;
export const SIDEWALK = 8;
export const LOT = 52;

export const within = ({ x, y, w, h }: Rect, px: number, py: number) => px >= x && px < x + w && py >= y && py < y + h;

/** Distance from a point to a road made of straight pieces. */
export function toLine(line: [number, number][], x: number, y: number) {
  let best = Infinity;
  for (let i = 1; i < line.length; i += 1) {
    const [ax, ay] = line[i - 1];
    const [dx, dy] = [line[i][0] - ax, line[i][1] - ay];
    const t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy)));
    best = Math.min(best, Math.hypot(x - ax - dx * t, y - ay - dy * t));
  }
  return best;
}

export type Shore = { y: number; left: number; right: number }[];
/** West and east edges of the land at a given height on the map. */
export function shoreAt(outline: Shore, y: number) {
  const i = outline.findIndex((point) => point.y >= y);
  const at = Math.max(1, i < 0 ? outline.length - 1 : i);
  const [a, b] = [outline[at - 1], outline[at]];
  const t = Math.max(0, Math.min(1, (y - a.y) / (b.y - a.y)));
  return { left: a.left + (b.left - a.left) * t, right: a.right + (b.right - a.right) * t };
}

/** Finds the avenue or street a spot is on. */
export function gridStreet({ avenues, streets, road = ROAD }: Grid, avenueNames: string[], streetNames: string[], x: number, y: number, angle: number) {
  const avenue = avenueNames[avenues.findIndex((at) => x >= at && x < at + road)];
  const street = streetNames[streets.findIndex((at) => y >= at && y < at + road)];
  const upDown = Math.abs(Math.cos(angle)) > Math.abs(Math.sin(angle));
  return (upDown ? (avenue ?? street) : (street ?? avenue)) ?? null;
}

/* ---------- cars and people ---------- */

type Kinds = TrafficId[];
export const CITY_CARS: Kinds = ["cab", "cab", "cab", "black", "white", "gray", "blue", "bus"];

/** Spreads cars along avenues and streets, half going each way. */
export function gridTraffic(grid: Grid, seed: number, kinds: Kinds) {
  const random = seeded(seed);
  const half = (grid.road ?? ROAD) / 2;
  const cars: Traffic[] = [];
  const fill = (across: boolean, line: number, from: number, to: number, count: number, only?: TrafficId | "cable") => {
    for (let i = 0; i < count; i += 1) {
      const id = only === "cable" ? CABLE_CARS[cars.length % CABLE_CARS.length] : (only ?? kinds[Math.floor(random() * kinds.length)]);
      cars.push({
        id, across, line, from, to,
        at: from + ((i + 0.2 + random() * 0.5) * (to - from)) / count,
        heading: i % 2 ? 1 : -1,
        speed: 40,
        cruise: only ? 30 : 38 + random() * 22,
        half: Math.round((id === "bus" ? 24 : isCable(id) ? 19 : 14) * sizeOf(id)),
        x: 0, y: 0, angle: 0,
      });
    }
  };
  const place = (car: Traffic) => {
    const { across, heading, line, at } = car;
    const side = half * (11 / 24);
    const lane = across ? grid.streets[line] + half + (heading > 0 ? side : -side) : grid.avenues[line] + half + (heading < 0 ? side : -side);
    car.x = across ? at : lane;
    car.y = across ? lane : at;
    car.angle = across ? (heading * Math.PI) / 2 : heading < 0 ? 0 : Math.PI;
  };
  return {
    cars,
    place,
    down: (avenue: number, from: number, to: number, count: number, only?: TrafficId | "cable") =>
      fill(false, avenue, grid.streets[from] + half, grid.streets[to] + half, count, only),
    across: (street: number, from: number, to: number, count: number, only?: TrafficId | "cable") =>
      fill(true, street, grid.avenues[from] + half, grid.avenues[to] + half, count, only),
  };
}

/** People strolling along the blocks that `corner` picks. */
export function makeWalkers(count: number, seed: number, umbrellas: boolean, corner: (i: number, random: () => number) => { from: number; y: number }): Walker[] {
  const random = seeded(seed);
  const looks = ["#c8323c", "#3b6ea5", "#d9a441", "#2f7043", "#8a5aa8", "#e8e2d4"].flatMap((coat) =>
    (umbrellas ? [true, false] : [false]).map((umbrella) =>
      [false, true].map((step) => {
        const canvas = makeCanvas(18, 22);
        drawPerson(canvas.getContext("2d")!, 7, 22, coat, umbrella, step);
        return toTex(canvas);
      }),
    ),
  );
  return Array.from({ length: count }, (_, i) => {
    const { from, y } = corner(i, random);
    return {
      x: from + random() * 140,
      y,
      from,
      to: from + 144,
      way: random() > 0.5 ? (1 as const) : (-1 as const),
      scared: 0,
      frames: looks[Math.floor(random() * looks.length)],
    };
  });
}

/* ---------- signs ---------- */

const GLYPHS: Record<string, string> = {
  A: "757550", B: "656560", C: "744470", D: "655560", E: "746470", F: "746440", G: "745570", H: "557550", I: "722270", J: "311570",
  K: "556550", L: "444470", M: "577550", N: "755550", O: "755570", P: "757440", Q: "755730", R: "756550", S: "747170", T: "722220",
  U: "555570", V: "555520", W: "557750", X: "552550", Y: "557220", Z: "712470", " ": "000000", "0": "755570", "1": "262270",
  "2": "717470", "3": "717170", "4": "557110", "5": "747170", "6": "747570", "7": "711110", "8": "757570", "9": "757170", "-": "007000", ".": "000020", "/": "112440",
};
/** Tiny block letters, 3 wide and 5 tall. */
export function writeText(ctx: Ctx, color: string, text: string, x: number, y: number) {
  [...text].forEach((letter, i) => {
    [...GLYPHS[letter]].forEach((bits, line) => {
      for (let bit = 0; bit < 3; bit += 1) if (Number(bits) & (4 >> bit)) rect(ctx, color, x + i * 4 + bit, y + line, 1, 1);
    });
  });
}
const signArt = (lines: string[]): Art => {
  const w = Math.max(...lines.map((line) => line.length)) * 4 + 7;
  const h = lines.length * 8 + 5;
  return {
    w,
    h,
    draw: (r, ctx) => {
      r("#e8f0e6", 0, 0, w, h);
      r("#1d6b41", 1, 1, w - 2, h - 2);
      lines.forEach((line, i) => writeText(ctx, "#f6fbf4", line, Math.round((w - line.length * 4 + 1) / 2), 4 + i * 8));
    },
  };
};

const railing: Art = {
  w: 30,
  h: 7,
  draw: (r) => {
    r("#39424f", 0, 0, 30, 1);
    r("#8f9bab", 0, 1, 30, 1);
    r("#39424f", 0, 4, 30, 1);
    for (let x = 0; x < 30; x += 10) r("#39424f", x, 0, 2, 7);
  },
};

/* ---------- buildings ---------- */

export type Skin = { tex: Tex; u0: number; u1: number; v0: number; v1: number };
export type Style = "low" | "mid" | "high";
const WIDTHS = [26, 34, 42, 50, 58];
export const whole = (tex: Tex): Skin => ({ tex, u0: 0, u1: tex.w, v0: 0, v1: tex.h });

type Plan = {
  seed: number;
  heights: Record<Style, [number, number]>;
  building: (style: Style, w: number, h: number, seed: number) => Art;
  tree: Art;
  roof?: Art;
  /** Distance to the avenue that cuts through the grid, which buildings make way for. */
  toDiagonal: (x: number, y: number) => number;
  /** Height of the ground, if it isn't flat. */
  rise?: (x: number, y: number) => number;
  /** What shows below a building on a slope. */
  footing?: Art;
  /** Windows that stick out of the small houses: where on the front, from floor to roof. */
  bay?: (w: number, h: number) => { from: number; to: number; top: number; bottom: number };
};

export function createBuilder({ seed, heights, building, tree, roof, toDiagonal, rise = () => 0, footing, bay }: Plan) {
  const walls: Wall[] = [];
  const cutouts: Cutout[] = [];
  const solids: Rect[] = [];
  const buildings: Rect[] = [];
  const random = seeded(seed);

  const railSkin = whole(toTex(render(railing)));
  /** A railing along the water, open wherever a gap (a bridge) comes through. */
  const rail = (points: [number, number][], gaps: Rect[] = []) => {
    for (let i = 1; i < points.length; i += 1) {
      const [[ax, ay], [bx, by]] = [points[i - 1], points[i]];
      const length = Math.hypot(bx - ax, by - ay);
      const count = Math.max(1, Math.ceil(length / 30));
      for (let k = 0; k < count; k += 1) {
        const [x1, y1, x2, y2] = [ax + ((bx - ax) * k) / count, ay + ((by - ay) * k) / count, ax + ((bx - ax) * (k + 1)) / count, ay + ((by - ay) * (k + 1)) / count];
        if (gaps.some((gap) => within(gap, (x1 + x2) / 2, (y1 + y2) / 2))) continue;
        const skin = { ...railSkin, u1: length / count, z0: 0, z1: railing.h, light: 1 };
        walls.push({ x1, y1, x2, y2, ...skin }, { x1: x2, y1: y2, x2: x1, y2: y1, ...skin });
      }
    }
  };
  /** How high the ground is under whatever is being built. */
  let base = 0;
  /** Four walls around a footprint whose south edge is `front`. */
  const box = (x: number, front: number, w: number, d: number, low: number, high: number, face: Skin, side: Skin) => {
    const back = front - d;
    const [z0, z1] = [low + base, high + base];
    walls.push(
      { x1: x, y1: front, x2: x + w, y2: front, z0, z1, light: 1, ...face },
      { x1: x + w, y1: back, x2: x, y2: back, z0, z1, light: 0.9, ...face },
      { x1: x + w, y1: front, x2: x + w, y2: back, z0, z1, light: 0.78, ...side },
      { x1: x, y1: back, x2: x, y2: front, z0, z1, light: 0.78, ...side },
    );
  };

  // A set of buildings to pick from, drawn as needed, so a whole city doesn't have to be drawn one by one.
  const stock = new Map<string, { h: number; face: Skin; side: Skin }[]>();
  const stockFor = (style: Style, w: number) => {
    const known = stock.get(`${style}${w}`);
    if (known) return known;
    const made = Array.from({ length: 7 }, () => {
      const [low, high] = heights[style];
      const h = low + Math.floor(random() * (high - low));
      const look = 1 + Math.floor(random() * 99999);
      return { h, face: whole(toTex(render(building(style, w, h, look)))), side: whole(toTex(render(building(style, LOT, h, look)))) };
    });
    stock.set(`${style}${w}`, made);
    return made;
  };

  const roofTex = roof && toTex(render(roof));
  const treeTex = toTex(render(tree));
  const planted: { x: number; y: number }[] = [];
  const plant = (x: number, y: number, tex = treeTex) => {
    planted.push({ x, y });
    cutouts.push({ x, y, z: rise(x, y), tex });
    solids.push({ x: x - 3, y: y - 3, w: 6, h: 6 });
  };
  const footprint = (x: number, front: number, w: number) => {
    const lot = { x, y: front - LOT, w, h: LOT };
    solids.push(lot);
    buildings.push(lot);
  };
  const inTheWay = (x: number, front: number, w: number) => {
    for (let dx = 0; dx <= w; dx += w / 4) for (let dy = 0; dy <= LOT; dy += LOT / 4) if (toDiagonal(x + dx, front - dy) < 30) return true;
    return false;
  };

  const footingSkin = footing && whole(toTex(render(footing)));
  /** Levels the ground for a building: it sits partway up the slope, on a concrete base that reaches down to the street. */
  const settle = (x: number, front: number, w: number) => {
    const corners = [rise(x, front), rise(x + w, front), rise(x, front - LOT), rise(x + w, front - LOT)];
    const [low, high] = [Math.min(...corners), Math.max(...corners)];
    base = 0;
    if (high - low < 0.5 || !footingSkin) {
      base = high;
      return;
    }
    const level = low + (high - low) * 0.7;
    const skin = { ...footingSkin, v1: Math.min(footingSkin.v1, level - low + 3) };
    box(x, front, w, LOT, low - 3, level, { ...skin, u1: Math.min(skin.u1, w) }, { ...skin, u1: Math.min(skin.u1, LOT) });
    base = level;
  };

  /** Bay windows on the front and back of a house, sticking out over the sidewalk. */
  const addBay = (x: number, front: number, w: number, h: number, face: Skin) => {
    if (!bay) return;
    const { from, to, top, bottom } = bay(w, h);
    const [z0, z1, out] = [h - bottom + base, h - top + base, 5];
    const [v0, v1] = [top, bottom];
    for (const [y, way] of [[front, 1], [front - LOT, -1]] as const) {
      // Seen from the back, the drawing runs the other way.
      const [a, b] = way > 0 ? [x + from, x + to] : [x + w - from, x + w - to];
      const near = y + way * out;
      const inset = way * 3;
      walls.push(
        { x1: a + inset, y1: near, x2: b - inset, y2: near, z0, z1, light: way > 0 ? 1.04 : 0.94, ...face, u0: from + 3, u1: to - 3, v0, v1 },
        { x1: a, y1: y, x2: a + inset, y2: near, z0, z1, light: 0.72, ...face, u0: from, u1: from + 5, v0, v1 },
        { x1: b - inset, y1: near, x2: b, y2: y, z0, z1, light: 0.86, ...face, u0: to - 5, u1: to, v0, v1 },
      );
    }
  };

  /** Fill a stretch of a block with ordinary buildings, shoulder to shoulder. */
  const row = (from: number, to: number, front: number, style: Style) => {
    let x = from;
    while (to - x >= 20) {
      let w = 34 + Math.floor(random() * 24);
      if (to - x - w < 26) w = to - x;
      const pick = stockFor(style, WIDTHS.reduce((a, b) => (Math.abs(b - w) < Math.abs(a - w) ? b : a)));
      const { h, face, side } = pick[Math.floor(random() * pick.length)];
      const top = random();
      if (inTheWay(x, front, w)) {
        // The diagonal leaves little triangles; they get a tree.
        if (toDiagonal(x + w / 2, front - 26) > 40) plant(x + w / 2, front - 26);
      } else {
        settle(x, front, w);
        if (h > 120) {
          // Skyscrapers step back on the way up.
          const step = Math.round(h * 0.42);
          const trim = (skin: Skin): Skin => ({ ...skin, u0: 5, u1: skin.u1 - 5, v1: step });
          box(x, front, w, LOT, 0, h - step, { ...face, v0: step }, { ...side, v0: step });
          box(x + 5, front - 5, w - 10, LOT - 10, h - step, h, trim(face), trim(side));
        } else box(x, front, w, LOT, 0, h, face, side);
        if (style === "low") addBay(x, front, w, h, face);
        base = 0;
        footprint(x, front, w);
        if (roofTex && top > 0.72 && h < 120) cutouts.push({ x: x + w / 2, y: front - 14, z: h - 5, tex: roofTex });
      }
      x += w;
    }
  };

  /** Turn a landmark's drawing into a stack of boxes that follows its outline, so towers step in as they rise. */
  const tower = (art: Art, x: number, front: number, rise = 1) => {
    const { w, h } = art;
    const canvas = render(art);
    const tex = toTex(canvas);
    const span = (y: number) => {
      let [l, r] = [w, -1];
      for (let i = 0; i < w; i += 1) {
        if (tex.data[y * w + i] >>> 24 < 128) continue;
        l = Math.min(l, i);
        r = Math.max(r, i + 1);
      }
      return [l, r];
    };
    settle(x, front, w);
    const thick = Math.min(LOT, w);
    let y = 0;
    while (y < h) {
      let [l, r] = span(y);
      let end = y + 1;
      if (r > 0) {
        const [l0, r0] = [l, r];
        for (; end < h; end += 1) {
          const [nl, nr] = span(end);
          if (nr < 0 || Math.abs(nl - l0) > 2 || Math.abs(nr - r0) > 2) break;
          l = Math.min(l, nl);
          r = Math.max(r, nr);
        }
        const d = Math.max(2, Math.round((thick * (r - l)) / w));
        const rows = { tex, v0: y, v1: end };
        box(x + l, front - (thick - d) / 2, r - l, d, (h - end) * rise, (h - y) * rise, { ...rows, u0: l, u1: r }, { ...rows, u0: l, u1: l + Math.min(d, r - l) });
      }
      y = end;
    }
    base = 0;
    footprint(x, front, w);
    return { tex, canvas };
  };

  /** A green sign over a road that runs east and west, facing cars that come from `side`. */
  const gantry = (x: number, y: number, half: number, lines: string[], side: "west" | "east" = "west") => {
    const front = whole(toTex(render(signArt(lines))));
    const steel = whole(toTex(render({ w: 4, h: 4, draw: (r) => r("#6d727a", 0, 0, 4, 4) })));
    const [a, b] = side === "west" ? [y - half, y + half] : [y + half, y - half];
    const tall = Math.round((half * 1.5 * front.tex.h) / front.tex.w);
    const inset = (b - a) / 8;
    base = rise(x, y);
    const low = 34 + base;
    walls.push(
      { x1: x, y1: a + inset, x2: x, y2: b - inset, z0: low, z1: low + tall, light: 1, ...front },
      { x1: x, y1: b - inset, x2: x, y2: a + inset, z0: low, z1: low + tall, light: 0.7, ...steel },
    );
    for (const pole of [y - half - 2, y + half]) {
      box(x + 0.5, pole + 2, 2, 2, 0, 38 + tall, steel, steel);
      solids.push({ x, y: pole, w: 3, h: 2 });
    }
    box(x + 0.5, y + half + 2, 2, half * 2 + 4, 36 + tall, 38 + tall, steel, steel);
    base = 0;
  };

  return { walls, cutouts, solids, buildings, random, box, rail, row, tower, plant, planted, gantry };
}
export type Builder = ReturnType<typeof createBuilder>;

/** The two main cables of a hanging bridge and the lines below them. `towers` are the spots where the cables peak. */
export function hangCables(along: "x" | "y", edges: [number, number], from: number, towers: [number, number], to: number, top: number): Point[] {
  const points: Point[] = [];
  const [first, second] = towers;
  for (const edge of edges) {
    for (const [a, za, b, zb] of [[from, 5, first, top], [first, top, second, top], [second, top, to, 5]]) {
      for (let at = a; at < b; at += 1) {
        const t = (at - a) / (b - a);
        const z = za + (zb - za) * t - (za === zb ? top * 0.65 : 16) * 4 * t * (1 - t);
        const put = (height: number) => points.push(along === "x" ? [at, edge, height] : [edge, at, height]);
        put(z);
        if ((at - a) % 10 === 5) for (let low = 6; low < z; low += 2) put(low);
      }
    }
  }
  return points;
}
