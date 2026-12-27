"use client";

import { type PointerEvent, useEffect, useRef, useState } from "react";
import type { BasementAudio } from "./basement-audio";
import { BasementScene, type Deed, type Move } from "./basement-scene";
import type { Zone } from "./basement-world";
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
  ["X", "doors and seats"],
  ["F", "next clip"],
  ["G", "last clip"],
  ["Esc", "back upstairs"],
  ["H", "hide this"],
];
const DEEDS: Record<Deed, string> = { open: "Open the door", close: "Close the door", sit: "Sit down", stand: "Get up" };

/** Scenes from Dead Poets Society, played from YouTube. */
const CLIPS = [
  { id: "vi0Lbjs5ECI", name: "Carpe diem" },
  { id: "YNa9eUI7nmc", name: "Rip it out" },
  { id: "sweOwsb4rp8", name: "Standing on the desk" },
  { id: "tNovBd56Nk4", name: "What will your verse be?" },
  { id: "xCpU0J97irg", name: "The barbaric yawp" },
  { id: "nJ_htuCMCqM", name: "Conformity" },
  { id: "TCfZ0WXeQXs", name: "O Captain! My Captain!" },
  { id: "ye4KFyWu2do", name: "The trailer" },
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
  const dragRef = useRef<{ x: number; y: number } | null>(null);
  const failsRef = useRef(0);
  const [zone, setZone] = useState<Zone>("stairs");
  const [deed, setDeed] = useState<Deed | null>(null);
  const [saying, setSaying] = useState<string | null>(null);
  const [hint, setHint] = useState<string | null>("Hold W to go down");
  const [clip, setClip] = useState(0);
  const [broken, setBroken] = useState(false);
  const [showControls, setShowControls] = useState(true);
  const inTheater = zone === "theater";

  const changeClip = (by: number) => {
    setBroken(false);
    setClip((now) => (now + by + CLIPS.length) % CLIPS.length);
  };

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
    scene.onLights = () => setHint("Look around. The theater is past the couches");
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

  const drop = () => {
    dragRef.current = null;
  };

  return (
    <div
      ref={stageRef}
      className="nycDrive basement"
      role="application"
      aria-label="The basement. W A S D or arrow keys to walk, X for doors and seats, F and G to change the movie clip, H to hide the controls list, Escape to go back upstairs. There is a jump scare on the stairs."
      tabIndex={-1}
    >
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        onPointerDown={(event) => {
          event.currentTarget.setPointerCapture(event.pointerId);
          dragRef.current = { x: event.clientX, y: event.clientY };
        }}
        onPointerMove={(event) => {
          const box = event.currentTarget.getBoundingClientRect();
          if (event.pointerType === "mouse") sceneRef.current?.aim((event.clientX - box.left) / box.width, (event.clientY - box.top) / box.height);
          const from = dragRef.current;
          if (!from) return;
          const turn = 2.2 / Math.max(500, box.width);
          sceneRef.current?.look((from.x - event.clientX) * turn, (from.y - event.clientY) * turn);
          dragRef.current = { x: event.clientX, y: event.clientY };
        }}
        onPointerUp={drop}
        onPointerCancel={drop}
      />
      {inTheater && (
        <div ref={movieRef} className="basementMovie" data-seated={deed === "stand"} style={{ width: CLIP_W, height: CLIP_H }}>
          {broken ? (
            <p>The clips aren&apos;t loading right now</p>
          ) : (
            <YouTube
              key={CLIPS[clip].id}
              id={CLIPS[clip].id}
              title={`Dead Poets Society: ${CLIPS[clip].name}`}
              muted={muted}
              onEnd={(failed) => {
                failsRef.current = failed ? failsRef.current + 1 : 0;
                if (failsRef.current >= CLIPS.length) setBroken(true);
                else changeClip(1);
              }}
            />
          )}
        </div>
      )}
      <button type="button" className="pixelButton nycExit" onClick={onExit}>
        Back upstairs
      </button>
      <div className="nycControls" hidden={deed === "stand"}>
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
          {DEEDS[deed]} <kbd>X</kbd>
        </button>
      )}
      {hint && !saying && <p className="nycHint">{hint}</p>}
      {inTheater && (
        <div className="basementClip" role="status">
          <span>
            Dead Poets Society: <b>{CLIPS[clip].name}</b>
          </span>
          <button type="button" className="pixelButton" onClick={() => changeClip(-1)}>
            Last
          </button>
          <button type="button" className="pixelButton" onClick={() => changeClip(1)}>
            Next
          </button>
        </div>
      )}
      <div className="nycPedals" hidden={deed === "stand"}>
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
