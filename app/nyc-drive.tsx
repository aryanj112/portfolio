"use client";

import { type PointerEvent, useEffect, useRef, useState } from "react";
import { Alcatraz, Indoors, Talk, type WayOut } from "./alcatraz";
import { type Line, STRANGER } from "./alcatraz-people";
import { JailAudio } from "./alcatraz-audio";
import { CarSound } from "./car-sound";
import type { Star } from "./concert";
import { MayorTalk, ParkVideo } from "./mayor-talk";
import { FloorAudio } from "./wall-street-audio";
import { FERRY } from "./ferry-world";
import { IndoorScene } from "./indoor-scene";
import { WALL_STREET } from "./wall-street-world";
import { DriveMap, type MapBox } from "./drive-map";
import { DriveRadio } from "./drive-radio";
import type { PlaceId } from "./drive-world";
import type { CarId } from "./driveway";
import type { MusicAudio } from "./music-audio";
import { type Control, DriveScene, type Hop, type Trail } from "./nyc-scene";
import { type Song } from "./music-songs";
import { type SkyAct } from "./sky-show";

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
  ["X", "get out, get in, ride, talk"],
  ["Space", "jump, on foot"],
  ["2", "sport or calm, run or walk"],
  ["N", "big map"],
  ["M", "car sounds on/off"],
  ["Esc", "drive home"],
  ["H", "hide this"],
];
const CONTROLS_KEY = "drive-controls-hidden";
const LOUD_KEY = "drive-car-loud";

const HOPS: Record<Hop, string> = { out: "Get out", in: "Get in", talk: "Talk to Mayor Mamdani", swim: "Swim to Alcatraz", back: "Swim back", skip: "Skip", enter: "Go inside Alcatraz", ride: "Hop on the cable car", off: "Hop off", wall: "Go inside Wall Street", ferry: "Go inside the Ferry Building", stranger: "Talk to whoever is hiding there" };

const OUTSIDE: Record<WayOut, string> = {
  left: "Back outside. Nobody will believe this",
  ran: "You made it out! ...psst. Over here, by the trees",
  beam: "",
  caught: "They threw you out! ...psst. Over here, by the trees",
};

const DIAL_MAX = 220;
/** The dial sweeps from lower left, over the top, to lower right. */
const dialAngle = (mph: number) => -120 + (Math.min(mph, DIAL_MAX) / DIAL_MAX) * 240;

const CONCERT = "Pop-up concert at the Brooklyn Bridge!";
const WELCOME: Record<Exclude<PlaceId, "sf">, string> = {
  ny: "Back in New York",
  road: "Heading across the country",
};

type Show = "fight" | SkyAct;

/** Who turns up for a song. Shoot to Thrill is sometimes just Comet and his partner showing off. */
function showFor(song: Song | null): Show {
  if (song && /Santa|Christmas|Mistletoe|Jingle/i.test(song.title)) return "santa";
  if (song?.artist !== "AC/DC") return null;
  return song.title === "Shoot to Thrill" && Math.random() < 0.5 ? "duo" : "fight";
}

function putOn(scene: DriveScene, show: Show) {
  scene.heroes = show === "fight";
  scene.sky.act = show === "fight" ? null : show;
}

/** Mini New York, the highway and San Francisco, full screen, with the car radio on. */
export function NycDrive({ car, audio, muted, onExit }: { car: CarId; audio: MusicAudio; muted: boolean; onExit: () => void }) {
  const stageRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const sceneRef = useRef<DriveScene | null>(null);
  const speedRef = useRef<SVGTextElement>(null);
  const needleRef = useRef<SVGGElement>(null);
  const soundRef = useRef<CarSound | null>(null);
  /** Engine, tires and brakes stay off until he asks for them. The radio plays on. */
  const [quiet, setQuiet] = useState(() => localStorage.getItem(LOUD_KEY) === null);
  const mutedRef = useRef(muted || quiet);
  const mutedHouse = useRef(muted);
  const starRef = useRef<Star | null>(null);
  const showRef = useRef<{ song: string; show: Show }>({ song: "", show: null });
  const [place, setPlace] = useState<PlaceId>("ny");
  const [hop, setHop] = useState<Hop | null>(null);
  /** Easy driving and walking, instead of sport mode and running. */
  const [calm, setCalm] = useState(false);
  const [onFoot, setOnFoot] = useState(false);
  /** Inside the prison. Everything out here waits. */
  const [jail, setJail] = useState<JailAudio | null>(null);
  /** Inside Wall Street or the Ferry Building. */
  const [floor, setFloor] = useState<{ at: "wall" | "ferry"; audio: FloorAudio } | null>(null);
  const inside = jail !== null || floor !== null;
  /** Which bridge crossing the radio surprised him on. */
  const [malcolm, setMalcolm] = useState(false);
  const [street, setStreet] = useState("");
  /** The small map on screen, the big one, and whatever he is following. */
  const [mapBox, setMapBox] = useState<MapBox | null>(null);
  const [mapOpen, setMapOpen] = useState(false);
  const [trail, setTrail] = useState<Trail | null>(null);
  /** Talking to whoever is hiding outside, and what has been said. */
  const [stranger, setStranger] = useState<Line[] | null>(null);
  const gate = street === "Golden Gate Bridge";
  // Off the bridge, the next crossing is a surprise again.
  if (!gate && malcolm) setMalcolm(false);
  const eerieRef = useRef<JailAudio | null>(null);
  /** From the moment he dives in, it is just him and the island. */
  const haunted = street === "Alcatraz Island" || street === "San Francisco Bay";
  useEffect(() => {
    if (!haunted || jail) return;
    const eerie = new JailAudio(muted);
    eerie.startScore(() => 0, 0.55);
    eerieRef.current = eerie;
    return () => {
      eerieRef.current = null;
      eerie.close();
    };
  }, [haunted, jail, muted]);
  // Back from the prison: the keys belong to the street again.
  const wasInside = useRef(false);
  useEffect(() => {
    if (!inside && wasInside.current) stageRef.current?.focus();
    wasInside.current = inside;
  }, [inside]);
  const insideRef = useRef(false);
  const [swimming, setSwimming] = useState(false);
  const [videoOver, setVideoOver] = useState(false);
  const [talking, setTalking] = useState(false);
  const [crackle, setCrackle] = useState(false);
  const [curtain, setCurtain] = useState(false);
  const [meeting, setMeeting] = useState(false);
  const [spot, setSpot] = useState<string | null>(null);
  const [count, setCount] = useState([0, 0]);
  const [hint, setHint] = useState<string | null>("WASD or arrow keys to drive");

  const [showControls, setShowControls] = useState(() => localStorage.getItem(CONTROLS_KEY) === null);
  useEffect(() => {
    if (showControls) localStorage.removeItem(CONTROLS_KEY);
    else localStorage.setItem(CONTROLS_KEY, "1");
  }, [showControls]);

  const startDriving = () => setHint((now) => (now?.startsWith("WASD") ? (starRef.current ? CONCERT : null) : now));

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
    putOn(scene, showRef.current.show);
    scene.concert = starRef.current;
    scene.onLandmark = (name, found, total) => {
      setSpot(name);
      setCount([found, total]);
    };
    scene.onStreet = setStreet;
    scene.onMeet = (near) => {
      setMeeting(near);
      setVideoOver(near && scene.strolling);
    };
    setOnFoot(false);
    scene.onFoot = setOnFoot;
    scene.onTalk = () => setTalking(true);
    scene.onHop = setHop;
    setSwimming(false);
    scene.onSwim = setSwimming;
    scene.onNote = setHint;
    scene.onMapBox = setMapBox;
    scene.onTrail = setTrail;
    scene.onStranger = (on) => {
      setStranger(on ? [] : null);
      eerieRef.current?.whisper();
      if (!on) stage.focus();
    };
    scene.onEnter = (where) => {
      insideRef.current = true;
      if (where !== "jail") setFloor({ at: where, audio: new FloorAudio(mutedHouse.current) });
      else setJail(new JailAudio(mutedHouse.current));
    };
    const sound = new CarSound(car, mutedRef.current);
    soundRef.current = sound;
    scene.onCrackle = setCrackle;
    scene.onPlace = (next) => {
      setPlace(next);
      if (next === "sf") setCurtain(true);
      else setHint(WELCOME[next]);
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
    let heard = last;
    const loop = (now: number) => {
      let elapsed = Math.min(Math.max(0, now - last), 250);
      last = now;
      if (insideRef.current) {
        heard = now;
        frame = requestAnimationFrame(loop);
        return;
      }
      while (elapsed > 0) {
        scene.update(Math.min(elapsed, 25));
        elapsed -= 25;
      }
      sound.update(Math.max(0.001, (now - heard) / 1000), scene.ride);
      heard = now;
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
      sound.wake();
      const control = KEYS[event.code];
      if (control) {
        event.preventDefault();
        scene.keys.add(control);
        startDriving();
      } else if (event.code === "Space" && !scene.talking) {
        event.preventDefault();
        if (!event.repeat) scene.jump();
      } else if (event.code === "KeyX" && !event.repeat) scene.hopOut();
      else if (event.code === "Digit2" && !event.repeat) setCalm((now) => !now);
      else if (event.code === "KeyM" && !event.repeat) setQuiet((now) => !now);
      else if (event.code === "KeyN" && !event.repeat) setMapOpen((open) => !open);
      else if (event.code === "KeyH" && !event.repeat) setShowControls((shown) => !shown);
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
      sound.close();
      soundRef.current = null;
    };
  }, [car]);

  useEffect(() => {
    if (sceneRef.current) sceneRef.current.calm = calm;
  }, [calm, car]);

  useEffect(() => {
    mutedHouse.current = muted;
    mutedRef.current = muted || quiet;
    soundRef.current?.setMuted(muted || quiet);
    if (quiet) localStorage.removeItem(LOUD_KEY);
    else localStorage.setItem(LOUD_KEY, "1");
  }, [muted, quiet]);

  const hold = (control: Control) => {
    const release = () => sceneRef.current?.keys.delete(control);
    return {
      onPointerDown: (event: PointerEvent<HTMLButtonElement>) => {
        event.preventDefault();
        soundRef.current?.wake();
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
    <>
    <div
      ref={stageRef}
      className="nycDrive"
      inert={inside}
      data-film={swimming}
      role="application"
      aria-label="Drive around. W A S D or arrow keys to drive, R for the radio, F and G to change the song, E to switch stations, M to turn the car sounds on or off, X to get out of the car or back in anywhere, to ride a cable car, or to swim to Alcatraz from the shore, Space to jump on foot, H to hide the controls list, Escape to go home."
      tabIndex={-1}
      onKeyDown={(event) => {
        if (event.key === "Escape") onExit();
      }}
    >
      <canvas ref={canvasRef} aria-hidden="true" />
      <button type="button" className="pixelButton nycExit" onClick={onExit}>
        Drive home
      </button>
      {meeting && !videoOver && (
        <ParkVideo
          onDone={() => {
            setVideoOver(true);
            if (sceneRef.current) sceneRef.current.strolling = true;
          }}
        />
      )}
      {talking && (
        <MayorTalk
          onClose={() => {
            setTalking(false);
            if (sceneRef.current) sceneRef.current.talking = false;
            stageRef.current?.focus();
          }}
        />
      )}
      <div className="nycControls" hidden={(meeting && !videoOver) || talking}>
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
      <div hidden={onFoot}>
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
      </div>
      {!onFoot && (
        <button
          type="button"
          className="nycQuiet"
          aria-label={quiet ? "Turn car sounds on" : "Turn car sounds off"}
          title={`Car sounds ${quiet ? "off" : "on"} (M)`}
          onPointerDown={(event) => event.preventDefault()}
          onClick={() => setQuiet((now) => !now)}
        >
          <svg viewBox="0 0 11 9" aria-hidden="true">
            <path d="M0 3h2V2h1V1h1V0h1v9H4V8H3V7H2V6H0z" />
            {quiet ? <path fill="#c2333c" d="M6 2h1v1h1v1h1V3h1V2h1v1h-1v1H9v1h1v1h1v1h-1V6H9V5H8v1H7v1H6V6h1V5h1V4H7V3H6z" /> : <path d="M6 3h1v3H6zM8 2h1v5H8zM10 1h1v7h-1z" />}
          </svg>
        </button>
      )}
      <button type="button" className="nycMode" data-foot={onFoot} onPointerDown={(event) => event.preventDefault()} onClick={() => setCalm((now) => !now)}>
        {onFoot ? (calm ? "Walk" : "Run") : calm ? "Calm" : "Sport"}
      </button>
      {onFoot && (
        <button type="button" className="nycMode nycJump" onPointerDown={(event) => event.preventDefault()} onClick={() => sceneRef.current?.jump()}>
          Jump
        </button>
      )}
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
      {hop && !talking && (
        <button type="button" className="pixelButton nycHop" onPointerDown={(event) => event.preventDefault()} onClick={() => sceneRef.current?.hopOut()}>
          {HOPS[hop]} <kbd>X</kbd>
        </button>
      )}
      {curtain && (
        <p className="nycCurtain" role="status" onAnimationEnd={() => setCurtain(false)}>
          Welcome to the performance
        </p>
      )}
      {stranger && (
        <div
          onKeyDown={(event) => {
            if (event.key !== "Escape") return;
            event.stopPropagation();
            sceneRef.current?.strangerGone();
          }}
        >
          <Talk
            person={STRANGER}
            used={stranger}
            onSay={(line) => {
              eerieRef.current?.mumble(true);
              setStranger((lines) => lines && [...lines, line]);
            }}
            onBye={() => sceneRef.current?.strangerGone()}
          />
        </div>
      )}
      {!swimming && (
        <DriveMap
          scene={sceneRef}
          box={mapBox}
          open={mapOpen}
          trail={trail}
          onOpen={(open) => {
            sceneRef.current?.keys.clear();
            setMapOpen(open);
            if (!open) stageRef.current?.focus();
          }}
        />
      )}
      {malcolm && gate && !onFoot && <p className="nycBubble">huh the radio switched? malcolm todd???</p>}
      {hint && !stranger && <p className="nycHint">{hint}</p>}
      <DriveRadio
        audio={audio}
        place={place}
        ipod={onFoot}
        paused={(meeting && !videoOver) || talking || inside}
        crackle={crackle}
        gate={gate}
        gone={haunted || inside}
        onSong={(song, station) => {
          setMalcolm(song?.artist === "Malcolm Todd" && gate);
          const star = song && (station === "bieber" || station === "adele") ? station : null;
          const scene = sceneRef.current;
          if (scene && star && scene.concert !== star && place === "ny") setHint((now) => (now?.startsWith("WASD") ? now : CONCERT));
          starRef.current = star;
          if (scene) scene.concert = star;
          const name = song?.title ?? "";
          if (name !== showRef.current.song) showRef.current = { song: name, show: showFor(song) };
          if (sceneRef.current) putOn(sceneRef.current, showRef.current.show);
        }}
      />
      <div className="nycPedals" hidden={talking}>
        {PEDALS.map(({ control, label, path }) => (
          <button key={control} type="button" aria-label={label} data-control={control} {...hold(control)}>
            <svg viewBox="0 0 7 7" aria-hidden="true">
              <path d={path} />
            </svg>
          </button>
        ))}
      </div>
    </div>
      {floor && (
        <Indoors
          name={floor.at === "wall" ? "Wall Street" : "the Ferry Building"}
          opening={floor.at === "wall" ? "The trading floor! Talk to the trader with the gadget" : "The market hall. Walk up to a stall and say hi"}
          make={(still) => new IndoorScene(still, floor.audio, floor.at === "wall" ? WALL_STREET : FERRY)}
          onExit={(how) => {
            floor.audio.close();
            insideRef.current = false;
            setFloor(null);
            if (how === "beam") sceneRef.current?.teleport();
            else sceneRef.current?.stepOut();
          }}
        />
      )}
      {jail && (
        <Alcatraz
          audio={jail}
          onExit={(how) => {
            jail.close();
            insideRef.current = false;
            setJail(null);
            sceneRef.current?.comeOut(OUTSIDE[how], how !== "left");
          }}
        />
      )}
    </>
  );
}
