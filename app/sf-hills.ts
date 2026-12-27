import { BLOCK_H, BLOCK_W, type Grid, ROAD } from "./drive-world";

/**
 * How high every corner of San Francisco is, one line per street from north to south, one number per avenue from west to
 * east. The water's edge is 0, so the bridges and the shore stay level.
 */
const CORNERS = [
  [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0], // Jefferson
  [0, 10, 14, 8, 17, 6, 8, 6, 8, 31, 12, 26, 0], // Bay: up toward Russian Hill and Telegraph Hill
  [0, 14, 34, 42, 41, 36, 44, 42, 28, 66, 32, 40, 0], // Broadway: Russian Hill
  [0, 16, 40, 50, 46, 63, 64, 60, 34, 52, 72, 28, 0], // California: Pacific Heights and Nob Hill
  [0, 14, 30, 28, 43, 38, 44, 38, 20, 28, 38, 9, 0], // Geary
  [0, 14, 28, 37, 36, 31, 40, 30, 11, 12, 11, 4, 0], // Turk
  [0, 14, 30, 38, 32, 47, 46, 36, 8, 4, 3, 0, 0], // Grove
  [0, 12, 24, 24, 39, 34, 42, 42, 12, 2, 0, 0, 0], // Fulton: Alamo Square
  [0, 14, 30, 44, 48, 48, 62, 34, 8, 4, 4, 0, 0], // Haight: Buena Vista
  [0, 24, 56, 64, 57, 72, 70, 28, 6, 10, 14, 6, 0], // 16th
  [0, 38, 90, 83, 92, 81, 82, 36, 6, 24, 38, 12, 0], // 18th: Twin Peaks
  [0, 34, 72, 75, 68, 57, 60, 28, 8, 28, 46, 14, 0], // 24th: Potrero Hill
  [0, 18, 38, 40, 29, 38, 32, 12, 4, 14, 20, 8, 0], // Cesar Chavez
  [0, 12, 26, 20, 31, 22, 24, 40, 34, 30, 34, 10, 0], // Cortland: Bernal Heights
  [0, 14, 30, 35, 30, 21, 26, 20, 26, 30, 44, 16, 0], // Silver: McLaren Park
  [0, 8, 16, 20, 9, 20, 14, 10, 18, 28, 30, 10, 0], // Geneva
];
const STEEP = 1.15;
/** How much of a climb is spent curving in and out of it. */
const CURVE = 0.13;

const climb = (t: number) => {
  const full = 1 / (1 - CURVE);
  if (t < CURVE) return (full * t * t) / (2 * CURVE);
  if (t > 1 - CURVE) return 1 - (full * (1 - t) ** 2) / (2 * CURVE);
  return full * (t - CURVE / 2);
};

/** Streets climb between the corners and level off where they cross, like the real ones. */
export function makeHills({ avenues, streets, road = ROAD }: Grid, flat: { x: number; y: number; r: number }) {
  const [west, north] = [avenues[0], streets[0]];
  const [lastA, lastS] = [avenues.length - 1, streets.length - 1];
  const wide = road + BLOCK_W;
  const deep = road + BLOCK_H;
  const at = (x: number, y: number) => {
    if (y <= north || x <= west || x >= avenues[lastA]) return 0;
    const a = Math.floor((x - west) / wide);
    const s = Math.min(lastS, Math.floor((y - north) / deep));
    const intoX = x - west - a * wide - road;
    const intoY = y - north - s * deep - road;
    const u = intoX <= 0 ? 0 : climb(intoX / BLOCK_W);
    const v = s === lastS || intoY <= 0 ? 0 : climb(intoY / BLOCK_H);
    const above = CORNERS[s];
    const top = above[a] + (above[a + 1] - above[a]) * u;
    if (!v) return top * STEEP;
    const below = CORNERS[s + 1];
    return (top + (below[a] + (below[a + 1] - below[a]) * u - top) * v) * STEEP;
  };
  // Water finds its level.
  const level = at(flat.x, flat.y);
  return (x: number, y: number) => {
    const height = at(x, y);
    const [dx, dy] = [x - flat.x, y - flat.y];
    const away = dx * dx + dy * dy;
    if (away > (flat.r + 46) ** 2) return height;
    const out = Math.max(0, Math.sqrt(away) - flat.r) / 46;
    return level + (height - level) * out * out * (3 - 2 * out);
  };
}
