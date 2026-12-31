import { type Ctx, disc, drawFloor, type Extent, FLOOR_Y, type Rect, rect, seeded, shape, woodGrain } from "./nook-pixels";

export const COMPUTER_HIT: Rect = { x: 214, y: 74, w: 58, h: 46 };
/** Where he stands to use the computer. */
export const COMPUTER_STAND_X = 243;
const SCREEN: Rect = { x: 218, y: 78, w: 50, h: 29 };
const DESK_Y = 118;

function drawWindow(ctx: Ctx, random: () => number) {
  rect(ctx, "#e9eef4", 34, 24, 66, 56);
  for (const [i, color] of ["#132246", "#192b55", "#213666", "#2b4378"].entries()) rect(ctx, color, 37, 27 + i * 13, 60, 13);
  for (let i = 0; i < 16; i += 1) rect(ctx, "#fdf6d8", 38 + Math.floor(random() * 58), 28 + Math.floor(random() * 28), 1, 1);
  disc(ctx, "#fdf6d8", 82, 38, 6);
  rect(ctx, "#e6dcb4", 79, 36, 2, 2);
  // The city, far off.
  for (const [x, w, h] of [[37, 9, 14], [46, 6, 21], [52, 10, 11], [62, 5, 27], [67, 9, 16], [76, 7, 22], [83, 8, 12], [91, 6, 18]]) {
    rect(ctx, "#101a33", x, 79 - h, w, h - 2);
    for (let y = 81 - h; y < 75; y += 3) for (let lit = x + 1; lit < x + w - 1; lit += 2) if (random() > 0.55) rect(ctx, "#ffd98a", lit, y, 1, 1);
  }
  rect(ctx, "#e9eef4", 65, 27, 2, 50);
  rect(ctx, "#e9eef4", 37, 50, 60, 2);
  rect(ctx, "#c9d3df", 31, 79, 72, 4);
  // Curtains on a rod.
  rect(ctx, "#8b6a3a", 24, 19, 86, 2);
  for (const x of [26, 95]) {
    rect(ctx, "#a3352f", x, 21, 13, 66);
    for (const fold of [2, 6, 10]) rect(ctx, "#7d2420", x + fold, 21, 1, 66);
    rect(ctx, "#c9544a", x + 4, 21, 1, 66);
  }
}

function drawBed(ctx: Ctx, random: () => number) {
  rect(ctx, "rgba(0,0,0,0.3)", 12, 152, 126, 3);
  // Headboard, footboard and frame.
  rect(ctx, "#4b1d0b", 10, 98, 9, 55);
  rect(ctx, "#8c4320", 11, 99, 7, 53);
  rect(ctx, "#b0602f", 9, 96, 11, 3);
  rect(ctx, "#4b1d0b", 130, 118, 8, 35);
  rect(ctx, "#8c4320", 131, 119, 6, 33);
  rect(ctx, "#b0602f", 129, 116, 10, 3);
  rect(ctx, "#6b2f14", 19, 138, 111, 9);
  rect(ctx, "#a35528", 19, 138, 111, 1);
  woodGrain(ctx, random, 19, 139, 111, 7);
  // Mattress and pillows.
  rect(ctx, "#cfd6de", 19, 126, 111, 12);
  rect(ctx, "#f4f1e8", 19, 125, 111, 4);
  shape(ctx, "#ffffff", 20, 114, [[0, 4], [3, 1], [22, 0], [26, 3], [26, 11], [0, 12]]);
  rect(ctx, "#d9dee6", 21, 124, 25, 2);
  // Blanket: navy, with a striped band folded at the top.
  shape(ctx, "#24365c", 44, 117, [[0, 6], [6, 2], [40, 0], [80, 3], [86, 7], [86, 26], [0, 26]]);
  shape(ctx, "#f0e2c4", 44, 117, [[0, 6], [6, 2], [13, 1], [13, 26], [0, 26]]);
  rect(ctx, "#a3352f", 48, 121, 2, 22);
  rect(ctx, "#a3352f", 53, 119, 2, 24);
  for (let y = 124; y < 142; y += 6) for (let x = 64 + (y % 4) * 3; x < 126; x += 12) rect(ctx, "#4d6aa6", x, y, 2, 2);
  rect(ctx, "#18253f", 57, 142, 73, 1);
}

function drawShelf(ctx: Ctx) {
  // Two shelves of things worth keeping.
  for (const y of [44, 68]) {
    rect(ctx, "#4b1d0b", 122, y, 62, 4);
    rect(ctx, "#b0602f", 122, y, 62, 1);
    for (const x of [128, 174]) rect(ctx, "#4b1d0b", x, y + 4, 3, 4);
  }
  for (const [x, h, color] of [[125, 15, "#a3352f"], [129, 13, "#e0a03c"], [133, 16, "#2f74bd"], [138, 12, "#2f7043"], [142, 14, "#f0e2c4"]] as const) {
    rect(ctx, color, x, 44 - h, 3 + (h % 2), h);
    rect(ctx, "rgba(255,255,255,0.3)", x, 44 - h, 1, h);
  }
  // Toy sports car.
  shape(ctx, "#d0232f", 156, 34, [[0, 5], [6, 4], [9, 1], [15, 1], [19, 4], [24, 6], [24, 9], [0, 9]]);
  rect(ctx, "#1a1016", 165, 36, 6, 2);
  for (const x of [160, 175]) disc(ctx, "#0b0b0e", x, 42, 2);
  // Basketball, a cactus and a photo.
  disc(ctx, "#d9702c", 132, 62, 6);
  rect(ctx, "#5a2510", 126, 62, 12, 1);
  rect(ctx, "#5a2510", 132, 56, 1, 12);
  rect(ctx, "#b0602f", 146, 62, 8, 6);
  rect(ctx, "#3a8550", 148, 53, 4, 9);
  rect(ctx, "#3a8550", 145, 56, 3, 2);
  rect(ctx, "#3a8550", 152, 55, 3, 2);
  rect(ctx, "#1f0e08", 162, 54, 18, 14);
  rect(ctx, "#f3b27a", 164, 56, 14, 10);
  shape(ctx, "#c8452f", 164, 56, [[2, 9], [4, 2], [5, 2], [7, 7], [9, 2], [10, 2], [12, 9]]);
  rect(ctx, "#3f6b8c", 164, 64, 14, 2);
}

function drawDesk(ctx: Ctx, random: () => number) {
  rect(ctx, "rgba(0,0,0,0.3)", 190, 151, 116, 3);
  // PC tower under the desk.
  rect(ctx, "#15171d", 278, 124, 17, 27);
  rect(ctx, "#2b2f3a", 279, 125, 15, 25);
  rect(ctx, "#101218", 282, 129, 9, 14);
  // Top, legs and drawers.
  rect(ctx, "#4b1d0b", 188, DESK_Y, 120, 6);
  rect(ctx, "#a35528", 188, DESK_Y, 120, 4);
  rect(ctx, "#d08345", 188, DESK_Y, 120, 1);
  woodGrain(ctx, random, 188, DESK_Y + 1, 120, 3);
  rect(ctx, "#6b2f14", 192, 124, 26, 27);
  for (const y of [126, 134, 142]) {
    rect(ctx, "#8c4320", 194, y, 22, 7);
    rect(ctx, "#f2c14a", 203, y + 3, 4, 1);
  }
  rect(ctx, "#6b2f14", 300, 124, 5, 28);
  // Monitor on a stand.
  rect(ctx, "#2b2f3a", 239, 110, 8, 7);
  rect(ctx, "#15171d", 232, 116, 22, 2);
  rect(ctx, "#15171d", SCREEN.x - 3, SCREEN.y - 3, SCREEN.w + 6, SCREEN.h + 7);
  rect(ctx, "#3a3f4d", SCREEN.x - 3, SCREEN.y - 3, SCREEN.w + 6, 1);
  // Lamp, mug and speaker.
  rect(ctx, "#15171d", 194, 116, 12, 2);
  rect(ctx, "#6d727a", 199, 98, 2, 18);
  shape(ctx, "#a3352f", 193, 88, [[4, 0], [11, 0], [15, 10], [0, 10]]);
  rect(ctx, "#ffe9a8", 194, 98, 13, 1);
  rect(ctx, "#e9eef4", 208, 111, 6, 7);
  rect(ctx, "#e9eef4", 206, 113, 2, 3);
  rect(ctx, "#15171d", 278, 102, 12, 16);
  disc(ctx, "#4a4f5a", 284, 112, 4);
  disc(ctx, "#4a4f5a", 284, 105, 2);
}

/** A skyline print, drawn from scratch. */
function drawPoster(ctx: Ctx) {
  rect(ctx, "#1f0e08", 226, 20, 34, 46);
  rect(ctx, "#f0e2c4", 228, 22, 30, 42);
  rect(ctx, "#f3b27a", 230, 24, 26, 30);
  disc(ctx, "#d9502c", 243, 38, 7);
  for (const [x, w, h] of [[230, 5, 12], [235, 4, 19], [239, 6, 10], [245, 3, 23], [248, 5, 14], [253, 3, 9]]) rect(ctx, "#24365c", x, 54 - h, w, h);
  rect(ctx, "#a3352f", 233, 57, 20, 2);
  rect(ctx, "#a3352f", 237, 60, 12, 1);
  // Pennant.
  shape(ctx, "#2f74bd", 274, 32, [[0, 0], [34, 8], [0, 17]]);
  rect(ctx, "#e0a03c", 274, 32, 3, 17);
  for (const x of [281, 286, 291]) rect(ctx, "#f0e2c4", x, 39, 3, 3);
}

export function drawBedroom(ctx: Ctx, ext: Extent) {
  const random = seeded(77);
  const { left, right, top } = ext;
  rect(ctx, "#3d5673", left, top, right - left, FLOOR_Y - top);
  for (let x = left - (left % 16); x < right; x += 16) rect(ctx, "#46617f", x, top, 7, FLOOR_Y - top);
  // Ceiling trim and baseboard.
  rect(ctx, "#e9eef4", left, top, right - left, 4);
  rect(ctx, "#9fb0c4", left, top + 4, right - left, 1);
  rect(ctx, "#e9eef4", left, FLOOR_Y - 8, right - left, 8);
  rect(ctx, "#9fb0c4", left, FLOOR_Y - 8, right - left, 1);
  drawFloor(ctx, ext);
  // Rug.
  rect(ctx, "#7d2420", 142, 153, 142, 12);
  rect(ctx, "#f0e2c4", 144, 154, 138, 10);
  rect(ctx, "#a3352f", 146, 155, 134, 8);
  for (let x = 152; x < 276; x += 12) rect(ctx, "#e0a03c", x, 158, 5, 2);

  drawWindow(ctx, random);
  drawShelf(ctx);
  drawPoster(ctx);
  drawBed(ctx, random);
  drawDesk(ctx, random);
}

/** The parts that glow: the lamp, the tower and whatever is on the screen. */
export function drawBedroomLife(ctx: Ctx, time: number) {
  shape(ctx, "rgba(255,224,140,0.2)", 193, 99, [[2, 0], [13, 0], [21, 19], [-6, 19]]);
  const { x, y, w, h } = SCREEN;
  rect(ctx, "#f4f1e8", x, y, w, h);
  // A page of videos, with one lit up at a time.
  rect(ctx, "#ffffff", x, y, w, 5);
  rect(ctx, "#d0232f", x + 2, y + 1, 5, 3);
  rect(ctx, "#ffffff", x + 4, y + 2, 1, 1);
  rect(ctx, "#cfd6de", x + 14, y + 1, 22, 3);
  const colors = ["#2f74bd", "#e0a03c", "#2f7043", "#a3352f", "#5b4a8c", "#d9702c"];
  const lit = Math.floor(time / 1600) % colors.length;
  for (const [i, color] of colors.entries()) {
    const cardX = x + 3 + (i % 3) * 16;
    const cardY = y + 7 + Math.floor(i / 3) * 11;
    if (i === lit) rect(ctx, "#15171d", cardX - 1, cardY - 1, 14, 9);
    rect(ctx, color, cardX, cardY, 12, 7);
    rect(ctx, "#ffffff", cardX + 5, cardY + 2, 2, 3);
    rect(ctx, "#9aa0a8", cardX, cardY + 8, 8, 1);
  }
  rect(ctx, Math.floor(time / 900) % 2 ? "#58d07a" : "#2f7043", 284, 146, 4, 1);
  // Keyboard and mouse.
  rect(ctx, "#cfd6de", 224, 118, 30, 2);
  rect(ctx, "#8b9099", 224, 120, 30, 1);
  rect(ctx, "#cfd6de", 260, 118, 4, 2);
}
