import type { CSSProperties } from "react";
import type { Rect } from "./nook-pixels";

/** Position an element over the canvas, in room pixels. */
export const place = ({ x, y, w, h }: Rect) => ({ "--x": x, "--y": y, "--w": w, "--h": h }) as CSSProperties;
