"use client";

import { Jersey_10 } from "next/font/google";
import Image from "next/image";
import { type PointerEvent, useEffect, useRef, useState } from "react";
import { Basement } from "./basement";
import { BasementAudio } from "./basement-audio";
import { COMPUTER_HIT } from "./bedroom";
import { TREE_HIT } from "./christmas-room";
import { DreamCloud } from "./dream-cloud";
import { type CarId, cars, FRONT_DOOR } from "./driveway";
import { libraryBooks } from "./library-books";
import { HATCH, hitRect, LibraryScene, type Room, ROOMS, type Spot } from "./library-scene";
import { MusicAudio, type PieceId } from "./music-audio";
import { musicCds, musicVinyls } from "./music-cds";
import { isElectric, isGuitar, type MusicItem, type MusicItemId, musicItems, type PortraitId } from "./music-room";
import { acousticSongs, electricSongs, nextSong, pianoSongs, radioSongs, singingSongs, type Song, spotifyUrl } from "./music-songs";
import { type Rect, SCENE_H, SCENE_W } from "./nook-pixels";
import { MyComputer } from "./my-computer";
import { NycDrive } from "./nyc-drive";
import { DROP_EVENT } from "./pixel-drop";
import { place } from "./place";
import { Wishlist } from "./wishlist";

const pixelFont = Jersey_10({ weight: "400", subsets: ["latin"], variable: "--font-pixel" });

const ROOM_NAMES: Record<Room, string> = {
  driveway: "driveway",
  christmas: "Christmas room",
  library: "library",
  music: "music room",
  bedroom: "bedroom",
};
/** Tallest slice of a room to show. Past this (phones), zoom in and let people look around. */
const MAX_VIEW_H = 240;
const MAP_ZOOM_MS = 700;

type Card = { kind: "book"; index: number } | { kind: "wishlist" } | { kind: "computer" };
type Banner = Pick<Song, "title" | "artist" | "spotify"> & { link?: string };
/** What is on: a song with its banner, or a dream with its cloud. */
type Playing = { id: MusicItemId; banner?: Banner; dream?: Rect };
type Hoverable = LibraryScene["hovered"];

const sideOf = ({ x, w }: Rect) => (x + w / 2 < SCENE_W / 2 ? "left" : "right");

export function LibraryNook() {
  const stageRef = useRef<HTMLElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const roomRefs = useRef<Partial<Record<Room, HTMLDivElement | null>>>({});
  const sceneRef = useRef<LibraryScene | null>(null);
  const audioRef = useRef<MusicAudio | null>(null);
  const basementRef = useRef<BasementAudio | null>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const scaleRef = useRef(1);
  const dragRef = useRef<{ mode: "guy" | "look"; x: number; y: number; moved: boolean } | null>(null);
  const swallowClickRef = useRef(false);
  const nextDiscRef = useRef({ cd: 0, vinyl: 0 });
  /** Where the camera is heading: 0 is inside a room, 1 is the whole house. */
  const mapTargetRef = useRef<0 | 1>(0);
  const [room, setRoom] = useState<Room>("driveway");
  const [card, setCard] = useState<Card | null>(null);
  const [showThoughts, setShowThoughts] = useState(false);
  const [playing, setPlaying] = useState<Playing | null>(null);
  const [muted, setMuted] = useState(false);
  const [mapOpen, setMapOpen] = useState(false);
  const [driving, setDriving] = useState<CarId | null>(null);
  const [basement, setBasement] = useState<BasementAudio | null>(null);
  /** The circle that closes on one place and opens on the next. */
  const [iris, setIris] = useState<"close" | "open" | null>(null);
  const [saying, setSaying] = useState(false);
  /** What the up or down key would use right now. */
  const [near, setNear] = useState<Spot | null>(null);
  const useSpotRef = useRef<(spot: Spot) => void>(() => {});
  const away = driving !== null || basement !== null;
  const bubbleRef = useRef<HTMLParagraphElement>(null);
  /** The house stops drawing while he is out in the car or down in the basement. */
  const awayRef = useRef(false);
  /** What to do once the circle has closed. */
  const irisRef = useRef<() => void>(() => {});

  useEffect(() => {
    const stage = stageRef.current;
    const canvas = canvasRef.current;
    const output = canvas?.getContext("2d");
    if (!stage || !canvas || !output) return;

    const buffer = document.createElement("canvas");
    const pixels = buffer.getContext("2d")!;
    const mapBuffer = document.createElement("canvas");
    const mapPixels = mapBuffer.getContext("2d")!;
    let zoom = 0;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const scene = new LibraryScene(libraryBooks, still);
    const audio = new MusicAudio();
    sceneRef.current = scene;
    audioRef.current = audio;
    scene.onLand = () => setSaying(true);
    const dropIn = () => scene.getOut(true);
    window.addEventListener(DROP_EVENT, dropIn);
    stage.dataset.house = "ready";
    scene.onRoom = (next) => {
      audio.stop();
      setPlaying(null);
      setRoom(next);
    };

    const fit = () => {
      const { clientWidth: width, clientHeight: height } = stage;
      if (!width || !height) return;
      const scale = Math.max(Math.min(width / SCENE_W, height / SCENE_H), height / MAX_VIEW_H);
      buffer.width = Math.ceil(width / scale);
      buffer.height = Math.ceil(height / scale);
      // Whole-number upscaling keeps every pixel the same size.
      const upscale = Math.min(6, Math.ceil(scale * window.devicePixelRatio));
      canvas.width = buffer.width * upscale;
      canvas.height = buffer.height * upscale;
      canvas.style.width = `${buffer.width * scale}px`;
      canvas.style.height = `${buffer.height * scale}px`;
      stage.style.setProperty("--u", `${scale}px`);
      scaleRef.current = scale;
      scene.resize(buffer.width, buffer.height);

      // Line the map's room buttons up with the rooms in the zoomed-out house.
      const house = scene.houseFrame();
      const mapScale = Math.min(width / house.width, height / house.height);
      mapBuffer.width = house.width;
      mapBuffer.height = house.height;
      stage.style.setProperty("--map-x", `${(width - house.width * mapScale) / 2 + house.roomsX * mapScale}px`);
      stage.style.setProperty("--map-y", `${(height - house.height * mapScale) / 2 + house.roomsY * mapScale}px`);
      stage.style.setProperty("--map-w", `${(house.roomsW / ROOMS.length) * mapScale}px`);
      stage.style.setProperty("--map-h", `${house.roomsH * mapScale}px`);
    };

    let last = performance.now();
    let hinted: Spot | null = null;
    const render = (now: number) => {
      if (awayRef.current) {
        last = now;
        frame = requestAnimationFrame(render);
        return;
      }
      const frameMs = Math.max(0, now - last);
      if (!still) {
        // Small steps keep him on pace when frames are slow; the cap stops
        // him from teleporting after the tab was in the background.
        let elapsed = Math.min(now - last, 1000);
        while (elapsed > 0) {
          scene.update(Math.min(elapsed, 50));
          elapsed -= 50;
        }
      } else scene.stroll(Math.min(frameMs, 50));
      last = now;
      if (scene.hint !== hinted) {
        hinted = scene.hint;
        setNear(hinted);
      }
      const toward = mapTargetRef.current - zoom;
      zoom = still ? mapTargetRef.current : zoom + Math.sign(toward) * Math.min(Math.abs(toward), frameMs / MAP_ZOOM_MS);
      if (zoom === 0) {
        scene.draw(pixels);
        output.imageSmoothingEnabled = false;
        output.drawImage(buffer, 0, 0, canvas.width, canvas.height);
      } else {
        // Glide between the current view and the whole house.
        scene.drawMap(mapPixels);
        const house = scene.houseFrame();
        const ease = zoom * zoom * (3 - 2 * zoom);
        const near = canvas.width / buffer.width;
        const far = Math.min(canvas.width / house.width, canvas.height / house.height);
        const size = near * (far / near) ** ease;
        // How far the glide has come, measured by how much is in view.
        const spread = (1 / size - 1 / near) / (1 / far - 1 / near);
        const mix = (from: number, to: number) => from + (to - from) * spread;
        const centerX = mix(house.roomsX + scene.viewX + buffer.width / 2, house.width / 2);
        const centerY = mix(house.roomsY + buffer.height / 2, house.height / 2);
        output.fillStyle = "#0e1a38";
        output.fillRect(0, 0, canvas.width, canvas.height);
        output.imageSmoothingEnabled = size < 2;
        output.drawImage(
          mapBuffer,
          canvas.width / 2 - centerX * size,
          canvas.height / 2 - centerY * size,
          house.width * size,
          house.height * size,
        );
      }
      for (const name of ROOMS) {
        const element = roomRefs.current[name];
        const { x, y } = scene.roomOffset(name);
        if (element) element.style.transform = `translate(${x * scaleRef.current}px, ${y * scaleRef.current}px)`;
      }
      const bubble = bubbleRef.current;
      if (bubble) {
        // Over his head, but never off the side of the screen.
        const { x, y } = scene.headPoint;
        const half = bubble.offsetWidth / 2 + 10;
        const headX = x * scaleRef.current;
        const left = Math.max(half, Math.min(stage.clientWidth - half, headX));
        bubble.style.transform = `translate(${left}px, ${(y - 9) * scaleRef.current}px) translate(-50%, -100%)`;
        bubble.style.setProperty("--tail", `${headX - left}px`);
      }
      frame = requestAnimationFrame(render);
    };

    fit();
    const observer = new ResizeObserver(fit);
    observer.observe(stage);
    let frame = requestAnimationFrame(render);

    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
      window.removeEventListener(DROP_EVENT, dropIn);
      audio.close();
      basementRef.current?.close();
      sceneRef.current = null;
      audioRef.current = null;
    };
  }, []);

  // WASD or arrow keys walk him around the house, and up or down uses what he is next to.
  useEffect(() => {
    if (away || mapOpen) return;
    const held = new Set<"left" | "right">();
    const move = () => {
      const direction = held.size === 1 ? (held.has("left") ? -1 : 1) : 0;
      if (sceneRef.current?.walk(direction) !== false) return;
      audioRef.current?.stop();
      setPlaying(null);
    };
    const sideFor = (code: string) =>
      code === "KeyA" || code === "ArrowLeft" ? "left" : code === "KeyD" || code === "ArrowRight" ? "right" : null;
    const press = (event: KeyboardEvent) => {
      if (event.metaKey || event.ctrlKey || event.altKey || dialogRef.current?.open) return;
      const side = sideFor(event.code);
      const up = event.code === "KeyW" || event.code === "ArrowUp";
      const down = event.code === "KeyS" || event.code === "ArrowDown";
      // Space still presses a button that has the focus.
      const hop = event.code === "Space" && !(event.target as Element).closest?.("button, a, input");
      const nearby = sceneRef.current?.nearby ?? null;
      if (down) {
        if (nearby === "hatch") {
          event.preventDefault();
          if (!event.repeat) useSpotRef.current(nearby);
        } else if (sceneRef.current?.stepDown()) event.preventDefault();
        return;
      }
      if (!side && !up && !hop) return;
      event.preventDefault();
      if (event.repeat) return;
      if (side) {
        held.add(side);
        move();
      } else if (up && nearby && nearby !== "hatch") {
        useSpotRef.current(nearby);
      } else if (sceneRef.current?.jump() === false) {
        audioRef.current?.stop();
        setPlaying(null);
      }
    };
    const release = (event: KeyboardEvent) => {
      const side = sideFor(event.code);
      if (side && held.delete(side)) move();
    };
    const letGo = () => {
      if (!held.size) return;
      held.clear();
      move();
    };
    window.addEventListener("keydown", press);
    window.addEventListener("keyup", release);
    window.addEventListener("blur", letGo);
    return () => {
      letGo();
      window.removeEventListener("keydown", press);
      window.removeEventListener("keyup", release);
      window.removeEventListener("blur", letGo);
    };
  }, [away, mapOpen]);

  const hover = (target: Hoverable) => ({
    onPointerEnter: () => setHovered(target),
    onPointerLeave: () => setHovered(null),
    onFocus: () => setHovered(target),
    onBlur: () => setHovered(null),
  });

  const setHovered = (target: Hoverable) => {
    if (sceneRef.current) sceneRef.current.hovered = target;
  };

  const stopMusic = () => {
    audioRef.current?.stop();
    setPlaying(null);
  };

  const openCard = (next: Card) => {
    setHovered(null);
    setShowThoughts(false);
    setCard(next);
    if (!dialogRef.current?.open) dialogRef.current?.showModal();
  };

  const fetchBook = (index: number) => {
    // Start loading the cover while he walks.
    new window.Image().src = libraryBooks[index].cover;
    sceneRef.current?.fetch(index, () => openCard({ kind: "book", index }));
  };

  const goTo = (next: Room) => {
    stopMusic();
    setHovered(null);
    setRoom(next);
    sceneRef.current?.goTo(next);
  };

  const getIn = (id: CarId) => {
    stopMusic();
    setHovered(null);
    // Browsers only let the radio start later if it is set up inside this click.
    audioRef.current?.unlock(radioSongs[0]);
    sceneRef.current?.getIn(id, () => {
      awayRef.current = true;
      setDriving(id);
    });
  };

  const arriveHome = () => {
    awayRef.current = false;
    setDriving(null);
    sceneRef.current?.getOut();
  };

  const driveHome = () => {
    closeOn(arriveHome);
  };

  /** Close the circle, change places in the dark, and open it again. */
  const closeOn = (action: () => void) => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      action();
      return;
    }
    if (iris) return;
    irisRef.current = action;
    setIris("close");
  };

  const goDown = () => {
    stopMusic();
    setHovered(null);
    // Browsers only allow its sounds if they are set up inside this click.
    const audio = new BasementAudio(muted);
    basementRef.current?.close();
    basementRef.current = audio;
    sceneRef.current?.openHatch(() =>
      closeOn(() => {
        awayRef.current = true;
        setBasement(audio);
      }),
    );
  };

  const openWishlist = () => sceneRef.current?.visitTree(() => openCard({ kind: "wishlist" }));

  const openComputer = () => sceneRef.current?.logOn(() => openCard({ kind: "computer" }));

  useEffect(() => {
    useSpotRef.current = (spot) => {
      if (iris) return;
      if (spot === "door") goTo("christmas");
      else if (spot === "tree") openWishlist();
      else if (spot === "hatch") goDown();
      else if (spot === "computer") openComputer();
      else getIn(spot);
    };
  });

  const comeUp = () =>
    closeOn(() => {
      basementRef.current?.close();
      basementRef.current = null;
      awayRef.current = false;
      setBasement(null);
      sceneRef.current?.climbOut();
    });

  useEffect(() => {
    if (!saying) return;
    const timer = window.setTimeout(() => setSaying(false), 5000);
    return () => window.clearTimeout(timer);
  }, [saying]);

  const showMap = (open: boolean) => {
    if (open && playing?.dream) wakeUp();
    mapTargetRef.current = open ? 1 : 0;
    setHovered(null);
    setMapOpen(open);
  };

  const pickRoom = (next: Room) => {
    if (next !== room) goTo(next);
    showMap(false);
  };

  const wakeUp = () => {
    stopMusic();
    sceneRef.current?.finish();
  };

  const playMusicItem = (picked: MusicItem) => {
    // The players themselves put on the next disc, or stop the one that is on.
    let item = picked;
    if (picked.id === "cd" || picked.id === "vinyl") {
      const discs = picked.id === "cd" ? musicCds : musicVinyls;
      const id = discs.find((disc) => disc.id === playing?.id)?.id ?? discs[nextDiscRef.current[picked.id] % discs.length].id;
      item = musicItems.find((entry) => entry.id === id)!;
    }
    const cd = musicCds.find(({ id }) => id === item.id);
    const vinyl = musicVinyls.find(({ id }) => id === item.id);
    if (cd) nextDiscRef.current.cd = musicCds.indexOf(cd) + 1;
    if (vinyl) nextDiscRef.current.vinyl = musicVinyls.indexOf(vinyl) + 1;
    const scene = sceneRef.current;
    const audio = audioRef.current;
    if (!scene || !audio) return;
    stopMusic();
    if (playing?.id === item.id) {
      scene.finish();
      return;
    }
    if (item.kind === "portrait") {
      scene.use(item, () => setPlaying({ id: item.id, dream: scene.dreamRect(item.standX) }));
      return;
    }

    const { source, banner } = songFor(item.id);
    audio.unlock(source);
    scene.use(item, () => startSong(item.id, source, banner));
  };

  const songFor = (id: MusicItemId): { source: Song | PieceId; banner?: Banner } => {
    const cd = musicCds.find((disc) => disc.id === id);
    const vinyl = musicVinyls.find((disc) => disc.id === id);
    let source: Song | PieceId = "blues";
    let banner: Banner | undefined;
    if (isGuitar(id)) source = nextSong(isElectric(id) ? electricSongs : acousticSongs);
    else if (id === "mic") source = nextSong(singingSongs);
    else if (id === "piano") source = nextSong(pianoSongs, true);
    else if (vinyl) source = { ...nextSong(vinyl.songs), spotify: vinyl.spotify };
    else if (cd?.song) source = { ...cd.song, artist: cd.artist, spotify: cd.spotify };
    else if (cd) banner = { title: cd.album, artist: cd.artist, spotify: cd.spotify };
    if (typeof source !== "string") banner = source;

    return { source, banner };
  };

  const startSong = (id: MusicItemId, source: Song | PieceId, banner?: Banner) => {
    const started = performance.now();
    setPlaying({ id, banner });
    audioRef.current?.play(source, () => {
      // Keep the music going, unless the song never loaded (no connection).
      if (performance.now() - started > 3000) playNext(id);
      else {
        setPlaying(null);
        sceneRef.current?.finish();
      }
    });
  };

  /** Another song on the same instrument or record, or the next CD on the wall. */
  const playNext = (id: MusicItemId) => {
    let next = id;
    const cd = musicCds.findIndex((disc) => disc.id === id);
    if (cd >= 0) {
      next = musicCds[(cd + 1) % musicCds.length].id;
      nextDiscRef.current.cd = cd + 2;
      sceneRef.current?.changeDisc(next);
    }
    const { source, banner } = songFor(next);
    audioRef.current?.unlock(source);
    startSong(next, source, banner);
  };

  const toggleMuted = () => {
    audioRef.current?.setMuted(!muted);
    setMuted(!muted);
  };

  /** Pointer position in scene pixels. */
  const pointAt = (event: PointerEvent<HTMLElement>) => {
    const box = canvasRef.current!.getBoundingClientRect();
    return { x: (event.clientX - box.left) / scaleRef.current, y: (event.clientY - box.top) / scaleRef.current };
  };

  const handlePointerDown = (event: PointerEvent<HTMLElement>) => {
    const scene = sceneRef.current;
    swallowClickRef.current = false;
    if (!scene || mapOpen || away || event.button !== 0 || !event.isPrimary) return;
    if ((event.target as Element).closest(".nookArrow, .nookSound, .nookMapButton, .nookNowPlaying, .nookDream, dialog")) return;
    const point = pointAt(event);
    const onGuy = scene.isOnGuy(point.x, point.y);
    dragRef.current = { mode: onGuy ? "guy" : "look", x: event.clientX, y: event.clientY, moved: onGuy };
    if (!onGuy) return;
    event.preventDefault();
    event.currentTarget.setPointerCapture(event.pointerId);
    event.currentTarget.dataset.grab = "holding";
    swallowClickRef.current = true;
    setHovered(null);
    if (!scene.grab()) stopMusic();
    scene.drag(point.x, point.y);
  };

  const handlePointerMove = (event: PointerEvent<HTMLElement>) => {
    const scene = sceneRef.current;
    const stage = event.currentTarget;
    if (!scene || mapOpen || away) return;
    const drag = dragRef.current;
    const point = pointAt(event);

    if (drag?.mode === "guy") {
      scene.drag(point.x, point.y);
      return;
    }
    if (drag) {
      const deltaX = event.clientX - drag.x;
      if (!drag.moved && Math.abs(deltaX) < 8) return;
      if (!scene.pan(deltaX / scaleRef.current)) return;
      if (!drag.moved) stage.setPointerCapture(event.pointerId);
      drag.moved = true;
      drag.x = event.clientX;
      swallowClickRef.current = true;
      return;
    }

    if (scene.isOnGuy(point.x, point.y)) stage.dataset.grab = "ready";
    else delete stage.dataset.grab;
    const box = stage.getBoundingClientRect();
    const across = (event.clientX - box.left) / box.width;
    const down = (event.clientY - box.top) / box.height;
    const middle = down > 0.25 && down < 0.75;
    if (middle && across < 0.12) stage.dataset.near = "left";
    else if (middle && across > 0.88) stage.dataset.near = "right";
    else delete stage.dataset.near;
  };

  const endDrag = (event: PointerEvent<HTMLElement>) => {
    if (dragRef.current?.mode === "guy") {
      sceneRef.current?.release();
      delete event.currentTarget.dataset.grab;
    }
    dragRef.current = null;
  };

  const roomIndex = ROOMS.indexOf(room);
  const neighbors = [
    { side: "left", target: ROOMS[roomIndex - 1] },
    { side: "right", target: ROOMS[roomIndex + 1] },
  ] as const;
  const banner = playing?.banner;
  const book = card?.kind === "book" ? libraryBooks[card.index] : null;
  const roomProps = (name: Room) => ({
    className: "nookRoom",
    inert: mapOpen || away || room !== name,
    ref: (element: HTMLDivElement | null) => {
      roomRefs.current[name] = element;
    },
  });

  return (
    <section
      ref={stageRef}
      className={`nook ${pixelFont.variable}`}
      aria-label="My house"
      data-map={mapOpen}
      onKeyDown={(event) => {
        if (event.key === "Escape" && mapOpen) showMap(false);
      }}
      onPointerDownCapture={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={endDrag}
      onPointerCancel={endDrag}
      onPointerLeave={(event) => {
        delete event.currentTarget.dataset.near;
      }}
      onClickCapture={(event) => {
        // Letting go of him, or of the background, is not a click on what is underneath.
        // (Keyboard presses have detail 0 and always count.)
        if (!swallowClickRef.current) return;
        swallowClickRef.current = false;
        if (event.detail === 0) return;
        event.preventDefault();
        event.stopPropagation();
      }}
    >
      <h1 className="nookTitle">More Me</h1>
      <canvas ref={canvasRef} aria-hidden="true" />

      <div {...roomProps("driveway")}>
        {cars.map(({ id, label, hit }) => (
          <button
            key={id}
            type="button"
            className="nookItem"
            data-side={sideOf(hit)}
            aria-label={`Drive the ${label} around New York`}
            style={place(hit)}
            onClick={() => getIn(id)}
            data-near={near === id || undefined}
            {...hover(id)}
          >
            <span aria-hidden="true">
              {near === id && <kbd>W</kbd>}
              {`Drive the ${label}`}
            </span>
          </button>
        ))}
        <button
          type="button"
          className="nookItem"
          data-side="right"
          aria-label="Go inside"
          style={place(FRONT_DOOR)}
          onClick={() => goTo("christmas")}
          data-near={near === "door" || undefined}
          {...hover("door")}
        >
          <span aria-hidden="true">
            {near === "door" && <kbd>W</kbd>}
            Go inside
          </span>
        </button>
      </div>

      <div {...roomProps("christmas")}>
        <button
          type="button"
          className="nookItem"
          data-side="left"
          aria-label="Open my Christmas 2026 wishlist"
          style={place(TREE_HIT)}
          onClick={openWishlist}
          data-near={near === "tree" || undefined}
          {...hover("tree")}
        >
          {near === "tree" && (
            <span aria-hidden="true">
              <kbd>W</kbd>Open my wishlist
            </span>
          )}
        </button>
      </div>

      <div {...roomProps("library")}>
        {libraryBooks.map((item, index) => {
          const hit = hitRect(index);
          return (
            <button
              key={item.slug}
              type="button"
              className="nookItem"
              data-side={sideOf(hit)}
              aria-label={`${item.title} by ${item.author}`}
              style={place(hit)}
              onClick={() => fetchBook(index)}
              {...hover(index)}
            >
              <span aria-hidden="true">{item.title}</span>
            </button>
          );
        })}
        <button type="button" className="nookItem" data-side={sideOf(HATCH)} aria-label="Go down to the basement" style={place(HATCH)} onClick={goDown} data-near={near === "hatch" || undefined} {...hover("hatch")}>
          <span aria-hidden="true">
            {near === "hatch" && <kbd>S</kbd>}
            Basement... go down?
          </span>
        </button>
      </div>

      <div {...roomProps("music")}>
        {musicItems.map((item) => (
          <button
            key={item.id}
            type="button"
            className="nookItem"
            data-side={sideOf(item.hit)}
            aria-label={playing?.id === item.id ? `Stop: ${item.label}` : item.action}
            style={place(item.hit)}
            onClick={() => playMusicItem(item)}
            {...hover(item.id)}
          >
            <span aria-hidden="true">{playing?.id === item.id ? `Stop ${item.label}` : (item.hint ?? item.label)}</span>
          </button>
        ))}
        {playing?.dream && <DreamCloud id={playing.id as PortraitId} rect={playing.dream} onEnd={wakeUp} />}
      </div>

      <div {...roomProps("bedroom")}>
        <button
          type="button"
          className="nookItem"
          data-side="right"
          aria-label="Go on my computer"
          style={place(COMPUTER_HIT)}
          onClick={openComputer}
          data-near={near === "computer" || undefined}
          {...hover("computer")}
        >
          <span aria-hidden="true">
            {near === "computer" && <kbd>W</kbd>}
            Go on my computer
          </span>
        </button>
      </div>

      {neighbors.map(
        ({ side, target }) =>
          target &&
          !mapOpen &&
          !away && (
            <button
              key={side}
              type="button"
              className="nookArrow"
              data-side={side}
              aria-label={`Go to the ${ROOM_NAMES[target]}`}
              onClick={() => goTo(target)}
            >
              <svg viewBox="0 0 7 7" aria-hidden="true">
                <path
                  d={side === "left" ? "M4 0h1v7H4V6H3V5H2V4H1V3h1V2h1V1h1z" : "M2 0h1v1h1v1h1v1h1v1H5v1H4v1H3v1H2z"}
                />
              </svg>
            </button>
          ),
      )}
      {room === "music" && !mapOpen && !away && !playing?.dream && (
        <button
          type="button"
          className="nookSound"
          aria-label={muted ? "Turn sound on" : "Turn sound off"}
          onClick={toggleMuted}
        >
          <svg viewBox="0 0 9 9" aria-hidden="true">
            <path d="M0 3h2V2h1V1h1v7H3V7H2V6H0z" />
            {muted ? <path d="M5 3h1v1h1V3h1v1H7v1h1v1H7V5H6v1H5V5h1V4H5z" /> : <path d="M5 3h1v3H5zM7 2h1v5H7z" />}
          </svg>
        </button>
      )}

      {banner && !mapOpen && (
        <div className="nookNowPlaying" role="status">
          <span>
            ♪ {banner.title} - {banner.artist}
          </span>
          <a href={spotifyUrl(banner)} target="_blank" rel="noreferrer">
            Spotify
          </a>
          {banner.link && (
            <a href={banner.link} target="_blank" rel="noreferrer">
              Apple Music
            </a>
          )}
          <button type="button" className="pixelButton" onClick={() => playing && playNext(playing.id)}>
            Skip
          </button>
        </div>
      )}
      {mapOpen && (
        <div className="nookMap">
          {ROOMS.map((name) => (
            <button
              key={name}
              type="button"
              aria-label={`Go to the ${ROOM_NAMES[name]}`}
              aria-current={name === room ? "location" : undefined}
              onClick={() => pickRoom(name)}
            >
              <span>{ROOM_NAMES[name]}</span>
            </button>
          ))}
        </div>
      )}
      {driving && audioRef.current && <NycDrive car={driving} audio={audioRef.current} muted={muted} onExit={driveHome} />}
      {basement && <Basement audio={basement} muted={muted} onExit={comeUp} />}
      {saying && !mapOpen && !away && (
        <p ref={bubbleRef} className="nookBubble" role="status">
          owwwww, anyways that was fun!!!
        </p>
      )}
      {iris && (
        <div
          key={iris}
          className="nookIris"
          data-phase={iris}
          aria-hidden="true"
          onAnimationEnd={() => {
            if (iris === "close") irisRef.current();
            setIris(iris === "close" ? "open" : null);
          }}
        />
      )}
      <button
        type="button"
        className="nookMapButton"
        hidden={away}
        aria-label={mapOpen ? "Close the house map" : "Show the house map"}
        aria-expanded={mapOpen}
        onClick={() => showMap(!mapOpen)}
      >
        <svg viewBox="0 0 9 9" aria-hidden="true">
          {mapOpen ? (
            <path d="M1 1h2v1h1v1h1V2h1V1h2v2H7v1H6v1h1v1h1v2H6V7H5V6H4v1H3v1H1V6h1V5h1V4H2V3H1z" />
          ) : (
            <path fillRule="evenodd" d="M4 0h1v1h1v1h1v1h1v1h1v1H8v4H1V5H0V4h1V3h1V2h1V1h1zM4 6v3h1V6z" />
          )}
        </svg>
      </button>

      <dialog
        ref={dialogRef}
        className="pixelCard"
        aria-labelledby="pixel-card-title"
        onClose={() => {
          if (card?.kind === "computer") {
            // Taking the page away also stops the video.
            setCard(null);
            sceneRef.current?.logOff();
          } else sceneRef.current?.putBack();
        }}
      >
        <button
          type="button"
          className="pixelButton pixelCardClose"
          aria-label="Close"
          onClick={() => dialogRef.current?.close()}
        >
          X
        </button>
        <div className="pixelCardBody">
          {book && (
            <div className="bookCard" data-expanded={showThoughts}>
              <div className="bookCardMain">
                <h2 id="pixel-card-title">{book.title}</h2>
                {(book.finished || book.rating) && (
                  <p className="bookCardMeta">{[book.finished, book.rating].filter(Boolean).join("  ·  ")}</p>
                )}
                <p className="bookCardAuthor">{book.author}</p>
                <Image
                  key={book.slug}
                  src={book.cover}
                  alt={`Cover of ${book.title}`}
                  width={book.coverSize[0]}
                  height={book.coverSize[1]}
                  unoptimized
                />
                <button
                  type="button"
                  className="pixelButton"
                  aria-expanded={showThoughts}
                  aria-controls="book-card-thoughts"
                  onClick={() => setShowThoughts((shown) => !shown)}
                >
                  What do I have to say?
                </button>
              </div>
              <div className="bookCardThoughts" id="book-card-thoughts" aria-hidden={!showThoughts}>
                <div>
                  <h3>What I have to say</h3>
                  <p>{book.thoughts}</p>
                </div>
              </div>
            </div>
          )}
          {card?.kind === "computer" && <MyComputer />}
          {card?.kind === "wishlist" && (
            <div className="wishlistCard">
              <h2 id="pixel-card-title">🎄 Christmas 2026 Wishlist</h2>
              <Wishlist />
            </div>
          )}
        </div>
      </dialog>
    </section>
  );
}
