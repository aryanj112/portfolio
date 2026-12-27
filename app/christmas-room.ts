import { type Ctx, drawFloor, type Extent, FLOOR_Y, type Rect, rect, SCENE_H, seeded } from "./nook-pixels";

export const TREE_X = 88;
export const TREE_HIT: Rect = { x: 46, y: 10, w: 84, h: 142 };
/** Where he stands to look at the tree. */
export const TREE_STAND_X = 140;

const LIGHTS = ["#ff5a4a", "#ffd257", "#5ad1ff", "#8dff8a", "#ff9af0"];
const DIGITS: Record<string, string[]> = {
  "2": [".###.", "#...#", "....#", "...#.", "..#..", ".#...", "#####"],
  "6": ["..##.", ".#...", "#....", "####.", "#...#", "#...#", ".###."],
};

/** Half-width of the tree at a given row, in four stacked tiers. */
function treeHalfWidth(y: number) {
  const tiers = [
    [24, 50, 3, 15],
    [44, 76, 8, 25],
    [68, 104, 14, 34],
    [94, 134, 20, 41],
  ];
  return Math.max(
    0,
    ...tiers.map(([top, bottom, from, to]) =>
      y >= top && y < bottom ? Math.round(from + ((to - from) * (y - top)) / (bottom - top)) : 0,
    ),
  );
}

function drawPresent(ctx: Ctx, x: number, w: number, h: number, paper: string, ribbon: string) {
  const y = 154 - h;
  rect(ctx, "rgba(0,0,0,0.3)", x - 1, 153, w + 3, 2);
  rect(ctx, paper, x, y, w, h);
  rect(ctx, "rgba(255,255,255,0.25)", x, y, w, 1);
  rect(ctx, "rgba(0,0,0,0.2)", x + w - 1, y, 1, h);
  rect(ctx, ribbon, x + Math.floor(w / 2) - 1, y, 2, h);
  rect(ctx, ribbon, x, y + Math.floor(h / 2), w, 1);
  rect(ctx, ribbon, x + Math.floor(w / 2) - 4, y - 2, 3, 2);
  rect(ctx, ribbon, x + Math.floor(w / 2) + 1, y - 2, 3, 2);
}

function drawTree(ctx: Ctx, random: () => number) {
  // Skirt, trunk and stand.
  rect(ctx, "rgba(0,0,0,0.3)", 54, 152, 68, 3);
  rect(ctx, "#a32330", 60, 147, 56, 6);
  rect(ctx, "#f2e6d4", 58, 152, 60, 2);
  rect(ctx, "#4a2612", TREE_X - 4, 132, 8, 16);
  rect(ctx, "#6d3a1c", TREE_X - 3, 132, 3, 16);

  const greens = ["#1c4a2c", "#245c36", "#2f7043", "#3a8550"];
  for (let y = 24; y < 134; y += 1) {
    const half = treeHalfWidth(y);
    const ragged = random() > 0.5 ? 1 : 0;
    for (let x = -half - ragged; x <= half; x += 1) {
      const edge = half - Math.abs(x) < 3;
      const under = treeHalfWidth(y - 2) > half + 3 || treeHalfWidth(y - 4) > half + 3;
      const shade = under ? 0 : edge ? 1 : Math.min(3, Math.floor(random() * 3) + (x < 0 ? 1 : 0));
      rect(ctx, greens[shade], TREE_X + x, y, 1, 1);
    }
  }
  // Swags of gold garland.
  for (const row of [44, 66, 118]) {
    const half = treeHalfWidth(row + 4) - 1;
    for (let x = -half; x <= half; x += 1) {
      const sag = Math.round(5 * (1 - (x / half) ** 2));
      rect(ctx, x % 3 ? "#d9a441" : "#ffe08a", TREE_X + x, row + sag, 1, 1);
    }
  }
  const baubles: [number, number, string][] = [
    [-7, 40, "#c8323c"], [6, 56, "#4c97de"], [-14, 62, "#e8b84a"], [15, 72, "#c8323c"],
    [-22, 84, "#4c97de"], [25, 92, "#e8b84a"], [-28, 100, "#c8323c"], [30, 110, "#d86ab0"],
    [-33, 125, "#e8b84a"], [-14, 128, "#4c97de"], [10, 129, "#c8323c"], [33, 127, "#4c97de"],
  ];
  for (const [x, y, color] of baubles) {
    rect(ctx, "#ffe08a", TREE_X + x + 1, y - 1, 2, 1);
    rect(ctx, color, TREE_X + x, y, 4, 4);
    rect(ctx, "rgba(255,255,255,0.7)", TREE_X + x + 1, y + 1, 1, 1);
    rect(ctx, "rgba(0,0,0,0.3)", TREE_X + x, y + 3, 4, 1);
  }
}

function drawWindow(ctx: Ctx) {
  rect(ctx, "#5a2510", 152, 20, 72, 60);
  rect(ctx, "#f2e6d4", 153, 21, 70, 58);
  rect(ctx, "#16264a", 156, 24, 64, 52);
  rect(ctx, "#22386a", 156, 50, 64, 26);
  rect(ctx, "#fdf6d8", 203, 29, 8, 8);
  rect(ctx, "#fdf6d8", 202, 31, 10, 4);
  for (const [x, h] of [[158, 16], [167, 22], [177, 14], [196, 18], [207, 24]]) {
    for (let i = 0; i < h; i += 1) {
      const half = Math.floor((i % 8) / 2 + i / 7);
      rect(ctx, i % 8 < 2 ? "#dfeaf5" : "#16382c", x - half + 3, 72 - h + i, half * 2 + 1, 1);
    }
  }
  rect(ctx, "#eef4fb", 156, 70, 64, 6);
  rect(ctx, "#d2deee", 156, 73, 64, 3);
}

function drawWindowFrame(ctx: Ctx) {
  rect(ctx, "#f2e6d4", 187, 24, 2, 52);
  rect(ctx, "#f2e6d4", 156, 49, 64, 2);
  // Curtains, rod and sill.
  for (const [x, dir] of [[146, 1], [218, -1]]) {
    for (let i = 0; i < 12; i += 1) {
      const px = dir > 0 ? x + i : x + 11 - i;
      rect(ctx, i % 4 === 0 ? "#6b1420" : i % 4 === 2 ? "#c23a46" : "#a32330", px, 19, 1, 66);
    }
    rect(ctx, "#e8b84a", x, 58, 12, 2);
  }
  rect(ctx, "#d9a441", 142, 17, 92, 2);
  rect(ctx, "#d9a441", 141, 16, 2, 4);
  rect(ctx, "#d9a441", 233, 16, 2, 4);
  rect(ctx, "#5a2510", 156, 79, 64, 1);
}

function drawSofa(ctx: Ctx) {
  rect(ctx, "rgba(0,0,0,0.3)", 153, 151, 82, 3);
  rect(ctx, "#1f3b30", 156, 104, 76, 34);
  rect(ctx, "#2f5b48", 157, 105, 74, 32);
  rect(ctx, "#3f7660", 159, 106, 34, 20);
  rect(ctx, "#3f7660", 195, 106, 34, 20);
  rect(ctx, "#1f3b30", 156, 127, 76, 22);
  rect(ctx, "#4d8a71", 160, 128, 33, 9);
  rect(ctx, "#4d8a71", 195, 128, 33, 9);
  rect(ctx, "#2f5b48", 160, 138, 68, 10);
  for (const x of [150, 226]) {
    rect(ctx, "#1f3b30", x, 116, 12, 34);
    rect(ctx, "#3f7660", x + 1, 117, 10, 32);
    rect(ctx, "#4d8a71", x + 1, 117, 10, 3);
  }
  // Pillows and a plaid blanket.
  rect(ctx, "#a32330", 163, 114, 14, 14);
  rect(ctx, "#f2e6d4", 169, 116, 2, 10);
  rect(ctx, "#f2e6d4", 165, 120, 10, 2);
  rect(ctx, "#f2e6d4", 178, 117, 12, 11);
  rect(ctx, "#a32330", 183, 120, 2, 5);
  rect(ctx, "#b8323e", 206, 104, 16, 34);
  for (let y = 106; y < 138; y += 6) rect(ctx, "#f2e6d4", 206, y, 16, 1);
  for (let x = 208; x < 222; x += 5) rect(ctx, "#1f3b30", x, 104, 1, 34);
  rect(ctx, "#5a2510", 153, 150, 3, 3);
  rect(ctx, "#5a2510", 232, 150, 3, 3);
}

function drawHearth(ctx: Ctx) {
  // Brick chimney.
  rect(ctx, "#5f2018", 250, 58, 58, FLOOR_Y - 58);
  for (let y = 59; y < FLOOR_Y - 1; y += 4) {
    for (let x = 251 + (((y - 59) / 4) % 2 ? -4 : 0); x < 307; x += 8) {
      const left = Math.max(251, x);
      const right = Math.min(307, x + 7);
      rect(ctx, (x * 7 + y * 3) % 5 ? "#a14632" : "#b8573f", left, y, right - left, 3);
    }
  }
  rect(ctx, "#1a0d0a", 262, 100, 34, 46);
  rect(ctx, "#3a1a10", 264, 102, 30, 10);
  rect(ctx, "#4b1d0b", 245, 60, 68, 1);
  rect(ctx, "#8c4320", 245, 54, 68, 6);
  rect(ctx, "#c27238", 245, 54, 68, 1);
  // Snowy garland on the mantel, then stockings.
  for (let x = 246; x < 312; x += 1) {
    const sag = Math.round(Math.abs(Math.sin(((x - 246) / 66) * Math.PI * 3)) * 3);
    rect(ctx, x % 2 ? "#245c36" : "#3a8550", x, 57 + sag, 1, 4);
    if (x % 9 === 0) rect(ctx, "#c8323c", x, 60 + sag, 2, 2);
  }
  for (const [x, color] of [[254, "#c8323c"], [274, "#2f7043"], [294, "#c8323c"]] as [number, string][]) {
    rect(ctx, "#f7efe0", x, 66, 9, 4);
    rect(ctx, color, x + 1, 70, 7, 12);
    rect(ctx, color, x + 1, 79, 10, 5);
    rect(ctx, "#f7efe0", x + 8, 79, 3, 5);
    rect(ctx, "rgba(255,255,255,0.25)", x + 2, 70, 1, 10);
  }
  // Nutcracker, snow globe and candle.
  rect(ctx, "#16171b", 252, 36, 6, 5);
  rect(ctx, "#e2ac86", 252, 41, 6, 4);
  rect(ctx, "#f7efe0", 253, 44, 4, 2);
  rect(ctx, "#c8323c", 251, 46, 8, 5);
  rect(ctx, "#e8b84a", 254, 46, 2, 5);
  rect(ctx, "#f7efe0", 252, 51, 2, 3);
  rect(ctx, "#f7efe0", 256, 51, 2, 3);
  rect(ctx, "#a9d3ea", 274, 43, 10, 8);
  rect(ctx, "#a9d3ea", 276, 41, 6, 11);
  rect(ctx, "#2f7043", 278, 45, 2, 5);
  rect(ctx, "#ffffff", 275, 49, 8, 2);
  rect(ctx, "#5a2510", 274, 51, 10, 3);
  rect(ctx, "#f3ead2", 299, 46, 3, 8);
}

function drawSideTable(ctx: Ctx) {
  // Lamp, cocoa and cookies.
  rect(ctx, "#4b1d0b", 12, 122, 28, 3);
  rect(ctx, "#a35528", 12, 121, 28, 2);
  rect(ctx, "#6b2f14", 15, 125, 2, 28);
  rect(ctx, "#6b2f14", 35, 125, 2, 28);
  rect(ctx, "#6b2f14", 15, 138, 22, 2);
  rect(ctx, "#d9a441", 19, 102, 2, 19);
  rect(ctx, "#d9a441", 16, 119, 8, 2);
  rect(ctx, "#f6d9a6", 13, 88, 14, 14);
  rect(ctx, "#ffeec4", 15, 88, 10, 14);
  rect(ctx, "#c8323c", 28, 115, 6, 6);
  rect(ctx, "#c8323c", 34, 116, 2, 3);
  rect(ctx, "#ffffff", 28, 114, 6, 2);
}

export function drawChristmasRoom(ctx: Ctx, ext: Extent) {
  const random = seeded(1225);
  const { left, right, top, bottom } = ext;
  // Cranberry wallpaper over cream paneling.
  rect(ctx, "#6e2630", left, top, right - left, FLOOR_Y - top);
  for (let x = Math.ceil(left / 12) * 12; x < right; x += 12) {
    rect(ctx, "#762b36", x, top, 6, FLOOR_Y - top);
    for (let y = Math.ceil(top / 14) * 14; y < 100; y += 14) {
      rect(ctx, "#93424c", x + 2, y + 4, 2, 4);
      rect(ctx, "#93424c", x + 1, y + 5, 4, 2);
    }
  }
  rect(ctx, "#4b1d0b", left, top, right - left, 2);
  rect(ctx, "#f2e6d4", left, top + 2, right - left, 3);
  rect(ctx, "#f2e6d4", left, 102, right - left, 2);
  rect(ctx, "#d8c7ab", left, 104, right - left, FLOOR_Y - 104);
  rect(ctx, "#a8957a", left, 104, right - left, 1);
  for (let x = Math.ceil(left / 22) * 22; x < right; x += 22) {
    rect(ctx, "#b8a68a", x + 1, 109, 18, 30);
    rect(ctx, "#e6d7bd", x + 2, 110, 17, 29);
  }
  rect(ctx, "#f2e6d4", left, 141, right - left, 5);

  drawWindow(ctx);
  drawHearth(ctx);
  drawFloor(ctx, ext);
  rect(ctx, "#7f837e", 246, FLOOR_Y, 66, 3);
  // Rug.
  rect(ctx, "#1f3b30", 132, 154, 112, 13);
  rect(ctx, "#f2e6d4", 134, 155, 108, 11);
  rect(ctx, "#a32330", 136, 156, 104, 9);
  for (let x = 142; x < 236; x += 12) {
    rect(ctx, "#f2e6d4", x + 2, 158, 1, 5);
    rect(ctx, "#f2e6d4", x, 160, 5, 1);
  }
  drawSofa(ctx);
  drawSideTable(ctx);
  drawTree(ctx, random);
  drawPresent(ctx, 44, 18, 14, "#2f5fa8", "#f2e6d4");
  drawPresent(ctx, 64, 13, 9, "#e8b84a", "#a32330");
  drawPresent(ctx, 98, 15, 11, "#a32330", "#e8b84a");
  drawPresent(ctx, 115, 17, 17, "#f2e6d4", "#2f7043");
  rect(ctx, "rgba(0,0,0,0.12)", left, SCENE_H, right - left, Math.max(0, bottom - SCENE_H));
}

/** Snow, twinkling lights, the fire and the glowing 26. */
export function drawChristmasLife(ctx: Ctx, time: number, active: boolean, ext: Extent) {
  // Snow outside, then the frame back over it.
  for (let i = 0; i < 38; i += 1) {
    const speed = 0.006 + (i % 4) * 0.003;
    const y = 24 + ((i * 17 + time * speed) % 50);
    const x = 156 + ((((i * 23 + Math.sin(time / 900 + i) * 3) % 63) + 63) % 63);
    rect(ctx, i % 3 ? "#ffffff" : "#b9cbe6", Math.floor(x), Math.floor(y), 1, 1);
  }
  drawWindowFrame(ctx);

  // Fire.
  const flames = ["#b8330e", "#e2560f", "#f58a1c", "#ffbe3d", "#fff0a6"];
  const tick = Math.floor(time / 110);
  for (let x = 0; x < 24; x += 1) {
    const reach = 1 - Math.abs(x - 12) / 13;
    const h = Math.round(reach * 20 * (0.6 + 0.4 * Math.abs(Math.sin(x * 1.9 + tick * 1.3))));
    for (let y = 0; y < h; y += 1) rect(ctx, flames[Math.min(4, Math.floor(((h - y) / 20) * 5))], 267 + x, 140 - y, 1, 1);
  }
  rect(ctx, "#5a2c16", 268, 138, 22, 3);
  rect(ctx, "#2c140b", 266, 141, 26, 3);
  rect(ctx, "#f58a1c", 300, 43 - (tick % 2), 1, 3 + (tick % 2));

  // String lights along the ceiling.
  for (let x = Math.ceil(ext.left / 8) * 8; x < ext.right; x += 8) {
    const sag = Math.round(Math.abs(Math.sin((x / 64) * Math.PI)) * 5);
    rect(ctx, "#1c4a2c", x, ext.top + 5 + sag, 8, 1);
    const index = Math.abs(x / 8);
    const lit = (index + Math.floor(time / 500)) % 3 !== 0;
    rect(ctx, lit ? LIGHTS[index % 5] : "#5a3a3c", x + 3, ext.top + 6 + sag, 2, 3);
  }

  if (active) {
    for (let y = 24; y < 134; y += 1) {
      const half = treeHalfWidth(y);
      rect(ctx, "#ffe9a8", TREE_X - half - 2, y, 1, 1);
      rect(ctx, "#ffe9a8", TREE_X + half + 2, y, 1, 1);
    }
  }
  // Tree lights.
  const random = seeded(77);
  for (let i = 0; i < 46; i += 1) {
    const y = 30 + Math.floor(random() * 102);
    const x = Math.round((random() * 2 - 1) * (treeHalfWidth(y) - 3));
    const inDigits = y > 74 && y < 102 && Math.abs(x) < 22;
    if (!inDigits && (i + Math.floor(time / 400)) % 4) rect(ctx, LIGHTS[i % 5], TREE_X + x, y, 1, 2);
  }
  // Star.
  const shine = Math.floor(time / 350) % 2;
  rect(ctx, "#ffd257", TREE_X - 1, 13, 3, 12);
  rect(ctx, "#ffd257", TREE_X - 5, 17, 11, 3);
  rect(ctx, "#ffd257", TREE_X - 3, 15, 7, 7);
  rect(ctx, shine ? "#ffffff" : "#fff3b8", TREE_X - 1, 16, 3, 4);

  // The big 26.
  const pixels = (draw: (x: number, y: number) => void) =>
    ["2", "6"].forEach((digit, d) =>
      DIGITS[digit].forEach((row, y) =>
        [...row].forEach((cell, x) => {
          if (cell === "#") draw(TREE_X - 17 + d * 18 + x * 3, 77 + y * 3);
        }),
      ),
    );
  pixels((x, y) => rect(ctx, active ? "#fff6d0" : "#0f2c1a", x - 1, y - 1, 5, 5));
  pixels((x, y) => {
    rect(ctx, active ? "#ff5a4a" : "#ffd257", x, y, 3, 3);
    rect(ctx, shine ? "#fffbe0" : "#ffe998", x, y, 2, 1);
  });

  // Steam from the cocoa.
  for (let i = 0; i < 3; i += 1) {
    const age = (time / 1800 + i / 3) % 1;
    rect(ctx, `rgba(255,255,255,${0.5 * (1 - age)})`, 30 + Math.round(Math.sin(age * 7 + i) * 1.5), 113 - Math.round(age * 12), 1, 2);
  }
}
