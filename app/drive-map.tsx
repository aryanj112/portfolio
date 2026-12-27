"use client";

import { type RefObject, useEffect, useRef, useState } from "react";
import type { DriveScene, MapSpot, Trail } from "./nyc-scene";

export type MapBox = { left: number; top: number; width: number; height: number };
type Shown = { spots: MapSpot[]; you: { at: [number, number]; angle: number }; wide: number; tall: number };
const ORDER = { cable: 0, place: 1, car: 2, exit: 3 };
const HEADINGS = { cable: "Cable cars", place: "Places", car: "Your car", exit: "Ways out" };

/** The small map you can point at, the big one with everything on it, and an arrow to whatever he picks. */
export function DriveMap({ scene, box, open, trail, onOpen }: {
  scene: RefObject<DriveScene | null>;
  box: MapBox | null;
  open: boolean;
  trail: Trail | null;
  onOpen: (open: boolean) => void;
}) {
  const [tip, setTip] = useState<MapSpot | null>(null);
  const percent = (value: number) => `${value * 100}%`;
  return (
    <>
      {box && (
        <button
          type="button"
          className="nycMapHit"
          aria-label="Open the big map"
          style={{ left: percent(box.left), top: percent(box.top), width: percent(box.width), height: percent(box.height) }}
          onPointerMove={(event) => {
            const art = scene.current?.mapArt;
            if (event.pointerType !== "mouse" || !art) return;
            const frame = event.currentTarget.getBoundingClientRect();
            const [x, y] = [((event.clientX - frame.left) / frame.width) * (art.width + 4) - 2, ((event.clientY - frame.top) / frame.height) * (art.height + 4) - 2];
            // The closest thing to the pointer, if there is one.
            const near = scene.current!.mapSpots().map((spot) => ({ spot, gap: Math.hypot(spot.at[0] - x, spot.at[1] - y) })).sort((a, b) => a.gap - b.gap)[0];
            setTip(near && near.gap < 6 ? near.spot : null);
          }}
          onPointerLeave={() => setTip(null)}
          onClick={() => {
            setTip(null);
            onOpen(true);
          }}
        />
      )}
      {box && !open && (
        <p className="nycMapTip" data-spot={tip !== null} style={{ right: percent(1 - box.left - box.width), top: percent(box.top + box.height) }}>
          {tip ? (
            <>
              <b>{tip.name}</b>
              {tip.note && <span>{tip.note}</span>}
            </>
          ) : (
            <span>Click the map to explore</span>
          )}
        </p>
      )}
      {trail && !open && (
        <p className="nycTrail">
          <svg viewBox="0 0 9 9" shapeRendering="crispEdges" aria-hidden="true" style={{ transform: `rotate(${trail.turn}rad)` }}>
            <path d="M4 0h1v1h1v1h1v1h1v1H6v5H3V4H1V3h1V2h1V1h1z" />
          </svg>
          <span>
            {trail.name} <small>{trail.feet} ft</small>
          </span>
          <button type="button" aria-label={`Stop following ${trail.name}`} onClick={() => scene.current?.goTo(null)}>
            ×
          </button>
        </p>
      )}
      {open && <BigMap scene={scene} onClose={() => onOpen(false)} />}
    </>
  );
}

function BigMap({ scene, onClose }: { scene: RefObject<DriveScene | null>; onClose: () => void }) {
  const art = useRef<HTMLCanvasElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const [shown, setShown] = useState<Shown | null>(null);
  const [lit, setLit] = useState<string | null>(null);

  // The cable cars keep moving while you look.
  useEffect(() => {
    const look = () => {
      const now = scene.current;
      if (!now) return;
      const { mapArt } = now;
      const canvas = art.current;
      if (canvas && (canvas.width !== mapArt.width || canvas.height !== mapArt.height || !canvas.dataset.drawn)) {
        [canvas.width, canvas.height] = [mapArt.width, mapArt.height];
        canvas.getContext("2d")!.drawImage(mapArt, 0, 0);
        canvas.dataset.drawn = "yes";
      }
      setShown({ spots: now.mapSpots(), you: now.mapYou, wide: mapArt.width, tall: mapArt.height });
    };
    look();
    const timer = window.setInterval(look, 250);
    panel.current?.querySelector("button")?.focus();
    return () => window.clearInterval(timer);
  }, [scene]);

  const pick = (id: string) => {
    scene.current?.goTo(id);
    onClose();
  };
  const spots = shown?.spots ?? [];
  const places = spots.filter(({ kind }) => kind === "place");
  // Names go on the map wherever there is room for them.
  const labels: { spot: MapSpot; x: number; y: number }[] = [];
  if (shown) {
    for (const spot of places) {
      const [x, y] = [spot.at[0] / shown.wide, spot.at[1] / shown.tall];
      const long = (name: string) => name.length * 0.0135 + 0.03;
      const clear = labels.every((other) => Math.abs(other.y - y) > 0.048 || Math.abs(other.x - x) > (long(other.spot.name) + long(spot.name)) / 2);
      if (clear) labels.push({ spot, x, y });
    }
  }
  const spotAt = (at: [number, number]) => ({ left: `${Math.max(1, Math.min(99, (at[0] / shown!.wide) * 100))}%`, top: `${Math.max(1, Math.min(99, (at[1] / shown!.tall) * 100))}%` });

  return (
    <div
      ref={panel}
      className="nycBigMap"
      role="dialog"
      aria-label="Map"
      onKeyDown={(event) => {
        if (event.key !== "Escape") return;
        event.stopPropagation();
        onClose();
      }}
    >
      <div className="nycBigMapHead">
        <p>
          Map <small>{places.filter(({ seen }) => seen).length}/{places.length} places found. Pick anything to follow it</small>
        </p>
        <button type="button" className="pixelButton" onClick={onClose}>
          Close
        </button>
      </div>
      <div className="nycBigMapBody">
        <div className="nycBigMapArt" style={shown ? { aspectRatio: `${shown.wide} / ${shown.tall}` } : undefined}>
          <canvas ref={art} aria-hidden="true" />
          {shown && (
            <>
              {labels.map(({ spot }) => (
                <span key={spot.id} className="nycMapName" data-lit={lit === spot.id} style={spotAt(spot.at)}>
                  {spot.name}
                </span>
              ))}
              {spots.map((spot) => (
                <button
                  key={spot.id}
                  type="button"
                  tabIndex={-1}
                  className="nycMapDot"
                  data-kind={spot.kind}
                  data-seen={spot.seen}
                  data-lit={lit === spot.id}
                  data-tint={spot.name.split(" ")[0].toLowerCase()}
                  aria-label={spot.name}
                  style={spotAt(spot.at)}
                  onPointerEnter={() => setLit(spot.id)}
                  onPointerLeave={() => setLit(null)}
                  onClick={() => pick(spot.id)}
                >
                  {lit === spot.id && (
                    <span>
                      <b>{spot.name}</b>
                      {spot.note}
                    </span>
                  )}
                </button>
              ))}
              <svg className="nycMapYou" viewBox="0 0 9 9" shapeRendering="crispEdges" role="img" aria-label="You are here" style={{ ...spotAt(shown.you.at), rotate: `${shown.you.angle}rad` }}>
                <path d="M4 0h1v1h1v2h1v2h1v3H6V7H3v1H1V5h1V3h1V1h1z" />
              </svg>
            </>
          )}
        </div>
        <div className="nycBigMapList">
          {(Object.keys(ORDER) as MapSpot["kind"][]).map((kind) => {
            const some = spots.filter((spot) => spot.kind === kind);
            if (!some.length) return null;
            return (
              <section key={kind}>
                <h3>{HEADINGS[kind]}</h3>
                <ul>
                  {some.map((spot) => (
                    <li key={spot.id}>
                      <button type="button" data-lit={lit === spot.id} onPointerEnter={() => setLit(spot.id)} onPointerLeave={() => setLit(null)} onFocus={() => setLit(spot.id)} onBlur={() => setLit(null)} onClick={() => pick(spot.id)}>
                        <i data-kind={spot.kind} data-seen={spot.seen} data-tint={spot.name.split(" ")[0].toLowerCase()} aria-hidden="true" />
                        <span>
                          {spot.name}
                          {spot.seen && <em> found</em>}
                          {spot.note && kind !== "cable" && <small>{spot.note}</small>}
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              </section>
            );
          })}
        </div>
      </div>
    </div>
  );
}
