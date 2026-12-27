"use client";

import { useEffect, useRef, useState } from "react";
import { indianSongs } from "./indian-songs";
import type { MusicAudio } from "./music-audio";
import { radioSongs, sfRadioSongs, type Song, spotifyUrl } from "./music-songs";

type StationId = "ny" | "sf" | "india";
const STATIONS: Record<StationId, { name: string; songs: Song[] }> = {
  ny: { name: "NY Radio", songs: radioSongs },
  sf: { name: "SF Radio", songs: sfRadioSongs },
  india: { name: "Indian Radio", songs: indianSongs },
};
const DIAL: StationId[] = ["ny", "india", "sf"];

const BACK = "M4 0h1v7H4V6H3V5H2V4H1V3h1V2h1V1h1z";
const NEXT = "M2 0h1v1h1v1h1v1h1v1H5v1H4v1H3v1H2z";
const POWER =
  "M4 0h1v5H4zM2 1h1v1H2zM6 1h1v1H6zM1 2h1v1H1zM7 2h1v1H7zM0 3h1v3H0zM8 3h1v3H8zM1 6h1v1H1zM7 6h1v1H7zM2 7h5v1H2z";

/** Car radio. Each city's station is only clear in its own city; the Indian one comes in everywhere. */
export function DriveRadio({
  audio,
  place,
  onSong,
}: {
  audio: MusicAudio;
  place: "ny" | "road" | "sf";
  onSong: (song: Song | null) => void;
}) {
  const [on, setOn] = useState(true);
  const [spots, setSpots] = useState({ ny: 0, sf: 0, india: 0 });
  /** Songs in a row that never got going. */
  const failures = useRef(0);
  const local = place === "sf" ? "sf" : "ny";
  const [station, setStation] = useState<StationId>(local);
  // Driving into a city picks up its station, unless the Indian one is on.
  const [lastLocal, setLastLocal] = useState(local);
  if (local !== lastLocal) {
    setLastLocal(local);
    if (station !== "india") setStation(local);
  }
  const fuzzy = station !== "india" && station !== local;
  const { name, songs } = STATIONS[station];
  const song = songs[spots[station]];

  const skip = (step: number) =>
    setSpots((now) => ({ ...now, [station]: (now[station] + step + songs.length) % songs.length }));
  const tune = (step: number) => {
    failures.current = 0;
    setOn(true);
    skip(step);
  };
  const switchStation = () => {
    failures.current = 0;
    setOn(true);
    setStation((now) => DIAL[(DIAL.indexOf(now) + 1) % DIAL.length]);
  };
  const toggle = () => {
    failures.current = 0;
    setOn((now) => !now);
  };

  const latest = useRef({ skip, tune, toggle, switchStation, onSong });
  useEffect(() => {
    latest.current = { skip, tune, toggle, switchStation, onSong };
  });

  useEffect(() => {
    latest.current.onSong(on ? song : null);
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
  }, [audio, on, song]);

  useEffect(() => {
    audio.setStatic(on && fuzzy);
    return () => audio.setStatic(false);
  }, [audio, on, fuzzy]);

  useEffect(() => {
    const press = (event: KeyboardEvent) => {
      if (event.repeat || event.metaKey || event.ctrlKey || event.altKey) return;
      if (event.code === "KeyR") latest.current.toggle();
      else if (event.code === "KeyE") latest.current.switchStation();
      else if (event.code === "KeyF") latest.current.tune(1);
      else if (event.code === "KeyG") latest.current.tune(-1);
    };
    window.addEventListener("keydown", press);
    return () => window.removeEventListener("keydown", press);
  }, []);

  return (
    <div className="nycRadio" data-static={on && fuzzy} role="group" aria-label="Car radio">
      <p className="nycRadioTitle" role="status">
        {on ? (
          <a
            href={spotifyUrl(song)}
            target="_blank"
            rel="noreferrer"
            title={song.title}
            aria-label={`${song.title} by ${song.artist}, opens on Spotify`}
          >
            {song.title}
          </a>
        ) : (
          "Radio off"
        )}
      </p>
      <p className="nycRadioInfo">
        {on && <span title={song.artist}>{fuzzy ? "*static*" : song.artist}</span>}
        <button type="button" aria-label={`${name}, switch station`} title="Switch station (E)" onClick={switchStation}>
          {name}
        </button>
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
          aria-pressed={on}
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
