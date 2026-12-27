"use client";

import { useEffect, useRef, useState } from "react";
import { mayorPortrait } from "./knicks";

const embed = (id: string, more = "") => `https://www.youtube-nocookie.com/embed/${id}?autoplay=1&playsinline=1&rel=0${more}`;
const KNICKS_VIDEO = "hmSgA093-K0";
/** He is free to talk two minutes in at the latest, or as soon as the video ends. */
const VISIT_MS = 120_000;

/** The Knicks edit, up in the corner. Once it ends the mayor is free to talk. */
export function ParkVideo({ onDone }: { onDone: () => void }) {
  const frame = useRef<HTMLIFrameElement>(null);
  const done = useRef(onDone);
  useEffect(() => {
    done.current = onDone;
  });
  useEffect(() => {
    const timer = window.setTimeout(() => done.current(), VISIT_MS);
    const listen = (event: MessageEvent) => {
      if (event.source !== frame.current?.contentWindow || typeof event.data !== "string") return;
      let state: unknown;
      try {
        const message = JSON.parse(event.data);
        state = message.event === "onStateChange" ? message.info : message.info?.playerState;
      } catch {
        return;
      }
      if (state === 0) done.current();
    };
    window.addEventListener("message", listen);
    return () => {
      window.removeEventListener("message", listen);
      window.clearTimeout(timer);
    };
  }, []);
  return (
    <div className="nycVideo">
      <iframe
        ref={frame}
        src={embed(KNICKS_VIDEO, "&enablejsapi=1")}
        title="Mamdani Knicks speech edit, by Jet on YouTube"
        allow="autoplay; encrypted-media; picture-in-picture"
        referrerPolicy="strict-origin-when-cross-origin"
        onLoad={() => frame.current?.contentWindow?.postMessage(JSON.stringify({ event: "listening", id: 1, channel: "widget" }), "*")}
      />
      <button type="button" className="pixelButton" onClick={onDone}>
        Skip video
      </button>
    </div>
  );
}

type Topic = { ask: string; video: string; from: string; facts: string; source: { label: string; url: string } };
const YEAR_ONE = {
  label: "Mayor's Office, Dec 2026",
  url: "https://www.nyc.gov/mayors-office/news/2026/12/promises-made--promises-kept--mayor-mamdani-delivers-free-2-k--f",
};
/** Every answer is one of his own videos, with where things stand from a public source. */
const TOPICS: Topic[] = [
  {
    ask: "What about the rent?",
    video: "lr2r2HZPQdY",
    from: "NYC Mayor's Office, June 2026",
    facts: "He ran on freezing the rent. In June 2026 the Rent Guidelines Board voted 7-1 for a 0% increase on one and two year leases in about 1 million rent-stabilized apartments. Landlord groups opposed it.",
    source: { label: "amNY, June 2026", url: "https://www.amny.com/housing/rent-guidelines-board-approves-rent-freeze/" },
  },
  {
    ask: "Will buses be free?",
    video: "RScORcC0ssQ",
    from: "Zohran Mamdani for NYC, June 2025",
    facts: "Fast and free buses were a campaign promise. The city's work so far is on speed, with projects covering 93 routes. Fares have not been dropped.",
    source: YEAR_ONE,
  },
  {
    ask: "How will child care work?",
    video: "ayG-4CPpI0w",
    from: "Zohran Mamdani for NYC, December 2025",
    facts: "The goal is free care for every child from six weeks to five years. The first free 2-K classes opened in five school districts in September 2026, with the Bronx and Staten Island planned for fall 2027.",
    source: YEAR_ONE,
  },
  {
    ask: "City grocery stores?",
    video: "sLnRwHaLCk8",
    from: "NYC Mayor's Office, May 2026",
    facts: "The plan is five city-owned stores, one in each borough, with 30% off a core basket of food. None is open yet. The first is due in the Bronx by the end of 2027.",
    source: YEAR_ONE,
  },
  {
    ask: "How do we get more homes?",
    video: "net2D0G7M1Q",
    from: "Zohran Mamdani for NYC, February 2025",
    facts: "The city's goal is 200,000 new affordable homes and another 200,000 preserved over ten years, with $22 billion over five years in the first budget.",
    source: YEAR_ONE,
  },
  {
    ask: "What is halalflation?",
    video: "QyL4PsmA3u8",
    from: "Zohran Mamdani for NYC, January 2025",
    facts: "His campaign video on why a plate of chicken over rice got so expensive, and how street vendor permits play into it.",
    source: { label: "Watch on YouTube", url: "https://www.youtube.com/watch?v=QyL4PsmA3u8" },
  },
];

export function MayorTalk({ onClose }: { onClose: () => void }) {
  const [topic, setTopic] = useState<Topic | null>(null);
  const [face] = useState(mayorPortrait);
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    box.current?.querySelector("button")?.focus();
  }, [topic]);
  return (
    <div
      ref={box}
      className="mayorTalk"
      role="dialog"
      aria-label="Talking to Mayor Mamdani"
      onKeyDown={(event) => {
        if (event.key !== "Escape") return;
        // Leaves the conversation, not the drive.
        event.stopPropagation();
        onClose();
      }}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={face} alt="" />
      <div>
        <h2>Mayor Mamdani</h2>
        {topic ? (
          <>
            <iframe
              key={topic.video}
              src={embed(topic.video)}
              title={`${topic.ask} His video, from ${topic.from}`}
              allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
              referrerPolicy="strict-origin-when-cross-origin"
            />
            <p>
              <small>In his own words: {topic.from}</small>
            </p>
            <p>
              <b>Where it stands:</b> {topic.facts}{" "}
              <a href={topic.source.url} target="_blank" rel="noreferrer">
                {topic.source.label}
              </a>
            </p>
          </>
        ) : (
          <p>He stops to say hi. What do you want to ask him?</p>
        )}
        <div className="mayorAsks">
          {topic ? (
            <button type="button" className="pixelButton" onClick={() => setTopic(null)}>
              Ask something else
            </button>
          ) : (
            TOPICS.map((entry) => (
              <button key={entry.video} type="button" className="pixelButton" onClick={() => setTopic(entry)}>
                {entry.ask}
              </button>
            ))
          )}
          <button type="button" className="pixelButton mayorBye" onClick={onClose}>
            Bye
          </button>
        </div>
      </div>
    </div>
  );
}
