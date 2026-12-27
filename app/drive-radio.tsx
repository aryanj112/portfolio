"use client";

import { useEffect, useRef, useState } from "react";
import { adeleSongs, bieberSongs } from "./artist-songs";
import { indianSongs } from "./indian-songs";
import type { MusicAudio } from "./music-audio";
import { radioSongs, sfRadioSongs, type Song, spotifyUrl } from "./music-songs";

export type StationId = "ny" | "sf" | "india" | "bieber" | "adele";
const STATIONS: Record<StationId, { name: string; list: string; songs: Song[] }> = {
  ny: { name: "NY Radio", list: "New York", songs: radioSongs },
  sf: { name: "SF Radio", list: "San Francisco", songs: sfRadioSongs },
  india: { name: "Indian Radio", list: "Indian", songs: indianSongs },
  bieber: { name: "Bieber Radio", list: "Justin Bieber", songs: bieberSongs },
  adele: { name: "Adele Radio", list: "Adele", songs: adeleSongs },
};
/** Every station starts somewhere different each drive. */
const anySong = (id: StationId) => Math.floor(Math.random() * STATIONS[id].songs.length);
const DIAL: StationId[] = ["ny", "india", "bieber", "adele", "sf"];

/** What might be on when he gets in. San Francisco is out of range until he drives there. */
const STARTERS = DIAL.filter((id) => id !== "sf");

/** Who plays on the Golden Gate Bridge, every time. */
const onGate = (index: number) => STATIONS.sf.songs[index].artist.startsWith("Malcolm Todd");
const GATE_SPOTS = STATIONS.sf.songs.map((_, index) => index).filter(onGate);

const BACK = "M4 0h1v7H4V6H3V5H2V4H1V3h1V2h1V1h1z";
const NEXT = "M2 0h1v1h1v1h1v1h1v1H5v1H4v1H3v1H2z";
const POWER =
  "M4 0h1v5H4zM2 1h1v1H2zM6 1h1v1H6zM1 2h1v1H1zM7 2h1v1H7zM0 3h1v3H0zM8 3h1v3H8zM1 6h1v1H1zM7 6h1v1H7zM2 7h5v1H2z";

/** Car radio. Each city's station is only clear in its own city; the others come in everywhere. */
export function DriveRadio({
  audio,
  place,
  ipod,
  paused,
  crackle,
  gate,
  gone,
  onSong,
}: {
  audio: MusicAudio;
  place: "ny" | "road" | "sf";
  /** Out of the car it is an iPod: the stations are playlists, and there is no signal to lose. */
  ipod: boolean;
  /** Something else is playing, so keep quiet for now. */
  paused: boolean;
  /** Between two cities, with a bad signal. */
  crackle: boolean;
  /** On the Golden Gate Bridge, where only Malcolm Todd plays. */
  gate: boolean;
  /** At Alcatraz there is no signal, no iPod, nothing. */
  gone: boolean;
  /** What is on, and which station it is from. */
  onSong: (song: Song | null, station: StationId) => void;
}) {
  const [power, setOn] = useState(true);
  const on = power && !paused && !gone;
  const [spots, setSpots] = useState(() => ({ ny: anySong("ny"), sf: anySong("sf"), india: anySong("india"), bieber: anySong("bieber"), adele: anySong("adele") }));
  /** Songs in a row that never got going. */
  const failures = useRef(0);
  const local = place === "sf" ? "sf" : "ny";
  const [station, setStation] = useState<StationId>(() => STARTERS[Math.floor(Math.random() * STARTERS.length)]);
  // San Francisco always greets you with its own station. New York only takes over from San Francisco's.
  const [lastLocal, setLastLocal] = useState(local);
  if (local !== lastLocal) {
    setLastLocal(local);
    if (local === "sf" || station === "sf") setStation(local);
  }
  const [lastGate, setLastGate] = useState(false);
  if (gate !== lastGate) {
    setLastGate(gate);
    if (gate) {
      setStation("sf");
      if (!onGate(spots.sf)) setSpots({ ...spots, sf: GATE_SPOTS[Math.floor(Math.random() * GATE_SPOTS.length)] });
    }
  }
  /** San Francisco's station is mostly hiss from New York, and gets better the closer the car is. */
  const away = station === "sf" && place !== "sf" ? (place === "ny" ? 1 : crackle ? 0.3 : 0.55) : station === "ny" && local !== "ny" ? 1 : crackle ? 0.3 : 0;
  const fuzz = ipod ? 0 : away;
  const fuzzy = fuzz > 0;
  const { name, songs } = STATIONS[station];
  const song = songs[spots[station]];

  const skip = (step: number) =>
    setSpots((now) => {
      let next = now[station];
      do next = (next + step + songs.length) % songs.length;
      while (gate && station === "sf" && !onGate(next));
      return { ...now, [station]: next };
    });
  const tune = (step: number) => {
    failures.current = 0;
    setOn(true);
    skip(step);
  };
  const pick = (id: StationId) => {
    // No switching until the city.
    if (gate) return;
    failures.current = 0;
    setOn(true);
    setStation(id);
  };
  const switchStation = () => pick(DIAL[(DIAL.indexOf(station) + 1) % DIAL.length]);
  const toggle = () => {
    failures.current = 0;
    setOn((now) => !now);
  };

  const latest = useRef({ skip, tune, toggle, switchStation, onSong, gone });
  useEffect(() => {
    latest.current = { skip, tune, toggle, switchStation, onSong, gone };
  });

  useEffect(() => {
    latest.current.onSong(on ? song : null, station);
    if (!on) return;
    const started = performance.now();
    let ended = false;
    audio.unlock(song);
    audio.play(song, () => {
      // A broken clip can report back twice.
      if (ended) return;
      ended = true;
      failures.current = performance.now() - started > 3000 ? 0 : failures.current + 1;
      if (failures.current < 3) latest.current.skip(1);
      else setOn(false);
    });
    return () => audio.stop();
  }, [audio, on, song, station]);

  useEffect(() => {
    audio.setStatic(on ? fuzz : 0);
  }, [audio, on, fuzz]);
  useEffect(() => () => audio.setStatic(0), [audio]);

  useEffect(() => {
    const press = (event: KeyboardEvent) => {
      if (latest.current.gone || event.repeat || event.metaKey || event.ctrlKey || event.altKey) return;
      if (event.code === "KeyR") latest.current.toggle();
      else if (event.code === "KeyE") latest.current.switchStation();
      else if (event.code === "KeyF") latest.current.tune(1);
      else if (event.code === "KeyG") latest.current.tune(-1);
    };
    window.addEventListener("keydown", press);
    return () => window.removeEventListener("keydown", press);
  }, []);

  if (gone) return null;
  const link = (
    <a href={spotifyUrl(song)} target="_blank" rel="noreferrer" title={song.title} aria-label={`${song.title} by ${song.artist}, opens on Spotify`}>
      {song.title}
    </a>
  );
  if (ipod) {
    return (
      <div className="nycPod" role="group" aria-label="iPod">
        <div className="nycPodScreen">
          <p className="nycPodBar">Playlists</p>
          <ul>
            {DIAL.map((id) => (
              <li key={id}>
                <button type="button" aria-pressed={id === station} disabled={gate} onPointerDown={(event) => event.preventDefault()} onClick={() => pick(id)}>
                  {STATIONS[id].list}
                </button>
              </li>
            ))}
          </ul>
          <p className="nycPodSong" role="status">
            {on ? link : "Paused"}
            <span>{on ? song.artist : "\u00a0"}</span>
          </p>
        </div>
        <div className="nycPodWheel">
          <button type="button" aria-label="Next playlist" title="Next playlist (E)" disabled={gate} onClick={switchStation}>
            MENU
          </button>
          <button type="button" aria-label="Previous song" title="Previous (G)" onClick={() => tune(-1)}>
            <svg viewBox="0 0 7 7" shapeRendering="crispEdges" aria-hidden="true">
              <path d={BACK} />
            </svg>
          </button>
          <span aria-hidden="true" />
          <button type="button" aria-label="Next song" title="Next (F)" onClick={() => tune(1)}>
            <svg viewBox="0 0 7 7" shapeRendering="crispEdges" aria-hidden="true">
              <path d={NEXT} />
            </svg>
          </button>
          <button type="button" aria-label={power ? "Pause" : "Play"} title="Play or pause (R)" onClick={toggle}>
            <svg viewBox="0 0 9 7" shapeRendering="crispEdges" aria-hidden="true">
              <path d="M0 0h1v1h1v1h1v1h1v1H3v1H2v1H1v1H0zM5 0h1v7H5zM7 0h1v7H7z" />
            </svg>
          </button>
        </div>
      </div>
    );
  }
  return (
    <div className="nycRadio" data-static={on && fuzzy} role="group" aria-label="Car radio">
      <button type="button" className="nycStation" aria-label={`${name}, switch station`} title="Switch station (E)" disabled={gate} onClick={switchStation}>
        {name}
      </button>
      <p className="nycRadioTitle" role="status">
        {on ? (
          link
        ) : (
          paused && power ? "Radio paused" : "Radio off"
        )}
      </p>
      <p className="nycRadioInfo">
        {on && <span title={song.artist}>{fuzzy && !gate ? "*static*" : song.artist}</span>}
      </p>
      <div>
        <button type="button" className="pixelButton" aria-label="Previous song" title="Previous (G)" onClick={() => tune(-1)}>
          <svg viewBox="0 0 7 7" shapeRendering="crispEdges" aria-hidden="true">
            <path d={BACK} />
          </svg>
        </button>
        <button
          type="button"
          className="pixelButton nycRadioPower"
          aria-label="Radio power"
          aria-pressed={power}
          title="Power (R)"
          onClick={toggle}
        >
          <svg viewBox="0 0 9 8" shapeRendering="crispEdges" aria-hidden="true">
            <path d={POWER} />
          </svg>
        </button>
        <button type="button" className="pixelButton" aria-label="Next song" title="Next (F)" onClick={() => tune(1)}>
          <svg viewBox="0 0 7 7" shapeRendering="crispEdges" aria-hidden="true">
            <path d={NEXT} />
          </svg>
        </button>
      </div>
    </div>
  );
}
