"use client";

import { useState } from "react";
import { getApi, type PodcastEpisode } from "@/lib/data";
import { useI18n } from "@/lib/i18n";
import { SIM_INFO } from "@/lib/simulations";
import { CircuitRecorder } from "./CircuitRecorder";
import { useData } from "@/lib/useData";

export function AdminPodcast() {
  const { t, lang } = useI18n();
  const api = getApi();
  const { data, reload } = useData(() => api.listPodcast(true));
  const [editing, setEditing] = useState<Partial<PodcastEpisode> | null>(null);

  if (editing)
    return (
      <EpisodeEditor
        initial={editing}
        onClose={() => {
          setEditing(null);
          reload();
        }}
      />
    );

  const nextNr = Math.max(0, ...(data ?? []).map((e) => e.episode ?? 0)) + 1;

  return (
    <div className="form">
      <div>
        <button className="btn yellow" onClick={() => setEditing({ title: "", description: "", emoji: "🎙️", episode: nextNr, published: true })}>
          ➕ {t("admNewEpisode")}
        </button>
      </div>
      {data && data.length === 0 && <p className="muted">{t("admNoEpisodes")}</p>}
      <div className="list">
        {data?.map((e) => (
          <div key={e.id} className="card list-item">
            <div className="thumb">{e.emoji}</div>
            <div className="grow">
              <strong>
                {e.episode ? `#${e.episode} ` : ""}
                {e.title}
              </strong>{" "}
              {!e.published && <span className="pill">🙈 {t("hidden")}</span>}
              <div className="muted" style={{ fontSize: "0.9rem" }}>
                {[
                  new Date(e.created_at).toLocaleDateString(lang),
                  e.audio_url && "🔊 Audio",
                  (e.video_url || e.video_youtube) && "🎥 Video",
                  e.external_url && "🔗 Link",
                  e.simulation && `🎮 ${SIM_INFO[e.simulation] ? t(SIM_INFO[e.simulation].label) : e.simulation}`,
                  (e.real_video_url || e.real_youtube) && "🔬 echt",
                  e.circuit?.steps?.length && `⚡ ${e.circuit.steps.length} Schritte`,
                ]
                  .filter(Boolean)
                  .join(" · ")}
              </div>
            </div>
            <button className="btn small" onClick={() => setEditing(e)}>
              ✏️ {t("edit")}
            </button>
            <button
              className="btn small danger"
              onClick={async () => {
                if (!confirm(t("confirmDelete"))) return;
                await api.deletePodcast(e.id);
                reload();
              }}
            >
              🗑️
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}

function EpisodeEditor({ initial, onClose }: { initial: Partial<PodcastEpisode>; onClose: () => void }) {
  const { t } = useI18n();
  const api = getApi();
  const [e, setE] = useState<Partial<PodcastEpisode>>(initial);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  const set = <K extends keyof PodcastEpisode>(k: K, v: PodcastEpisode[K]) => setE((old) => ({ ...old, [k]: v }));

  /** Datei hochladen und die Adresse ins passende Feld schreiben */
  const upload = async (file: File | undefined, field: "audio_url" | "video_url" | "real_video_url") => {
    if (!file) return;
    setBusy(true);
    setMsg(t("uploading"));
    try {
      set(field, await api.uploadFile(file, field === "audio_url" ? "audio" : "videos"));
      setMsg("✅");
    } catch (err) {
      const demo = err instanceof Error && err.message === "demo-video";
      setMsg(demo ? (field === "audio_url" ? t("demoAudio") : t("demoVideo")) : t("errorGeneric"));
    } finally {
      setBusy(false);
    }
  };

  const save = async (ev: React.FormEvent) => {
    ev.preventDefault();
    const clean = (v?: string | null) => v?.trim() || null;
    const links = { external_url: clean(e.external_url), video_youtube: clean(e.video_youtube), real_youtube: clean(e.real_youtube) };
    if (Object.values(links).some((l) => l && !l.startsWith("https://"))) {
      setMsg("🔗 Links müssen mit https:// beginnen");
      return;
    }
    setBusy(true);
    try {
      await api.savePodcast({ ...e, ...links, simulation: e.simulation || null, episode: e.episode ? Number(e.episode) : null });
      onClose();
    } catch (err) {
      setMsg(`${t("errorGeneric")} ${err instanceof Error ? err.message : ""}`);
      setBusy(false);
    }
  };

  return (
    <form className="card form" onSubmit={save}>
      <h2>{e.id ? `✏️ ${t("edit")}` : `➕ ${t("admNewEpisode")}`}</h2>
      <div className="row">
        <label className="field" style={{ flex: "0 1 110px" }}>
          {t("admEpisodeNr")}
          <input type="number" min={1} max={9999} value={e.episode ?? ""} onChange={(x) => set("episode", x.target.value ? Number(x.target.value) : null)} />
        </label>
        <label className="field" style={{ flex: "1 1 220px" }}>
          {t("fTitle")}
          <input value={e.title ?? ""} onChange={(x) => set("title", x.target.value)} maxLength={120} required />
        </label>
        <label className="field" style={{ flex: "0 1 90px" }}>
          Emoji
          <input value={e.emoji ?? ""} onChange={(x) => set("emoji", x.target.value)} maxLength={8} />
        </label>
      </div>
      <label className="field">
        {t("fDesc")}
        <textarea value={e.description ?? ""} onChange={(x) => set("description", x.target.value)} maxLength={2000} rows={3} />
      </label>
      <label className="field">
        {t("admAudioFile")}
        <input type="file" accept="audio/*" onChange={(x) => upload(x.target.files?.[0], "audio_url")} />
      </label>
      {e.audio_url && <audio src={e.audio_url} controls style={{ width: "100%" }} />}
      <label className="field">
        {t("admExternalUrl")}
        <input type="url" placeholder="https://open.spotify.com/…" value={e.external_url ?? ""} onChange={(x) => set("external_url", x.target.value)} />
      </label>
      <fieldset className="pod-fieldset">
        <label className="field">
          {t("admPodVideo")}
          <input type="file" accept="video/*" onChange={(x) => upload(x.target.files?.[0], "video_url")} />
        </label>
        {e.video_url && <video src={e.video_url} controls style={{ width: "100%", maxWidth: 360, borderRadius: 12 }} />}
        <label className="field">
          {t("admPodVideoYt")}
          <input type="url" placeholder="https://youtu.be/…" value={e.video_youtube ?? ""} onChange={(x) => set("video_youtube", x.target.value)} />
        </label>
      </fieldset>
      <fieldset className="pod-fieldset">
        <label className="field">
          {t("admSimulation")}
          <select value={e.simulation ?? ""} onChange={(x) => set("simulation", x.target.value || null)}>
            <option value="">{t("admSimulationNone")}</option>
            {Object.entries(SIM_INFO).map(([key, sim]) => (
              <option key={key} value={key}>
                {sim.icon} {t(sim.label)}
              </option>
            ))}
          </select>
        </label>
        <label className="field">
          {t("admRealVideo")}
          <input type="file" accept="video/*" onChange={(x) => upload(x.target.files?.[0], "real_video_url")} />
        </label>
        {e.real_video_url && <video src={e.real_video_url} controls style={{ width: "100%", maxWidth: 360, borderRadius: 12 }} />}
        <label className="field">
          {t("admRealVideoYt")}
          <input type="url" placeholder="https://youtu.be/…" value={e.real_youtube ?? ""} onChange={(x) => set("real_youtube", x.target.value)} />
        </label>
      </fieldset>
      {e.simulation === "stromkreis" && (
        <CircuitRecorder circuit={e.circuit} onChange={(c) => set("circuit", c)} videoFile={e.real_video_url} videoYoutube={e.real_youtube} />
      )}
      <label className="row" style={{ fontWeight: 700 }}>
        <input type="checkbox" checked={!!e.published} onChange={(x) => set("published", x.target.checked)} />
        {t("fPublished")}
      </label>
      <details className="translations">
        <summary>🌍 {t("fTranslations")}</summary>
        <label className="field">
          {t("fTitle")} (English)
          <input value={e.title_en ?? ""} onChange={(x) => set("title_en", x.target.value)} />
        </label>
        <label className="field">
          {t("fTitle")} (日本語)
          <input value={e.title_ja ?? ""} onChange={(x) => set("title_ja", x.target.value)} />
        </label>
      </details>
      {msg && <p className="muted">{msg}</p>}
      <div className="row">
        <button className="btn" disabled={busy}>
          💾 {t("save")}
        </button>
        <button type="button" className="btn secondary" onClick={onClose}>
          {t("cancel")}
        </button>
      </div>
    </form>
  );
}
