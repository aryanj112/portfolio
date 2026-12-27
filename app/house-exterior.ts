import { type Ctx, rect, seeded } from "./nook-pixels";

/** The house seen from outside, in world pixels. Rooms go at (roomsX, roomsY). */
export type HouseFrame = { width: number; height: number; roomsX: number; roomsY: number; roomsW: number; roomsH: number; /** Open driveway before the house starts, and how far down its ground is. */ yardW: number; yardH: number };

const ROOF_H = 108;

export function drawHouse(ctx: Ctx, { width, height, roomsX: rowX, roomsY, roomsW: rowW, roomsH, yardW, yardH }: HouseFrame) {
  // The house itself starts where the driveway ends.
  const roomsX = rowX + yardW;
  const roomsW = rowW - yardW;
  const random = seeded(24);
  const ground = roomsY + roomsH;
  // Night sky in bands, stars and a moon.
  const bands = ["#0e1a38", "#132246", "#192b55", "#213666", "#2b4378"];
  bands.forEach((color, i) => {
    const y = Math.floor((ground / bands.length) * i);
    rect(ctx, color, 0, y, width, Math.ceil(ground / bands.length) + 1);
  });
  for (let i = 0; i < 110; i += 1) {
    const size = random() > 0.8 ? 3 : 2;
    rect(ctx, random() > 0.5 ? "#fdf6d8" : "#9fb4dc", Math.floor(random() * width), Math.floor(random() * ground * 0.85), size, size);
  }
  const moonY = Math.max(12, roomsY - ROOF_H - 60);
  rect(ctx, "#fdf6d8", width - 130, moonY + 6, 44, 32);
  rect(ctx, "#fdf6d8", width - 124, moonY, 32, 44);
  rect(ctx, "#e6dcb4", width - 116, moonY + 10, 8, 8);
  rect(ctx, "#e6dcb4", width - 102, moonY + 24, 6, 6);

  // Snowy ground and pines.
  rect(ctx, "#dfe9f5", 0, ground, width, height - ground);
  for (let i = 0; i < 70; i += 1) {
    rect(ctx, "#c4d3e8", Math.floor(random() * width), ground + 8 + Math.floor(random() * Math.max(1, height - ground - 8)), 12 + Math.floor(random() * 24), 3);
  }
  // The driveway runs off the left edge.
  const yard = roomsY + yardH;
  rect(ctx, "#dfe9f5", 0, yard - 9, rowX, ground - yard + 10);
  rect(ctx, "#3c404a", 0, yard, rowX, 22);
  const margin = width - rowX - rowW;
  for (const [x, size, base] of [[rowX * 0.4, 92, yard - 4], [width - margin * 0.35, 112, ground]]) {
    rect(ctx, "#4a2612", x - 5, base - 12, 10, 16);
    for (let i = 0; i < size; i += 4) {
      const half = 4 + (i % 32) * 0.55 + i * 0.16;
      rect(ctx, i % 32 < 6 ? "#dfe9f5" : "#1c4a2c", Math.round(x - half), base - 10 - size + i, Math.round(half * 2), 4);
    }
  }

  // Chimneys, then the roof.
  for (const at of [0.3, 0.56]) {
    const x = Math.round(roomsX + roomsW * at);
    rect(ctx, "#5f2018", x, roomsY - ROOF_H - 16, 40, ROOF_H);
    for (let y = 0; y < ROOF_H - 4; y += 8) {
      for (let brick = y % 16 ? 2 : 10; brick < 34; brick += 14) rect(ctx, "#a14632", x + brick, roomsY - ROOF_H - 14 + y, 12, 6);
    }
    rect(ctx, "#eef4fb", x - 4, roomsY - ROOF_H - 24, 48, 10);
  }
  for (let i = 0; i < ROOF_H; i += 6) {
    const inset = Math.round(((ROOF_H - i) / ROOF_H) * roomsW * 0.16);
    const left = roomsX - 26 + inset;
    const span = roomsW + 52 - inset * 2;
    const y = roomsY - ROOF_H + i;
    rect(ctx, i % 12 ? "#6b2f14" : "#7c3a1a", left, y, span, 6);
    for (let x = left + (i % 12 ? 0 : 9); x < left + span; x += 18) rect(ctx, "#4b1d0b", x, y, 2, 6);
    rect(ctx, "#eef4fb", left, y, 14, 6);
    rect(ctx, "#eef4fb", left + span - 14, y, 14, 6);
    if (i < 18) rect(ctx, i < 12 ? "#eef4fb" : "#d2deee", left, y, span, 6);
  }
  for (let x = roomsX - 26; x < roomsX + roomsW + 26; x += 16) {
    rect(ctx, "#eef4fb", x, roomsY - 8, 16, 8);
    rect(ctx, "#cfe3f7", x + 5, roomsY, 3, 5 + ((x * 7) % 9));
  }
  // Attic window.
  const atticX = Math.round(roomsX + roomsW / 2 - 24);
  rect(ctx, "#3a180a", atticX, roomsY - 74, 48, 44);
  rect(ctx, "#ffd98a", atticX + 5, roomsY - 69, 38, 34);
  rect(ctx, "#3a180a", atticX + 22, roomsY - 69, 4, 34);
  rect(ctx, "#3a180a", atticX + 5, roomsY - 54, 38, 4);
  rect(ctx, "#eef4fb", atticX - 3, roomsY - 80, 54, 7);

  // Outside walls and foundation.
  rect(ctx, "#3a180a", roomsX - 10, roomsY, roomsW + 20, roomsH + 10);
  rect(ctx, "#6d727a", roomsX - 14, ground + 4, roomsW + 28, 12);
  for (let x = roomsX - 14; x < roomsX + roomsW + 10; x += 24) rect(ctx, "#4b4f57", x, ground + 4, 2, 12);
}
