"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { arduinoPins, COLS, LED_COLORS, LED_PAINT, type LedColor, DEFAULT_OHM, formatOhm, MULTI_PIN, OHM_VALUES, ohmBands, transistorPins, newPartId, ROWS, simulate, stateAt, TWO_POLE, type Circuit, type Part, type PartType, type Pt, type SimResult, type Step } from "@/lib/circuit";
import { useI18n, type DictKey } from "@/lib/i18n";

const CELL = 50;
const PAD = 25;
const W = PAD * 2 + CELL * (COLS - 1);
const H = PAD * 2 + CELL * (ROWS - 1);
const X = (p: Pt) => PAD + p.x * CELL;
const Y = (p: Pt) => PAD + p.y * CELL;

export const PART_INFO: Record<PartType, { icon: string; label: DictKey }> = {
  battery: { icon: "🔋", label: "cbBattery" },
  solar: { icon: "☀️", label: "cbSolar" },
  ac: { icon: "∿", label: "cbAc" },
  wire: { icon: "〰️", label: "cbWire" },
  lamp: { icon: "💡", label: "cbLamp" },
  switch: { icon: "🔘", label: "cbSwitch" },
  button: { icon: "🔴", label: "cbButton" },
  led: { icon: "🔺", label: "cbLed" },
  resistor: { icon: "▭", label: "cbResistor" },
  motor: { icon: "⚙️", label: "cbMotor" },
  buzzer: { icon: "🔔", label: "cbBuzzer" },
  arduino: { icon: "🟦", label: "cbArduino" },
  npn: { icon: "⚫", label: "cbNpn" },
  pnp: { icon: "⚫", label: "cbPnp" },
};
const TOOLS: PartType[] = ["wire", "battery", "ac", "solar", "lamp", "switch", "button", "led", "resistor", "motor", "buzzer", "npn", "pnp", "arduino"];
const WIRE_COLORS = ["#d64545", "#2f8fd8", "#1f9d55", "#f08c00", "#7048e8", "#1f2a44"];

type Tool = PartType | "use" | "delete";

type Props = {
  circuit: Circuit;
  /** Zeitpunkt im Video (Sekunden) – zeigt den Aufbau bis dahin. Ohne: alles. */
  time?: number;
  /** Bauen erlaubt; neue Schritte bekommen recordTime als Zeitstempel */
  editable?: boolean;
  recordTime?: number;
  onChange?: (c: Circuit) => void;
  /** Nur das Brett (für das Mini-Bild im Video) */
  bare?: boolean;
};

export function CircuitBuilder({ circuit, time, editable, recordTime = 0, onChange, bare }: Props) {
  const { t, lang } = useI18n();
  const [tool, setTool] = useState<Tool>(editable ? "wire" : "use");
  const [newOhm, setNewOhm] = useState(DEFAULT_OHM);
  const [newColor, setNewColor] = useState<LedColor>("red");
  const [sel, setSel] = useState<string | null>(null);
  const [ohmOverrides, setOhmOverrides] = useState<Record<string, number>>({});
  const [first, setFirst] = useState<Pt | null>(null);
  const [overrides, setOverrides] = useState<Record<string, boolean>>({});
  const [clock, setClock] = useState(0);
  const [light, setLight] = useState(100);
  const [acHz, setAcHz] = useState(0.5);
  const [acClock, setAcClock] = useState(0);

  const raw = useMemo(() => stateAt(circuit, time ?? Infinity), [circuit, time]);
  // Zuschauer können Widerstandswerte zum Ausprobieren ändern (nur bei sich, ohne zu speichern)
  const state = useMemo(
    () => ({ ...raw, parts: raw.parts.map((p) => (p.type === "resistor" && ohmOverrides[p.id] ? { ...p, ohm: ohmOverrides[p.id] } : p)) }),
    [raw, ohmOverrides],
  );
  const selPart = state.parts.find((p) => p.id === sel && p.type === "resistor");
  const closed = { ...state.closed, ...overrides };
  // Zeitleisten-Änderung (z. B. Schalter im Video umgelegt) hat Vorrang vor eigenem Klicken
  const closedKey = JSON.stringify(state.closed);
  useEffect(() => setOverrides({}), [closedKey]);

  // Arduino-Pin 13 blinkt im Sekundentakt (im Video: nach Videozeit)
  useEffect(() => {
    if (time !== undefined || !state.parts.some((p) => p.type === "arduino")) return;
    const timer = setInterval(() => setClock((c) => c + 1), 1000);
    return () => clearInterval(timer);
  }, [time, state.parts]);
  const arduinoHigh = (time !== undefined ? Math.floor(time) : clock) % 2 === 0;

  const hasSolar = state.parts.some((p) => p.type === "solar");
  const hasAc = state.parts.some((p) => p.type === "ac");
  // Wechselstrom in Zeitlupe: eigene Uhr (im Podcast: Videozeit)
  useEffect(() => {
    if (!hasAc || time !== undefined) return;
    let raf = 0;
    const t0 = performance.now() - acClock * 1000;
    const tick = () => {
      setAcClock((performance.now() - t0) / 1000);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hasAc, time === undefined]);
  // Phase fortlaufend, damit ein Wechsel der Geschwindigkeit keinen Sprung macht
  const phase = useRef({ last: 0, value: 0 });
  const acSeconds = time ?? acClock;
  const dt = acSeconds - phase.current.last;
  phase.current.value = dt >= 0 && dt < 1 ? phase.current.value + dt * acHz : acSeconds * acHz;
  phase.current.last = acSeconds;
  const acWave = hasAc ? Math.sin(2 * Math.PI * phase.current.value) : 1;
  // auf 0,02 runden – spart Rechenarbeit, sieht gleich aus
  const acKey = Math.round(acWave * 50) / 50;
  const sim = useMemo(() => simulate(state.parts, closed, arduinoHigh, light / 100, acKey), [state.parts, closed, arduinoHigh, light, acKey]);

  const addStep = (s: Step) => onChange?.({ ...circuit, steps: [...circuit.steps, s] });
  const ts = Math.round(recordTime * 10) / 10;

  const clickPoint = (p: Pt) => {
    if (!editable || tool === "use" || tool === "delete") return;
    if (MULTI_PIN.includes(tool)) {
      if (p.x > COLS - 3 || p.y < 1) return; // 3 Pins und das Gehäuse darüber müssen Platz haben
      addStep({ t: ts, kind: "add", part: { id: newPartId(), type: tool, a: p } });
      return;
    }
    if (!first) return setFirst(p);
    if (first.x === p.x && first.y === p.y) return setFirst(null);
    addStep({ t: ts, kind: "add", part: { id: newPartId(), type: tool, a: first, b: p, ...(tool === "resistor" ? { ohm: newOhm } : {}), ...(tool === "led" && newColor !== "red" ? { color: newColor } : {}) } });
    setFirst(null);
  };

  const clickPart = (p: Part) => {
    if (editable && tool === "delete") return addStep({ t: ts, kind: "remove", id: p.id });
    if (p.type === "resistor" && (tool === "use" || !editable)) setSel(sel === p.id ? null : p.id);
    if (p.type === "switch" && (tool === "use" || !editable)) {
      const on = !closed[p.id];
      if (editable) addStep({ t: ts, kind: "toggle", id: p.id, on });
      else setOverrides((o) => ({ ...o, [p.id]: on }));
    }
  };
  const setOhm = (id: string, ohm: number) => {
    if (editable) addStep({ t: ts, kind: "value", id, ohm });
    else setOhmOverrides((o) => ({ ...o, [id]: ohm }));
  };

  const press = (p: Part, down: boolean) => {
    if (p.type !== "button" || (editable && tool !== "use")) return;
    if (editable) {
      // Beim Bauen/Aufnehmen: Taster-Druck als Schritt merken (nur bei echter Änderung)
      if (!!closed[p.id] !== down) addStep({ t: ts, kind: "toggle", id: p.id, on: down });
    } else setOverrides((o) => ({ ...o, [p.id]: down }));
  };

  const board = (
    <svg viewBox={`0 0 ${W} ${H}`} className="circuit-board" role="img" aria-label={t("cbTitle")}>
      <rect x={0} y={0} width={W} height={H} rx={18} className="cb-bg" />
      {Array.from({ length: COLS * ROWS }, (_, i) => {
        const p = { x: i % COLS, y: Math.floor(i / COLS) };
        const active = first && first.x === p.x && first.y === p.y;
        return (
          <g key={i} onClick={() => clickPoint(p)} style={{ cursor: editable && tool !== "use" && tool !== "delete" ? "pointer" : "default" }}>
            <circle cx={X(p)} cy={Y(p)} r={14} fill="transparent" />
            <circle cx={X(p)} cy={Y(p)} r={active ? 7 : 3} className={active ? "cb-dot active" : "cb-dot"} />
          </g>
        );
      })}
      {/* Beim Bauen gehen Klicks durch die Bauteile hindurch auf die Punkte – so kann man anschließen */}
      <g style={{ pointerEvents: editable && tool !== "use" && tool !== "delete" ? "none" : "auto" }}>
        {/* Arduino/Transistoren zuletzt zeichnen, damit Kabel unter dem Gehäuse verschwinden */}
        {[...state.parts.filter((p) => !MULTI_PIN.includes(p.type)), ...state.parts.filter((p) => MULTI_PIN.includes(p.type))].map((p) => (
          <PartView key={p.id} p={p} sim={sim} selected={p.id === sel} lang={lang} light={light / 100} acWave={acKey} closed={!!closed[p.id]} arduinoHigh={arduinoHigh} onClick={() => clickPart(p)} onPress={(d) => press(p, d)} />
        ))}
      </g>
    </svg>
  );

  const sunSlider = hasSolar && (
    <label className="row cb-sun">
      <span aria-hidden>{light === 0 ? "🌑" : light < 35 ? "⛅" : "☀️"}</span>
      <strong>{t("cbSun")}</strong>
      <input type="range" min={0} max={100} step={5} value={light} onChange={(e) => setLight(Number(e.target.value))} aria-label={t("cbSun")} />
      <span className="muted">{light} %</span>
    </label>
  );

  const acPanel = hasAc && (
    <div className="cb-ac">
      <label className="row" style={{ gap: 8, alignItems: "center", flex: "1 1 260px", flexWrap: "nowrap" }}>
        <span aria-hidden>∿</span>
        <strong>{t("cbAcSpeed")}</strong>
        <input type="range" min={0.1} max={3} step={0.1} value={acHz} onChange={(e) => setAcHz(Number(e.target.value))} aria-label={t("cbAcSpeed")} />
        <span className="muted">{acHz.toLocaleString(lang, { maximumFractionDigits: 1 })} Hz</span>
      </label>
      <AcWave wave={acKey} phase={phase.current.value} />
    </div>
  );

  if (bare) return hasSolar || hasAc ? <div className="cb-bare">{board}{sunSlider}{acPanel}</div> : board;

  return (
    <div className="circuit">
      {editable && (
        <div className="cb-tools" role="toolbar" aria-label={t("cbTools")}>
          {TOOLS.map((tp) => (
            <button type="button" key={tp} className={tool === tp ? "on" : ""} onClick={() => { setTool(tp); setFirst(null); }} title={t(PART_INFO[tp].label)}>
              <span aria-hidden>{PART_INFO[tp].icon}</span> {t(PART_INFO[tp].label)}
            </button>
          ))}
          <button type="button" className={tool === "use" ? "on" : ""} onClick={() => { setTool("use"); setFirst(null); }}>✋ {t("cbUse")}</button>
          <button type="button" className={tool === "delete" ? "on" : ""} onClick={() => { setTool("delete"); setFirst(null); }}>🗑️ {t("cbDelete")}</button>
          <button type="button" onClick={() => onChange?.({ ...circuit, steps: circuit.steps.slice(0, -1) })} disabled={!circuit.steps.length}>↩️ {t("cbUndo")}</button>
        </div>
      )}
      {editable && tool === "resistor" && (
        <label className="row cb-ohm" style={{ fontWeight: 800 }}>
          ▭ {t("cbOhmNew")}
          <select value={newOhm} onChange={(e) => setNewOhm(Number(e.target.value))}>
            {OHM_VALUES.map((v) => (
              <option key={v} value={v}>{formatOhm(v, lang)}</option>
            ))}
          </select>
        </label>
      )}
      {editable && tool === "led" && (
        <div className="row cb-ohm cb-colors" role="radiogroup" aria-label={t("cbLedColor")} style={{ fontWeight: 800, gap: 6, alignItems: "center" }}>
          🔺 {t("cbLedColor")}
          {LED_COLORS.map((c) => (
            <button
              key={c}
              type="button"
              role="radio"
              aria-checked={newColor === c}
              className={`cb-color ${newColor === c ? "on" : ""}`}
              onClick={() => setNewColor(c)}
            >
              <span className="cb-color-dot" style={{ background: LED_PAINT[c][0] }} /> {t(`cbLed_${c}` as Parameters<typeof t>[0])}
            </button>
          ))}
        </div>
      )}
      {editable && tool !== "use" && tool !== "delete" && (
        <p className="muted cb-hint">{tool === "arduino" ? t("cbHintArduino") : tool === "npn" || tool === "pnp" ? t("cbHintTransistor") : first ? t("cbHintSecond") : t("cbHintFirst")}</p>
      )}
      {sunSlider}
      {acPanel}
      {board}
      {selPart ? (
        <div className="row cb-ohm card-inset">
          <strong>▭ {t("cbResistor")}:</strong>
          <select value={selPart.ohm ?? DEFAULT_OHM} onChange={(e) => setOhm(selPart.id, Number(e.target.value))} aria-label={t("cbResistor")}>
            {OHM_VALUES.map((v) => (
              <option key={v} value={v}>{formatOhm(v, lang)}</option>
            ))}
          </select>
          <span className="muted">⚡ {(Math.abs(sim.current[selPart.id] ?? 0) * 1000).toLocaleString(lang, { maximumFractionDigits: 1 })} mA</span>
          <button type="button" className="btn small secondary" onClick={() => setSel(null)}>✓</button>
        </div>
      ) : (
        state.parts.some((p) => p.type === "resistor") && (tool === "use" || !editable) && <p className="muted cb-hint" style={{ textAlign: "center" }}>👆 {t("cbOhmTap")}</p>
      )}
      <Status sim={sim} parts={state.parts} />
    </div>
  );
}

function Status({ sim, parts }: { sim: SimResult; parts: Part[] }) {
  const { t } = useI18n();
  const msgs: string[] = [];
  if (sim.short) msgs.push(`⚠️ ${t("cbShort")}`);
  if (Object.values(sim.ledBurnt).some(Boolean)) msgs.push(`💥 ${t("cbLedBurnt")}`);
  if (Object.values(sim.transistorBurnt).some(Boolean)) msgs.push(`💥 ${t("cbTransBurnt")}`);
  if (!parts.length) msgs.push(t("cbEmpty"));
  else if (!msgs.length) {
    const flowing = Object.values(sim.current).some((i) => Math.abs(i) > 0.001);
    msgs.push(flowing ? `⚡ ${t("cbFlowing")}` : `🔌 ${t("cbNoFlow")}`);
  }
  return (
    <>
      <p className={`cb-status ${sim.short ? "err" : ""}`}>{msgs.join("  ")}</p>
      {parts.some((p) => p.type === "ac") && <p className="muted cb-hint" style={{ textAlign: "center" }}>∿ {t("cbAcInfo")}</p>}
      {parts.some((p) => p.type === "solar") && <p className="muted cb-hint" style={{ textAlign: "center" }}>☀️ {t("cbSolarInfo")}</p>}
      {parts.some((p) => p.type === "npn" || p.type === "pnp") && <p className="muted cb-hint" style={{ textAlign: "center" }}>💡 {t("cbTransInfo")}</p>}
    </>
  );
}

function PartView({ p, sim, closed, arduinoHigh, onClick, onPress, selected, lang, light, acWave }: { p: Part; sim: SimResult; closed: boolean; arduinoHigh: boolean; onClick: () => void; onPress: (down: boolean) => void; selected?: boolean; lang: string; light: number; acWave: number }) {
  if (p.type === "arduino") return <ArduinoView p={p} high={arduinoHigh} onClick={onClick} />;
  if (p.type === "npn" || p.type === "pnp") return <TransistorView p={p} on={!!sim.transistorOn[p.id]} burnt={!!sim.transistorBurnt[p.id]} onClick={onClick} />;
  if (!p.b) return null;
  const x1 = X(p.a), y1 = Y(p.a), x2 = X(p.b), y2 = Y(p.b);
  const mx = (x1 + x2) / 2, my = (y1 + y2) / 2;
  const angle = (Math.atan2(y2 - y1, x2 - x1) * 180) / Math.PI;
  const i = sim.current[p.id] ?? 0;
  const flowing = Math.abs(i) > 0.001;
  const color = p.type === "wire" ? WIRE_COLORS[[...p.id].reduce((s, c) => s + c.charCodeAt(0), 0) % WIRE_COLORS.length] : "#b08d57";

  return (
    <g
      className={`cb-part cb-${p.type}`}
      onClick={onClick}
      onPointerDown={() => onPress(true)}
      onPointerUp={() => onPress(false)}
      onPointerLeave={() => onPress(false)}
      style={{ cursor: "pointer" }}
    >
      <line x1={x1} y1={y1} x2={x2} y2={y2} stroke="transparent" strokeWidth={20} />
      <line x1={x1} y1={y1} x2={x2} y2={y2} stroke={color} strokeWidth={p.type === "wire" ? 5 : 3} strokeLinecap="round" />
      {flowing && (
        <line
          x1={i >= 0 ? x1 : x2} y1={i >= 0 ? y1 : y2} x2={i >= 0 ? x2 : x1} y2={i >= 0 ? y2 : y1}
          className="cb-flow" strokeWidth={p.type === "wire" ? 2.5 : 2}
        />
      )}
      <circle cx={x1} cy={y1} r={4} className="cb-end" />
      <circle cx={x2} cy={y2} r={4} className="cb-end" />
      {p.type !== "wire" && (
        <g transform={`translate(${mx} ${my}) rotate(${angle})`}>
          {selected && <rect x={-24} y={-15} width={48} height={30} rx={10} fill="none" stroke="var(--primary)" strokeWidth={3} strokeDasharray="5 4" />}
          <Symbol type={p.type} sim={sim} id={p.id} closed={closed} ohm={p.ohm} light={light} acWave={acWave} color={p.color} />
        </g>
      )}
      {p.type === "resistor" && (() => {
        const vertical = Math.abs(Math.abs(angle) - 90) < 30;
        return (
          <text x={vertical ? mx + 20 : mx} y={vertical ? my + 4 : my - 13} fontSize={11} fontWeight={800} fill="#1f2a44" textAnchor={vertical ? "start" : "middle"} style={{ pointerEvents: "none" }}>
            {formatOhm(p.ohm ?? DEFAULT_OHM, lang)}
          </text>
        );
      })()}
    </g>
  );
}

function Symbol({ type, sim, id, closed, ohm, light = 1, acWave = 1, color }: { type: PartType; sim: SimResult; id: string; closed: boolean; ohm?: number; light?: number; acWave?: number; color?: LedColor }) {
  switch (type) {
    case "ac": {
      // Plus und Minus tauschen ständig die Seite – das ist Wechselstrom
      const pos = acWave >= 0;
      return (
        <g>
          <circle r={17} fill="#fff" stroke="#1f2a44" strokeWidth={2.5} />
          <path d="M-10,0 C-6,-11 -2,-11 0,0 C2,11 6,11 10,0" fill="none" stroke="#7048e8" strokeWidth={3} strokeLinecap="round" />
          {Math.abs(acWave) > 0.15 && (
            <>
              <text x={-27} y={4} fontSize={12} fontWeight={900} fill={pos ? "#1f2a44" : "#e03131"}>{pos ? "−" : "+"}</text>
              <text x={20} y={4} fontSize={12} fontWeight={900} fill={pos ? "#e03131" : "#1f2a44"}>{pos ? "+" : "−"}</text>
            </>
          )}
        </g>
      );
    }
    case "solar":
      return (
        <g>
          {light > 0 && <rect x={-26} y={-19} width={52} height={38} rx={6} fill="#ffe066" opacity={0.15 + 0.5 * light} />}
          <rect x={-22} y={-15} width={44} height={30} rx={3} fill="#1c3d7a" stroke="#c0c8d4" strokeWidth={2} />
          {[-11, 0, 11].map((x) => <line key={x} x1={x} y1={-15} x2={x} y2={15} stroke="#5b8fd6" strokeWidth={1} />)}
          <line x1={-22} y1={0} x2={22} y2={0} stroke="#5b8fd6" strokeWidth={1} />
          <text x={-19} y={-4} fontSize={10} fill="#fff" fontWeight={900}>−</text>
          <text x={14} y={-4} fontSize={10} fill="#ffd43b" fontWeight={900}>+</text>
        </g>
      );
    case "battery":
      return (
        <g>
          <rect x={-18} y={-11} width={36} height={22} rx={4} fill="#1f2a44" />
          <rect x={10} y={-11} width={8} height={22} rx={2} fill="#f5c518" />
          <text x={-12} y={4} fontSize={12} fill="#fff" fontWeight={900}>−</text>
          <text x={11} y={4} fontSize={12} fill="#1f2a44" fontWeight={900}>+</text>
        </g>
      );
    case "lamp": {
      const lvl = sim.lamp[id] ?? 0;
      return (
        <g>
          {lvl > 0.01 && <circle r={14 + 16 * lvl} fill="#ffe066" opacity={0.25 + 0.45 * lvl} />}
          <circle r={13} fill={lvl > 0.01 ? `rgba(255,224,102,${0.4 + 0.6 * lvl})` : "#f1f3f5"} stroke="#1f2a44" strokeWidth={2} />
          <path d="M-7,-7 L7,7 M-7,7 L7,-7" stroke="#1f2a44" strokeWidth={2} />
        </g>
      );
    }
    case "switch":
      return (
        <g>
          <rect x={-18} y={-13} width={36} height={26} rx={6} fill="#fff" stroke="#1f2a44" strokeWidth={1.5} />
          <circle cx={-10} cy={4} r={3} fill="#1f2a44" />
          <circle cx={10} cy={4} r={3} fill="#1f2a44" />
          <line x1={-10} y1={4} x2={closed ? 10 : 7} y2={closed ? 4 : -9} stroke={closed ? "#1f9d55" : "#d64545"} strokeWidth={3} strokeLinecap="round" />
        </g>
      );
    case "button":
      return (
        <g>
          <rect x={-16} y={-14} width={32} height={28} rx={6} fill="#fff" stroke="#1f2a44" strokeWidth={1.5} />
          <circle r={9} fill={closed ? "#a61e1e" : "#e03131"} stroke="#1f2a44" strokeWidth={1.5} />
        </g>
      );
    case "led": {
      const on = sim.ledOn[id];
      const burnt = sim.ledBurnt[id];
      const lvl = sim.ledLevel[id] ?? 0;
      return (
        <g>
          {on && <circle r={12 + 10 * lvl} fill={LED_PAINT[color ?? "red"][1]} opacity={0.2 + 0.4 * lvl} />}
          <polygon points="-9,-10 -9,10 8,0" fill={burnt ? "#868e96" : on ? LED_PAINT[color ?? "red"][0] : LED_PAINT[color ?? "red"][2]} stroke="#1f2a44" strokeWidth={1.5} />
          <line x1={9} y1={-10} x2={9} y2={10} stroke="#1f2a44" strokeWidth={2.5} />
          {burnt && <text x={-8} y={-14} fontSize={14}>💨</text>}
        </g>
      );
    }
    case "resistor":
      return (
        <g>
          <rect x={-16} y={-7} width={32} height={14} rx={6} fill="#e9c79a" stroke="#1f2a44" strokeWidth={1.5} />
          {ohmBands(ohm ?? DEFAULT_OHM).map((c, i) => (
            <rect key={i} x={-11 + i * 6} y={-7} width={3.5} height={14} fill={c} />
          ))}
          <rect x={9} y={-7} width={3} height={14} fill="#c9a227" />
        </g>
      );
    case "motor": {
      const on = sim.motorOn[id];
      return (
        <g>
          <circle r={15} fill="#dee2e6" stroke="#1f2a44" strokeWidth={2} />
          <text x={-6} y={5} fontSize={14} fontWeight={900} fill="#1f2a44">M</text>
          <g className={on ? "cb-spin" : ""}>
            <path d="M0,-15 L4,-27 L-4,-27 Z M0,15 L4,27 L-4,27 Z" fill="#2f8fd8" />
          </g>
        </g>
      );
    }
    case "buzzer": {
      const on = sim.buzzerOn[id];
      return (
        <g>
          <circle r={13} fill="#1f2a44" />
          <circle r={4} fill="#868e96" />
          {on && <path d="M17,-8 Q22,0 17,8 M21,-12 Q28,0 21,12" stroke="#f08c00" strokeWidth={2.5} fill="none" className="cb-buzz" />}
        </g>
      );
    }
    default:
      return null;
  }
}

/** Kleine Sinuskurve mit Punkt: zeigt, wo die Wechselspannung gerade steht */
function AcWave({ wave, phase }: { wave: number; phase: number }) {
  const w = 160, h = 40;
  const pts = Array.from({ length: 41 }, (_, i) => `${(i / 40) * w},${h / 2 - Math.sin((i / 40) * 2 * Math.PI) * (h / 2 - 4)}`).join(" ");
  const x = (((phase % 1) + 1) % 1) * w;
  return (
    <svg viewBox={`0 0 ${w} ${h}`} width={w} height={h} aria-hidden className="cb-ac-wave">
      <line x1={0} y1={h / 2} x2={w} y2={h / 2} stroke="#adb5bd" strokeDasharray="3 3" />
      <polyline points={pts} fill="none" stroke="#7048e8" strokeWidth={2} />
      <circle cx={x} cy={h / 2 - wave * (h / 2 - 4)} r={5} fill={wave >= 0 ? "#e03131" : "#1c7ed6"} />
    </svg>
  );
}

function TransistorView({ p, on, burnt, onClick }: { p: Part; on: boolean; burnt: boolean; onClick: () => void }) {
  const pins = transistorPins(p);
  const x0 = X(pins.c) - 16;
  const w = CELL * 2 + 32;
  const yb = Y(pins.c) - 16; // Unterkante Gehäuse
  const yt = yb - 30;
  return (
    <g onClick={onClick} style={{ cursor: "pointer" }} className="cb-part">
      {on && !burnt && <rect x={x0 - 5} y={yt - 5} width={w + 10} height={40} rx={20} fill="#ffe066" opacity={0.55} />}
      {/* TO-92: oben rund, vorne flach */}
      <path d={`M${x0},${yb} L${x0},${yt + 14} Q${x0},${yt} ${x0 + 14},${yt} L${x0 + w - 14},${yt} Q${x0 + w},${yt} ${x0 + w},${yt + 14} L${x0 + w},${yb} Z`} fill={burnt ? "#868e96" : "#212529"} />
      <text x={x0 + w / 2} y={yt + 13} fontSize={11} fontWeight={900} fill="#fff" textAnchor="middle">{p.type === "npn" ? "NPN" : "PNP"}</text>
      {[
        [pins.c, "C"],
        [pins.b, "B"],
        [pins.e, "E"],
      ].map(([pt, label]) => (
        <g key={label as string}>
          <line x1={X(pt as Pt)} y1={yb} x2={X(pt as Pt)} y2={Y(pt as Pt)} stroke="#adb5bd" strokeWidth={3} />
          <circle cx={X(pt as Pt)} cy={Y(pt as Pt)} r={5} fill="#f5c518" stroke="#495057" strokeWidth={1.5} />
          <text x={X(pt as Pt)} y={yb - 3} fontSize={10} fontWeight={800} fill="#ffd43b" textAnchor="middle">{label as string}</text>
        </g>
      ))}
      {burnt && <text x={x0 + w - 8} y={yt - 2} fontSize={16}>💨</text>}
    </g>
  );
}

function ArduinoView({ p, high, onClick }: { p: Part; high: boolean; onClick: () => void }) {
  const pins = arduinoPins(p);
  const x0 = X(pins.gnd) - 20;
  const y0 = Y(pins.gnd) - 58;
  return (
    <g onClick={onClick} style={{ cursor: "pointer" }} className="cb-part">
      <rect x={x0} y={y0} width={CELL * 2 + 40} height={52} rx={6} fill="#00878f" stroke="#004d52" strokeWidth={2} />
      <text x={x0 + 10} y={y0 + 20} fontSize={12} fontWeight={900} fill="#fff">ARDUINO</text>
      <circle cx={x0 + CELL * 2 + 22} cy={y0 + 14} r={5} fill={high ? "#ffd43b" : "#495057"} />
      <text x={x0 + CELL * 2 - 6} y={y0 + 18} fontSize={8} fill="#fff">L13</text>
      {[
        [pins.gnd, "GND"],
        [pins.v5, "5V"],
        [pins.d13, "D13"],
      ].map(([pt, label]) => (
        <g key={label as string}>
          <line x1={X(pt as Pt)} y1={y0 + 52} x2={X(pt as Pt)} y2={Y(pt as Pt)} stroke="#004d52" strokeWidth={3} />
          <circle cx={X(pt as Pt)} cy={Y(pt as Pt)} r={5} fill="#f5c518" stroke="#004d52" strokeWidth={1.5} />
          <text x={X(pt as Pt)} y={y0 + 44} fontSize={10} fontWeight={800} fill="#fff" textAnchor="middle">{label as string}</text>
        </g>
      ))}
    </g>
  );
}

export function describeStep(s: Step, parts: Map<string, Part>, t: (k: DictKey) => string) {
  if (s.kind === "add") return `➕ ${PART_INFO[s.part.type].icon} ${t(PART_INFO[s.part.type].label)}`;
  const p = parts.get(s.id);
  const name = p ? `${PART_INFO[p.type].icon} ${t(PART_INFO[p.type].label)}` : "?";
  if (s.kind === "remove") return `➖ ${name}`;
  if (s.kind === "value") return `🎚️ ${name}: ${formatOhm(s.ohm)}`;
  return `🔁 ${name}: ${s.on ? t("setOn") : t("setOff")}`;
}

export { TWO_POLE };
