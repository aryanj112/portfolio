"use client";

import { type PointerEvent, useEffect, useRef, useState } from "react";
import type { CarId } from "./driveway";
import type { MusicAudio } from "./music-audio";
import { radioSongs, spotifyUrl } from "./music-songs";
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

const DIAL_MAX = 220;
/** The dial sweeps from lower left, over the top, to lower right. */
const dialAngle = (mph: number) => -120 + (Math.min(mph, DIAL_MAX) / DIAL_MAX) * 240;

/** Mini New York, full screen, with the car radio on. */
export function NycDrive({ car, audio, onExit }: { car: CarId; audio: MusicAudio; onExit: () => void }) {
  const stageRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const sceneRef = useRef<DriveScene | null>(null);
  const speedRef = useRef<SVGTextElement>(null);
  const needleRef = useRef<SVGGElement>(null);
  const [station, setStation] = useState(0);
  const [radioOn, setRadioOn] = useState(true);
  const [spot, setSpot] = useState<string | null>(null);
  const [found, setFound] = useState(0);
  const [total, setTotal] = useState(0);
  const [moved, setMoved] = useState(false);
  const song = radioSongs[station];

  const tune = (step: number) => {
    setRadioOn(true);
    setStation((now) => (now + step + radioSongs.length) % radioSongs.length);
  };
  const tuneRef = useRef(tune);
  useEffect(() => {
    tuneRef.current = tune;
  });

  useEffect(() => {
    if (sceneRef.current) sceneRef.current.heroes = radioOn && song.artist === "AC/DC";
    if (!radioOn) return;
    const started = performance.now();
    audio.unlock(song);
    audio.play(song, () => {
      // On to the next song, unless this one never got going (no connection).
      if (performance.now() - started > 3000) tuneRef.current(1);
      else setRadioOn(false);
    });
    return () => audio.stop();
  }, [audio, radioOn, song]);

  useEffect(() => {
    const stage = stageRef.current;
    const canvas = canvasRef.current;
    const output = canvas?.getContext("2d");
    if (!stage || !canvas || !output) return;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const scene = new DriveScene(car, still);
    scene.heroes = radioSongs[0].artist === "AC/DC";
    scene.onLandmark = (name, count) => {
      setSpot(name);
      setFound(count);
    };
    sceneRef.current = scene;
    setTotal(scene.landmarkCount);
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
        setMoved(true);
      } else if (event.repeat) return;
      else if (event.code === "KeyQ") tuneRef.current(-1);
      else if (event.code === "KeyE") tuneRef.current(1);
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
        setMoved(true);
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
      aria-label="Drive around New York. W A S D or arrow keys to drive, Q and E to change the song, Escape to go home."
      tabIndex={-1}
      onKeyDown={(event) => {
        if (event.key === "Escape") onExit();
      }}
    >
      <canvas ref={canvasRef} aria-hidden="true" />
      <button type="button" className="pixelButton nycExit" onClick={onExit}>
        Drive home
      </button>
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
      <p className="nycSpot" role="status" data-open={spot !== null}>
        {spot && (
          <>
            {spot} <small>{`${found}/${total}`}</small>
          </>
        )}
      </p>
      {!moved && <p className="nycHint">WASD or arrow keys to drive</p>}
      <div className="nycRadio" role="group" aria-label="Car radio">
        <button type="button" className="pixelButton" aria-label="Previous song" onClick={() => tune(-1)}>
          {"<"}
        </button>
        <div>
          <span role="status">{radioOn ? `♪ ${song.title} - ${song.artist}` : "Radio off"}</span>
          {radioOn && (
            <a href={spotifyUrl(song)} target="_blank" rel="noreferrer">
              Spotify
            </a>
          )}
        </div>
        <button type="button" className="pixelButton" aria-label="Next song" onClick={() => tune(1)}>
          {">"}
        </button>
        <button type="button" className="pixelButton" aria-pressed={radioOn} onClick={() => setRadioOn((on) => !on)}>
          {radioOn ? "Off" : "On"}
        </button>
      </div>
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
