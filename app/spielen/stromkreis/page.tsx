"use client";

import { useEffect, useRef, useState } from "react";
import { CircuitBuilder } from "@/components/CircuitBuilder";
import { EMPTY_CIRCUIT, exampleCircuits, type Circuit } from "@/lib/circuit";
import { deleteSaved, listSaved, readCurrent, readDraft, renameSaved, sanitizeCircuit, saveCircuit, writeCurrent, writeDraft, type SavedCircuit } from "@/lib/savedCircuits";
import { BackLink } from "@/components/BackLink";
import { useI18n, type Tri } from "@/lib/i18n";

const MATERIALS: { icon: string; name: Tri; conducts: boolean }[] = [
  { icon: "🪙", name: { de: "Münze", en: "Coin", ja: "コイン" }, conducts: true },
  { icon: "🥄", name: { de: "Metall-Löffel", en: "Metal spoon", ja: "金属のスプーン" }, conducts: true },
  { icon: "✏️", name: { de: "Bleistiftmine", en: "Pencil lead", ja: "えんぴつのしん" }, conducts: true },
  { icon: "🪵", name: { de: "Holz", en: "Wood", ja: "木" }, conducts: false },
  { icon: "🧽", name: { de: "Radiergummi", en: "Eraser", ja: "けしゴム" }, conducts: false },
  { icon: "📏", name: { de: "Plastik-Lineal", en: "Plastic ruler", ja: "プラスチックのじょうぎ" }, conducts: false },
  { icon: "🧻", name: { de: "Papier", en: "Paper", ja: "紙" }, conducts: false },
];

function ConductorTest() {
  const { t, lang } = useI18n();
  const [mat, setMat] = useState<number | null>(null);
  const [on, setOn] = useState(false);

  const m = mat === null ? null : MATERIALS[mat];
  const lit = on && !!m?.conducts;
  const wire = lit ? "#f5c518" : "#5b6785";

  return (
    <>
      <p className="muted">{t("circuitHelp")}</p>

      <div className="card form">
        <svg viewBox="0 0 400 260" style={{ width: "100%", maxWidth: 560, alignSelf: "center" }}>
          {/* Kabel */}
          <polyline points="60,130 60,40 340,40 340,130" fill="none" stroke={wire} strokeWidth={6} strokeLinejoin="round" />
          <polyline points="60,170 60,220 165,220" fill="none" stroke={wire} strokeWidth={6} />
          <polyline points="235,220 340,220 340,170" fill="none" stroke={wire} strokeWidth={6} />
          {/* Batterie */}
          <rect x={40} y={125} width={40} height={50} rx={6} fill="#1f2a44" />
          <rect x={52} y={118} width={16} height={8} fill="#1f2a44" />
          <text x={60} y={155} fontSize="14" textAnchor="middle" fill="#f5c518" fontWeight={900}>+ −</text>
          {/* Lampe */}
          {lit && <circle cx={200} cy={40} r={42} fill="#ffe066" opacity={0.55} />}
          <circle cx={200} cy={40} r={22} fill={lit ? "#ffe066" : "#e6e6e6"} stroke="#1f2a44" strokeWidth={2} />
          <text x={200} y={47} fontSize="20" textAnchor="middle">💡</text>
          {/* Schalter */}
          <rect x={320} y={125} width={40} height={50} rx={8} fill={on ? "#1f9d55" : "#d64545"} />
          <text x={340} y={155} fontSize="12" textAnchor="middle" fill="#fff" fontWeight={900}>
            {on ? t("circuitOn") : t("circuitOff")}
          </text>
          {/* Lücke */}
          <rect x={165} y={198} width={70} height={44} rx={10} fill="none" stroke="#5b6785" strokeWidth={2} strokeDasharray="5 5" />
          <text x={200} y={230} fontSize="28" textAnchor="middle">{m?.icon ?? "❔"}</text>
        </svg>

        <p style={{ textAlign: "center", fontWeight: 900, fontSize: "1.2rem", margin: 0 }} className={lit ? "ok" : ""}>
          {m ? `${m.name[lang]}: ${m.conducts ? t("circuitConducts") : t("circuitInsulates")}` : t("circuitNothing")}
        </p>

        <div className="row" style={{ justifyContent: "center" }}>
          <button className={`btn ${on ? "" : "yellow"}`} onClick={() => setOn(!on)}>
            🔌 {t("circuitSwitch")}: {on ? t("circuitOn") : t("circuitOff")}
          </button>
        </div>

        <div className="row" style={{ justifyContent: "center" }}>
          {MATERIALS.map((mm, i) => (
            <button key={i} className={`btn small ${mat === i ? "" : "secondary"}`} onClick={() => setMat(i)}>
              {mm.icon} {mm.name[lang]}
            </button>
          ))}
        </div>
      </div>
    </>
  );
}

export default function CircuitPage() {
  const { t } = useI18n();
  const [tab, setTab] = useState<"build" | "test">("build");
  return (
    <>
      <BackLink href="/spielen" />
      <h1>💡 {t("simCircuit")}</h1>
      <div className="tabs">
        <button className={tab === "build" ? "on" : ""} onClick={() => setTab("build")}>
          🔧 {t("cbTabBuild")}
        </button>
        <button className={tab === "test" ? "on" : ""} onClick={() => setTab("test")}>
          🪙 {t("cbTabTest")}
        </button>
      </div>
      {tab === "build" ? <FreeBuild /> : <ConductorTest />}
    </>
  );
}

/** Freies Bauen mit Beispielen zum Laden und "Meine Schaltungen" */
function FreeBuild() {
  const { t, lang } = useI18n();
  const examples = exampleCircuits();
  const [circuit, setCircuit] = useState<Circuit>(() => ({ v: 1, steps: examples[0].steps() }));
  const [ready, setReady] = useState(false);
  const [saved, setSaved] = useState<SavedCircuit[]>([]);
  const [current, setCurrent] = useState<{ id: string; name: string } | null>(null);
  const [showList, setShowList] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  // Beim Öffnen: zuletzt gebaute Schaltung wiederherstellen
  useEffect(() => {
    const draft = readDraft();
    if (draft && draft.steps.length) {
      setCircuit(draft);
      setCurrent(readCurrent());
    }
    setSaved(listSaved());
    setReady(true);
  }, []);
  // Automatisch zwischenspeichern
  useEffect(() => {
    if (ready) writeDraft(circuit);
  }, [circuit, ready]);
  useEffect(() => {
    if (ready) writeCurrent(current);
  }, [current, ready]);
  useEffect(() => {
    if (!msg) return;
    const timer = setTimeout(() => setMsg(null), 3500);
    return () => clearTimeout(timer);
  }, [msg]);

  const change = (c: Circuit) => setCircuit(c);
  const isDirty = current ? JSON.stringify(saved.find((s) => s.id === current.id)?.circuit) !== JSON.stringify(circuit) : circuit.steps.length > 0;

  const saveAs = () => {
    const name = prompt(t("cbSaveName"), current ? `${current.name} 2` : t("cbSaveDefault"));
    if (name === null) return;
    const entry = saveCircuit(name, circuit);
    if (!entry) return setMsg(`⚠️ ${t("cbSaveFull")}`);
    setCurrent({ id: entry.id, name: entry.name });
    setSaved(listSaved());
    setMsg(`✅ ${t("cbSavedOk")}: ${entry.name}`);
  };
  const save = () => {
    if (!current) return saveAs();
    const entry = saveCircuit(current.name, circuit, current.id);
    if (!entry) return setMsg(`⚠️ ${t("cbSaveFull")}`);
    setSaved(listSaved());
    setMsg(`✅ ${t("cbSavedOk")}: ${entry.name}`);
  };
  const load = (s: SavedCircuit) => {
    if (isDirty && circuit.steps.length && !confirm(t("cbLoadQ"))) return;
    setCircuit(s.circuit);
    setCurrent({ id: s.id, name: s.name });
    setShowList(false);
  };
  const exportFile = () => {
    const blob = new Blob([JSON.stringify({ app: "TPWE-Stromkreis", name: current?.name ?? "Schaltung", ...circuit }, null, 1)], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `${(current?.name ?? "schaltung").replace(/[^\p{L}\p{N}_-]+/gu, "-")}.tpwe.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  };
  const importFile = async (f: File | undefined) => {
    if (!f) return;
    try {
      if (f.size > 500_000) throw new Error("zu groß");
      const raw = JSON.parse(await f.text());
      const c = sanitizeCircuit(raw);
      if (!c || !c.steps.length) throw new Error("leer");
      setCircuit(c);
      const name = typeof raw.name === "string" ? raw.name.slice(0, 60) : f.name;
      const entry = saveCircuit(name, c);
      if (entry) setCurrent({ id: entry.id, name: entry.name });
      setSaved(listSaved());
      setMsg(`✅ ${t("cbImported")}: ${name}`);
    } catch {
      setMsg(`⚠️ ${t("cbImportBad")}`);
    } finally {
      if (fileRef.current) fileRef.current.value = "";
    }
  };

  return (
    <div className="card form">
      <div className="row">
        <label className="field" style={{ flex: "1 1 220px" }}>
          📚 {t("cbExamples")}
          <select
            value=""
            onChange={(e) => {
              const ex = examples.find((x) => x.key === e.target.value);
              if (!ex) return;
              if (isDirty && circuit.steps.length && !confirm(t("cbLoadQ"))) return;
              setCircuit({ v: 1, steps: ex.steps() });
              setCurrent(null);
            }}
          >
            <option value="" disabled>– {t("cbExamples")} –</option>
            {examples.map((ex) => (
              <option key={ex.key} value={ex.key}>
                {t(ex.key as Parameters<typeof t>[0])}
              </option>
            ))}
          </select>
        </label>
        <button
          className="btn secondary small"
          style={{ alignSelf: "flex-end" }}
          onClick={() => {
            if (isDirty && circuit.steps.length && !confirm(t("cbLoadQ"))) return;
            setCircuit(EMPTY_CIRCUIT);
            setCurrent(null);
          }}
        >
          🧹 {t("cbClear")}
        </button>
      </div>

      <div className="cb-save">
        <span className="cb-save-name">
          {current ? <>📄 <strong>{current.name}</strong></> : <span className="muted">📄 {t("cbUnsavedNew")}</span>}
          {isDirty && circuit.steps.length > 0 && <span className="muted"> • {t("legalUnsaved")}</span>}
        </span>
        <span className="row" style={{ gap: 6 }}>
          <button className="btn small" onClick={save} disabled={!circuit.steps.length}>💾 {t("save")}</button>
          {current && <button className="btn small secondary" onClick={saveAs}>➕ {t("cbSaveAs")}</button>}
          <button className="btn small secondary" onClick={() => setShowList(!showList)}>📂 {t("cbMine")} ({saved.length})</button>
        </span>
      </div>
      {msg && <p className="cb-save-msg">{msg}</p>}

      {showList && (
        <div className="cb-saved-list">
          {saved.length === 0 ? (
            <p className="muted" style={{ margin: 0 }}>{t("cbMineEmpty")}</p>
          ) : (
            saved.map((s) => (
              <div key={s.id} className={`cb-saved ${current?.id === s.id ? "on" : ""}`}>
                <span style={{ flex: 1, minWidth: 0 }}>
                  <strong>{s.name}</strong>
                  <br />
                  <span className="muted" style={{ fontSize: "0.8rem" }}>
                    {new Date(s.savedAt).toLocaleString(lang, { dateStyle: "short", timeStyle: "short" })} · {s.circuit.steps.filter((x) => x.kind === "add").length} {t("cbParts")}
                  </span>
                </span>
                <button className="btn small" onClick={() => load(s)}>📂 {t("cbLoad")}</button>
                <button
                  className="btn small secondary"
                  aria-label={t("cbRename")}
                  onClick={() => {
                    const n = prompt(t("cbSaveName"), s.name);
                    if (n === null) return;
                    renameSaved(s.id, n);
                    setSaved(listSaved());
                    if (current?.id === s.id) setCurrent({ id: s.id, name: n.trim() || s.name });
                  }}
                >
                  ✏️
                </button>
                <button
                  className="btn small secondary"
                  aria-label={t("del")}
                  onClick={() => {
                    if (!confirm(`${t("cbDeleteQ")} „${s.name}“?`)) return;
                    deleteSaved(s.id);
                    setSaved(listSaved());
                    if (current?.id === s.id) setCurrent(null);
                  }}
                >
                  🗑️
                </button>
              </div>
            ))
          )}
          <div className="row" style={{ gap: 6, justifyContent: "flex-end" }}>
            <button className="btn small secondary" onClick={exportFile} disabled={!circuit.steps.length}>⬇️ {t("cbExport")}</button>
            <button className="btn small secondary" onClick={() => fileRef.current?.click()}>⬆️ {t("cbImport")}</button>
            <input ref={fileRef} type="file" accept=".json,application/json" hidden onChange={(e) => importFile(e.target.files?.[0])} />
          </div>
          <p className="muted" style={{ margin: 0, fontSize: "0.8rem" }}>💡 {t("cbMineInfo")}</p>
        </div>
      )}

      <CircuitBuilder circuit={circuit} editable onChange={change} />
    </div>
  );
}
