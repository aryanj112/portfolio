"use client";

import { type PointerEvent, useEffect, useRef, useState } from "react";
import { DriveRadio } from "./drive-radio";
import type { PlaceId } from "./drive-world";
import type { CarId } from "./driveway";
import type { MusicAudio } from "./music-audio";
import { type Control, DriveScene } from "./nyc-scene";

const KEYS: Record<string, Control> = {
  KeyW: "gas", ArrowUp: "gas", KeyS: "brake", ArrowDown: "brake",
  KeyA: "left", ArrowLeft: "left", KeyD: "right", ArrowRight: "right",
};
const PEDALS: { control: Control; label: string; path: string }[] = [
  { control: "left", label: "Steer left", path: "M4 0h1v7H4V6H3V5H2V4H1V3h1V2h1V1h1z" },
  { control: "right", label: "Steer right", path: "M2 0h1v1h1v1h1v1h1v1H5v1H4v1H3v1H2z" },
  { control: "brake", label: "Brake and reverse", path: "M0 2h7v1H6v1H5v1H4v1H3V5H2V4H1V3H0z" },
  { control: "gas", label: "Gas", path: "M3 1h1v1h1v1h1v1h1v1H0V4h1V3h1V2h1z" },
];

const CONTROLS = [
  ["WASD", "drive"],
  ["R", "radio on/off"],
  ["F", "next song"],
  ["G", "last song"],
  ["E", "switch station"],
  ["Esc", "drive home"],
  ["H", "hide this"],
];
const CONTROLS_KEY = "drive-controls-hidden";

const DIAL_MAX = 220;
/** The dial sweeps from lower left, over the top, to lower right. */
const dialAngle = (mph: number) => -120 + (Math.min(mph, DIAL_MAX) / DIAL_MAX) * 240;

const WELCOME: Record<PlaceId, string> = {
  ny: "Back in New York",
  road: "Heading across the country",
  sf: "Welcome to San Francisco",
};

/** Mini New York, the highway and San Francisco, full screen, with the car radio on. */
export function NycDrive({ car, audio, onExit }: { car: CarId; audio: MusicAudio; onExit: () => void }) {
  const stageRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const sceneRef = useRef<DriveScene | null>(null);
  const speedRef = useRef<SVGTextElement>(null);
  const needleRef = useRef<SVGGElement>(null);
  const heroesRef = useRef(true);
  const [place, setPlace] = useState<PlaceId>("ny");
  const [street, setStreet] = useState("");
  const [spot, setSpot] = useState<string | null>(null);
  const [count, setCount] = useState([0, 0]);
  const [hint, setHint] = useState<string | null>("WASD or arrow keys to drive");

  const [showControls, setShowControls] = useState(() => localStorage.getItem(CONTROLS_KEY) === null);
  useEffect(() => {
    if (showControls) localStorage.removeItem(CONTROLS_KEY);
    else localStorage.setItem(CONTROLS_KEY, "1");
  }, [showControls]);

  const startDriving = () => setHint((now) => (now?.startsWith("WASD") ? null : now));

  // Messages after the first one clear themselves.
  useEffect(() => {
    if (!hint || hint.startsWith("WASD")) return;
    const timer = window.setTimeout(() => setHint(null), 6000);
    return () => window.clearTimeout(timer);
  }, [hint]);

  useEffect(() => {
    const stage = stageRef.current;
    const canvas = canvasRef.current;
    const output = canvas?.getContext("2d");
    if (!stage || !canvas || !output) return;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const scene = new DriveScene(car, still);
    scene.heroes = heroesRef.current;
    scene.onLandmark = (name, found, total) => {
      setSpot(name);
      setCount([found, total]);
    };
    scene.onStreet = setStreet;
    scene.onPlace = (next) => {
      setPlace(next);
      setHint(WELCOME[next]);
    };
    sceneRef.current = scene;
    const buffer = document.createElement("canvas");
    const pixels = buffer.getContext("2d")!;

    const fit = () => {
      const { clientWidth: width, clientHeight: height } = stage;
      if (!width || !height) return;
      const scale = Math.max(Math.min(width / 380, height / 205), height / 300);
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
      if (speedRef.current) speedRef.current.textContent = String(scene.speed);
      needleRef.current?.setAttribute("transform", `rotate(${dialAngle(scene.speed)} 60 60)`);
      scene.draw(pixels, buffer.width, buffer.height, 8);
      output.imageSmoothingEnabled = false;
      output.drawImage(buffer, 0, 0, canvas.width, canvas.height);
      frame = requestAnimationFrame(loop);
    };
    let frame = requestAnimationFrame(loop);

    const press = (event: KeyboardEvent) => {
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      const control = KEYS[event.code];
      if (control) {
        event.preventDefault();
        scene.keys.add(control);
        startDriving();
      } else if (event.code === "KeyH" && !event.repeat) setShowControls((shown) => !shown);
    };
    const release = (event: KeyboardEvent) => scene.keys.delete(KEYS[event.code]);
    const letGo = () => scene.keys.clear();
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
  }, [car]);

  const hold = (control: Control) => {
    const release = () => sceneRef.current?.keys.delete(control);
    return {
      onPointerDown: (event: PointerEvent<HTMLButtonElement>) => {
        event.preventDefault();
        event.currentTarget.setPointerCapture(event.pointerId);
        sceneRef.current?.keys.add(control);
        startDriving();
      },
      onPointerUp: release,
      onPointerCancel: release,
      onLostPointerCapture: release,
      onContextMenu: (event: { preventDefault: () => void }) => event.preventDefault(),
    };
  };

  return (
    <div
      ref={stageRef}
      className="nycDrive"
      role="application"
      aria-label="Drive around. W A S D or arrow keys to drive, R for the radio, F and G to change the song, E to switch stations, H to hide the controls list, Escape to go home."
      tabIndex={-1}
      onKeyDown={(event) => {
        if (event.key === "Escape") onExit();
      }}
    >
      <canvas ref={canvasRef} aria-hidden="true" />
      <button type="button" className="pixelButton nycExit" onClick={onExit}>
        Drive home
      </button>
      <div className="nycControls">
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
      <svg className="nycSpeed" viewBox="0 0 120 120" aria-hidden="true">
        <circle cx="60" cy="60" r="57" fill="#3a180a" />
        <circle cx="60" cy="60" r="52" fill="#f7e6c0" />
        <circle cx="60" cy="60" r="47" fill="#1d1e26" />
        {Array.from({ length: 23 }, (_, i) => (
          <rect
            key={i}
            x="58.5"
            y="16"
            width="3"
            height={i % 4 ? 5 : 10}
            fill={i > 17 ? "#ff4a3c" : "#fff8e4"}
            transform={`rotate(${dialAngle(i * 10)} 60 60)`}
          />
        ))}
        <g ref={needleRef} transform={`rotate(${dialAngle(0)} 60 60)`}>
          <path d="M58 66h4V24h-4z" fill="#ff8a2e" />
        </g>
        <circle cx="60" cy="60" r="6" fill="#f7e6c0" />
        <text ref={speedRef} x="60" y="88" fill="#fff8e4" fontSize="24" textAnchor="middle">
          0
        </text>
        <text x="60" y="100" fill="#d9a866" fontSize="11" textAnchor="middle">
          MPH
        </text>
      </svg>
      {street && (
        <p className="nycStreet" role="status">
          {street}
        </p>
      )}
      <p className="nycSpot" role="status" data-open={spot !== null}>
        {spot && (
          <>
            {spot} <small>{count.join("/")}</small>
          </>
        )}
      </p>
      {hint && <p className="nycHint">{hint}</p>}
      <DriveRadio
        audio={audio}
        place={place}
        onSong={(song) => {
          heroesRef.current = song?.artist === "AC/DC";
          if (sceneRef.current) sceneRef.current.heroes = heroesRef.current;
        }}
      />
      <div className="nycPedals">
        {PEDALS.map(({ control, label, path }) => (
          <button key={control} type="button" aria-label={label} data-control={control} {...hold(control)}>
            <svg viewBox="0 0 7 7" aria-hidden="true">
              <path d={path} />
            </svg>
          </button>
        ))}
      </div>
    </div>
  );
}
