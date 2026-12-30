"use client";

import { getApi } from "@/lib/data";
import { useI18n } from "@/lib/i18n";
import { useData } from "@/lib/useData";

/** Name des Dienstes aus dem Link, z. B. "Spotify" */
function serviceName(url: string) {
  const host = url.replace(/^https:\/\//, "").split("/")[0].replace(/^www\./, "");
  if (host.includes("spotify")) return "Spotify";
  if (host.includes("youtu")) return "YouTube";
  if (host.includes("apple")) return "Apple Podcasts";
  return host;
}

export default function PodcastPage() {
  const { t, pick, lang } = useI18n();
  const { data, loading, error } = useData(() => getApi().listPodcast());

  return (
    <>
      <h1>🎙️ {t("podTitle")}</h1>
      <p className="muted">{t("podIntro")}</p>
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
          <article key={e.id} className="card episode">
            <div className="episode-cover" aria-hidden>
              {e.emoji || "🎙️"}
            </div>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div className="muted" style={{ fontSize: "0.9rem" }}>
                {e.episode ? `${t("podEpisode")} ${e.episode} · ` : ""}
                {new Date(e.created_at).toLocaleDateString(lang)}
              </div>
              <h2 style={{ margin: "2px 0 6px" }}>{pick(e, "title")}</h2>
              {e.description && <p style={{ margin: 0, whiteSpace: "pre-wrap" }}>{e.description}</p>}
              {e.audio_url && <audio src={e.audio_url} controls preload="metadata" />}
              {e.external_url && (
                <p style={{ margin: "8px 0 0" }}>
                  <a className="btn small secondary" href={e.external_url} target="_blank" rel="noopener noreferrer">
                    🎧 {t("podListenElsewhere").replace("…", serviceName(e.external_url))}
                  </a>
                </p>
              )}
            </div>
          </article>
        ))}
      </div>
    </>
  );
}
