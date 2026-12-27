import { type DiscMotif, type MusicCd, musicCds, type MusicVinyl, musicVinyls } from "./music-cds";
import { type Ctx, drawFloor, type Extent, FEET_Y, FLOOR_Y, type Rect, rect, seeded, sprite, woodGrain } from "./nook-pixels";

export type GuitarId = "kid-acoustic" | "blue-tele" | "tacoma-acoustic" | "larry-carlton-s7";
export type PortraitId = "john-mayer" | "eric-clapton" | "jimi-hendrix";
export type MusicItemId = GuitarId | PortraitId | "mic" | "piano" | "vinyl" | "cd" | MusicCd["id"] | MusicVinyl["id"];

export type MusicItem = {
  id: MusicItemId;
  kind: "guitar" | "portrait" | "mic" | "piano" | "record";
  label: string;
  /** Shown on hover instead of the label. */
  hint?: string;
  action: string;
  hit: Rect;
  /** Where he stands to use it. */
  standX: number;
};

export const PLAY_X = 66;

export const musicItems: MusicItem[] = [
  { id: "kid-acoustic", kind: "guitar", label: "Kid-size acoustic", hint: "My first guitar", action: "Play the kid-size acoustic", hit: { x: 12, y: 18, w: 29, h: 78 }, standX: 27 },
  { id: "blue-tele", kind: "guitar", label: "Blue Tele", hint: "My first electric Tele", action: "Play the blue Tele", hit: { x: 41, y: 18, w: 31, h: 78 }, standX: 57 },
  { id: "tacoma-acoustic", kind: "guitar", label: "Tacoma cutaway acoustic", action: "Play the Tacoma cutaway acoustic", hit: { x: 72, y: 18, w: 34, h: 78 }, standX: 89 },
  { id: "larry-carlton-s7", kind: "guitar", label: "Larry Carlton S7 (HSS)", action: "Play the Larry Carlton S7", hit: { x: 106, y: 18, w: 31, h: 78 }, standX: 121 },
  { id: "john-mayer", kind: "portrait", label: "John Mayer", action: "Daydream about John Mayer playing live", hit: { x: 149, y: 14, w: 26, h: 34 }, standX: 162 },
  { id: "eric-clapton", kind: "portrait", label: "Eric Clapton", action: "Daydream about Eric Clapton playing live", hit: { x: 180, y: 14, w: 26, h: 34 }, standX: 193 },
  { id: "jimi-hendrix", kind: "portrait", label: "Jimi Hendrix", action: "Daydream about Jimi Hendrix playing live", hit: { x: 211, y: 14, w: 26, h: 34 }, standX: 224 },
  { id: "mic", kind: "mic", label: "Mic", hint: "My singing inspirations", action: "Sing into the mic", hit: { x: 101, y: 112, w: 25, h: 48 }, standX: 113 },
  { id: "piano", kind: "piano", label: "Grand piano", hint: "Next instrument to learn", action: "Play the grand piano", hit: { x: 140, y: 82, w: 100, h: 74 }, standX: 148 },
  { id: "vinyl", kind: "record", label: "Vinyl player", action: "Play the next record", hit: { x: 248, y: 92, w: 32, h: 30 }, standX: 262 },
  { id: "cd", kind: "record", label: "CD player", action: "Play the next CD", hit: { x: 280, y: 92, w: 30, h: 30 }, standX: 293 },
];

type GuitarSpec = {
  centerX: number;
  /** Body rows, top to bottom. Each row is one or more [left, right] spans around the neck. */
  body: [number, number][][];
  neck: number;
  /** Body colors from the outline inward. */
  shades: string[];
  neckColor: string;
  board: string;
};

const mirrored = (widths: number[]): [number, number][][] => widths.map((w) => [[-w, w]]);
const paired = (left: number[], right: number[]): [number, number][][] => left.map((w, i) => [[-w, right[i]]]);

const GUITARS: Record<GuitarId, GuitarSpec> = {
  "kid-acoustic": {
    centerX: 27,
    body: mirrored([3, 5, 6, 6, 6, 6, 5, 5, 4, 5, 6, 7, 7, 8, 8, 8, 7, 7, 6, 4]),
    neck: 17,
    shades: ["#5e3214", "#c98a43", "#e2ae62"],
    neckColor: "#8a5528",
    board: "#3a2012",
  },
  "blue-tele": {
    centerX: 57,
    body: paired(
      [6, 8, 8, 9, 9, 8, 8, 7, 7, 7, 8, 8, 9, 9, 10, 10, 10, 10, 9, 9, 8, 6],
      [2, 2, 3, 7, 8, 8, 7, 7, 6, 7, 8, 8, 9, 9, 10, 10, 10, 10, 9, 9, 8, 6],
    ),
    neck: 25,
    shades: ["#173a66", "#2f74bd", "#4c97de"],
    neckColor: "#e3b873",
    board: "#f0cd8f",
  },
  "tacoma-acoustic": {
    centerX: 89,
    body: paired(
      [5, 8, 9, 10, 10, 10, 10, 10, 9, 9, 8, 8, 8, 9, 10, 11, 12, 13, 13, 13, 13, 13, 13, 12, 12, 11, 9, 6],
      [2, 2, 2, 3, 5, 7, 8, 9, 9, 8, 8, 8, 8, 9, 10, 11, 12, 13, 13, 13, 13, 13, 13, 12, 12, 11, 9, 6],
    ),
    neck: 25,
    shades: ["#4c2410", "#d79a4a", "#edc27a"],
    neckColor: "#6b3a1c",
    board: "#24130c",
  },
  "larry-carlton-s7": {
    centerX: 121,
    body: [
      [[-8, -6]],
      [[-9, -5]],
      [[-9, -4]],
      [[-10, -3], [6, 7]],
      [[-10, -3], [4, 8]],
      [[-10, 9]],
      [[-9, 9]],
      [[-8, 8]],
      [[-8, 7]],
      [[-7, 7]],
      [[-8, 7]],
      [[-8, 8]],
      [[-9, 9]],
      [[-10, 9]],
      [[-10, 10]],
      [[-10, 10]],
      [[-10, 10]],
      [[-10, 10]],
      [[-10, 10]],
      [[-9, 9]],
      [[-9, 9]],
      [[-8, 8]],
      [[-6, 7]],
      [[-4, 4]],
    ],
    neck: 25,
    shades: ["#120a08", "#3a1408", "#a83c0c", "#e8741a", "#ff9d2e"],
    neckColor: "#d9a35c",
    board: "#5b3018",
  },
};

export function isGuitar(id: string | null): id is GuitarId {
  return id !== null && id in GUITARS;
}

export const isElectric = (id: GuitarId) => id === "blue-tele" || id === "larry-carlton-s7";
/** The electrics and the cutaway acoustic have pickups. The kid-size one does not. */
export const plugsIn = (id: GuitarId) => id !== "kid-acoustic";

/** A guitar hanging on the wall. */
export function drawWallGuitar(ctx: Ctx, id: GuitarId, active: boolean) {
  const { centerX: cx, body, neck, shades, neckColor, board } = GUITARS[id];
  const top = active ? 23 : 25;
  const bodyY = top + 7 + neck;
  const filled = new Set<string>();
  body.forEach((spans, y) =>
    spans.forEach(([from, to]) => {
      for (let x = from; x <= to; x += 1) filled.add(`${x},${y}`);
    }),
  );
  const depth = (x: number, y: number) => {
    for (let d = 1; d < shades.length; d += 1) {
      if (![[d, 0], [-d, 0], [0, d], [0, -d]].every(([dx, dy]) => filled.has(`${x + dx},${y + dy}`))) return d - 1;
    }
    return shades.length - 1;
  };
  const cells = [...filled].map((key) => key.split(",").map(Number));

  if (active) {
    for (const [x, y] of cells) rect(ctx, "#ffe9a8", cx + x - 1, bodyY + y - 1, 3, 3);
    rect(ctx, "#ffe9a8", cx - 4, top - 1, 9, 8);
    rect(ctx, "#ffe9a8", cx - 2, top, 5, neck + 8);
  } else {
    for (const [x, y] of cells) rect(ctx, "rgba(0,0,0,0.25)", cx + x + 2, bodyY + y + 2, 1, 1);
  }
  for (const [x, y] of cells) rect(ctx, shades[depth(x, y)], cx + x, bodyY + y, 1, 1);

  // Neck, frets and headstock.
  const boardEnd = id === "kid-acoustic" ? 3 : 5;
  rect(ctx, neckColor, cx - 1, top + 5, 3, neck + 3);
  rect(ctx, board, cx - 1, top + 7, 3, neck + boardEnd);
  for (let y = top + 10; y < bodyY + boardEnd - 1; y += 4) rect(ctx, "rgba(255,255,255,0.35)", cx - 1, y, 3, 1);
  const electric = isElectric(id);
  if (electric) {
    rect(ctx, neckColor, cx - 2, top, 4, 7);
    rect(ctx, neckColor, cx - 3, top + 1, 1, 3);
    for (let y = top + 1; y < top + 7; y += 2) rect(ctx, "#d5d9de", cx - 4, y, 1, 1);
  } else {
    rect(ctx, shades[0], cx - 2, top, 5, 7);
    for (let y = top + 1; y < top + 6; y += 2) {
      rect(ctx, "#e8dcc0", cx - 3, y, 1, 1);
      rect(ctx, "#e8dcc0", cx + 3, y, 1, 1);
    }
  }

  // Everything that sits on the body.
  if (id === "kid-acoustic") {
    rect(ctx, "#2a150b", cx - 1, bodyY + 5, 3, 5);
    rect(ctx, "#2a150b", cx - 2, bodyY + 6, 5, 3);
    rect(ctx, "#4a2612", cx - 3, bodyY + 14, 7, 2);
  } else if (id === "tacoma-acoustic") {
    // Tacoma's paisley sound hole sits up on the bass side.
    rect(ctx, "#2a150b", cx - 7, bodyY + 3, 3, 1);
    rect(ctx, "#2a150b", cx - 8, bodyY + 4, 4, 3);
    rect(ctx, "#2a150b", cx - 7, bodyY + 7, 3, 1);
    rect(ctx, "#2a150b", cx - 6, bodyY + 8, 1, 2);
    rect(ctx, "#4a2612", cx - 5, bodyY + 19, 11, 2);
    rect(ctx, "#f3e6c8", cx - 3, bodyY + 19, 7, 1);
  } else if (id === "blue-tele") {
    rect(ctx, "#f4f1e6", cx - 6, bodyY + 5, 9, 5);
    rect(ctx, "#f4f1e6", cx - 5, bodyY + 10, 4, 3);
    rect(ctx, "#c4c9cf", cx - 2, bodyY + 6, 5, 2);
    rect(ctx, "#aab0b8", cx - 3, bodyY + 14, 7, 5);
    rect(ctx, "#24262b", cx - 2, bodyY + 15, 5, 1);
    rect(ctx, "#c4c9cf", cx + 6, bodyY + 11, 2, 7);
    rect(ctx, "#4b4f57", cx + 6, bodyY + 13, 2, 1);
    rect(ctx, "#4b4f57", cx + 6, bodyY + 16, 2, 1);
  } else {
    // Flame maple stripes, then single, single, humbucker.
    for (const [x, y] of cells) {
      if (depth(x, y) >= 3 && (x + Math.floor(y / 3)) % 3 === 0) rect(ctx, "rgba(120,34,4,0.5)", cx + x, bodyY + y, 1, 1);
    }
    rect(ctx, "#f4efe2", cx - 3, bodyY + 7, 7, 1);
    rect(ctx, "#f4efe2", cx - 3, bodyY + 10, 7, 1);
    rect(ctx, "#0f0d0d", cx - 3, bodyY + 13, 7, 3);
    rect(ctx, "#c9ced4", cx - 2, bodyY + 14, 5, 1);
    rect(ctx, "#c9ced4", cx - 3, bodyY + 18, 7, 2);
    rect(ctx, "#f4efe2", cx + 6, bodyY + 15, 1, 1);
    rect(ctx, "#f4efe2", cx + 7, bodyY + 18, 1, 1);
  }
  rect(ctx, "rgba(255,255,255,0.45)", cx, top + 7, 1, neck + (electric ? 21 : 17));
}

/** The guitar in his hands, neck pointing up to the right. */
export function drawHeldGuitar(ctx: Ctx, id: GuitarId, x: number, y: number) {
  const { shades, neckColor, board } = GUITARS[id];
  const big = id === "tacoma-acoustic" ? 1 : 0;
  const small = id === "kid-acoustic" ? 1 : 0;
  for (let step = 0; step < 13 - small * 3; step += 1) {
    rect(ctx, neckColor, x + 10 + step, y + 4 - Math.floor(step / 2), 1, 3);
    rect(ctx, board, x + 10 + step, y + 4 - Math.floor(step / 2), 1, 2);
  }
  const tip = 23 - small * 3;
  rect(ctx, neckColor, x + tip, y - 3 + small, 3, 4);
  rect(ctx, shades[0], x - 1 - big, y + 1 - big, 8 + big, 9 + big * 2);
  rect(ctx, shades[0], x + 6, y + 1 - big, 6, 7 + big);
  rect(ctx, shades[1], x - big, y + 2 - big, 7, 7 + big * 2);
  rect(ctx, shades[1], x + 6, y + 2, 5, 5);
  rect(ctx, shades[shades.length - 1], x + 1, y + 3, 9, 3);
  rect(ctx, shades[shades.length - 1], x + 1, y + 5, 5, 2);
  rect(ctx, "#22130c", x + 7, y + 3, 2, 3);
  rect(ctx, "#22130c", x + 2, y + 5, 1, 3);
}

const PORTRAIT_COLORS: Record<PortraitId, Record<string, string>> = {
  "john-mayer": { h: "#3b2418", H: "#6a432b", s: "#e2ac86", d: "#b67f5c", w: "#ffffff", e: "#2b1b14", t: "#a8765a", l: "#b05d50", k: "#22242c", K: "#3a3d49", o: "#7a9fb8" },
  "eric-clapton": { h: "#6d5640", H: "#9a8065", s: "#e4b18f", d: "#b98464", w: "#f4fbff", e: "#26303a", g: "#2a1f1a", t: "#8a705a", l: "#a65a50", k: "#5a6f8c", K: "#7f95b2", o: "#c98a4a" },
  "jimi-hendrix": { h: "#140d0b", H: "#33211a", s: "#8f5a39", d: "#6a3f27", w: "#ffffff", e: "#1a0f0b", p: "#c63d8f", q: "#f2c14a", t: "#1a0f0b", l: "#7a3a34", k: "#a82330", y: "#f2c14a", o: "#5d3f8c" },
};

const PORTRAITS: Record<PortraitId, string[]> = {
  "john-mayer": [
    "................",
    "....hhhhhhhh....",
    "...hhHhhHhhHh...",
    "..hhHhhhhHhhhh..",
    "..hHhhhHhhhhHh..",
    "..hhhsshhhhhhh..",
    "..hhssssshhhhh..",
    "..hhssssssssdh..",
    "..hhhhssshhhdh..",
    "..hsswesswessh..",
    "...sssssssssd...",
    "...ssssddsssd...",
    "...ssssssssdd...",
    "...ttsslllstd...",
    "....tttttttt....",
    ".....tttttt.....",
    ".....ssssdd.....",
    "...kkssssdkkk...",
    "..kkkKkssdkKkkk.",
    ".kkkkkkkkkkkkkk.",
  ],
  "eric-clapton": [
    "................",
    "....hhhhhhhh....",
    "...hHhhHhhHhh...",
    "..hhHhhhhHhhhh..",
    "..hHsssssssshh..",
    "..hssssssssssh..",
    "..hssssssssssh..",
    "..hsssssssssdh..",
    "..ggggggggggggg.",
    "...gwegssgwegd..",
    "...gwwgssgwwgd..",
    "...sggsddsggsd..",
    "...ssssssssssd..",
    "...tttttttttt...",
    "...ttttllltttt..",
    "....tttttttt....",
    ".....tttttt.....",
    "...kkKsssdKkk...",
    "..kkkKKsdKKkkk..",
    ".kkkkkkwwkkkkkk.",
  ],
  "jimi-hendrix": [
    "...hhhhhhhhhh...",
    "..hhHhhhhHhhhh..",
    ".hhhhhHhhhhhHhh.",
    ".hHhhhhhhhhhhhh.",
    "hhhppppppppppHhh",
    "hhhqpqpqpqpqphhh",
    "hHhhsssssssshhhh",
    "hhhhsssssssshhHh",
    "hhhhswesswedhhhh",
    "hhHhsssssssdhhhh",
    ".hhhsssddssdhhh.",
    ".hhhsttttttdhHh.",
    "..hhssllllsdhh..",
    "....ssssssdd....",
    ".....sstsdd.....",
    "...kkysssdykk...",
    "..kkyykssdyykk..",
    ".kkkykkkkkkykkk.",
    ".kkkyyykkyyykkk.",
    ".kkkykkkkkkykkk.",
  ],
};

function drawPortrait(ctx: Ctx, id: PortraitId, x: number, y: number) {
  rect(ctx, "rgba(0,0,0,0.3)", x + 2, y + 2, 26, 32);
  rect(ctx, "#7a531c", x, y, 26, 32);
  rect(ctx, "#d9a441", x + 1, y + 1, 24, 30);
  rect(ctx, "#8f6424", x + 3, y + 3, 20, 26);
  rect(ctx, PORTRAIT_COLORS[id].o, x + 4, y + 4, 18, 24);
  rect(ctx, "rgba(255,255,255,0.12)", x + 4, y + 4, 18, 9);
  sprite(ctx, PORTRAIT_COLORS[id], PORTRAITS[id], x + 5, y + 8);
}

const CD_SIZE = 14;
/** Three rows on the wall: 3, 4, 3. */
function cdSpot(index: number) {
  const row = index < 3 ? 0 : index < 7 ? 1 : 2;
  const column = index - [0, 3, 7][row];
  return { x: 248 + column * 16 + (row === 1 ? 0 : 8), y: 17 + row * 18 };
}

for (const [index, cd] of musicCds.entries()) {
  const { x, y } = cdSpot(index);
  musicItems.push({
    id: cd.id,
    kind: "record",
    label: `${cd.album} - ${cd.artist}`,
    action: `Play ${cd.album} by ${cd.artist}`,
    hit: { x: x - 1, y: y - 2, w: 16, h: 18 },
    standX: x + 7,
  });
}

const VINYL_SIZE = 18;
const vinylSpot = (index: number) => ({ x: 258 + index * 24, y: 73 });

for (const [index, vinyl] of musicVinyls.entries()) {
  const { x, y } = vinylSpot(index);
  musicItems.push({
    id: vinyl.id,
    kind: "record",
    label: `${vinyl.album} - ${vinyl.artist} (vinyl)`,
    action: `Play the ${vinyl.album} vinyl by ${vinyl.artist}`,
    hit: { x: x - 1, y: y - 1, w: 20, h: 19 },
    standX: x + 9,
  });
}

type Sleeve = { id: string; colors: [string, string]; motif: DiscMotif };
export const sleeveSize = ({ id }: Sleeve) => (id.startsWith("vinyl-") ? VINYL_SIZE : CD_SIZE);

/** A CD case or record sleeve. */
export function drawSleeve(ctx: Ctx, sleeve: Sleeve, x: number, y: number) {
  const { colors: [base, art], motif } = sleeve;
  const size = sleeveSize(sleeve);
  rect(ctx, base, x, y, size, size);
  // Spine and shine.
  rect(ctx, "rgba(0,0,0,0.35)", x, y, 1, size);
  rect(ctx, "rgba(255,255,255,0.3)", x + 1, y, size - 1, 1);
  const px = (dx: number, dy: number, w: number, h: number, color = art) => rect(ctx, color, x + dx, y + dy, w, h);
  switch (motif) {
    case "light":
      px(6, 2, 3, 3, "#fff3b0");
      for (let i = 0; i < 4; i += 1) px(6 - i, 5 + i, 3 + i * 2, 1, "rgba(255,243,176,0.5)");
      px(7, 7, 1, 4, "#22242c");
      px(3, 11, 9, 1);
      break;
    case "cross":
      px(7, 2, 2, 10);
      px(3, 5, 10, 2);
      break;
    case "split":
      px(1, 7, 13, 7, "#22242c");
      px(3, 3, 9, 2);
      px(4, 10, 7, 1, "#f4efe4");
      break;
    case "bars":
      for (let i = 0; i < 4; i += 1) px(3 + i * 3, 4 + ((i * 3) % 5), 2, 8 - ((i * 3) % 5));
      break;
    case "car":
      px(4, 5, 6, 2);
      px(2, 7, 11, 3);
      px(4, 10, 2, 2, "#22242c");
      px(9, 10, 2, 2, "#22242c");
      break;
    case "hat":
      px(5, 4, 5, 3);
      px(2, 7, 11, 2);
      px(5, 6, 5, 1, "#8c4320");
      px(4, 11, 7, 1);
      break;
    case "guitar":
      px(7, 2, 1, 6);
      px(5, 7, 5, 2);
      px(4, 9, 7, 3);
      px(7, 9, 1, 1, base);
      break;
    case "sax":
      px(4, 2, 3, 1);
      px(6, 3, 2, 7);
      px(7, 10, 4, 2);
      px(10, 6, 3, 5);
      break;
    case "tree":
      px(7, 2, 1, 2, "#f2c14a");
      px(6, 4, 3, 2, "#2f7043");
      px(5, 6, 5, 2, "#2f7043");
      px(4, 8, 7, 3, "#2f7043");
      px(6, 7, 1, 1);
      px(8, 9, 1, 1);
      px(7, 11, 1, 2, "#6d3a1c");
      break;
    case "heart":
      px(4, 5, 4, 5);
      px(10, 5, 4, 5);
      px(3, 6, 12, 3);
      px(5, 9, 8, 2);
      px(6, 11, 6, 1);
      px(7, 12, 4, 1);
      px(8, 13, 2, 1);
      px(5, 6, 2, 1, "#ffe3e6");
      break;
    case "muse":
      px(6, 3, 6, 7);
      px(5, 4, 8, 5);
      px(8, 10, 3, 2);
      px(4, 12, 10, 3);
      px(6, 3, 6, 2, "#7a4a2a");
      px(3, 16, 12, 1);
      break;
    case "drum":
      px(5, 3, 5, 9);
      px(3, 5, 9, 5);
      px(6, 5, 3, 5, "#4c97de");
      px(5, 6, 5, 3, "#f4efe4");
      break;
  }
}

/** The CDs and records on the wall, minus the one that is out. */
export function drawDiscWall(ctx: Ctx, outId: string | null, activeId: string | null) {
  const show = (sleeve: Sleeve, { x, y }: { x: number; y: number }) => {
    if (sleeve.id === outId) return;
    const lift = sleeve.id === activeId ? 1 : 0;
    const size = sleeveSize(sleeve) + 2;
    if (lift) rect(ctx, "#ffe9a8", x - 1, y - 2, size, size);
    drawSleeve(ctx, sleeve, x, y - lift);
  };
  musicCds.forEach((cd, index) => show(cd, cdSpot(index)));
  musicVinyls.forEach((vinyl, index) => show(vinyl, vinylSpot(index)));
}

function drawPiano(ctx: Ctx) {
  // Bench.
  rect(ctx, "#5b1620", 140, 140, 15, 3);
  rect(ctx, "#8e2432", 141, 139, 13, 2);
  rect(ctx, "#141318", 141, 143, 2, 12);
  rect(ctx, "#141318", 152, 143, 2, 12);
  // Raised lid.
  for (let i = 0; i < 30; i += 1) {
    const from = 176 + Math.floor(i * 0.25);
    const to = 236 - (i > 22 ? (i - 22) * 2 : 0);
    rect(ctx, "#0d0c11", from, 119 - i, to - from, 1);
    rect(ctx, "#24232d", from + 2, 119 - i, to - from - 4, 1);
  }
  for (let i = 0; i < 20; i += 1) rect(ctx, "rgba(180,190,230,0.16)", 190 + i, 114 - i, 12, 1);
  rect(ctx, "#0d0c11", 224, 104, 1, 16);
  // Harp and case.
  rect(ctx, "#d9a441", 176, 118, 58, 2);
  rect(ctx, "#8f6424", 176, 119, 58, 1);
  rect(ctx, "#0d0c11", 164, 120, 74, 13);
  rect(ctx, "#1b1a22", 165, 121, 72, 11);
  rect(ctx, "#4a4a5c", 165, 121, 72, 1);
  rect(ctx, "#0d0c11", 236, 122, 3, 10);
  rect(ctx, "#d9a441", 196, 126, 14, 1);
  // Music stand and keyboard.
  rect(ctx, "#0d0c11", 166, 110, 2, 10);
  rect(ctx, "#fff6e0", 163, 109, 3, 9);
  rect(ctx, "#0d0c11", 156, 131, 12, 4);
  rect(ctx, "#fffaf0", 156, 129, 9, 2);
  for (let x = 157; x < 165; x += 2) rect(ctx, "#15141a", x, 129, 1, 1);
  // Legs and pedals.
  for (const x of [168, 204, 232]) {
    rect(ctx, "#0d0c11", x, 133, 4, 19);
    rect(ctx, "#3a3946", x + 1, 133, 1, 19);
    rect(ctx, "#d9a441", x, 152, 4, 2);
  }
  rect(ctx, "#0d0c11", 184, 133, 2, 17);
  rect(ctx, "#d9a441", 181, 150, 8, 1);
}

function drawHiFi(ctx: Ctx, random: () => number) {
  rect(ctx, "#4b1d0b", 246, 111, 66, 38);
  rect(ctx, "#a35528", 246, 111, 66, 2);
  rect(ctx, "#1f0e08", 249, 115, 29, 28);
  rect(ctx, "#1f0e08", 280, 115, 29, 13);
  rect(ctx, "#1f0e08", 280, 130, 29, 13);
  rect(ctx, "#2b1208", 248, 149, 3, 4);
  rect(ctx, "#2b1208", 307, 149, 3, 4);
  const spines = ["#a8324a", "#e0a03c", "#3f7fc4", "#e9dfc6", "#3d6e55", "#e8792b", "#5d3f8c", "#22242c", "#c9d6dc"];
  for (let x = 250; x < 277; x += 2) {
    const h = 23 + Math.floor(random() * 3);
    rect(ctx, spines[Math.floor(random() * spines.length)], x, 143 - h, 1 + Math.floor(random() * 2), h);
  }
  for (const bottom of [128, 143]) {
    for (let y = bottom - 2; y > bottom - 11; y -= 2) {
      for (let x = 281; x < 307; x += 9) rect(ctx, spines[Math.floor(random() * spines.length)], x, y, 8, 1);
    }
  }
  // Turntable.
  rect(ctx, "#2b1208", 249, 106, 29, 5);
  rect(ctx, "#cbb794", 249, 103, 29, 6);
  rect(ctx, "#f2e6d4", 249, 103, 29, 1);
  rect(ctx, "#16171b", 250, 99, 22, 7);
  // CD player.
  rect(ctx, "#16171b", 282, 100, 26, 11);
  rect(ctx, "#33363e", 283, 101, 24, 9);
  rect(ctx, "#0b1512", 285, 103, 12, 3);
  rect(ctx, "#6d727a", 285, 107, 12, 1);
  rect(ctx, "#c9ced4", 300, 103, 4, 4);
  rect(ctx, "#6d727a", 301, 104, 2, 2);
}

const LETTERS: Record<string, string[]> = {
  K: ["#.#", "#.#", "##.", "#.#", "#.#"],
  A: [".#.", "#.#", "###", "#.#", "#.#"],
  T: ["###", ".#.", ".#.", ".#.", ".#."],
  N: ["##.", "#.#", "#.#", "#.#", "#.#"],
  B: ["##.", "#.#", "##.", "#.#", "##."],
  O: ["###", "#.#", "#.#", "#.#", "###"],
  S: ["###", "#..", "###", "..#", "###"],
};

function lettering(ctx: Ctx, color: string, text: string, x: number, y: number) {
  [...text].forEach((letter, i) => sprite(ctx, { "#": color }, LETTERS[letter], x + i * 4, y));
}

/** Where the cable goes into the amp. */
const AMP_JACK = { x: 40, y: 125 };

/** Boss Katana: all black, knobs along the top, badge on the grille. */
function drawAmp(ctx: Ctx) {
  rect(ctx, "#08080a", 13, 119, 32, 33);
  rect(ctx, "#1d1e22", 14, 120, 30, 31);
  rect(ctx, "#303238", 14, 120, 30, 1);
  // Handle, corners and feet.
  rect(ctx, "#08080a", 23, 117, 12, 2);
  rect(ctx, "#1d1e22", 25, 118, 8, 1);
  for (const x of [13, 42]) {
    rect(ctx, "#4b4e56", x, 119, 3, 2);
    rect(ctx, "#4b4e56", x, 150, 3, 2);
    rect(ctx, "#08080a", x, 152, 3, 1);
  }
  // Control panel.
  rect(ctx, "#0c0c0f", 15, 122, 28, 6);
  for (let x = 17; x < 36; x += 3) {
    rect(ctx, "#3f424a", x, 124, 2, 2);
    rect(ctx, "#e6e8ec", x, 124, 1, 1);
  }
  rect(ctx, "#8b9099", AMP_JACK.x - 1, AMP_JACK.y - 1, 2, 2);
  // Grille cloth.
  rect(ctx, "#0c0c0f", 15, 129, 28, 21);
  for (let y = 130; y < 149; y += 2) {
    for (let x = 16 + ((y >> 1) % 2); x < 42; x += 2) rect(ctx, "#26282d", x, y, 1, 1);
  }
  rect(ctx, "#0c0c0f", 16, 130, 17, 7);
  lettering(ctx, "#8b9099", "BOSS", 17, 131);
  rect(ctx, "#0c0c0f", 16, 141, 26, 7);
  lettering(ctx, "#f1f3f6", "KATANA", 18, 142);
}

/** Power light, and the cable sagging over to his guitar when he is plugged in. */
export function drawAmpLife(ctx: Ctx, plug: { x: number; y: number } | null, time: number) {
  rect(ctx, plug ? "#ff4a3c" : "#5c1a18", 37, 124, 1, 2);
  if (!plug) return;
  if (Math.floor(time / 150) % 2) rect(ctx, "rgba(255,74,60,0.4)", 36, 123, 3, 4);
  const length = Math.max(Math.abs(plug.x - AMP_JACK.x), 12) * 3;
  for (let i = 0; i <= length; i += 1) {
    const t = i / length;
    const x = AMP_JACK.x + (plug.x - AMP_JACK.x) * t;
    const y = AMP_JACK.y + (plug.y - AMP_JACK.y) * t + 96 * t * (1 - t);
    rect(ctx, "#0c0c0f", Math.round(x), Math.min(FEET_Y + 1, Math.round(y)), 1, 2);
  }
}

export function drawMusicRoom(ctx: Ctx, ext: Extent) {
  const random = seeded(1970);
  const { left, right, top } = ext;
  const width = right - left;
  // Painted wall.
  rect(ctx, "#27434a", left, top, width, FLOOR_Y - top);
  for (let x = Math.ceil(left / 10) * 10; x < right; x += 10) rect(ctx, "#2c4b52", x, top, 5, 106 - top);
  rect(ctx, "#4b1d0b", left, top, width, 2);
  rect(ctx, "#b0602f", left, top + 2, width, 3);
  rect(ctx, "#6b2f14", left, top + 5, width, 1);
  // Wood paneling.
  rect(ctx, "#c27238", left, 104, width, 1);
  rect(ctx, "#8c4320", left, 105, width, FLOOR_Y - 105);
  woodGrain(ctx, random, left, 107, width, FLOOR_Y - 110);
  rect(ctx, "#5a2510", left, 107, width, 1);
  for (let x = Math.ceil(left / 20) * 20 + 4; x < right; x += 20) {
    rect(ctx, "#6b2f14", x, 111, 16, 28);
    rect(ctx, "#9c4f25", x + 1, 112, 14, 26);
  }
  rect(ctx, "#5a2510", left, 142, width, 4);

  // Guitar wall: a wooden rail with hangers.
  rect(ctx, "#4b1d0b", 14, 19, 122, 6);
  rect(ctx, "#a35528", 14, 19, 122, 4);
  rect(ctx, "#c27238", 14, 19, 122, 1);
  for (const { centerX } of Object.values(GUITARS)) {
    rect(ctx, "#16171b", centerX - 4, 22, 9, 2);
    rect(ctx, "#16171b", centerX - 4, 24, 1, 3);
    rect(ctx, "#16171b", centerX + 4, 24, 1, 3);
  }

  drawPortrait(ctx, "john-mayer", 149, 14);
  drawPortrait(ctx, "eric-clapton", 180, 14);
  drawPortrait(ctx, "jimi-hendrix", 211, 14);
  // Little ledges for the CDs, then the records.
  for (const y of [31, 49, 67, 91]) {
    const inset = y === 49 ? 0 : 8;
    rect(ctx, "#c27238", 246 + inset, y, 66 - inset * 2, 1);
    rect(ctx, "#8c4320", 246 + inset, y + 1, 66 - inset * 2, 1);
    rect(ctx, "rgba(0,0,0,0.25)", 247 + inset, y + 2, 66 - inset * 2, 1);
  }

  drawFloor(ctx, ext);
  // Rug.
  rect(ctx, "#1f3350", 46, 152, 92, 14);
  rect(ctx, "#e0a03c", 48, 153, 88, 12);
  rect(ctx, "#a8324a", 50, 154, 84, 10);
  for (let x = 54; x < 130; x += 10) {
    rect(ctx, "#f2e6c4", x + 1, 157, 4, 4);
    rect(ctx, "#1f3350", x + 2, 158, 2, 2);
  }
  drawAmp(ctx);
  drawPiano(ctx);
  drawHiFi(ctx, random);
}

/** Spinning record and lit CD display. */
export function drawPlayers(ctx: Ctx, playing: "vinyl" | "cd" | null, time: number) {
  const turning = playing === "vinyl";
  const angle = turning ? Math.floor(time / 90) % 4 : 0;
  rect(ctx, "#0d0c11", 253, 102, 16, 3);
  rect(ctx, "#0d0c11", 255, 101, 12, 5);
  rect(ctx, "#3a3946", 256 + angle * 2, 102, 3, 1);
  rect(ctx, "#3a3946", 263 - angle * 2, 104, 3, 1);
  rect(ctx, "#e8402f", 259, 102, 4, 2);
  rect(ctx, "#fff6e0", angle % 2 ? 260 : 261, 103, 1, 1);
  rect(ctx, "#d5d9de", 273, 100, 2, 4);
  if (turning) rect(ctx, "#d5d9de", 266, 101, 8, 1);
  else rect(ctx, "#d5d9de", 274, 101, 1, 5);
  if (playing === "cd") {
    for (let i = 0; i < 5; i += 1) {
      const h = 1 + ((Math.floor(time / 120) * (i + 3)) % 3);
      rect(ctx, "#58f0a0", 286 + i * 2, 106 - h, 1, h);
    }
    rect(ctx, "#58f0a0", 304, 108, 1, 1);
  } else {
    rect(ctx, "#1f5a3e", 286, 104, 5, 1);
  }
}

export function drawMic(ctx: Ctx) {
  const x = 113;
  rect(ctx, "#16171b", x - 5, FEET_Y + 1, 11, 2);
  rect(ctx, "#3a3d45", x - 3, FEET_Y, 7, 1);
  rect(ctx, "#6d727a", x, 139, 1, FEET_Y - 139);
  rect(ctx, "#16171b", x - 1, 138, 3, 5);
  rect(ctx, "#c9ced4", x - 1, 135, 3, 3);
  rect(ctx, "#8b9099", x, 136, 1, 1);
}
