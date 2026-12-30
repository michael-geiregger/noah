"use client";

import { getApi } from "@/lib/data";
import { useI18n } from "@/lib/i18n";
import { useSettings, type SimulationKey } from "@/lib/settings";
import { useData, youtubeEmbed } from "@/lib/useData";

/** Unter jeder Simulation: Noahs Video vom echten Experiment (nur in der Normal-Version). */
export function RealExperiment({ sim }: { sim: SimulationKey }) {
  const { t, pick } = useI18n();
  const { kidsMode, showVideos } = useSettings();
  const { data } = useData(() => getApi().listVideos(), []);

  if (kidsMode) return null; // Kinder-Version: nur die Simulation

  const videos = (data ?? []).filter((v) => v.simulation === sim);

  return (
    <section className="card form real-experiment">
      <h2 style={{ margin: 0 }}>🔬 {t("realTitle")}</h2>
      <p className="muted" style={{ margin: 0 }}>⚠️ {t("realSafety")}</p>
      {!data ? null : videos.length === 0 ? (
        <p style={{ margin: 0 }}>{t("realNone")}</p>
      ) : !showVideos ? (
        <p style={{ margin: 0 }}>🙈 {t("realVideosOff")}</p>
      ) : (
        <>
          <p style={{ margin: 0 }}>{t("realIntro")}</p>
          {videos.map((v) => {
            const embed = v.youtube_url ? youtubeEmbed(v.youtube_url) : null;
            return (
              <div key={v.id} className="form" style={{ gap: 6 }}>
                <strong>{pick(v, "title")}</strong>
                {v.video_url ? (
                  <video className="video-frame" src={v.video_url} controls preload="metadata" playsInline />
                ) : embed ? (
                  <iframe className="video-frame" src={embed} title={v.title} allowFullScreen allow="encrypted-media; picture-in-picture" />
                ) : null}
                {v.description && <p style={{ margin: 0, whiteSpace: "pre-wrap" }}>{v.description}</p>}
              </div>
            );
          })}
        </>
      )}
    </section>
  );
}
