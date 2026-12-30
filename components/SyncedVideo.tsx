"use client";

import { useEffect, useRef } from "react";

// Spielt ein Video (Datei oder YouTube) und meldet laufend die aktuelle Zeit in Sekunden.

type YTPlayer = { getCurrentTime: () => number; destroy: () => void };
type YTNamespace = { Player: new (el: HTMLElement, opts: object) => YTPlayer };
declare global {
  interface Window {
    YT?: YTNamespace;
    onYouTubeIframeAPIReady?: () => void;
  }
}

let ytReady: Promise<YTNamespace> | null = null;
function loadYouTubeApi(): Promise<YTNamespace> {
  if (window.YT?.Player) return Promise.resolve(window.YT);
  if (!ytReady) {
    ytReady = new Promise((resolve) => {
      const prev = window.onYouTubeIframeAPIReady;
      window.onYouTubeIframeAPIReady = () => {
        prev?.();
        resolve(window.YT!);
      };
      const s = document.createElement("script");
      s.src = "https://www.youtube.com/iframe_api";
      s.async = true;
      document.head.appendChild(s);
    });
  }
  return ytReady;
}

export function youtubeId(url: string) {
  return url.match(/(?:youtu\.be\/|v=|shorts\/|embed\/)([A-Za-z0-9_-]{11})/)?.[1] ?? null;
}

export function SyncedVideo({ file, youtube, title, onTime }: { file?: string | null; youtube?: string | null; title: string; onTime: (t: number) => void }) {
  const cb = useRef(onTime);
  cb.current = onTime;
  const videoRef = useRef<HTMLVideoElement>(null);
  const ytBox = useRef<HTMLDivElement>(null);
  const vid = !file && youtube ? youtubeId(youtube) : null;

  // Video-Datei: während des Abspielens flüssig mitzählen
  useEffect(() => {
    const v = videoRef.current;
    if (!v) return;
    let raf = 0;
    const tick = () => {
      cb.current(v.currentTime);
      if (!v.paused && !v.ended) raf = requestAnimationFrame(tick);
    };
    const start = () => {
      cancelAnimationFrame(raf);
      tick();
    };
    v.addEventListener("play", start);
    v.addEventListener("seeked", start);
    v.addEventListener("timeupdate", start);
    return () => {
      cancelAnimationFrame(raf);
      v.removeEventListener("play", start);
      v.removeEventListener("seeked", start);
      v.removeEventListener("timeupdate", start);
    };
  }, [file]);

  // YouTube: über die offizielle Player-Schnittstelle die Zeit abfragen
  useEffect(() => {
    if (!vid || !ytBox.current) return;
    let player: YTPlayer | null = null;
    let timer: ReturnType<typeof setInterval> | undefined;
    let cancelled = false;
    const mount = document.createElement("div");
    ytBox.current.appendChild(mount);
    loadYouTubeApi().then((YT) => {
      if (cancelled) return;
      player = new YT.Player(mount, {
        host: "https://www.youtube-nocookie.com",
        videoId: vid,
        width: "100%",
        height: "100%",
        playerVars: { rel: 0, playsinline: 1, modestbranding: 1 },
      });
      timer = setInterval(() => {
        try {
          const t = player?.getCurrentTime?.();
          if (typeof t === "number") cb.current(t);
        } catch {}
      }, 200);
    });
    return () => {
      cancelled = true;
      clearInterval(timer);
      try {
        player?.destroy();
      } catch {}
      mount.remove();
    };
  }, [vid]);

  if (file) return <video ref={videoRef} className="video-frame" src={file} controls preload="metadata" playsInline title={title} />;
  if (vid) return <div ref={ytBox} className="video-frame yt-box" title={title} />;
  return null;
}
