/** Tells the pixel house to drop him out of the sky. */
export const DROP_EVENT = "pixel-drop";
/** On the house while it is up and listening. */
export const HOUSE_SELECTOR = "[data-house]";

const GATHER_MS = 560;
const FALL_MS = 300;
const REVEAL_MS = 420;
const GIVE_UP_MS = 5000;
let running = false;
const SKY = ["#131d42", "#17234d", "#1b2958", "#1f3064"];

/** The nav photo breaks into pixels and falls, while the page dissolves into night sky and the pixel house. */
export function pixelDrop(photo: HTMLImageElement, go: () => void) {
  if (running) return;
  const canvas = document.createElement("canvas");
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    go();
    return;
  }
  const [width, height] = [window.innerWidth, window.innerHeight];
  canvas.width = width;
  canvas.height = height;
  canvas.setAttribute("aria-hidden", "true");
  canvas.style.cssText = "position:fixed;inset:0;width:100%;height:100%;z-index:1000";
  document.body.append(canvas);
  running = true;

  // Each square of the page has its own moment to turn into sky, and back.
  const size = Math.ceil(Math.max(width, height) / 40);
  const columns = Math.ceil(width / size);
  const squares = Array.from({ length: columns * Math.ceil(height / size) }, (_, i) => ({
    x: (i % columns) * size,
    y: Math.floor(i / columns) * size,
    at: Math.random(),
    color: SKY[Math.floor(Math.random() * SKY.length)],
  }));
  const box = photo.getBoundingClientRect();
  const from = { x: box.left + box.width / 2, y: box.top + box.height / 2, size: box.width };
  const to = { x: width / 2, y: height * 0.42, size: Math.min(220, width * 0.5) };
  const small = document.createElement("canvas");
  const smallCtx = small.getContext("2d")!;

  const drawPhoto = (x: number, y: number, across: number, dots: number) => {
    // On a slow connection the photo may not be here yet; the rest still plays.
    const side = Math.min(photo.naturalWidth, photo.naturalHeight);
    if (!photo.complete || !side) return;
    small.width = dots;
    small.height = dots;
    const [w, h] = [(photo.naturalWidth / side) * dots, (photo.naturalHeight / side) * dots];
    smallCtx.drawImage(photo, (dots - w) / 2, (dots - h) * 0.24, w, h);
    // Round it off one square at a time, so the edge is chunky too.
    for (let row = 0; row < dots; row += 1) {
      for (let column = 0; column < dots; column += 1) {
        if (Math.hypot(column + 0.5 - dots / 2, row + 0.5 - dots / 2) > dots / 2) smallCtx.clearRect(column, row, 1, 1);
      }
    }
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(small, x - across / 2, y - across / 2, across, across);
  };

  const start = performance.now();
  let revealed = 0;
  let gone = false;
  const frame = (now: number) => {
    const age = Math.max(0, now - start);
    ctx.clearRect(0, 0, width, height);
    if (!revealed && age > GATHER_MS + FALL_MS && (document.querySelector(HOUSE_SELECTOR) || age > GIVE_UP_MS)) {
      revealed = now;
      window.dispatchEvent(new Event(DROP_EVENT));
    }
    const cover = revealed ? 1 - (now - revealed) / REVEAL_MS : age / (GATHER_MS * 0.9);
    if (cover <= 0 && revealed) {
      canvas.remove();
      running = false;
      return;
    }
    for (const { x, y, at, color } of squares) {
      if (at > cover) continue;
      ctx.fillStyle = color;
      ctx.fillRect(x, y, size, size);
    }
    if (age < GATHER_MS + FALL_MS) {
      const t = Math.min(1, age / GATHER_MS);
      const ease = 1 - (1 - t) ** 3;
      const fall = Math.max(0, (age - GATHER_MS) / FALL_MS) ** 2;
      const mix = (a: number, b: number) => a + (b - a) * ease;
      drawPhoto(mix(from.x, to.x), mix(from.y, to.y) + fall * height, mix(from.size, to.size), [48, 32, 24, 18, 14, 12][Math.min(5, Math.floor(t * 6))]);
    }
    else if (!gone) {
      // Change pages while there is only sky, so building the house can't make the photo stutter.
      gone = true;
      go();
    }
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}
