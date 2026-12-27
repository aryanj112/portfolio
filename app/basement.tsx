"use client";

import { type PointerEvent, useEffect, useRef, useState } from "react";
import type { BasementAudio } from "./basement-audio";
import { posterCanvas } from "./basement-art";
import { BasementScene, type Deed, type Move } from "./basement-scene";
import type { Zone } from "./basement-world";
import { MOVIES } from "./movies";
import { YouTube } from "./youtube";

const KEYS: Record<string, Move> = {
  KeyW: "ahead", ArrowUp: "ahead", KeyS: "back", ArrowDown: "back",
  KeyA: "left", ArrowLeft: "left", KeyD: "right", ArrowRight: "right",
};
const PADS: { move: Move; control: string; label: string; path: string }[] = [
  { move: "left", control: "left", label: "Turn left", path: "M4 0h1v7H4V6H3V5H2V4H1V3h1V2h1V1h1z" },
  { move: "right", control: "right", label: "Turn right", path: "M2 0h1v1h1v1h1v1h1v1H5v1H4v1H3v1H2z" },
  { move: "back", control: "brake", label: "Step back", path: "M0 2h7v1H6v1H5v1H4v1H3V5H2V4H1V3H0z" },
  { move: "ahead", control: "gas", label: "Walk ahead", path: "M3 1h1v1h1v1h1v1h1v1H0V4h1V3h1V2h1z" },
];
const CONTROLS = [
  ["WASD", "walk and turn"],
  ["Drag", "look around"],
  ["X", "use what's in front of you"],
  ["Click", "posters, taps, anything"],
  ["F", "next clip"],
  ["G", "last clip"],
  ["Esc", "back upstairs"],
  ["H", "hide this"],
];
const [CLIP_W, CLIP_H] = [960, 540];

/** The CSS that bends a flat rectangle onto four corners. */
function bend([a, b, c, d]: { x: number; y: number }[]) {
  const [dx1, dx2, sx] = [b.x - c.x, d.x - c.x, a.x - b.x + c.x - d.x];
  const [dy1, dy2, sy] = [b.y - c.y, d.y - c.y, a.y - b.y + c.y - d.y];
  const det = dx1 * dy2 - dx2 * dy1;
  const g = (sx * dy2 - dx2 * sy) / det;
  const h = (dx1 * sy - sx * dy1) / det;
  const across = [b.x - a.x + g * b.x, b.y - a.y + g * b.y, 0, g].map((value) => value / CLIP_W);
  const down = [d.x - a.x + h * d.x, d.y - a.y + h * d.y, 0, h].map((value) => value / CLIP_H);
  return `matrix3d(${[...across, ...down, 0, 0, 1, 0, a.x, a.y, 0, 1].join()})`;
}

/** The basement: rickety stairs in the dark, the real room from home, and a movie theater. */
export function Basement({ audio, muted, onExit }: { audio: BasementAudio; muted: boolean; onExit: () => void }) {
  const stageRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const movieRef = useRef<HTMLDivElement>(null);
  const sceneRef = useRef<BasementScene | null>(null);
  const leaveRef = useRef(onExit);
  const dragRef = useRef<{ x: number; y: number; moved: number } | null>(null);
  const failsRef = useRef(0);
  const [zone, setZone] = useState<Zone>("stairs");
  const [deed, setDeed] = useState<Deed | null>(null);
  const [saying, setSaying] = useState<string | null>(null);
  const [hint, setHint] = useState<string | null>("Hold W to go down");
  const [show, setShow] = useState({ movie: 0, clip: 0 });
  const [posters] = useState(() => MOVIES.map(({ poster }) => posterCanvas(poster).toDataURL()));
  const [broken, setBroken] = useState(false);
  const [showControls, setShowControls] = useState(true);
  const inTheater = zone === "theater";
  const movie = MOVIES[show.movie];
  const clip = movie.clips[show.clip];
  const seated = deed?.id === "stand";

  const changeClip = (by: number) => {
    setBroken(false);
    setShow((now) => {
      const { length } = MOVIES[now.movie].clips;
      return { ...now, clip: (now.clip + by + length) % length };
    });
  };
  const playMovie = (next: number) => {
    setBroken(false);
    failsRef.current = 0;
    setShow({ movie: next, clip: 0 });
  };

  useEffect(() => {
    if (sceneRef.current) sceneRef.current.movie = show.movie;
  }, [show.movie]);

  useEffect(() => {
    leaveRef.current = onExit;
  });

  useEffect(() => {
    if (!hint || hint.startsWith("Hold")) return;
    const timer = window.setTimeout(() => setHint(null), 7000);
    return () => window.clearTimeout(timer);
  }, [hint]);

  useEffect(() => {
    const stage = stageRef.current;
    const canvas = canvasRef.current;
    const output = canvas?.getContext("2d");
    if (!stage || !canvas || !output) return;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const scene = new BasementScene(still, audio);
    sceneRef.current = scene;
    scene.onSay = setSaying;
    scene.onDeed = setDeed;
    scene.onZone = setZone;
    scene.onLights = () => setHint("Look around. The theater is past the couches, and the bathroom is next to it");
    scene.onMovie = playMovie;
    scene.onLeave = () => leaveRef.current();
    const buffer = document.createElement("canvas");
    const pixels = buffer.getContext("2d")!;
    let scale = 1;

    const fit = () => {
      const { clientWidth: width, clientHeight: height } = stage;
      if (!width || !height) return;
      scale = Math.max(Math.min(width / 380, height / 205), height / 300);
      buffer.width = Math.ceil(width / scale);
      buffer.height = Math.ceil(height / scale);
      const upscale = Math.min(6, Math.ceil(scale * window.devicePixelRatio));
      canvas.width = buffer.width * upscale;
      canvas.height = buffer.height * upscale;
      canvas.style.width = `${buffer.width * scale}px`;
      canvas.style.height = `${buffer.height * scale}px`;
    };
    fit();
    const observer = new ResizeObserver(fit);
    observer.observe(stage);

    let last = performance.now();
    const loop = (now: number) => {
      let elapsed = Math.min(Math.max(0, now - last), 250);
      last = now;
      while (elapsed > 0) {
        scene.update(Math.min(elapsed, 25));
        elapsed -= 25;
      }
      scene.draw(pixels, buffer.width, buffer.height);
      output.imageSmoothingEnabled = false;
      output.drawImage(buffer, 0, 0, canvas.width, canvas.height);
      // Keep the video stuck to the movie screen as he moves.
      if (movieRef.current) {
        const corners = scene.screen();
        movieRef.current.style.visibility = corners ? "visible" : "hidden";
        if (corners) movieRef.current.style.transform = bend(corners.map(({ x, y }) => ({ x: x * scale, y: y * scale })));
      }
      frame = requestAnimationFrame(loop);
    };
    let frame = requestAnimationFrame(loop);

    const press = (event: KeyboardEvent) => {
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      const move = KEYS[event.code];
      if (move) {
        event.preventDefault();
        scene.moves.add(move);
        setHint((now) => (now?.startsWith("Hold") ? null : now));
      } else if (event.repeat) return;
      else if (event.code === "KeyX") scene.act();
      else if (event.code === "KeyF") changeClip(1);
      else if (event.code === "KeyG") changeClip(-1);
      else if (event.code === "KeyH") setShowControls((shown) => !shown);
      else if (event.code === "Escape") leaveRef.current();
    };
    const release = (event: KeyboardEvent) => scene.moves.delete(KEYS[event.code]);
    const letGo = () => scene.moves.clear();
    window.addEventListener("keydown", press);
    window.addEventListener("keyup", release);
    window.addEventListener("blur", letGo);
    stage.focus();
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
      window.removeEventListener("keydown", press);
      window.removeEventListener("keyup", release);
      window.removeEventListener("blur", letGo);
      sceneRef.current = null;
    };
  }, [audio]);

  const hold = (move: Move) => {
    const release = () => sceneRef.current?.moves.delete(move);
    return {
      onPointerDown: (event: PointerEvent<HTMLButtonElement>) => {
        event.preventDefault();
        event.currentTarget.setPointerCapture(event.pointerId);
        sceneRef.current?.moves.add(move);
        setHint((now) => (now?.startsWith("Hold") ? null : now));
      },
      onPointerUp: release,
      onPointerCancel: release,
      onLostPointerCapture: release,
      onContextMenu: (event: { preventDefault: () => void }) => event.preventDefault(),
    };
  };

  const spot = (event: PointerEvent<HTMLCanvasElement>) => {
    const box = event.currentTarget.getBoundingClientRect();
    return [(event.clientX - box.left) / box.width, (event.clientY - box.top) / box.height] as const;
  };
  const drop = () => {
    dragRef.current = null;
  };

  return (
    <div
      ref={stageRef}
      className="nycDrive basement"
      role="application"
      aria-label="The basement. W A S D or arrow keys to walk, X to use what is in front of you, click posters, taps and doors, F and G to change the movie clip, H to hide the controls list, Escape to go back upstairs. There is a jump scare on the stairs."
      tabIndex={-1}
    >
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        onPointerDown={(event) => {
          event.currentTarget.setPointerCapture(event.pointerId);
          dragRef.current = { x: event.clientX, y: event.clientY, moved: 0 };
        }}
        onPointerMove={(event) => {
          const box = event.currentTarget.getBoundingClientRect();
          const from = dragRef.current;
          if (event.pointerType === "mouse") {
            sceneRef.current?.aim(...spot(event));
            if (!from) event.currentTarget.style.cursor = sceneRef.current?.poke(...spot(event), true) ? "pointer" : "";
          }
          if (!from) return;
          const turn = 2.2 / Math.max(500, box.width);
          sceneRef.current?.look((from.x - event.clientX) * turn, (from.y - event.clientY) * turn);
          const moved = from.moved + Math.hypot(event.clientX - from.x, event.clientY - from.y);
          dragRef.current = { x: event.clientX, y: event.clientY, moved };
        }}
        onPointerUp={(event) => {
          // A click that wasn't a drag uses whatever it landed on.
          if (dragRef.current && dragRef.current.moved < 8) sceneRef.current?.poke(...spot(event));
          drop();
        }}
        onPointerCancel={drop}
      />
      {inTheater && (
        <div ref={movieRef} className="basementMovie" data-seated={seated} style={{ width: CLIP_W, height: CLIP_H }}>
          {broken ? (
            <p>The clips aren&apos;t loading right now</p>
          ) : (
            <YouTube
              key={clip.id}
              id={clip.id}
              title={`${movie.name}: ${clip.name}`}
              muted={muted}
              onEnd={(failed) => {
                failsRef.current = failed ? failsRef.current + 1 : 0;
                if (failsRef.current >= movie.clips.length) setBroken(true);
                else changeClip(1);
              }}
            />
          )}
        </div>
      )}
      <button type="button" className="pixelButton nycExit" onClick={onExit}>
        Back upstairs
      </button>
      <div className="nycControls" hidden={seated}>
        <button type="button" className="pixelButton" aria-expanded={showControls} onClick={() => setShowControls(!showControls)}>
          {showControls ? "Hide controls" : "Controls"}
        </button>
        {showControls && (
          <dl>
            {CONTROLS.map(([key, action]) => (
              <div key={key}>
                <dt>{key}</dt>
                <dd>{action}</dd>
              </div>
            ))}
          </dl>
        )}
      </div>
      {saying && (
        <p className="basementSay" role="status">
          {saying}
        </p>
      )}
      {deed && (
        <button type="button" className="pixelButton nycHop" onPointerDown={(event) => event.preventDefault()} onClick={() => sceneRef.current?.act()}>
          {deed.label} <kbd>X</kbd>
        </button>
      )}
      {hint && !saying && !inTheater && <p className="nycHint">{hint}</p>}
      {inTheater && (
        <div className="basementPosters" data-seated={seated} role="group" aria-label="Pick a movie">
          {MOVIES.map(({ name, rating }, i) => (
            <button key={name} type="button" aria-pressed={i === show.movie} aria-label={`Play ${name}${rating ? `, rated ${rating}` : ""}`} onClick={() => playMovie(i)}>
              {/* eslint-disable-next-line @next/next/no-img-element -- drawn on the page, nothing to load */}
              <img src={posters[i]} alt="" />
              {rating && <span>{rating}</span>}
            </button>
          ))}
        </div>
      )}
      {inTheater && (
        <div className="basementClip" role="status">
          <span>
            {movie.name}: <b>{clip.name}</b>
          </span>
          <button type="button" className="pixelButton" onClick={() => changeClip(-1)}>
            Last
          </button>
          <button type="button" className="pixelButton" onClick={() => changeClip(1)}>
            Next
          </button>
        </div>
      )}
      <div className="nycPedals" hidden={seated}>
        {PADS.map(({ move, control, label, path }) => (
          <button key={move} type="button" aria-label={label} data-control={control} {...hold(move)}>
            <svg viewBox="0 0 7 7" aria-hidden="true">
              <path d={path} />
            </svg>
          </button>
        ))}
      </div>
    </div>
  );
}
