import { COMPUTER_HIT, COMPUTER_STAND_X, drawBedroom, drawBedroomLife } from "./bedroom";
import { drawChristmasLife, drawChristmasRoom, TREE_HIT, TREE_STAND_X } from "./christmas-room";
import { cars, drawDriveway, drawDrivewaySky, drawHeadlights, drawSnowfall, type CarId, FACADE_X, FRONT_DOOR } from "./driveway";
import type { LibraryBook } from "./library-books";
import { drawHouse, type HouseFrame } from "./house-exterior";
import { type MusicCd, musicCds, type MusicVinyl, musicVinyls } from "./music-cds";
import {
  drawAmpLife,
  drawDiscWall,
  drawHeldGuitar,
  drawMic,
  drawMusicRoom,
  drawPlayers,
  drawSleeve,
  drawWallGuitar,
  type GuitarId,
  isGuitar,
  type MusicItem,
  type MusicItemId,
  musicItems,
  PLAY_X,
  plugsIn,
  sleeveSize,
} from "./music-room";
import { type Ctx, drawFloor, type Extent, FEET_Y, FLOOR_Y, type Rect, rect, SCENE_H, SCENE_W, seeded, sprite, woodGrain } from "./nook-pixels";

/**
 * Pixel-art home, drawn on a small canvas and scaled up. The rooms sit side by
 * side in one long world and the camera pans between them. Each room is laid
 * out in its own 320 x 170 space; walls and floor stretch to fill the screen.
 */
export const ROOMS = ["driveway", "christmas", "library", "music", "bedroom"] as const;
export type Room = (typeof ROOMS)[number];

/** Where he reads and waits, in room pixels. */
const READ_X = 160;
const HOMES: Record<Room, number> = { driveway: 247, christmas: 146, library: 225, music: PLAY_X, bedroom: 160 };
/** The trapdoor in the library floor, and where he stands to open it. */
export const HATCH: Rect = { x: 34, y: 149, w: 46, h: 15 };
const HATCH_STAND_X = 92;
/** What the up and down keys can use, and how close he has to be. */
export type Spot = CarId | "tree" | "door" | "hatch" | "computer";
const SPOTS: { id: Spot; room: Room; from: number; to: number }[] = [
  ...cars.map(({ id, hit }) => ({ id, room: "driveway" as const, from: hit.x - 6, to: hit.x + hit.w + 6 })),
  { id: "door", room: "driveway", from: FRONT_DOOR.x - 10, to: FRONT_DOOR.x + FRONT_DOOR.w + 10 },
  { id: "tree", room: "christmas", from: TREE_HIT.x, to: TREE_STAND_X + 10 },
  { id: "hatch", room: "library", from: HATCH.x - 8, to: HATCH_STAND_X + 8 },
  { id: "computer", room: "bedroom", from: COMPUTER_HIT.x - 14, to: COMPUTER_HIT.x + COMPUTER_HIT.w + 14 },
];
/** The ladder's rail, how high he rides, and how fast it has to hit the end to throw him off. */
const RAIL = [16, 304];
const RIDE_Y = FEET_Y - 52;
const RIDE_MAX = 0.62;
const THROW_SPEED = 0.26;
/** Within reach of the amp. */
const AMP_X = 54;
const CLOUD_W = 112;
const CLOUD_H = 84;
const LADDER_HOMES = [116, 204];
const BAY_XS = [12, 208];
const BAY_W = 98;
/** The fireplace is drawn around x = 120, then moved to the middle. */
const CENTER_SHIFT = 40;
const SHELVES = [
  { top: 14, bottom: 44 },
  { top: 50, bottom: 80 },
  { top: 86, bottom: 114 },
];
const SPINE_WIDTHS = [9, 10, 9, 11, 10, 9];
const SPINE_HEIGHTS = [25, 23, 24, 25, 22, 24];

type Pose = "front" | "side" | "back" | "read" | "sit" | "scared";
type Step =
  | { kind: "walk"; x: number; speed?: number }
  | { kind: "climb"; y: number }
  | { kind: "wait"; ms: number; pose: Pose }
  | { kind: "run"; action: () => void };

/** Spine rectangle of a book, in scene pixels. */
function spineRect(index: number) {
  const bay = Math.floor(index / 6);
  const shelf = SHELVES[Math.floor((index % 6) / 2)];
  const w = SPINE_WIDTHS[(index * 5) % 6];
  const h = SPINE_HEIGHTS[(index * 5) % 6];
  const center = BAY_XS[bay] + (index % 2 === 0 ? 25 : 73);
  return { x: center - Math.floor(w / 2), y: shelf.bottom - h, w, h };
}

/** Clickable area of a book: half of its shelf, so it is easy to tap on a phone. */
export function hitRect(index: number) {
  const shelf = SHELVES[Math.floor((index % 6) / 2)];
  return {
    x: BAY_XS[Math.floor(index / 6)] + (index % 2) * (BAY_W / 2),
    y: shelf.top,
    w: BAY_W / 2,
    h: shelf.bottom - shelf.top,
  };
}

const PALETTE: Record<string, string> = {
  h: "#231814",
  H: "#49322a",
  s: "#bd7f56",
  d: "#965d3d",
  e: "#1b1210",
  w: "#fff6ea",
  r: "#a5202f",
  R: "#761623",
  n: "#2b3047",
  N: "#434a69",
  z: "#a4a9ba",
  c: "#858993",
  j: "#bccfdc",
  J: "#8ea5b6",
  b: "#f4efe4",
  B: "#b9b0a0",
};

const HAIR = ["....hhHhhHh.....", "...hHhhHhhhHh...", "..hhhHhhhHhhhh..", "..hHhhHhhhhHhh.."];

const FRONT = [
  ...HAIR,
  "..hhhshhsshhhh..",
  "..hhsssssssshh..",
  "...ssessssesd...",
  "...sssssssssd...",
  "...ssswwwwssd...",
  "....sssssssd....",
  ".....rrrrrR.....",
  "...ccrrrrrRcc...",
  "..nnncrrrRcnnn..",
  ".rnnnnnzznnnnnR.",
  ".rnNNNNzzNNNNnR.",
  ".rnnnnnzznnnnnR.",
  ".rnnnnnzznnnnnR.",
  ".rnNNNNzzNNNNnR.",
  ".rrnnnnzznnnnRR.",
  "..rnnnnzznnnnR..",
  "...nNNNzzNNNn...",
];

/** Front view without arms, for when they are waving around. */
const TORSO = FRONT.map((row, y) => (y < 13 ? row : `...${row.slice(3, 13)}...`));

const BACK = [
  ...HAIR,
  "..hhhhHhhhHhhh..",
  "..hhHhhhhhhHhh..",
  "..shhhhHhhhhhs..",
  "...hhhhhhhhhh...",
  "....hhhhhhhh....",
  ".....sssssd.....",
  ".....rrrrrR.....",
  "...cccccccccc...",
  "..nnnnnnnnnnnn..",
  ".rnnnnnnnnnnnnR.",
  ".rnNNNNNNNNNNnR.",
  ".rnnnnnnnnnnnnR.",
  ".rnnnnnnnnnnnnR.",
  ".rnNNNNNNNNNNnR.",
  ".rrnnnnnnnnnnRR.",
  "..rnnnnnnnnnnR..",
  "...nNNNNNNNNn...",
];

/** Faces right; mirrored when he walks left. */
const SIDE = [
  "....hhHhhHh.....",
  "...hHhhHhhhHh...",
  "..hhhHhhhHhhhh..",
  "..hhHhhhhhhHhh..",
  "..hhhhhhssshh...",
  "..hhhhsssssss...",
  "...hhdssssess...",
  "...hhssssssssd..",
  "....hssssswws...",
  ".....sssssss....",
  ".....rrrrrR.....",
  "....ccrrrrcc....",
  "...nnnnnnnnnn...",
  "...nnnrrRnnnn...",
  "...nNnrrRNNNn...",
  "...nnnrrRnnnn...",
  "...nnnrrRnnnn...",
  "...nNNrrrRNNn...",
  "...nnnnrrrRnn...",
  "...nnnnnnssdn...",
  "...nNNNNNNNNn...",
];

const LEGS: Record<string, string[]> = {
  stand: [
    "...jjjjjjjjjJ...",
    "...jjjjjjjjjJ...",
    "...jjjjJjjjjJ...",
    "...jjjJ.jjjjJ...",
    "...jjjJ..jjjJ...",
    "...jjjJ..jjjJ...",
    "...jjjJ..jjjJ...",
    "...jjjJ..jjjJ...",
    "...jjjJ..jjjJ...",
    "...bbbB..bbbB...",
    "..bbbbB..bbbbB..",
  ],
  stride: [
    "....jjjjjjjJ....",
    "....jjjjjjjJ....",
    "....jjjjjjjJ....",
    "...jjjjJjjjJ....",
    "...jjjJ.jjjjJ...",
    "..jjjJ...jjjJ...",
    "..jjjJ...jjjjJ..",
    ".jjjJ.....jjjJ..",
    ".jjjJ.....jjjJ..",
    ".bbbB.....bbbb..",
    ".Bbbb.....bbbbb.",
  ],
  pass: [
    "....jjjjjjjJ....",
    "....jjjjjjjJ....",
    "....jjjjjjjJ....",
    "....jjjjjjJ.....",
    "....jjjjjjJ.....",
    ".....jjjjJ......",
    ".....jjjjJ......",
    ".....jjjjJ......",
    ".....jjjjJ......",
    ".....bbbbb......",
    ".....bbbbbb.....",
  ],
  climbA: [
    "...jjjjjjjjjJ...",
    "...jjjjjjjjjJ...",
    "...jjjJjjjjjJ...",
    "...jjjJ..jjjJ...",
    "...jjjJ..jjjJ...",
    "...jjjJ..jjjJ...",
    "...jjjJ..bbbB...",
    "...jjjJ..bbbB...",
    "...jjjJ.........",
    "...bbbB.........",
    "...bbbB.........",
  ],
};
LEGS.sit = [
  "...jjjjjjjjjj...",
  "...jjjjjjjjjjj..",
  "...jjjjjjjjjjj..",
  "...JJJJJJJjjjJ..",
  ...Array<string>(9).fill("..........jjjJ.."),
  "..........bbbb..",
  "..........bbbbb.",
];
LEGS.climbB = LEGS.climbA.map((row) => [...row].reverse().join(""));

const SPRITE_H = FRONT.length + LEGS.stand.length;

/** Him from behind, for walking around town: standing still, then each foot forward. */
export function walkingAway(step: 0 | 1 | 2) {
  const canvas = document.createElement("canvas");
  [canvas.width, canvas.height] = [16, SPRITE_H + 1];
  const ctx = canvas.getContext("2d")!;
  sprite(ctx, PALETTE, step === 0 ? LEGS.stand : step === 1 ? LEGS.climbA : LEGS.climbB, 0, FRONT.length + 1);
  sprite(ctx, PALETTE, BACK, 0, step ? 0 : 1);
  return canvas;
}

function drawPainting(ctx: Ctx) {
  // The Palace of Fine Arts, over the mantel.
  rect(ctx, "#5a2a12", 91, 12, 58, 31);
  rect(ctx, "#d9a441", 92, 13, 56, 29);
  rect(ctx, "#8f6424", 94, 15, 52, 25);
  rect(ctx, "#8fbce0", 95, 16, 50, 23);
  rect(ctx, "#eef3f6", 98, 18, 13, 2);
  rect(ctx, "#eef3f6", 101, 17, 7, 1);
  rect(ctx, "#eef3f6", 131, 20, 12, 2);
  rect(ctx, "#dfe9ef", 134, 19, 6, 1);
  rect(ctx, "#36523a", 95, 28, 10, 5);
  rect(ctx, "#36523a", 131, 27, 14, 6);
  rect(ctx, "#2a4130", 136, 24, 3, 6);
  rect(ctx, "#f0e2c4", 116, 18, 8, 1);
  rect(ctx, "#f0e2c4", 113, 19, 14, 2);
  rect(ctx, "#c58a54", 110, 21, 20, 4);
  rect(ctx, "#a56c3c", 110, 24, 20, 1);
  for (const x of [111, 115, 123, 127]) rect(ctx, "#b0523c", x, 25, 2, 8);
  rect(ctx, "#5d3a22", 118, 26, 4, 7);
  rect(ctx, "#4d6d7c", 95, 33, 50, 6);
  rect(ctx, "#8a6a4e", 112, 34, 16, 1);
  rect(ctx, "#8a6a4e", 114, 36, 12, 1);
  rect(ctx, "#a9c6d2", 98, 35, 9, 1);
  rect(ctx, "#a9c6d2", 131, 37, 10, 1);
}

function drawLibraryRoom(ctx: Ctx, ext: Extent) {
  const random = seeded(2026);
  const { left, right, top } = ext;

  // Wallpaper.
  rect(ctx, "#5b5634", left, top, right - left, FLOOR_Y - top);
  for (let y = Math.ceil(top / 12) * 12 + 1; y < FLOOR_Y; y += 6) {
    const offset = Math.abs(y % 12) === 1 || y % 12 === -11 ? 1 : 4;
    for (let x = Math.ceil(left / 6) * 6 + offset; x < right; x += 6) rect(ctx, "#6f683f", x, y, 2, 2);
  }
  if (top < -8) {
    rect(ctx, "#4b1d0b", left, top, right - left, 2);
    rect(ctx, "#b0602f", left, top + 2, right - left, 3);
    rect(ctx, "#6b2f14", left, top + 5, right - left, 1);
  }

  // Cabinet and crown.
  rect(ctx, "#6b2f14", 5, 6, 310, FLOOR_Y - 6);
  rect(ctx, "#8c4320", 7, 10, 306, FLOOR_Y - 10);
  woodGrain(ctx, random, 7, 10, 306, FLOOR_Y - 10);
  rect(ctx, "#4b1d0b", 1, 2, 318, 1);
  rect(ctx, "#b0602f", 1, 3, 318, 3);
  rect(ctx, "#6b2f14", 3, 6, 314, 2);
  rect(ctx, "#a35528", 5, 8, 310, 2);

  ctx.save();
  ctx.translate(CENTER_SHIFT, 0);
  // Center panel above the mantel.
  rect(ctx, "#6b2f14", 80, 11, 80, 39);
  rect(ctx, "#7c3a1a", 81, 12, 78, 38);
  woodGrain(ctx, random, 81, 12, 78, 38);
  drawPainting(ctx);

  // Pilasters.
  for (const x of [73, 161]) {
    rect(ctx, "#a35528", x, 10, 6, FLOOR_Y - 10);
    rect(ctx, "#c27238", x + 1, 10, 1, FLOOR_Y - 10);
    rect(ctx, "#6b2f14", x + 5, 10, 1, FLOOR_Y - 10);
    rect(ctx, "#d9a441", x, 12, 6, 2);
  }

  ctx.restore();

  // Shelves with muted old volumes around the real books.
  const dull = ["#4a2c20", "#563324", "#3d3427", "#4b3a24", "#3a2a2c", "#45302a", "#34352c"];
  BAY_XS.forEach((bayX, bay) => {
    SHELVES.forEach((shelf, row) => {
      const height = shelf.bottom - shelf.top;
      rect(ctx, "#4b1d0b", bayX - 1, shelf.top - 1, BAY_W + 2, height + 1);
      rect(ctx, "#1f0e08", bayX, shelf.top, BAY_W, height);
      const taken = [0, 1].map((side) => spineRect(bay * 6 + row * 2 + side));
      let x = bayX + 1;
      while (x < bayX + BAY_W - 2) {
        const next = taken.find((book) => book.x + book.w > x);
        const limit = next ? next.x - 1 : bayX + BAY_W - 1;
        const room = limit - x;
        if (room < 3) {
          x = next ? next.x + next.w + 1 : bayX + BAY_W;
          continue;
        }
        const w = room < 8 ? room : 4 + Math.floor(random() * 3);
        const h = 15 + Math.floor(random() * 6);
        const y = shelf.bottom - h;
        rect(ctx, dull[Math.floor(random() * dull.length)], x, y, w, h);
        rect(ctx, "rgba(255,220,170,0.10)", x, y, 1, h);
        rect(ctx, "rgba(214,164,65,0.30)", x, y + 3, w, 1);
        rect(ctx, "rgba(214,164,65,0.30)", x, y + h - 4, w, 1);
        rect(ctx, "rgba(0,0,0,0.35)", x + w - 1, y, 1, h);
        x += w;
      }
      rect(ctx, "#c27238", bayX - 1, shelf.bottom, BAY_W + 2, 1);
      rect(ctx, "#8c4320", bayX - 1, shelf.bottom + 1, BAY_W + 2, 2);
      rect(ctx, "#4b1d0b", bayX - 1, shelf.bottom + 3, BAY_W + 2, 1);
    });

    // Rounded top corners, like the arched cabinet doors.
    [6, 4, 3, 2, 1, 1].forEach((inset, dy) => {
      rect(ctx, "#8c4320", bayX, 14 + dy, inset, 1);
      rect(ctx, "#8c4320", bayX + BAY_W - inset, 14 + dy, inset, 1);
    });

    // Base cupboards.
    const doorW = BAY_W / 2 - 1;
    for (const doorX of [bayX, bayX + doorW + 2]) {
      rect(ctx, "#5a2510", doorX, 121, doorW, 22);
      rect(ctx, "#9c4f25", doorX + 1, 122, doorW - 2, 20);
      rect(ctx, "#b8682f", doorX + 4, 126, doorW - 8, 14);
      rect(ctx, "#b8682f", doorX + 7, 124, doorW - 14, 2);
      woodGrain(ctx, random, doorX + 4, 126, doorW - 8, 14);
    }
    rect(ctx, "#e0b04a", bayX + doorW - 2, 131, 1, 2);
    rect(ctx, "#e0b04a", bayX + doorW + 3, 131, 1, 2);
  });

  drawFloor(ctx, ext);
  ctx.save();
  ctx.translate(CENTER_SHIFT, 0);
  // Stone fireplace.
  rect(ctx, "#5f625f", 80, 54, 80, FLOOR_Y - 54);
  rect(ctx, "#8d918c", 81, 54, 78, FLOOR_Y - 54);
  for (let i = 0; i < 120; i += 1) {
    const color = random() > 0.5 ? "#9fa39d" : "#797d78";
    rect(ctx, color, 81 + Math.floor(random() * 75), 55 + Math.floor(random() * 88), 1 + Math.floor(random() * 3), 1);
  }
  rect(ctx, "#6e726d", 90, 68, 60, 1);
  rect(ctx, "#6e726d", 90, 68, 1, 78);
  rect(ctx, "#6e726d", 149, 68, 1, 78);
  rect(ctx, "#4b1d0b", 76, 54, 88, 1);
  rect(ctx, "#b0602f", 76, 50, 88, 4);
  rect(ctx, "#d08345", 76, 50, 88, 1);

  // Firebox bricks.
  rect(ctx, "#1a0d0a", 95, 74, 50, 72);
  for (let y = 75; y < 142; y += 4) {
    for (let x = 96 + ((y - 75) % 8 ? 3 : 0); x < 142; x += 7) {
      const edge = Math.abs(x + 3 - 120) > 14;
      rect(ctx, edge ? "#6b3019" : "#3a1a10", x, y, Math.min(6, 144 - x), 3);
    }
  }
  rect(ctx, "rgba(10,4,2,0.55)", 96, 74, 48, 10);

  // Candles and a clock on the mantel.
  for (const x of [84, 153]) {
    rect(ctx, "#d9a441", x, 48, 4, 2);
    rect(ctx, "#f3ead2", x + 1, 43, 2, 5);
  }

  // Hearth.
  rect(ctx, "#7f837e", 84, FLOOR_Y, 72, 3);
  rect(ctx, "#5f625f", 84, FLOOR_Y + 3, 72, 1);

  // Rug.
  rect(ctx, "#5b1620", 72, 153, 96, 13);
  rect(ctx, "#8e2432", 74, 154, 92, 11);
  rect(ctx, "#d9a441", 77, 156, 86, 7);
  rect(ctx, "#2f3b57", 78, 157, 84, 5);
  for (let x = 81; x < 160; x += 8) rect(ctx, "#d9a441", x, 159, 3, 1);
  for (let y = 153; y < 166; y += 2) {
    rect(ctx, "#ead9b2", 70, y, 2, 1);
    rect(ctx, "#ead9b2", 168, y, 2, 1);
  }

  // Fire tools.
  rect(ctx, "#2b2d31", 84, 118, 1, 28);
  rect(ctx, "#9aa0a8", 86, 116, 1, 29);
  rect(ctx, "#2b2d31", 88, 118, 1, 26);
  rect(ctx, "#3b3e44", 83, 138, 3, 6);
  rect(ctx, "#6d727a", 83, 146, 7, 2);
  ctx.restore();
}

function drawArmchair(ctx: Ctx) {
  rect(ctx, "#1f3a2e", 204, 126, 26, 20);
  rect(ctx, "#2f5743", 205, 127, 24, 19);
  rect(ctx, "#3d6e55", 207, 129, 20, 11);
  for (const [x, y] of [[211, 132], [217, 132], [223, 132], [214, 136], [220, 136]]) rect(ctx, "#264a39", x, y, 1, 1);
  rect(ctx, "#4b8166", 206, 144, 22, 6);
  rect(ctx, "#2f5743", 206, 150, 22, 7);
  rect(ctx, "#1f3a2e", 201, 140, 6, 18);
  rect(ctx, "#3d6e55", 202, 140, 4, 17);
  rect(ctx, "#1f3a2e", 227, 140, 6, 18);
  rect(ctx, "#3d6e55", 228, 140, 4, 17);
  rect(ctx, "#5a2510", 202, 158, 2, 3);
  rect(ctx, "#5a2510", 230, 158, 2, 3);
}

export class LibraryScene {
  /** Book or music item under the pointer or keyboard focus. */
  hovered: number | MusicItemId | Spot | null = null;

  private readonly backdrops: Record<Room, HTMLCanvasElement> = {
    driveway: document.createElement("canvas"),
    christmas: document.createElement("canvas"),
    library: document.createElement("canvas"),
    music: document.createElement("canvas"),
    bedroom: document.createElement("canvas"),
  };
  private readonly sky = document.createElement("canvas");
  private house: HTMLCanvasElement | null = null;
  private viewW = SCENE_W;
  private viewH = SCENE_H;
  private readonly heat: number[] = new Array(40 * 34).fill(0);
  private steps: Step[] = [];
  private held: number | null = null;
  private room: Room = "driveway";
  private camera = 0;
  /** Sideways look-around on screens too narrow for a whole room. */
  private panned: number | null = null;
  private x = 0;
  private y = FEET_Y;
  private facing: 1 | -1 = -1;
  private pose: Pose = "front";
  private ladderX = LADDER_HOMES[1];
  private ladderTarget = LADDER_HOMES[1];
  private time = 0;
  private fireTime = 0;
  /** Guitar off the wall, what he is performing on, and which player is running. */
  private guitar: GuitarId | null = null;
  private performing: MusicItemId | null = null;
  private record: "vinyl" | "cd" | null = null;
  private strapped = false;
  private pluggedIn = false;
  /** Disc that is off the wall, and whether it is still in his hands. */
  private disc: MusicCd | MusicVinyl | null = null;
  private carryingDisc = false;
  /** The cloud he is daydreaming, in room pixels. */
  private dream: Rect | null = null;
  private admiring = false;
  /** Car he is sitting in. */
  private inCar: CarId | null = null;
  private grabbed = false;
  /** The trapdoor is up. */
  private hatchOpen = false;
  /** Which way the keyboard is walking him. */
  private walking: -1 | 0 | 1 = 0;
  /** The keyboard is moving him, so point out what the keys can use. */
  private steered = false;
  /** Called when he walks through a doorway on his own. */
  onRoom: (room: Room) => void = () => {};
  private fallSpeed: number | null = null;
  /** Riding the library ladder. */
  private ride: { speed: number; down: boolean } | null = null;
  /** Sideways speed while he is flying through the air, or null. */
  private flying: number | null = null;
  /** Dropping out of the sky after a drive. */
  private dropping = false;
  private quiet = false;
  /** When he last hit the ground hard, for the stars and the puff. */
  private crashed = -Infinity;
  /** Called when he lands after a drive. */
  onLand: () => void = () => {};

  constructor(
    private readonly books: LibraryBook[],
    private readonly still: boolean,
  ) {
    this.x = this.at(HOMES.driveway);
    this.resize(SCENE_W, SCENE_H);
    for (let i = 0; i < 60; i += 1) this.burn();
  }

  /** Fit the world to the screen. Sizes are in scene pixels. */
  resize(viewW: number, viewH: number) {
    const localX = this.x - this.origin(this.room);
    this.viewW = viewW;
    this.viewH = viewH;
    const ext = this.extent();
    for (const room of ROOMS) {
      const canvas = this.backdrops[room];
      canvas.width = ext.right - ext.left;
      canvas.height = ext.bottom - ext.top;
      const ctx = canvas.getContext("2d")!;
      ctx.translate(-ext.left, -ext.top);
      if (room === "driveway") drawDriveway(ctx, ext);
      else if (room === "christmas") drawChristmasRoom(ctx, ext);
      else if (room === "library") drawLibraryRoom(ctx, ext);
      else if (room === "music") drawMusicRoom(ctx, ext);
      else drawBedroom(ctx, ext);
      // Door frame where two rooms meet.
      if (room !== "driveway") rect(ctx, "#3a180a", ext.left, ext.top, 2, FLOOR_Y - ext.top);
      rect(ctx, "#3a180a", ext.right - 2, ext.top, 2, FLOOR_Y - ext.top);
    }
    this.sky.width = ext.right - ext.left;
    this.sky.height = ext.bottom - ext.top;
    const sky = this.sky.getContext("2d")!;
    sky.translate(-ext.left, -ext.top);
    drawDrivewaySky(sky, ext);
    this.x = this.origin(this.room) + localX;
    this.camera = this.cameraTarget();
  }

  /** Top-left of a room on screen, in scene pixels, for lining up the buttons. */
  roomOffset(room: Room) {
    return { x: this.origin(room) - Math.round(this.camera), y: -this.extent().top };
  }

  private extent(): Extent {
    const side = Math.max(0, Math.ceil((this.viewW - SCENE_W) / 2));
    const spare = Math.max(0, this.viewH - SCENE_H);
    const top = -Math.round(spare * 0.6);
    return { left: -side, right: SCENE_W + side, top, bottom: top + this.viewH };
  }

  /** World position of a room's own (0, 0). */
  private origin(room: Room) {
    const { left, right } = this.extent();
    return ROOMS.indexOf(room) * (right - left) - left;
  }

  /** Room position to world position, for the room he is in. */
  private at(x: number) {
    return this.origin(this.room) + x;
  }

  private cameraTarget() {
    const origin = this.origin(this.room);
    const slack = SCENE_W - this.viewW;
    if (slack <= 0) return origin + this.extent().left;
    const follow = this.panned ?? this.x - origin - this.viewW / 2;
    return origin + Math.min(slack, Math.max(0, follow));
  }

  /** Look around by dragging the background. Returns false if the whole room already fits. */
  pan(deltaX: number) {
    if (this.viewW >= SCENE_W) return false;
    const current = this.panned ?? this.camera - this.origin(this.room);
    this.panned = Math.min(SCENE_W - this.viewW, Math.max(0, current - deltaX));
    this.camera = this.cameraTarget();
    return true;
  }

  /** Is this screen point (in scene pixels) on him? */
  isOnGuy(viewX: number, viewY: number) {
    if (this.inCar) return false;
    const x = viewX + this.camera - this.x;
    const y = viewY + this.extent().top - this.y;
    return Math.abs(x) <= 9 && y <= 2 && y >= -SPRITE_H - 1;
  }

  /** Pick him up. Returns true if the music should carry on without him. */
  grab() {
    const carryOn = this.interrupt();
    this.grabbed = true;
    this.fallSpeed = null;
    this.panned = this.camera - this.origin(this.room);
    return carryOn;
  }

  /** Forget whatever he was up to. Returns true if a disc is still playing. */
  private interrupt() {
    const { record, disc } = this;
    this.dropEverything();
    this.record = record;
    // A disc that is playing stays in the player; one in his hands goes back on the wall.
    if (record) this.disc = disc;
    this.steps = [];
    this.ladderTarget = this.ladderX < SCENE_W / 2 ? LADDER_HOMES[0] : LADDER_HOMES[1];
    return record !== null;
  }

  /** Walk him with the keyboard; 0 stops. Returns true if the music should carry on. */
  walk(direction: -1 | 0 | 1) {
    if (this.grabbed || this.inCar) return true;
    // On the ladder, left and right push it along.
    if (direction === 0 || this.ride || this.flying !== null || this.dropping) {
      this.walking = direction;
      return true;
    }
    const carryOn = this.interrupt();
    this.panned = null;
    this.walking = direction;
    this.steered = true;
    // Hop off the ladder if he was up there.
    if (this.y < FEET_Y && this.fallSpeed === null) this.fallSpeed = 0;
    return carryOn;
  }

  private get nearLadder() {
    return this.room === "library" && this.y >= FEET_Y && this.held === null && Math.abs(this.x - this.at(this.ladderX)) < 15;
  }

  /** What he is standing next to. */
  get nearby(): Spot | null {
    if (this.grabbed || this.inCar || this.hatchOpen || this.ride || this.held !== null) return null;
    if (this.dropping || this.fallSpeed !== null || this.y < FEET_Y) return null;
    const x = this.x - this.origin(this.room);
    const middle = ({ from, to }: (typeof SPOTS)[number]) => Math.abs(x - (from + to) / 2);
    const close = SPOTS.filter(({ room, from, to }) => room === this.room && x >= from && x <= to);
    return close.sort((a, b) => middle(a) - middle(b))[0]?.id ?? null;
  }

  /** The same, but only while the keyboard is moving him. */
  get hint() {
    return this.steered ? this.nearby : null;
  }

  /** Climb back down the ladder. Returns false if he isn't on it. */
  stepDown() {
    if (!this.ride) return false;
    this.ride.down = true;
    return true;
  }

  /** Roll the ladder along its rail with him on it. */
  private rollLadder(ms: number, ride: { speed: number; down: boolean }) {
    const push = ride.down ? 0 : this.walking;
    ride.speed += push * ms * 0.0007;
    if (!push || push * ride.speed < 0) ride.speed *= Math.exp(-ms / 260);
    ride.speed = Math.max(-RIDE_MAX, Math.min(RIDE_MAX, ride.speed));
    const to = this.ladderX + ride.speed * ms;
    this.ladderX = Math.max(RAIL[0], Math.min(RAIL[1], to));
    this.ladderTarget = this.ladderX;
    this.x = this.at(this.ladderX);
    this.pose = "back";
    if (push) this.facing = push;
    this.y = ride.down ? Math.min(FEET_Y, this.y + ms * 0.16) : Math.max(RIDE_Y, this.y - ms * 0.16);
    if (ride.down && this.y === FEET_Y) this.ride = null;
    else if (to !== this.ladderX) {
      // The ladder stops at the end of the rail. He might not.
      if (Math.abs(ride.speed) > THROW_SPEED && this.y < FEET_Y - 20) {
        this.ride = null;
        this.flying = ride.speed * 0.6;
        this.fallSpeed = -0.24;
        this.pose = "scared";
      } else ride.speed = 0;
    }
  }

  /** A little jump, or up the ladder if he is next to it. Returns true if the music should carry on. */
  jump() {
    if (this.still || this.grabbed || this.inCar || this.y < FEET_Y) return true;
    const { walking, nearLadder } = this;
    const carryOn = this.interrupt();
    this.walking = walking;
    this.steered = true;
    if (nearLadder) {
      this.ladderTarget = this.ladderX;
      this.ride = { speed: 0, down: false };
      return carryOn;
    }
    this.fallSpeed = -0.2;
    return carryOn;
  }

  /** One frame of keyboard walking, straight through the doorways. */
  stroll(ms: number) {
    if (!this.walking || this.grabbed || this.ride || this.flying !== null || this.dropping) return;
    this.facing = this.walking;
    this.pose = "side";
    this.travel(this.walking * ms * 0.13);
  }

  /** Move him sideways, into the next room if he gets that far. */
  private travel(distance: number) {
    const { left, right } = this.extent();
    const width = right - left;
    this.x = Math.min(width * ROOMS.length - 9, Math.max(9, this.x + distance));
    const room = ROOMS[Math.floor(this.x / width)];
    if (room !== this.room) {
      this.room = room;
      this.record = null;
      this.disc = null;
      this.onRoom(room);
    }
    if (this.still) this.camera = this.cameraTarget();
  }

  /** Put another disc on without him walking over. */
  changeDisc(id: MusicItemId) {
    this.disc = [...musicCds, ...musicVinyls].find((disc) => disc.id === id) ?? null;
  }

  /** Move him so his collar follows the pointer. */
  drag(viewX: number, viewY: number) {
    const { left, right, top } = this.extent();
    const origin = this.origin(this.room);
    this.x = Math.min(origin + right - 9, Math.max(origin + left + 9, viewX + this.camera));
    this.y = Math.min(FEET_Y + 6, Math.max(top + 24, viewY + top + 20));
  }

  release() {
    if (!this.grabbed) return;
    this.grabbed = false;
    if (this.still) {
      this.y = FEET_Y;
      this.pose = "front";
    } else {
      this.fallSpeed = 0;
    }
  }

  /** Walk over to a car and get in. `onOpen` runs once the headlights are on. */
  getIn(id: CarId, onOpen: () => void) {
    this.dropEverything();
    this.panned = null;
    const { hit } = cars.find((car) => car.id === id)!;
    const sit = () => {
      this.inCar = id;
    };
    if (this.still) {
      this.steps = [];
      this.x = this.at(hit.x + hit.w / 2);
      sit();
      onOpen();
      return;
    }
    this.steps = [
      { kind: "walk", x: hit.x + hit.w / 2, speed: 0.17 },
      { kind: "wait", ms: 200, pose: "back" },
      { kind: "run", action: sit },
      { kind: "wait", ms: 600, pose: "back" },
      { kind: "run", action: onOpen },
    ];
  }

  /** Back in the driveway. `quiet` skips what he says when he lands. */
  getOut(quiet = false) {
    this.quiet = quiet;
    this.dropEverything();
    this.steps = [];
    this.panned = null;
    this.x = this.at(HOMES.driveway);
    this.camera = this.cameraTarget();
    this.pose = "front";
    if (this.still) {
      this.onLand();
      return;
    }
    // He falls out of the sky, from far enough up that the screen has time to open.
    this.y = this.extent().top - 330;
    this.fallSpeed = 0;
    this.dropping = true;
    this.pose = "scared";
  }

  /** Walk over to the trapdoor and lift it. `onOpen` runs once it is up. */
  openHatch(onOpen: () => void) {
    this.dropEverything();
    this.panned = null;
    if (this.still) {
      this.steps = [];
      this.x = this.at(HATCH_STAND_X);
      this.y = FEET_Y;
      onOpen();
      return;
    }
    this.steps = [
      { kind: "climb", y: FEET_Y },
      { kind: "walk", x: HATCH_STAND_X },
      {
        kind: "run",
        action: () => {
          this.facing = -1;
        },
      },
      { kind: "wait", ms: 350, pose: "side" },
      {
        kind: "run",
        action: () => {
          this.hatchOpen = true;
        },
      },
      { kind: "wait", ms: 650, pose: "side" },
      { kind: "run", action: onOpen },
    ];
  }

  /** Back up from the basement. */
  climbOut() {
    this.dropEverything();
    this.steps = [];
    this.x = this.at(HATCH_STAND_X);
    this.y = FEET_Y;
    this.pose = "front";
    this.camera = this.cameraTarget();
  }

  /** Walk over to the tree, then open the wishlist. */
  visitTree(onOpen: () => void) {
    this.dropEverything();
    this.panned = null;
    if (this.still) {
      this.steps = [];
      this.x = this.at(TREE_STAND_X);
      onOpen();
      return;
    }
    this.steps = [
      { kind: "walk", x: TREE_STAND_X },
      {
        kind: "run",
        action: () => {
          this.facing = -1;
          this.admiring = true;
        },
      },
      { kind: "wait", ms: 700, pose: "back" },
      {
        kind: "run",
        action: () => {
          this.admiring = false;
          onOpen();
        },
      },
    ];
  }

  /** Walk over to the computer. He stays at it until `logOff`. */
  logOn(onOpen: () => void) {
    this.dropEverything();
    this.panned = null;
    if (this.still) {
      this.steps = [];
      this.x = this.at(COMPUTER_STAND_X);
      this.pose = "back";
      onOpen();
      return;
    }
    this.steps = [
      { kind: "walk", x: COMPUTER_STAND_X },
      { kind: "wait", ms: 450, pose: "back" },
      { kind: "run", action: onOpen },
      { kind: "wait", ms: Infinity, pose: "back" },
    ];
  }

  logOff() {
    this.steps = [];
    this.pose = "front";
  }

  /** Send him to fetch a book. `onOpen` runs once he has it open. */
  fetch(index: number, onOpen: () => void) {
    this.walking = 0;
    this.ride = null;
    this.held = null;
    this.panned = null;
    if (this.still) {
      this.steps = [];
      this.held = index;
      this.x = this.at(READ_X);
      this.y = FEET_Y;
      this.pose = "read";
      onOpen();
      return;
    }
    this.steps = [
      ...this.visitShelf(index, () => {
        this.held = index;
      }),
      { kind: "walk", x: READ_X },
      { kind: "wait", ms: 260, pose: "front" },
      { kind: "wait", ms: 850, pose: "read" },
      { kind: "run", action: onOpen },
    ];
  }

  /** Put the open book back and go home. */
  putBack() {
    const index = this.held;
    if (index === null) return;
    if (this.still) {
      this.held = null;
      this.x = this.at(HOMES.library);
      this.pose = "front";
      return;
    }
    this.steps = [
      ...this.visitShelf(index, () => {
        this.held = null;
      }),
      { kind: "walk", x: HOMES.library },
    ];
  }

  /** Walk next door while the camera pans over. */
  goTo(room: Room) {
    this.dropEverything();
    this.panned = null;
    this.room = room;
    this.ladderTarget = this.ladderX < SCENE_W / 2 ? LADDER_HOMES[0] : LADDER_HOMES[1];
    if (this.still) {
      this.steps = [];
      this.x = this.at(HOMES[room]);
      this.y = FEET_Y;
      this.pose = "front";
      return;
    }
    this.steps = [
      { kind: "climb", y: FEET_Y },
      { kind: "walk", x: HOMES[room], speed: 0.24 },
    ];
  }

  /** Room for a dream cloud: up and to the left, or above him on a narrow screen. */
  dreamRect(standX: number): Rect {
    const viewLeft = Math.min(Math.max(0, SCENE_W - this.viewW), Math.max(0, standX - this.viewW / 2));
    return {
      x: viewLeft + Math.max(0, Math.min(18, (Math.min(this.viewW, SCENE_W) - CLOUD_W) / 2)),
      y: this.extent().top + 6,
      w: CLOUD_W,
      h: CLOUD_H,
    };
  }

  /** Use something in the music room. `onStart` runs when the music or the dream should begin. */
  use(item: MusicItem, onStart: () => void) {
    this.dropEverything();
    this.panned = null;
    const { standX } = item;
    const start = () => {
      if (item.kind === "record") this.record = item.id.startsWith("vinyl") ? "vinyl" : "cd";
      else if (item.kind === "portrait") this.dream = this.dreamRect(standX);
      else this.performing = item.id;
      onStart();
    };

    const disc = [...musicCds, ...musicVinyls].find(({ id }) => id === item.id) ?? null;

    if (this.still) {
      this.steps = [];
      this.x = this.at(item.kind === "guitar" ? HOMES.music : standX);
      this.pose = item.kind === "piano" ? "sit" : "front";
      if (isGuitar(item.id)) {
        this.guitar = item.id;
        this.strapped = true;
        this.pluggedIn = plugsIn(item.id);
      }
      this.disc = disc;
      start();
      return;
    }

    this.steps = [{ kind: "walk", x: standX }];
    if (item.kind === "guitar") {
      this.steps.push(
        { kind: "wait", ms: 300, pose: "back" },
        {
          kind: "run",
          action: () => {
            this.guitar = item.id as GuitarId;
          },
        },
        // Hold it up, then sling the strap over his shoulder.
        { kind: "wait", ms: 450, pose: "front" },
        {
          kind: "run",
          action: () => {
            this.strapped = true;
          },
        },
        { kind: "wait", ms: 450, pose: "front" },
      );
      if (plugsIn(item.id as GuitarId)) {
        this.steps.push(
          { kind: "walk", x: AMP_X },
          {
            kind: "run",
            action: () => {
              this.facing = -1;
            },
          },
          { kind: "wait", ms: 350, pose: "back" },
          {
            kind: "run",
            action: () => {
              this.pluggedIn = true;
            },
          },
          { kind: "wait", ms: 250, pose: "front" },
        );
      }
      this.steps.push({ kind: "walk", x: HOMES.music }, { kind: "run", action: start });
    } else if (item.kind === "portrait") {
      this.steps.push(
        {
          kind: "run",
          action: () => {
            this.admiring = true;
          },
        },
        { kind: "wait", ms: 1300, pose: "back" },
        {
          kind: "run",
          action: () => {
            this.admiring = false;
            start();
          },
        },
      );
    } else if (item.kind === "record") {
      this.steps.push({ kind: "wait", ms: 450, pose: "back" });
      if (disc) {
        this.steps.push(
          {
            kind: "run",
            action: () => {
              this.disc = disc;
              this.carryingDisc = true;
            },
          },
          { kind: "walk", x: item.id.startsWith("vinyl") ? 262 : 293 },
          { kind: "wait", ms: 450, pose: "back" },
          {
            kind: "run",
            action: () => {
              this.carryingDisc = false;
            },
          },
        );
      }
      this.steps.push({ kind: "run", action: start }, { kind: "walk", x: 243 });
    } else {
      this.steps.push({ kind: "run", action: start });
    }
  }

  /** The music ended: hang the guitar back up, or just relax. */
  finish() {
    const guitar = this.guitar;
    this.performing = null;
    this.record = null;
    this.disc = null;
    this.dream = null;
    this.pluggedIn = false;
    if (this.still || !guitar) {
      this.guitar = null;
      return;
    }
    const item = musicItems.find(({ id }) => id === guitar)!;
    this.steps = [
      { kind: "walk", x: item.standX },
      { kind: "wait", ms: 300, pose: "back" },
      {
        kind: "run",
        action: () => {
          this.guitar = null;
          this.strapped = false;
        },
      },
      { kind: "walk", x: HOMES.music },
    ];
  }

  private dropEverything() {
    this.ride = null;
    this.flying = null;
    this.held = null;
    this.guitar = null;
    this.performing = null;
    this.record = null;
    this.inCar = null;
    this.hatchOpen = false;
    this.walking = 0;
    this.steered = false;
    this.strapped = false;
    this.pluggedIn = false;
    this.disc = null;
    this.carryingDisc = false;
    this.dream = null;
    this.admiring = false;
  }

  private visitShelf(index: number, action: () => void): Step[] {
    const spine = spineRect(index);
    const standX = index < 6 ? spine.x + spine.w + 6 : spine.x - 6;
    const standY = spine.y + 34;
    const bookSide = index < 6 ? -1 : 1;
    const moveLadder: Step = {
      kind: "run",
      action: () => {
        this.ladderTarget = standX;
      },
    };
    return [
      { kind: "climb", y: FEET_Y },
      moveLadder,
      { kind: "walk", x: standX },
      { kind: "climb", y: standY },
      {
        kind: "run",
        action: () => {
          this.facing = bookSide;
        },
      },
      { kind: "wait", ms: 180, pose: "back" },
      { kind: "run", action },
      { kind: "wait", ms: 180, pose: "back" },
      { kind: "climb", y: FEET_Y },
      {
        kind: "run",
        action: () => {
          this.ladderTarget = LADDER_HOMES[index < 6 ? 0 : 1];
        },
      },
    ];
  }

  update(ms: number) {
    this.time += ms;
    this.fireTime += ms;
    if (this.fireTime > 70) {
      this.fireTime = 0;
      this.burn();
    }

    const pan = this.cameraTarget() - this.camera;
    this.camera += Math.sign(pan) * Math.min(Math.abs(pan), ms * (0.1 + Math.abs(pan) * 0.004));

    const slide = this.ladderTarget - this.ladderX;
    this.ladderX += Math.sign(slide) * Math.min(Math.abs(slide), ms * 0.24);

    if (this.grabbed) {
      this.pose = "scared";
      return;
    }
    if (this.ride) {
      this.rollLadder(ms, this.ride);
      return;
    }
    this.stroll(ms);
    if (this.fallSpeed !== null) {
      if (this.flying !== null) this.travel(this.flying * ms);
      this.fallSpeed += ms * 0.0009;
      this.y += this.fallSpeed * ms;
      if (this.y < FEET_Y) return;
      this.y = FEET_Y;
      this.fallSpeed = null;
      if (this.dropping || this.flying !== null) {
        // A hard landing: one bounce, and stars around his head.
        if (this.dropping && !this.quiet) this.onLand();
        this.dropping = false;
        this.flying = null;
        this.crashed = this.time;
        this.fallSpeed = -0.11;
        return;
      }
      if (this.steps.length === 0) this.steps = [{ kind: "wait", ms: 500, pose: "front" }];
    }

    if (this.walking) return;

    const step = this.steps[0];
    if (!step) {
      if (this.held === null) this.pose = this.performing === "piano" ? "sit" : "front";
      return;
    }
    if (step.kind === "walk") {
      const targetX = this.at(step.x);
      const left = targetX - this.x;
      const stride = ms * (step.speed ?? 0.13);
      this.pose = "side";
      if (left !== 0) this.facing = left > 0 ? 1 : -1;
      if (Math.abs(left) <= stride) {
        this.x = targetX;
        this.steps.shift();
      } else {
        this.x += Math.sign(left) * stride;
      }
    } else if (step.kind === "climb") {
      const left = step.y - this.y;
      const stride = ms * 0.16;
      if (left !== 0) this.pose = "back";
      // Wait for the ladder to arrive before stepping on.
      if (left < 0 && this.ladderX !== this.ladderTarget) return;
      if (Math.abs(left) <= stride) {
        this.y = step.y;
        this.steps.shift();
      } else {
        this.y += Math.sign(left) * stride;
      }
    } else if (step.kind === "wait") {
      this.pose = step.pose;
      step.ms -= ms;
      if (step.ms <= 0) this.steps.shift();
    } else {
      this.steps.shift();
      step.action();
    }
  }

  /** Classic cellular fire: heat rises from the logs and cools. */
  private burn() {
    const w = 40;
    const h = 34;
    for (let x = 0; x < w; x += 1) {
      const fuel = 1 - Math.abs(x - w / 2) / (w / 2);
      this.heat[(h - 1) * w + x] = Math.random() < fuel * 1.5 ? 0.55 + fuel * 0.45 : 0.1;
    }
    for (let y = 0; y < h - 1; y += 1) {
      for (let x = 0; x < w; x += 1) {
        const from = Math.min(w - 1, Math.max(0, x + Math.floor(Math.random() * 3) - 1));
        this.heat[y * w + x] = Math.max(0, this.heat[(y + 1) * w + from] - Math.random() * 0.075);
      }
    }
  }

  /** Everything the map shows: the house with sky and snow around it, shaped like the screen. */
  houseFrame(): HouseFrame {
    const { left, right, top } = this.extent();
    const roomsW = (right - left) * ROOMS.length;
    const width = Math.ceil(roomsW * 1.16);
    // Leave space for the roof above and some snow below.
    const height = Math.max(Math.ceil((width * this.viewH) / this.viewW), this.viewH + 200);
    return {
      width,
      height,
      roomsX: Math.round((width - roomsW) / 2),
      roomsY: Math.round((height - this.viewH) * 0.68),
      roomsW,
      roomsH: this.viewH,
      yardW: FACADE_X - left,
      yardH: FLOOR_Y - top,
    };
  }

  /** The whole house with every room live. `ctx` must be the size of `houseFrame()`. */
  drawMap(ctx: Ctx) {
    const frame = this.houseFrame();
    if (this.house?.width !== frame.width || this.house.height !== frame.height) {
      this.house = document.createElement("canvas");
      this.house.width = frame.width;
      this.house.height = frame.height;
      drawHouse(this.house.getContext("2d")!, frame);
    }
    ctx.drawImage(this.house, 0, 0);
    ctx.save();
    ctx.translate(frame.roomsX, frame.roomsY);
    this.draw(ctx, true);
    ctx.restore();
    // Snowfall in front of the sky, not inside the rooms.
    for (let i = 0; i < 90; i += 1) {
      const y = (i * 71 + (this.still ? 0 : this.time) * (0.02 + (i % 4) * 0.008)) % frame.height;
      const x = (i * 137 + Math.sin(this.time / 1100 + i) * 10 + frame.width) % frame.width;
      const inside = y > frame.roomsY - 4 && y < frame.roomsY + frame.roomsH && x > frame.roomsX + frame.yardW - 12 && x < frame.roomsX + frame.roomsW + 12;
      if (!inside) rect(ctx, "#ffffff", Math.floor(x), Math.floor(y), 3, 3);
    }
  }

  /** Just above his head, in scene pixels on screen. */
  get headPoint() {
    return { x: this.x - Math.round(this.camera), y: this.y - SPRITE_H - this.extent().top };
  }

  /** Left edge of the current view, in world pixels. */
  get viewX() {
    return Math.round(this.camera);
  }

  /** Draw the current view, or the whole row of rooms for the map. */
  draw(ctx: Ctx, whole = false) {
    if (this.still) this.camera = this.cameraTarget();
    const ext = this.extent();
    const camera = whole ? 0 : Math.round(this.camera);
    const width = whole ? Infinity : this.viewW;
    ctx.imageSmoothingEnabled = false;
    ctx.save();
    ctx.translate(-camera, -ext.top);
    for (const room of ROOMS) {
      const origin = this.origin(room);
      if (origin + ext.right <= camera || origin + ext.left >= camera + width) continue;
      ctx.save();
      ctx.translate(origin, 0);
      if (room === "driveway" && !whole) ctx.drawImage(this.sky, ext.left, ext.top);
      ctx.drawImage(this.backdrops[room], ext.left, ext.top);
      if (room === "driveway") this.drawYard(ctx);
      else if (room === "christmas") drawChristmasLife(ctx, this.still ? 400 : this.time, (this.hovered ?? this.hint) === "tree", ext);
      else if (room === "library") this.drawLibrary(ctx, ext);
      else if (room === "music") this.drawMusic(ctx);
      else {
        drawBedroomLife(ctx, this.still ? 0 : this.time);
        if ((this.hovered ?? this.hint) === "computer") this.drawBrackets(ctx, COMPUTER_HIT);
      }
      ctx.restore();
    }
    const music = this.origin("music");
    ctx.save();
    ctx.translate(music, 0);
    const plug = this.pluggedIn ? { x: Math.round(this.x - music) - 7, y: this.y - 17 } : null;
    drawAmpLife(ctx, plug, this.still ? 0 : this.time);
    ctx.restore();
    if (this.grabbed) {
      ctx.save();
      ctx.translate(music, 0);
      drawMic(ctx);
      ctx.restore();
      this.drawGuy(ctx);
    } else {
      this.drawGuy(ctx);
      this.drawCrash(ctx);
      ctx.translate(music, 0);
      drawMic(ctx);
      ctx.translate(-music, 0);
    }
    ctx.translate(music, 0);
    if (this.performing || this.record) this.drawNotes(ctx);
    if (!whole) {
      const yard = this.origin("driveway") - music;
      ctx.translate(yard, 0);
      drawSnowfall(ctx, ext, this.still ? 0 : this.time);
      ctx.translate(-yard, 0);
    }
    if (this.dream && !whole) this.drawThoughts(ctx, this.dream);
    ctx.restore();
  }

  private drawYard(ctx: Ctx) {
    drawHeadlights(ctx, this.inCar ?? this.hovered ?? this.hint);
    if ((this.hovered ?? this.hint) === "door") this.drawBrackets(ctx, FRONT_DOOR);
  }

  private drawHatch(ctx: Ctx) {
    const { x, y, w, h } = HATCH;
    rect(ctx, "#2a1108", x - 1, y - 1, w + 2, h + 2);
    if (this.hatchOpen) {
      // The first few steps, then nothing.
      rect(ctx, "#050304", x, y, w, h);
      rect(ctx, "#4a2c18", x + 9, y + 9, w - 18, 2);
      rect(ctx, "#6e4326", x + 6, y + 12, w - 12, 3);
      rect(ctx, "#2a1108", x - 1, y - 22, w + 2, 22);
      rect(ctx, "#56331d", x, y - 21, w, 20);
      for (let board = 7; board < w; board += 8) rect(ctx, "#2a1108", x + board, y - 21, 1, 20);
      rect(ctx, "#3a2012", x, y - 15, w, 3);
      return;
    }
    rect(ctx, "#56331d", x, y, w, h);
    rect(ctx, "#7a4a2a", x, y, w, 1);
    for (let board = 7; board < w; board += 8) rect(ctx, "#2a1108", x + board, y, 1, h);
    for (const hinge of [5, w - 11]) rect(ctx, "#8b8f98", x + hinge, y, 6, 3);
    rect(ctx, "#8b8f98", x + w / 2 - 4, y + h - 5, 8, 1);
    rect(ctx, "#8b8f98", x + w / 2 - 4, y + h - 5, 1, 3);
    rect(ctx, "#8b8f98", x + w / 2 + 3, y + h - 5, 1, 3);
    if ((this.hovered ?? this.hint) === "hatch") this.drawBrackets(ctx, HATCH);
  }

  private drawLibrary(ctx: Ctx, ext: Extent) {
    this.drawHatch(ctx);
    ctx.save();
    ctx.translate(CENTER_SHIFT, 0);
    this.drawFire(ctx);
    ctx.restore();
    this.books.forEach((book, index) => {
      if (index !== this.held) this.drawSpine(ctx, book, index);
    });
    ctx.save();
    ctx.translate(CENTER_SHIFT * 2, 0);
    drawArmchair(ctx);
    ctx.restore();
    this.drawLadder(ctx);
    this.drawGlow(ctx, ext);
  }

  private drawMusic(ctx: Ctx) {
    drawPlayers(ctx, this.record, this.time);
    drawDiscWall(ctx, this.disc?.id ?? null, typeof this.hovered === "string" ? this.hovered : null);
    for (const { id, hit } of musicItems) {
      const active = this.hovered === id;
      if (isGuitar(id)) {
        if (id !== this.guitar) drawWallGuitar(ctx, id, active);
      } else if (active && !id.startsWith("cd-") && !id.startsWith("vinyl-")) {
        this.drawBrackets(ctx, hit);
      }
    }
  }

  /** Corner brackets around whatever is under the pointer. */
  private drawBrackets(ctx: Ctx, { x: hitX, y: hitY, w, h }: Rect) {
    const right = hitX + w;
    const bottom = hitY + h;
    for (const x of [hitX - 2, right - 3]) {
      rect(ctx, "#ffe9a8", x, hitY - 2, 5, 1);
      rect(ctx, "#ffe9a8", x, bottom + 1, 5, 1);
    }
    for (const y of [hitY - 2, bottom - 3]) {
      rect(ctx, "#ffe9a8", hitX - 2, y, 1, 5);
      rect(ctx, "#ffe9a8", right + 1, y, 1, 5);
    }
  }

  /** Puffs leading from his head to the dream cloud. */
  private drawThoughts(ctx: Ctx, cloud: Rect) {
    const fromX = this.x - this.origin("music") - 9;
    const fromY = this.y - SPRITE_H - 1;
    const toX = Math.min(fromX, cloud.x + cloud.w - 12);
    const toY = cloud.y + cloud.h;
    [2, 4, 6].forEach((size, i) => {
      const t = [0.08, 0.4, 0.78][i];
      const float = this.still ? 0 : Math.round(Math.sin(this.time / 420 + i));
      const x = Math.round(fromX + (toX - fromX) * t);
      const y = Math.round(fromY + (toY - fromY) * t) + float;
      rect(ctx, "#b9cbe6", x - 1, y, size + 2, size);
      rect(ctx, "#b9cbe6", x, y - 1, size, size + 2);
      rect(ctx, "#ffffff", x, y, size, size - 1);
    });
  }

  /** Little notes drifting up from wherever the music is. */
  private drawNotes(ctx: Ctx) {
    const fromX = this.record ? (this.record === "cd" ? 295 : 262) : this.performing === "piano" ? 186 : this.x - this.origin("music") + 6;
    const fromY = this.record ? 96 : this.performing === "piano" ? 100 : 118;
    ["#ffe9a8", "#ff9d6e", "#9fdcf2"].forEach((color, i) => {
      const age = this.still ? 0.2 + i * 0.25 : (this.time / 2100 + i / 3) % 1;
      const x = Math.round(fromX + (i - 1) * 9 + Math.sin(age * 9 + i) * 3);
      const y = Math.round(fromY - age * 34);
      ctx.globalAlpha = 1 - age * age;
      rect(ctx, color, x, y + 5, 3, 2);
      rect(ctx, color, x + 2, y, 1, 6);
      rect(ctx, color, x + 3, y, 2, 1);
      rect(ctx, color, x + 4, y + 1, 1, 2);
      ctx.globalAlpha = 1;
    });
  }

  private drawSpine(ctx: Ctx, book: LibraryBook, index: number) {
    const { x, y: baseY, w, h } = spineRect(index);
    const active = this.hovered === index;
    const y = active ? baseY - 2 : baseY;
    const [body, band] = book.spine;
    if (active) rect(ctx, "#ffe9a8", x - 1, y - 1, w + 2, h + 2);
    rect(ctx, body, x, y, w, h);
    rect(ctx, "rgba(255,255,255,0.28)", x + 1, y, 1, h);
    rect(ctx, "rgba(0,0,0,0.28)", x + w - 1, y, 1, h);
    rect(ctx, band, x, y + 3, w, 2);
    rect(ctx, band, x, y + h - 5, w, 2);
    rect(ctx, band, x + Math.floor(w / 2) - 1, y + 8, 2, h - 16);
  }

  private drawLadder(ctx: Ctx) {
    const x = Math.round(this.ladderX) - 7;
    rect(ctx, "#d9a441", 7, 10, 306, 1);
    for (let y = 18; y < 156; y += 8) {
      rect(ctx, "#e0a25c", x + 2, y, 10, 1);
      rect(ctx, "#7a431c", x + 2, y + 1, 10, 1);
    }
    for (const railX of [x, x + 12]) {
      rect(ctx, "#c98645", railX, 9, 1, 148);
      rect(ctx, "#7a431c", railX + 1, 9, 1, 148);
      rect(ctx, "#2b2d31", railX, 157, 2, 2);
    }
    // Little arrow when he is close enough to climb on.
    if (this.nearLadder && !this.still && this.steps.length === 0) {
      const y = 100 - (Math.floor(this.time / 350) % 2);
      for (let i = 0; i < 4; i += 1) {
        rect(ctx, "#3a180a", x + 5 - i, y + i - 1, 4 + i * 2, 3);
      }
      rect(ctx, "#3a180a", x + 5, y + 3, 4, 6);
      for (let i = 0; i < 4; i += 1) rect(ctx, "#ffe9a8", x + 6 - i, y + i, 2 + i * 2, 1);
      rect(ctx, "#ffe9a8", x + 6, y + 4, 2, 4);
    }
  }

  /** Dust where he hit the ground, then stars around his head. */
  private drawCrash(ctx: Ctx) {
    const age = this.time - this.crashed;
    const x = Math.round(this.x);
    if (age < 420) {
      for (let i = 0; i < 10; i += 1) {
        const side = i % 2 ? 1 : -1;
        const out = 5 + (age / 420) * (8 + i * 2);
        rect(ctx, i % 3 ? "#ffffff" : "#d5e2f3", x + Math.round(side * out), Math.round(FEET_Y - 1 - Math.sin((age / 420) * Math.PI) * (2 + i)), 2, 2);
      }
    }
    if (age > 2600) return;
    const top = Math.round(this.y) - SPRITE_H - 4;
    for (let i = 0; i < 3; i += 1) {
      const turn = age / 190 + (i * Math.PI * 2) / 3;
      const [sx, sy] = [x + Math.round(Math.cos(turn) * 10), top + Math.round(Math.sin(turn) * 3)];
      rect(ctx, "#ffd34d", sx - 1, sy, 3, 1);
      rect(ctx, "#ffd34d", sx, sy - 1, 1, 3);
    }
  }

  /** Dangling in mid-air: arms flapping, legs kicking, sweat flying. */
  private drawScared(ctx: Ctx) {
    const beat = Math.floor(this.time / 80) % 4;
    const shake = beat % 2;
    const left = Math.round(this.x) - 8 + (this.grabbed ? shake : 0);
    const top = Math.round(this.y) - SPRITE_H;
    const kick = beat < 2;
    sprite(ctx, PALETTE, LEGS.stride, left, top + FRONT.length - (kick ? 0 : 1), kick);
    sprite(ctx, PALETTE, TORSO, left, top);
    for (const side of [-1, 1]) {
      const up = (side > 0) === (shake === 0);
      const shoulder = side > 0 ? left + 13 : left + 1;
      const elbow = shoulder + side * 2;
      const hand = shoulder + side * 4;
      rect(ctx, PALETTE.r, shoulder, top + 12, 2, 3);
      rect(ctx, PALETTE.r, elbow, top + (up ? 9 : 11), 2, 4);
      rect(ctx, PALETTE.R, hand, top + (up ? 6 : 10), 2, 4);
      rect(ctx, PALETTE.s, hand, top + (up ? 4 : 8), 2, 2);
    }
    // Wide eyes and a yelling mouth.
    rect(ctx, PALETTE.w, left + 4, top + 5, 3, 3);
    rect(ctx, PALETTE.w, left + 9, top + 5, 3, 3);
    rect(ctx, PALETTE.e, left + 5 + shake, top + 6, 1, 1);
    rect(ctx, PALETTE.e, left + 10 - shake, top + 6, 1, 1);
    rect(ctx, PALETTE.s, left + 6, top + 8, 4, 1);
    rect(ctx, "#5a1f1c", left + 6, top + 8 + shake, 4, 3 - shake);
    rect(ctx, "#8fd8f5", left - 2 - beat, top + 2 - shake, 1, 2);
    rect(ctx, "#8fd8f5", left + 17 + beat, top + 1 + shake, 1, 2);
    rect(ctx, "#8fd8f5", left + 14 + shake, top - 3 - beat, 1, 2);
  }

  private drawGuy(ctx: Ctx) {
    if (this.inCar) return;
    if (this.pose === "scared" || this.grabbed) {
      this.drawScared(ctx);
      return;
    }
    const left = Math.round(this.x) - 8;
    const onFloor = this.y >= FEET_Y;
    const walking = this.pose === "side";
    const beat = Math.floor(this.time / 110) % 4;
    const climbing = (this.ride !== null || this.steps[0]?.kind === "climb") && !onFloor;
    const bob = walking && beat % 2 === 1 ? 1 : 0;
    const sitting = this.pose === "sit";
    // Nod along to whatever is playing.
    const nod = !walking && !this.still && (this.performing || this.record) && Math.floor(this.time / 300) % 2 ? 1 : 0;
    const top = Math.round(this.y) - SPRITE_H + (sitting ? -4 : 0);
    const flip = walking && this.facing < 0;

    if (onFloor) rect(ctx, "rgba(0,0,0,0.3)", left + 1, FEET_Y - 1, 14, 2);

    let legs = sitting ? LEGS.sit : LEGS.stand;
    if (walking) legs = beat % 2 === 0 ? LEGS.stride : LEGS.pass;
    else if (this.pose === "back" && !onFloor) {
      legs = climbing && beat % 2 === 0 ? LEGS.climbB : LEGS.climbA;
    }
    sprite(ctx, PALETTE, legs, left, top + FRONT.length, flip);
    const body = this.pose === "back" ? BACK : walking || sitting ? SIDE : FRONT;
    sprite(ctx, PALETTE, body, left, top + bob + nod, flip);

    if (this.pose === "front" && this.dream) {
      // Eyes closed, lost in it.
      rect(ctx, PALETTE.s, left + 4, top + 6 + nod, 8, 1);
      rect(ctx, PALETTE.e, left + 4, top + 7 + nod, 3, 1);
      rect(ctx, PALETTE.e, left + 9, top + 7 + nod, 3, 1);
    } else if (this.pose === "front" && this.time % 3400 < 130) {
      rect(ctx, PALETTE.d, left + 5, top + 6 + nod, 1, 1);
      rect(ctx, PALETTE.d, left + 10, top + 6 + nod, 1, 1);
    }

    if (this.performing === "mic" && nod) {
      rect(ctx, "#5a1f1c", left + 6, top + 9, 4, 2);
    }
    if (sitting) {
      // Reach for the keys.
      const press = nod;
      rect(ctx, PALETTE.r, left + 7, top + 12, 7, 3);
      rect(ctx, PALETTE.r, left + 13, top + 9, 4, 4);
      rect(ctx, PALETTE.s, left + 17, top + 6 + press, 3, 2);
    }
    if (this.guitar) {
      const beatDown = this.performing && !this.still && Math.floor(this.time / 150) % 2 ? 2 : 0;
      const lift = this.strapped ? 0 : -3;
      if (this.strapped) {
        // Strap from the far shoulder down to the body of the guitar.
        for (let i = 0; i < 8; i += 1) rect(ctx, i % 3 === 1 ? "#e0a03c" : "#5a2510", left + 11 - i, top + 10 + i + bob + nod, 2, 2);
      }
      drawHeldGuitar(ctx, this.guitar, left + 1, top + 13 + bob + nod + lift);
      rect(ctx, PALETTE.r, left, top + 13 + bob + nod, 3, 4);
      rect(ctx, PALETTE.s, left + 4, top + 15 + bob + nod + beatDown, 3, 2);
      rect(ctx, PALETTE.s, left + 17, top + 13 + bob + nod, 2, 3);
    }
    if (this.carryingDisc && this.disc) {
      const size = sleeveSize(this.disc) + 2;
      const x = left + 8 - size / 2;
      rect(ctx, "#1f0e08", x, top + 11 + bob, size, size);
      drawSleeve(ctx, this.disc, x + 1, top + 12 + bob);
    }
    if (this.admiring) {
      const y = top - 9 - (Math.floor(this.time / 300) % 2);
      rect(ctx, "#f0506e", left + 5, y, 2, 3);
      rect(ctx, "#f0506e", left + 8, y, 2, 3);
      rect(ctx, "#f0506e", left + 6, y + 1, 3, 3);
      rect(ctx, "#f0506e", left + 7, y + 4, 1, 1);
    }

    const spine = this.held === null ? null : this.books[this.held].spine;
    if (this.pose === "back" && !onFloor) {
      const side = this.facing;
      const handX = side > 0 ? left + 14 : left - 1;
      if (climbing) {
        // Hands on the rails.
        rect(ctx, PALETTE.r, left, top + 9, 2, 5);
        rect(ctx, PALETTE.r, left + 14, top + 9, 2, 5);
        rect(ctx, PALETTE.s, left, top + 7, 2, 2);
        rect(ctx, PALETTE.s, left + 14, top + 7, 2, 2);
      } else {
        rect(ctx, PALETTE.r, side > 0 ? left + 13 : left, top + 10, 3, 4);
        rect(ctx, PALETTE.s, handX, top + 8, 3, 2);
      }
      if (spine) this.drawClosedBook(ctx, spine, side > 0 ? left + 14 : left - 5, top + 3);
    } else if (this.pose === "read" && spine) {
      this.drawOpenBook(ctx, spine, left - 1, top + 13);
    } else if (spine) {
      const bookX = walking ? (flip ? left + 1 : left + 8) : left + 5;
      this.drawClosedBook(ctx, spine, bookX, top + 13 + bob);
      rect(ctx, PALETTE.s, bookX + (flip ? 5 : 0), top + 19 + bob, 2, 2);
    }
  }

  private drawClosedBook(ctx: Ctx, [body, band]: [string, string], x: number, y: number) {
    rect(ctx, "#1f0e08", x - 1, y - 1, 9, 11);
    rect(ctx, body, x, y, 7, 9);
    rect(ctx, band, x + 2, y + 2, 3, 2);
    rect(ctx, "#fff6e0", x, y + 8, 7, 1);
  }

  private drawOpenBook(ctx: Ctx, [body]: [string, string], x: number, y: number) {
    rect(ctx, "#1f0e08", x - 1, y - 1, 20, 11);
    rect(ctx, body, x, y, 18, 9);
    rect(ctx, "#fff6e0", x + 1, y - 1, 7, 9);
    rect(ctx, "#fff6e0", x + 10, y - 1, 7, 9);
    rect(ctx, "#e2d2ae", x + 8, y, 2, 8);
    for (let line = 1; line < 7; line += 2) {
      rect(ctx, "#a08d70", x + 2, y + line, 5, 1);
      rect(ctx, "#a08d70", x + 11, y + line, line === 5 ? 3 : 5, 1);
    }
    rect(ctx, PALETTE.s, x - 1, y + 4, 2, 3);
    rect(ctx, PALETTE.s, x + 17, y + 4, 2, 3);
  }

  private drawFire(ctx: Ctx) {
    const colors = ["#7a1f0c", "#b8330e", "#e2560f", "#f58a1c", "#ffbe3d", "#fff0a6"];
    for (let y = 0; y < 34; y += 1) {
      for (let x = 0; x < 40; x += 1) {
        const heat = this.heat[y * 40 + x];
        if (heat < 0.16) continue;
        rect(ctx, colors[Math.min(5, Math.floor((heat - 0.16) * 7.5))], 100 + x, 106 + y, 1, 1);
      }
    }
    // Logs and grate.
    rect(ctx, "#2c140b", 105, 137, 30, 4);
    rect(ctx, "#5a2c16", 106, 137, 28, 1);
    rect(ctx, "#3c1c0e", 110, 133, 20, 4);
    rect(ctx, "#6d381d", 111, 133, 18, 1);
    rect(ctx, "#f58a1c", 114, 136, 3, 1);
    rect(ctx, "#f58a1c", 123, 137, 4, 1);
    rect(ctx, "#111114", 102, 141, 36, 2);
    for (let x = 103; x < 138; x += 5) rect(ctx, "#111114", x, 137, 1, 6);
    rect(ctx, "#111114", 104, 143, 2, 3);
    rect(ctx, "#111114", 134, 143, 2, 3);

    const flicker = Math.floor(this.time / 160) % 2;
    for (const x of [85, 154]) {
      rect(ctx, "#f58a1c", x, 40 + flicker, 2, 3 - flicker);
      rect(ctx, "#fff0a6", x, 42, 1, 1);
    }
  }

  private drawGlow(ctx: Ctx, ext: Extent) {
    const flicker = this.still ? 0 : (Math.floor(this.time / 140) * 7) % 5;
    const glow = ctx.createRadialGradient(READ_X, 128, 6, READ_X, 128, 112 + flicker);
    glow.addColorStop(0, "rgba(255,150,50,0.26)");
    glow.addColorStop(0.45, "rgba(255,120,40,0.10)");
    glow.addColorStop(1, "rgba(255,120,40,0)");
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    ctx.fillStyle = glow;
    ctx.fillRect(ext.left, ext.top, ext.right - ext.left, ext.bottom - ext.top);
    ctx.restore();
  }
}
