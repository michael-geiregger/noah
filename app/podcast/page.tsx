"use client";

import Link from "next/link";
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
  const sim = e.simulation ? SIM_INFO[e.simulation] : null;
  const hasReal = !!(e.real_video_url || e.real_youtube);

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

        {/* Schalter 2: Simulation (immer) + echtes Experiment (nur Normal) */}
        {sim && (
          <div className="episode-extra">
            <strong>🎮 {t("podSimTitle")}</strong>
            <Link href={sim.href} className="btn small yellow" style={{ alignSelf: "flex-start" }}>
              {sim.icon} {t(sim.label)} · {t("podSimTry")} →
            </Link>
          </div>
        )}
        {!kidsMode && hasReal && (
          <div className="episode-extra">
            <strong>🔬 {t("realTitle")}</strong>
            <span className="muted" style={{ fontSize: "0.9rem" }}>⚠️ {t("realSafety")}</span>
            {showVideos ? (
              <VideoPlayer file={e.real_video_url} youtube={e.real_youtube} title={`${title} – ${t("realTitle")}`} />
            ) : (
              <span>🙈 {t("realVideosOff")}</span>
            )}
          </div>
        )}
      </div>
    </article>
  );
}
