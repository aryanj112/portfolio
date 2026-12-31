"use client";

import Image from "next/image";
import { useState } from "react";
import { type MyVideo, myVideos } from "./my-videos";
import { YouTube } from "./youtube";

const PlayIcon = () => (
  <svg viewBox="0 0 16 12" aria-hidden="true">
    <path fill="#d0232f" d="M1 0h14v1h1v10h-1v1H1v-1H0V1h1z" />
    <path fill="#fff" d="M6 3h2v1h2v1h1v2h-1v1H8v1H6z" />
  </svg>
);

/** The bedroom computer: a desktop, then a page of favorite videos, then the one that is on. */
export function MyComputer() {
  const [page, setPage] = useState<"desktop" | "videos" | MyVideo>("desktop");
  const [failed, setFailed] = useState(false);
  const video = typeof page === "string" ? null : page;
  const watch = (next: MyVideo) => {
    setFailed(false);
    setPage(next);
  };

  return (
    <div className="myComputer">
      <h2 id="pixel-card-title">My computer</h2>
      {page === "desktop" ? (
        <div className="myDesktop">
          <button type="button" onClick={() => setPage("videos")}>
            <PlayIcon />
            YouTube
          </button>
        </div>
      ) : (
        <div className="myBrowser">
          <div className="myBrowserBar">
            <button type="button" className="pixelButton" onClick={() => setPage(video ? "videos" : "desktop")}>
              Back
            </button>
            <p>{video ? `youtube.com/watch?v=${video.id}` : "youtube.com/my-favorites"}</p>
          </div>
          {video ? (
            <div className="myVideo">
              {failed ? (
                <p className="myVideoFailed">This one won&apos;t play here. Try it on YouTube</p>
              ) : (
                <YouTube key={video.id} id={video.id} title={video.title} onEnd={setFailed} />
              )}
              <h3>{video.title}</h3>
              <p>
                {video.channel}
                <a href={`https://www.youtube.com/watch?v=${video.id}`} target="_blank" rel="noreferrer">
                  Watch on YouTube
                </a>
              </p>
            </div>
          ) : (
            <>
              <h3 className="myVideosTitle">
                <PlayIcon />
                My favorite videos
              </h3>
              <ul className="myVideos">
                {myVideos.map((item) => (
                  <li key={item.id}>
                    <button type="button" onClick={() => watch(item)}>
                      <Image src={`https://i.ytimg.com/vi/${item.id}/mqdefault.jpg`} alt="" width={320} height={180} unoptimized />
                      <strong>{item.title}</strong>
                      <span>{item.channel}</span>
                    </button>
                  </li>
                ))}
              </ul>
            </>
          )}
        </div>
      )}
    </div>
  );
}
