"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { CircuitBuilder } from "@/components/CircuitBuilder";
import { SimFrame } from "@/components/SimFrame";
import { SyncedVideo } from "@/components/SyncedVideo";
import { lastStepTime } from "@/lib/circuit";
import { Toggle } from "@/components/Toggle";
import { getApi, type PodcastEpisode } from "@/lib/data";
import { useI18n } from "@/lib/i18n";
import { useSettings } from "@/lib/settings";
import { SIM_INFO } from "@/lib/simulations";
import { useData, youtubeEmbed } from "@/lib/useData";

/** Name des Dienstes aus dem Link, z. B. "Spotify" */
function serviceName(url: string) {
  const host = url.replace(/^https:\/\//, "").split("/")[0].replace(/^www\./, "");
  if (host.includes("spotify")) return "Spotify";
  if (host.includes("youtu")) return "YouTube";
  if (host.includes("apple")) return "Apple Podcasts";
  return host;
}

export default function PodcastPage() {
  const { t } = useI18n();
  const { showVideos, kidsMode, setShowVideos, setKidsMode } = useSettings();
  const { data, loading, error } = useData(() => getApi().listPodcast());

  return (
    <>
      <h1>🎙️ {t("podTitle")}</h1>
      <p className="muted">{t("podIntro")}</p>

      <div className="card switch-card">
        <Toggle icon="🎥" label="setVideos" sub="setVideosSub" on={showVideos} onChange={setShowVideos} />
        <Toggle icon="🧒" label="setKids" sub="setKidsSub" on={kidsMode} onChange={setKidsMode} />
      </div>

      {loading && <p>{t("loading")}</p>}
      {error && <p className="err">{t("errorGeneric")}</p>}

      {data && data.length === 0 && (
        <div className="card" style={{ textAlign: "center", padding: "32px 18px" }}>
          <div style={{ fontSize: "4rem" }}>🎙️🎧</div>
          <h2>{t("podSoon")}</h2>
          <p className="muted" style={{ margin: 0 }}>{t("podSoonSub")}</p>
        </div>
      )}

      <div className="list">
        {data?.map((e) => (
          <Episode key={e.id} e={e} showVideos={showVideos} kidsMode={kidsMode} />
        ))}
      </div>
    </>
  );
}

function VideoPlayer({ file, youtube, title }: { file?: string | null; youtube?: string | null; title: string }) {
  const embed = youtube ? youtubeEmbed(youtube) : null;
  if (file) return <video className="video-frame" src={file} controls preload="metadata" playsInline />;
  if (embed) return <iframe className="video-frame" src={embed} title={title} allowFullScreen allow="encrypted-media; picture-in-picture" />;
  return null;
}

function Episode({ e, showVideos, kidsMode }: { e: PodcastEpisode; showVideos: boolean; kidsMode: boolean }) {
  const { t, pick, lang } = useI18n();
  const title = pick(e, "title");
  const hasVideo = !!(e.video_url || e.video_youtube);

  // Schalter 1: Video oder nur Ton
  let media: React.ReactNode = null;
  if (showVideos && hasVideo) media = <VideoPlayer file={e.video_url} youtube={e.video_youtube} title={title} />;
  else if (e.audio_url) media = <audio src={e.audio_url} controls preload="metadata" />;
  else if (e.video_url) media = <audio src={e.video_url} controls preload="metadata" />; // Video-Datei nur anhören
  else if (hasVideo) media = <p className="muted" style={{ margin: 0 }}>🙈 {t("podVideoOnly")}</p>;

  return (
    <article className="card episode">
      <div className="episode-cover" aria-hidden>
        {e.emoji || "🎙️"}
      </div>
      <div className="form" style={{ flex: 1, minWidth: 0, gap: 8 }}>
        <div>
          <div className="muted" style={{ fontSize: "0.9rem" }}>
            {e.episode ? `${t("podEpisode")} ${e.episode} · ` : ""}
            {new Date(e.created_at).toLocaleDateString(lang)}
          </div>
          <h2 style={{ margin: "2px 0 0" }}>{title}</h2>
        </div>
        {e.description && <p style={{ margin: 0, whiteSpace: "pre-wrap" }}>{e.description}</p>}
        {media}
        {e.external_url && (
          <div>
            <a className="btn small secondary" href={e.external_url} target="_blank" rel="noopener noreferrer">
              🎧 {t("podListenElsewhere").replace("…", serviceName(e.external_url))}
            </a>
          </div>
        )}

        {/* Schalter 2: Kinder-Version = nur Simulation; Normal = echtes Experiment mit Simulation als Bild im Bild */}
        <SimAndReal e={e} sim={e.simulation ?? null} showVideos={showVideos} kidsMode={kidsMode} title={title} />
      </div>
    </article>
  );
}

function SimAndReal({ e, sim, showVideos, kidsMode, title }: { e: PodcastEpisode; sim: string | null; showVideos: boolean; kidsMode: boolean; title: string }) {
  const { t } = useI18n();
  const [simBig, setSimBig] = useState(false);
  const [videoTime, setVideoTime] = useState(0);
  const info = sim ? SIM_INFO[sim] : null;
  const hasReal = !!(e.real_video_url || e.real_youtube);
  const showReal = !kidsMode && hasReal && showVideos;
  // Stromkreis mit aufgenommener Zeitleiste: baut sich synchron zum Video auf
  const circuit = sim === "stromkreis" && e.circuit?.steps?.length ? e.circuit : null;

  if (!info && !(hasReal && !kidsMode)) return null;

  const openLink = info && (
    <Link href={info.href} className="muted" style={{ fontSize: "0.85rem" }}>
      {info.icon} {t(info.label)} · {t("podSimTry")} →
    </Link>
  );

  const toggle = (
    <button type="button" className="sim-size-btn" onClick={() => setSimBig(!simBig)} aria-label={simBig ? t("podSimSmaller") : t("podSimBigger")}>
      {simBig ? `⤡ ${t("podSimSmaller")}` : `⤢ ${t("podSimBigger")}`}
    </button>
  );

  // Normal + Experiment-Video: EIN Bild – echtes Experiment groß, Simulation klein in der Ecke (ein Viertel)
  if (showReal) {
    let overlay: React.ReactNode = null;
    if (circuit) {
      overlay = simBig ? (
        <div className="circuit-full">
          <CircuitBuilder circuit={circuit} time={videoTime} />
          {toggle}
        </div>
      ) : (
        <div className="sim-pip circuit-pip">
          <CircuitBuilder circuit={circuit} time={videoTime} bare />
          {toggle}
        </div>
      );
    } else if (info) {
      overlay = simBig ? (
        <div style={{ position: "absolute", inset: 0, zIndex: 2 }}>
          <SimFrame sim={sim!} onToggle={() => setSimBig(false)} />
        </div>
      ) : (
        <SimFrame sim={sim!} mini onToggle={() => setSimBig(true)} />
      );
    }
    return (
      <div className="episode-extra">
        <strong>🔬 {t("realTitle")}{info ? ` + 🎮 ${t(info.label)}` : ""}</strong>
        <span className="muted" style={{ fontSize: "0.9rem" }}>⚠️ {t("realSafety")}</span>
        <div className="sim-stage">
          <SyncedVideo file={e.real_video_url} youtube={e.real_youtube} title={`${title} – ${t("realTitle")}`} onTime={setVideoTime} />
          {overlay}
        </div>
        {openLink}
      </div>
    );
  }

  // Kinder-Version (oder kein Experiment-Video sichtbar): nur die Simulation, groß
  return (
    <div className="episode-extra">
      {info && (
        <>
          <strong>🎮 {t("podSimTitle")}</strong>
          {circuit ? <CircuitPlayback circuit={circuit} /> : <SimFrame sim={sim!} />}
          {openLink}
        </>
      )}
      {!kidsMode && hasReal && !showVideos && <span>🙈 {t("realVideosOff")}</span>}
    </div>
  );
}

/** Ohne Video: fertige Schaltung zeigen, mit Knopf "Aufbau abspielen" (zeigt die Schritte nacheinander) */
function CircuitPlayback({ circuit }: { circuit: NonNullable<PodcastEpisode["circuit"]> }) {
  const { t } = useI18n();
  const end = lastStepTime(circuit);
  const [time, setTime] = useState<number | undefined>(undefined);
  const timer = useRef<ReturnType<typeof setInterval> | undefined>(undefined);
  useEffect(() => () => clearInterval(timer.current), []);

  const play = () => {
    clearInterval(timer.current);
    // Schritt für Schritt, etwa eine Sekunde pro Bauschritt
    const times = [...new Set(circuit.steps.map((s) => s.t))].sort((a, b) => a - b);
    let i = 0;
    setTime(-1);
    timer.current = setInterval(() => {
      if (i >= times.length) {
        clearInterval(timer.current);
        setTime(undefined);
        return;
      }
      setTime(times[i++]);
    }, 900);
  };

  return (
    <div className="form" style={{ gap: 8 }}>
      <CircuitBuilder circuit={circuit} time={time} />
      {end > 0 || circuit.steps.length > 1 ? (
        <div>
          <button className="btn small" onClick={play}>
            ▶️ {t("cbPlay")}
          </button>
        </div>
      ) : null}
    </div>
  );
}
