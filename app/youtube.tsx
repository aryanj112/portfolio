"use client";

import { type Ref, useEffect, useRef } from "react";

/** A YouTube video that starts by itself and says when it is over, or can't be played. */
export function YouTube({ id, title, muted = false, onEnd, ref }: { id: string; title: string; muted?: boolean; onEnd?: (failed: boolean) => void; ref?: Ref<HTMLIFrameElement> }) {
  const own = useRef<HTMLIFrameElement | null>(null);
  const ended = useRef(onEnd);
  useEffect(() => {
    ended.current = onEnd;
  });
  useEffect(() => {
    const listen = (event: MessageEvent) => {
      if (event.source !== own.current?.contentWindow || typeof event.data !== "string") return;
      try {
        const message = JSON.parse(event.data);
        const state = message.event === "onStateChange" ? message.info : message.info?.playerState;
        if (message.event === "onError") ended.current?.(true);
        else if (state === 0) ended.current?.(false);
      } catch {
        // Not a message from the player.
      }
    };
    window.addEventListener("message", listen);
    return () => window.removeEventListener("message", listen);
  }, []);
  return (
    <iframe
      ref={(element) => {
        own.current = element;
        if (typeof ref === "function") ref(element);
        else if (ref) ref.current = element;
      }}
      src={`https://www.youtube-nocookie.com/embed/${id}?autoplay=1&playsinline=1&rel=0&enablejsapi=1${muted ? "&mute=1" : ""}`}
      title={title}
      allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
      referrerPolicy="strict-origin-when-cross-origin"
      onLoad={() => own.current?.contentWindow?.postMessage(JSON.stringify({ event: "listening", id: 1, channel: "widget" }), "*")}
    />
  );
}
