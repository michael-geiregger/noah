"use client";

import { useMemo, useState } from "react";
import { CircuitBuilder, describeStep } from "@/components/CircuitBuilder";
import { SyncedVideo } from "@/components/SyncedVideo";
import { EMPTY_CIRCUIT, type Circuit, type Part } from "@/lib/circuit";
import { useI18n } from "@/lib/i18n";

const fmt = (s: number) => `${Math.floor(s / 60)}:${(s % 60).toFixed(1).padStart(4, "0")}`;

/** Noah spielt das Experiment-Video ab und baut die Schaltung mit – jeder Schritt bekommt die Videozeit. */
export function CircuitRecorder({
  circuit,
  onChange,
  videoFile,
  videoYoutube,
}: {
  circuit: Circuit | null | undefined;
  onChange: (c: Circuit) => void;
  videoFile?: string | null;
  videoYoutube?: string | null;
}) {
  const { t } = useI18n();
  const c = circuit ?? EMPTY_CIRCUIT;
  const [now, setNow] = useState(0);
  const hasVideo = !!(videoFile || videoYoutube);

  // alle jemals hinzugefügten Teile (für die Beschreibung der Schritte)
  const allParts = useMemo(() => {
    const m = new Map<string, Part>();
    c.steps.forEach((s) => s.kind === "add" && m.set(s.part.id, s.part));
    return m;
  }, [c]);
  const sorted = c.steps.map((s, i) => ({ s, i })).sort((a, b) => a.s.t - b.s.t);

  const setStepTime = (index: number, value: number) =>
    onChange({ ...c, steps: c.steps.map((s, i) => (i === index ? { ...s, t: Math.max(0, Math.round(value * 10) / 10) } : s)) });
  const removeStep = (index: number) => {
    const step = c.steps[index];
    // Entfernt man das Hinzufügen eines Teils, fallen auch seine Schalter-/Entfernen-Schritte weg
    const gone = step.kind === "add" ? step.part.id : null;
    onChange({ ...c, steps: c.steps.filter((s, i) => i !== index && !(gone && s.kind !== "add" && s.id === gone)) });
  };

  return (
    <fieldset className="pod-fieldset">
      <strong>{t("cbRecTitle")}</strong>
      <p className="muted" style={{ margin: 0, fontSize: "0.9rem" }}>{t("cbRecIntro")}</p>
      {hasVideo ? (
        <SyncedVideo file={videoFile} youtube={videoYoutube} title={t("realTitle")} onTime={setNow} />
      ) : (
        <label className="field">
          {t("cbRecNoVideo")}
          <input type="number" min={0} step={0.5} value={now} onChange={(e) => setNow(Number(e.target.value) || 0)} style={{ maxWidth: 140 }} />
        </label>
      )}
      <div className="pill" style={{ alignSelf: "flex-start" }}>⏱️ {t("cbRecNow")}: {fmt(now)}</div>
      <CircuitBuilder circuit={c} editable recordTime={now} time={hasVideo ? now : undefined} onChange={onChange} />
      <strong>📜 {t("cbSteps")} ({c.steps.length})</strong>
      {c.steps.length === 0 ? (
        <p className="muted" style={{ margin: 0 }}>{t("cbStepsEmpty")}</p>
      ) : (
        <div className="steps-list">
          {sorted.map(({ s, i }) => (
            <div key={i} className="row">
              <input type="number" min={0} step={0.1} value={s.t} onChange={(e) => setStepTime(i, Number(e.target.value) || 0)} aria-label="Sekunde" />
              <span style={{ flex: 1, minWidth: 0 }}>{describeStep(s, allParts, t)}</span>
              <button type="button" className="btn small secondary" onClick={() => removeStep(i)} aria-label={t("del")}>
                🗑️
              </button>
            </div>
          ))}
        </div>
      )}
    </fieldset>
  );
}
