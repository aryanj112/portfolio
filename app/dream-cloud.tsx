import { useEffect, useRef } from "react";
import type { PortraitId } from "./music-room";
import type { Rect } from "./nook-pixels";
import { place } from "./place";

/** Official uploads, streamed from YouTube. Times are in seconds. */
const DREAMS: Record<PortraitId, { title: string; video: string; start: number; end: number }> = {
  "john-mayer": { title: "John Mayer - Free Fallin' (Where the Light Is)", video: "20Ov0cDPZy8", start: 40, end: 85 },
  "eric-clapton": { title: "Eric Clapton - Layla (Live Aid, 1985)", video: "f9myqi7VL9s", start: 30, end: 75 },
  "jimi-hendrix": { title: "Jimi Hendrix - Foxey Lady (Miami Pop, 1968)", video: "_PVjcIO4MT4", start: 45, end: 90 },
};

const PLAYER = "https://www.youtube-nocookie.com";

/** One stepped outline around a ring of round puffs, one row at a time. */
const CLOUD = (() => {
  const puffs = [
    [17, 20, 14], [38, 14, 13], [62, 13, 13], [85, 16, 13], [98, 32, 13], [99, 53, 13],
    [84, 67, 13], [62, 70, 13], [38, 69, 13], [18, 62, 14], [13, 41, 13],
  ];
  let path = "";
  for (let y = 0; y < 84; y += 1) {
    let from = 112;
    let to = 0;
    for (const [cx, cy, r] of puffs) {
      const reach = r * r - (y + 0.5 - cy) ** 2;
      if (reach < 0) continue;
      from = Math.min(from, Math.round(cx - Math.sqrt(reach)));
      to = Math.max(to, Math.round(cx + Math.sqrt(reach)));
    }
    if (to > from) path += `M${from} ${y}h${to - from}v1H${from}z`;
  }
  return path;
})();

/** What he sees when he looks at one of his idols: a clip of them on stage. */
export function DreamCloud({ id, rect, onEnd }: { id: PortraitId; rect: Rect; onEnd: () => void }) {
  const { title, video, start, end } = DREAMS[id];
  const frameRef = useRef<HTMLIFrameElement>(null);
  const onEndRef = useRef(onEnd);
  useEffect(() => {
    onEndRef.current = onEnd;
  });

  // The player reports state 0 when the clip is over; that is when he wakes up.
  useEffect(() => {
    const listen = (event: MessageEvent) => {
      if (event.origin !== PLAYER || event.source !== frameRef.current?.contentWindow) return;
      try {
        const { event: name, info } = JSON.parse(event.data);
        if ((name === "onStateChange" && info === 0) || info?.playerState === 0) onEndRef.current();
      } catch {
        // Not a player message.
      }
    };
    window.addEventListener("message", listen);
    return () => window.removeEventListener("message", listen);
  }, []);

  return (
    <div className="nookDream" style={place(rect)} role="group" aria-label={`Dreaming of ${title}`}>
      <svg viewBox="0 0 112 84" aria-hidden="true">
        <path d={CLOUD} fill="#b9cbe6" />
        <path d={CLOUD} fill="#ffffff" transform="translate(2 1) scale(.965 .955)" />
      </svg>
      <iframe
        ref={frameRef}
        title={title}
        src={`${PLAYER}/embed/${video}?autoplay=1&playsinline=1&rel=0&enablejsapi=1&start=${start}&end=${end}`}
        allow="autoplay; encrypted-media; picture-in-picture"
        referrerPolicy="strict-origin-when-cross-origin"
        onLoad={() => frameRef.current?.contentWindow?.postMessage(JSON.stringify({ event: "listening" }), PLAYER)}
      />
      <button type="button" className="pixelButton" aria-label="Wake up" onClick={onEnd}>
        X
      </button>
    </div>
  );
}
