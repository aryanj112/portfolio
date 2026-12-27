"use client";

import { type PointerEvent, useEffect, useRef, useState } from "react";
import type { JailAudio } from "./alcatraz-audio";
import type { Line, Person } from "./alcatraz-people";
import { AlcatrazScene } from "./alcatraz-scene";
import type { Deed, Move } from "./basement-scene";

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
  ["X", "talk, use doors"],
  ["Space", "jump"],
  ["1-4", "pick what to say"],
  ["Esc", "go back outside"],
  ["H", "hide this"],
];
const LEAVE_MS = 700;
export type WayOut = "left" | "ran" | "caught" | "beam";

/** Somewhere to walk around indoors and talk to people. */
export interface Room {
  readonly moves: Set<Move>;
  readonly busy: boolean;
  onSay: (text: string | null) => void;
  onDeed: (deed: Deed | null) => void;
  onTalk: (person: Person | null) => void;
  onAlarm: () => void;
  onOut: (how: WayOut) => void;
  look(dx: number, dy: number): void;
  jump(): void;
  act(): void;
  hear(line: Line): void;
  endTalk(): void;
  poke(x: number, only?: boolean): boolean;
  update(ms: number): void;
  draw(ctx: CanvasRenderingContext2D, w: number, h: number): void;
}

/** Whoever he is talking to, along the bottom. */
export function Talk({ person, used, onSay, onBye }: { person: Person; used: Line[]; onSay: (line: Line) => void; onBye: () => void }) {
  const fresh = (lines: Line[]) => lines.filter((line) => !used.includes(line));
  const [now, setNow] = useState<{ reply: string; more: Line[] }>({ reply: fresh(person.asks).length ? person.hello : "I already told you everything.", more: [] });
  // What that answer leads to first, then whatever is left.
  const asks = fresh(now.more).length ? fresh(now.more) : fresh(person.asks);
  const box = useRef<HTMLDivElement>(null);
  const latest = useRef<(index: number) => void>(() => {});
  const pick = (line: Line) => {
    onSay(line);
    setNow(({ more }) => ({ reply: line.reply, more: line.then ?? more }));
  };
  useEffect(() => {
    latest.current = (index) => {
      if (index === asks.length) onBye();
      else if (asks[index]) pick(asks[index]);
    };
  });
  useEffect(() => {
    const press = (event: KeyboardEvent) => {
      if (/^Digit[1-9]$/.test(event.code) && !event.repeat) {
        event.stopImmediatePropagation();
        latest.current(Number(event.code.slice(5)) - 1);
      }
    };
    window.addEventListener("keydown", press, true);
    return () => window.removeEventListener("keydown", press, true);
  }, []);
  // Nothing left to say: time to read the last answer, then it ends by itself.
  const over = asks.length === 0;
  const reading = 1800 + now.reply.length * 48;
  useEffect(() => {
    if (!over) return;
    const timer = window.setTimeout(() => latest.current(0), reading);
    return () => window.clearTimeout(timer);
  }, [over, reading]);
  // The line he picked is gone, so move on to the next one.
  useEffect(() => box.current?.querySelector("button")?.focus(), [asks.length]);
  return (
    <div ref={box} className="mayorTalk jailTalk" role="group" aria-label={`Talking to ${person.name}`}>
      <p role="status">
        <b>{person.name}:</b> {now.reply}
      </p>
      <div className="mayorAsks">
        {asks.map((line) => (
          <button key={line.ask} type="button" className="pixelButton" onClick={() => pick(line)}>
            {line.ask}
          </button>
        ))}
        <button type="button" className="pixelButton mayorBye" onClick={onBye}>
          Bye
        </button>
      </div>
    </div>
  );
}

/** Inside Alcatraz: abandoned, officially. */
export function Alcatraz({ audio, onExit }: { audio: JailAudio; onExit: (how: WayOut) => void }) {
  return <Indoors name="Alcatraz" opening="It's supposed to be empty in here. Look around" make={(still) => new AlcatrazScene(still, audio)} onExit={onExit} />;
}

/** Any place seen from the inside: walking, talking and the way out. */
export function Indoors({ name, opening, make, onExit }: { name: string; opening: string; make: (still: boolean) => Room; onExit: (how: WayOut) => void }) {
  const [build] = useState(() => make);
  const stageRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const sceneRef = useRef<Room | null>(null);
  const exitRef = useRef(onExit);
  const dragRef = useRef<{ x: number; y: number; moved: number } | null>(null);
  const [deed, setDeed] = useState<Deed | null>(null);
  const [saying, setSaying] = useState<string | null>(null);
  const [person, setPerson] = useState<Person | null>(null);
  const [used, setUsed] = useState<Line[]>([]);
  const [out, setOut] = useState<WayOut | null>(null);
  const [alarm, setAlarm] = useState(false);
  const [hint, setHint] = useState<string | null>(opening);
  const [showControls, setShowControls] = useState(true);

  useEffect(() => {
    exitRef.current = onExit;
  });

  useEffect(() => {
    if (!hint) return;
    const timer = window.setTimeout(() => setHint(null), 8000);
    return () => window.clearTimeout(timer);
  }, [hint]);

  useEffect(() => {
    if (!out) return;
    const timer = window.setTimeout(() => exitRef.current(out), LEAVE_MS);
    return () => window.clearTimeout(timer);
  }, [out]);

  useEffect(() => {
    const stage = stageRef.current;
    const canvas = canvasRef.current;
    const output = canvas?.getContext("2d");
    if (!stage || !canvas || !output) return;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const scene = build(still);
    sceneRef.current = scene;
    scene.onSay = setSaying;
    scene.onDeed = setDeed;
    scene.onOut = setOut;
    scene.onTalk = (next) => {
      setPerson(next);
      if (!next) stage.focus();
    };
    scene.onAlarm = () => {
      setAlarm(true);
      setHint("RUN! Follow the EXIT signs back to the front door");
    };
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
      scene.draw(pixels, buffer.width, buffer.height);
      output.imageSmoothingEnabled = false;
      output.drawImage(buffer, 0, 0, canvas.width, canvas.height);
      frame = requestAnimationFrame(loop);
    };
    let frame = requestAnimationFrame(loop);

    // Caught on the way down, so the car and its radio outside never hear these keys.
    const press = (event: KeyboardEvent) => {
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      event.stopPropagation();
      const move = KEYS[event.code];
      if (move) {
        event.preventDefault();
        if (!scene.busy) scene.moves.add(move);
      } else if (event.code === "Space" && !scene.busy) {
        event.preventDefault();
        if (!event.repeat) scene.jump();
      } else if (event.repeat) return;
      else if (event.code === "KeyX") scene.act();
      else if (event.code === "KeyH") setShowControls((shown) => !shown);
      else if (event.code === "Escape") {
        if (scene.busy) scene.endTalk();
        else setOut("left");
      }
    };
    const release = (event: KeyboardEvent) => {
      event.stopPropagation();
      scene.moves.delete(KEYS[event.code]);
    };
    const letGo = () => scene.moves.clear();
    window.addEventListener("keydown", press, true);
    window.addEventListener("keyup", release, true);
    window.addEventListener("blur", letGo);
    stage.focus();
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
      window.removeEventListener("keydown", press, true);
      window.removeEventListener("keyup", release, true);
      window.removeEventListener("blur", letGo);
      sceneRef.current = null;
    };
  }, [build]);

  const hold = (move: Move) => {
    const release = () => sceneRef.current?.moves.delete(move);
    return {
      onPointerDown: (event: PointerEvent<HTMLButtonElement>) => {
        event.preventDefault();
        event.currentTarget.setPointerCapture(event.pointerId);
        sceneRef.current?.moves.add(move);
      },
      onPointerUp: release,
      onPointerCancel: release,
      onLostPointerCapture: release,
      onContextMenu: (event: { preventDefault: () => void }) => event.preventDefault(),
    };
  };
  const across = (event: PointerEvent<HTMLCanvasElement>) => {
    const box = event.currentTarget.getBoundingClientRect();
    return (event.clientX - box.left) / box.width;
  };
  const drop = () => {
    dragRef.current = null;
  };

  return (
    <div
      ref={stageRef}
      className="nycDrive basement jail"
      role="application"
      aria-label={`Inside ${name}. W A S D or arrow keys to walk, Space to jump, X to talk to someone or use a door, number keys to pick what to say, H to hide the controls list, Escape to go back outside.`}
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
          const from = dragRef.current;
          if (!from) {
            if (event.pointerType === "mouse") event.currentTarget.style.cursor = sceneRef.current?.poke(across(event), true) ? "pointer" : "";
            return;
          }
          const turn = 2.2 / Math.max(500, event.currentTarget.clientWidth);
          sceneRef.current?.look((from.x - event.clientX) * turn, (from.y - event.clientY) * turn);
          dragRef.current = { x: event.clientX, y: event.clientY, moved: from.moved + Math.hypot(event.clientX - from.x, event.clientY - from.y) };
        }}
        onPointerUp={(event) => {
          if (dragRef.current && dragRef.current.moved < 8) sceneRef.current?.poke(across(event));
          drop();
        }}
        onPointerCancel={drop}
      />
      <button type="button" className="pixelButton nycExit" onClick={() => setOut("left")}>
        Back outside
      </button>
      <div className="nycControls" hidden={person !== null || alarm}>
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
      {person && <Talk key={person.id} person={person} used={used} onSay={(line) => {
        sceneRef.current?.hear(line);
        setUsed((lines) => [...lines, line]);
      }} onBye={() => sceneRef.current?.endTalk()} />}
      {deed && !person && (
        <button type="button" className="pixelButton nycHop" onPointerDown={(event) => event.preventDefault()} onClick={() => sceneRef.current?.act()}>
          {deed.label} <kbd>X</kbd>
        </button>
      )}
      {hint && !person && <p className="nycHint">{hint}</p>}
      {!person && (
        <button type="button" className="nycMode nycJump" onPointerDown={(event) => event.preventDefault()} onClick={() => sceneRef.current?.jump()}>
          Jump
        </button>
      )}
      <div className="nycPedals" hidden={person !== null}>
        {PADS.map(({ move, control, label, path }) => (
          <button key={move} type="button" aria-label={label} data-control={control} {...hold(move)}>
            <svg viewBox="0 0 7 7" aria-hidden="true">
              <path d={path} />
            </svg>
          </button>
        ))}
      </div>
      {out && <div className="jailFade" data-beam={out === "beam"} />}
    </div>
  );
}
