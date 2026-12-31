// Stromkreis-Baukasten: Bauteile, Zeitleiste (Aufbau synchron zum Video) und die Rechen-Engine.
// Die Engine löst das Netzwerk mit Knotenanalyse (Kirchhoff): jeder Rasterpunkt ist ein Knoten.

export const COLS = 12;
export const ROWS = 8;

export type PartType = "battery" | "wire" | "lamp" | "switch" | "button" | "led" | "resistor" | "motor" | "buzzer" | "arduino" | "npn" | "pnp" | "solar" | "ac";
export type Pt = { x: number; y: number };
/** Zwei-Pol-Bauteile gehen von a nach b (Batterie: a = Minus, b = Plus; LED: a = Anode/lang, b = Kathode).
 *  Arduino: a = Anker, Pins GND / 5V / D13 liegen rechts daneben.
 *  Transistor (npn/pnp): a = Kollektor, Basis und Emitter rechts daneben
 *  (C-B-E wie BC547/BC557, flache Seite zu dir, Beine nach unten). */
export type LedColor = "red" | "green" | "yellow" | "blue";
export const LED_COLORS: LedColor[] = ["red", "green", "yellow", "blue"];
/** [Licht beim Leuchten, Glühen, ausgeschaltet] */
export const LED_PAINT: Record<LedColor, [string, string, string]> = {
  red: ["#ff3b3b", "#ff6b6b", "#ffc9c9"],
  green: ["#2f9e44", "#69db7c", "#b2f2bb"],
  yellow: ["#fab005", "#ffe066", "#fff3bf"],
  blue: ["#1c7ed6", "#74c0fc", "#d0ebff"],
};
export type Part = { id: string; type: PartType; a: Pt; b?: Pt; /** Widerstandswert in Ohm (nur Widerstand) */ ohm?: number; /** LED-Farbe */ color?: LedColor };

export type Step =
  | { t: number; kind: "add"; part: Part }
  | { t: number; kind: "toggle"; id: string; on: boolean }
  | { t: number; kind: "remove"; id: string }
  | { t: number; kind: "value"; id: string; ohm: number };

export type Circuit = { v: 1; steps: Step[] };

export const EMPTY_CIRCUIT: Circuit = { v: 1, steps: [] };

export const TWO_POLE: PartType[] = ["battery", "wire", "lamp", "switch", "button", "led", "resistor", "motor", "buzzer", "solar", "ac"];

export function arduinoPins(p: Part) {
  return { gnd: p.a, v5: { x: p.a.x + 1, y: p.a.y }, d13: { x: p.a.x + 2, y: p.a.y } };
}

export function transistorPins(p: Part) {
  return { c: p.a, b: { x: p.a.x + 1, y: p.a.y }, e: { x: p.a.x + 2, y: p.a.y } };
}

/** Bauteile mit drei Anschlüssen nebeneinander (werden mit einem Tipp gesetzt) */
export const MULTI_PIN: PartType[] = ["arduino", "npn", "pnp"];

/** Was ist zum Zeitpunkt t aufgebaut, und welche Schalter sind zu? */
export function stateAt(c: Circuit | null | undefined, t = Infinity) {
  const parts = new Map<string, Part>();
  const closed: Record<string, boolean> = {};
  const steps = [...(c?.steps ?? [])].sort((x, y) => x.t - y.t);
  for (const s of steps) {
    if (s.t > t) break;
    if (s.kind === "add") parts.set(s.part.id, s.part);
    else if (s.kind === "remove") parts.delete(s.id);
    else if (s.kind === "value") {
      const p = parts.get(s.id);
      if (p) parts.set(s.id, { ...p, ohm: s.ohm });
    }
    else closed[s.id] = s.on;
  }
  return { parts: [...parts.values()], closed };
}

export function lastStepTime(c: Circuit | null | undefined) {
  return Math.max(0, ...(c?.steps ?? []).map((s) => s.t));
}

// ───────── Widerstandswerte ─────────
export const DEFAULT_OHM = 220;
/** Werte aus einem typischen Elektronik-Bastelset */
export const OHM_VALUES = [10, 47, 100, 220, 330, 470, 1000, 2200, 4700, 10000, 47000, 100000, 1000000];

export function formatOhm(v: number, lang = "de") {
  const num = (x: number) => String(Math.round(x * 100) / 100).replace(".", lang === "de" ? "," : ".");
  if (v >= 1e6) return `${num(v / 1e6)} MΩ`;
  if (v >= 1000) return `${num(v / 1000)} kΩ`;
  return `${num(v)} Ω`;
}

const BAND_COLORS = ["#000000", "#8b4513", "#e03131", "#f76707", "#fcc419", "#2f9e44", "#1c7ed6", "#7048e8", "#868e96", "#ffffff"];
/** Farbringe wie auf echten Widerständen: 1. Ziffer, 2. Ziffer, Anzahl Nullen (dazu Gold = Toleranz) */
export function ohmBands(v: number) {
  const e = Math.max(0, Math.floor(Math.log10(v)) - 1);
  const two = Math.round(v / 10 ** e);
  return [BAND_COLORS[Math.floor(two / 10) % 10], BAND_COLORS[two % 10], BAND_COLORS[Math.min(9, e)]];
}

// ───────── Elektrik ─────────
const SOLAR_V = 5; // Leerlaufspannung bei voller Sonne
const SOLAR_ISC = 0.15; // Kurzschlussstrom bei voller Sonne (A)
const AC_PEAK = 6; // Scheitelspannung der Wechselstrom-Quelle (ungefährliche Kleinspannung)
const BAT_V = 4.5;
const BAT_R = 0.4;
const LED_VF = 1.9;
const LED_R = 12;
const ARD_V = 5;
const ARD_R = 20;
// Transistor: Basis-Emitter-Diode + Kollektorstrom = Verstärkung × Basisstrom (begrenzt durch Sättigung)
const T_VBE = 0.65;
const T_RBE = 10;
const T_BETA = 100;
const T_RSAT = 0.5;
const T_VSAT = 0.2;
const RES: Partial<Record<PartType, number>> = { wire: 0.02, switch: 0.02, button: 0.02, resistor: 220, lamp: 30, motor: 15, buzzer: 120 };

export type SimResult = {
  current: Record<string, number>; // Ampere, positiv = von a nach b
  lamp: Record<string, number>; // Helligkeit 0..1
  ledLevel: Record<string, number>; // LED-Helligkeit 0..1
  ledOn: Record<string, boolean>;
  ledBurnt: Record<string, boolean>;
  motorOn: Record<string, boolean>;
  buzzerOn: Record<string, boolean>;
  transistorOn: Record<string, boolean>;
  transistorBurnt: Record<string, boolean>;
  short: boolean;
};

const resOf = (p: Part) => (p.type === "resistor" ? Math.max(1, p.ohm ?? DEFAULT_OHM) : RES[p.type] ?? 1);
const key = (p: Pt) => `${p.x},${p.y}`;

function solveLinear(A: number[][], bVec: number[]) {
  const n = bVec.length;
  for (let c = 0; c < n; c++) {
    let pivot = c;
    for (let r = c + 1; r < n; r++) if (Math.abs(A[r][c]) > Math.abs(A[pivot][c])) pivot = r;
    [A[c], A[pivot]] = [A[pivot], A[c]];
    [bVec[c], bVec[pivot]] = [bVec[pivot], bVec[c]];
    const d = A[c][c] || 1e-12;
    for (let r = c + 1; r < n; r++) {
      const f = A[r][c] / d;
      if (!f) continue;
      for (let k = c; k < n; k++) A[r][k] -= f * A[c][k];
      bVec[r] -= f * bVec[c];
    }
  }
  const x = new Array(n).fill(0);
  for (let r = n - 1; r >= 0; r--) {
    let s = bVec[r];
    for (let k = r + 1; k < n; k++) s -= A[r][k] * x[k];
    x[r] = s / (A[r][r] || 1e-12);
  }
  return x;
}

function pinsOf(p: Part): Pt[] {
  if (p.type === "arduino") return Object.values(arduinoPins(p));
  if (p.type === "npn" || p.type === "pnp") return Object.values(transistorPins(p));
  return p.b ? [p.a, p.b] : [p.a];
}
const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : a);

/** Berechnet Ströme und Zustände. arduinoHigh = Pin 13 gerade an (blinkt).
 *  Wie auf dem Steckbrett: Landet ein Bein auf der Mitte eines Kabels, ist es dort angeschlossen. */
/** acWave: Augenblickswert der Wechselspannung, −1 … +1 (sin der Phase) */
export function simulate(parts: Part[], closed: Record<string, boolean>, arduinoHigh: boolean, light = 1, acWave = 1): SimResult {
  const ends = new Set(parts.flatMap(pinsOf).map(key));
  const split: Part[] = [];
  for (const p of parts) {
    if (p.type !== "wire" || !p.b) {
      split.push(p);
      continue;
    }
    const dx = p.b.x - p.a.x, dy = p.b.y - p.a.y;
    const g = gcd(Math.abs(dx), Math.abs(dy));
    const cuts: Pt[] = [p.a];
    for (let k = 1; k < g; k++) {
      const q = { x: p.a.x + (dx / g) * k, y: p.a.y + (dy / g) * k };
      if (ends.has(key(q))) cuts.push(q);
    }
    cuts.push(p.b);
    if (cuts.length === 2) split.push(p);
    else for (let i = 0; i < cuts.length - 1; i++) split.push({ ...p, id: `${p.id}#${i}`, a: cuts[i], b: cuts[i + 1] });
  }
  const r = simulateRaw(split, closed, arduinoHigh, light, acWave);
  // Teilstücke wieder zum ganzen Kabel zusammenfassen (stärkster Strom zählt für die Anzeige)
  for (const id of Object.keys(r.current)) {
    const hash = id.indexOf("#");
    if (hash < 0) continue;
    const orig = id.slice(0, hash);
    if (Math.abs(r.current[id]) > Math.abs(r.current[orig] ?? 0)) r.current[orig] = r.current[id];
    delete r.current[id];
  }
  return r;
}

function simulateRaw(parts: Part[], closed: Record<string, boolean>, arduinoHigh: boolean, light: number, acWave: number): SimResult {
  // Wechselstrom-Quelle (Kleinspannung wie ein Trafo): Spannung schwingt zwischen +6 V und −6 V
  const acV = AC_PEAK * Math.max(-1, Math.min(1, acWave));
  // Solarpanel: Spannung fast gleich, aber der mögliche Strom wächst mit der Sonne
  const sun = Math.max(0, Math.min(1, light));
  const solarV = SOLAR_V * (0.85 + 0.15 * sun);
  const solarR = sun > 0.001 ? solarV / (SOLAR_ISC * sun) : Infinity;
  const idx = new Map<string, number>();
  const node = (p: Pt) => {
    const k = key(p);
    if (!idx.has(k)) idx.set(k, idx.size);
    return idx.get(k)!;
  };
  for (const p of parts) {
    if (p.type === "arduino") {
      const pins = arduinoPins(p);
      node(pins.gnd), node(pins.v5), node(pins.d13);
    } else if (p.type === "npn" || p.type === "pnp") {
      const pins = transistorPins(p);
      node(pins.e), node(pins.b), node(pins.c);
    } else if (p.b) node(p.a), node(p.b);
  }
  const n = idx.size;
  const result: SimResult = { current: {}, lamp: {}, ledLevel: {}, ledOn: {}, ledBurnt: {}, motorOn: {}, buzzerOn: {}, transistorOn: {}, transistorBurnt: {}, short: false };
  if (!n) return result;

  const ledOn: Record<string, boolean> = {};
  const tState: Record<string, "off" | "active" | "sat"> = {};
  // Knoten eines Transistors: Diode dA→dK (Basis-Emitter), Hauptstrom from→to
  const tNodes = (p: Part) => {
    const pins = transistorPins(p);
    const b = node(pins.b), e = node(pins.e), c = node(pins.c);
    return p.type === "npn" ? { dA: b, dK: e, from: c, to: e } : { dA: e, dK: b, from: e, to: c };
  };
  let V: number[] = new Array(n).fill(0);

  for (let iter = 0; iter < 30; iter++) {
    const G = Array.from({ length: n }, () => new Array(n).fill(0));
    const J = new Array(n).fill(0);
    const cond = (a: number, b: number, g: number) => {
      G[a][a] += g;
      G[b][b] += g;
      G[a][b] -= g;
      G[b][a] -= g;
    };
    // Stromquelle: I fließt in "to" hinein und aus "from" heraus
    const src = (from: number, to: number, i: number) => {
      J[to] += i;
      J[from] -= i;
    };
    for (let i = 0; i < n; i++) G[i][i] += 1e-9; // winzige Erdung gegen schwebende Teile

    for (const p of parts) {
      if (p.type === "arduino") {
        const pins = arduinoPins(p);
        const g = node(pins.gnd);
        cond(g, node(pins.v5), 1 / ARD_R);
        src(g, node(pins.v5), ARD_V / ARD_R);
        cond(g, node(pins.d13), 1 / ARD_R);
        if (arduinoHigh) src(g, node(pins.d13), ARD_V / ARD_R);
        continue;
      }
      if (p.type === "npn" || p.type === "pnp") {
        const st = tState[p.id] ?? "off";
        if (st !== "off") {
          const { dA, dK, from, to } = tNodes(p);
          cond(dA, dK, 1 / T_RBE);
          src(dK, dA, T_VBE / T_RBE);
          if (st === "sat") cond(from, to, 1 / T_RSAT);
          else {
            // gesteuerte Stromquelle: I(from→to) = β/Rbe · (V_dA − V_dK − Vbe)
            const gm = T_BETA / T_RBE;
            G[from][dA] += gm;
            G[from][dK] -= gm;
            G[to][dA] -= gm;
            G[to][dK] += gm;
            J[from] += gm * T_VBE;
            J[to] -= gm * T_VBE;
          }
        }
        continue;
      }
      if (!p.b) continue;
      const a = node(p.a);
      const b = node(p.b);
      if (a === b) continue;
      if (p.type === "battery") {
        cond(a, b, 1 / BAT_R);
        src(a, b, BAT_V / BAT_R);
      } else if (p.type === "ac") {
        cond(a, b, 1 / BAT_R);
        src(a, b, acV / BAT_R);
      } else if (p.type === "solar") {
        if (solarR < Infinity) {
          cond(a, b, 1 / solarR);
          src(a, b, solarV / solarR);
        }
      } else if (p.type === "led") {
        if (ledOn[p.id]) {
          cond(a, b, 1 / LED_R);
          src(b, a, LED_VF / LED_R);
        }
      } else if ((p.type === "switch" || p.type === "button") && !closed[p.id]) {
        // offen: kein Strom
      } else {
        cond(a, b, 1 / resOf(p));
      }
    }
    V = solveLinear(G, J);

    let changed = false;
    for (const p of parts) {
      if (p.type !== "npn" && p.type !== "pnp") continue;
      const { dA, dK, from, to } = tNodes(p);
      const st = tState[p.id] ?? "off";
      const vbe = V[dA] - V[dK];
      const vce = V[from] - V[to];
      const ib = (vbe - T_VBE) / T_RBE;
      let next = st;
      if (st === "off") {
        if (vbe > T_VBE + 0.01) next = vce > T_VSAT ? "active" : "sat";
      } else if (ib <= 0) next = "off";
      else if (st === "active" && vce < T_VSAT) next = "sat";
      else if (st === "sat" && vce / T_RSAT > T_BETA * ib) next = "active";
      if (next !== st) {
        tState[p.id] = next;
        changed = true;
      }
    }
    for (const p of parts) {
      if (p.type !== "led" || !p.b) continue;
      const vab = V[node(p.a)] - V[node(p.b)];
      const on = ledOn[p.id] ? (vab - LED_VF) / LED_R > 0 : vab > LED_VF + 0.01;
      if (on !== !!ledOn[p.id]) {
        ledOn[p.id] = on;
        changed = true;
      }
    }
    if (!changed) break;
  }

  for (const p of parts) {
    if (p.type !== "npn" && p.type !== "pnp") continue;
    const st = tState[p.id] ?? "off";
    const { dA, dK, from, to } = tNodes(p);
    const ib = st === "off" ? 0 : Math.max(0, (V[dA] - V[dK] - T_VBE) / T_RBE);
    const ic = st === "off" ? 0 : st === "sat" ? (V[from] - V[to]) / T_RSAT : T_BETA * ib;
    result.transistorOn[p.id] = st !== "off" && ic > 0.001;
    result.transistorBurnt[p.id] = ib > 0.1 || ic > 1.5;
  }
  for (const p of parts) {
    if (MULTI_PIN.includes(p.type) || !p.b) continue;
    const va = V[node(p.a)];
    const vb = V[node(p.b)];
    let i = 0;
    if (p.type === "battery") i = BAT_V / BAT_R - (vb - va) / BAT_R; // von − nach + durch die Batterie
    else if (p.type === "ac") i = acV / BAT_R - (vb - va) / BAT_R;
    else if (p.type === "solar") i = solarR < Infinity ? (solarV - (vb - va)) / solarR : 0;
    else if (p.type === "led") i = ledOn[p.id] ? (va - vb - LED_VF) / LED_R : 0;
    else if ((p.type === "switch" || p.type === "button") && !closed[p.id]) i = 0;
    else i = (va - vb) / resOf(p);
    if (Math.abs(i) < 1e-6) i = 0;
    result.current[p.id] = i;
    const ai = Math.abs(i);
    if ((p.type === "battery" || p.type === "ac") && ai > 3) result.short = true;
    if (p.type === "lamp") result.lamp[p.id] = Math.min(1, (ai / 0.14) ** 2); // Helligkeit ~ Leistung
    if (p.type === "led") {
      result.ledBurnt[p.id] = ai > 0.035; // echte 5-mm-LED: max. ca. 30 mA
      result.ledOn[p.id] = ai > 0.0002 && !result.ledBurnt[p.id];
      result.ledLevel[p.id] = result.ledOn[p.id] ? Math.min(1, 0.1 + ai / 0.015) : 0;
    }
    if (p.type === "motor") result.motorOn[p.id] = ai > 0.05;
    if (p.type === "buzzer") result.buzzerOn[p.id] = ai > 0.01;
  }
  return result;
}

// ───────── Beispiel-Schaltungen ─────────
let counter = 0;
const id = () => `p${Date.now().toString(36)}${(counter++).toString(36)}`;
const P = (type: PartType, ax: number, ay: number, bx?: number, by?: number): Step => ({
  t: 0,
  kind: "add",
  part: { id: id(), type, a: { x: ax, y: ay }, ...(bx !== undefined ? { b: { x: bx, y: by! } } : {}) },
});

export function exampleCircuits(): { key: string; steps: () => Step[] }[] {
  return [
    {
      key: "exSimple",
      steps: () => [P("battery", 2, 6, 2, 2), P("wire", 2, 2, 5, 2), P("switch", 5, 2, 8, 2), P("wire", 8, 2, 10, 2), P("lamp", 10, 2, 10, 6), P("wire", 10, 6, 2, 6)],
    },
    {
      key: "exSeries",
      steps: () => [P("battery", 2, 6, 2, 2), P("lamp", 2, 2, 6, 2), P("lamp", 6, 2, 10, 2), P("wire", 10, 2, 10, 6), P("wire", 10, 6, 2, 6)],
    },
    {
      key: "exParallel",
      steps: () => [
        P("battery", 2, 6, 2, 2), P("wire", 2, 2, 6, 2), P("wire", 6, 2, 10, 2), P("lamp", 6, 2, 6, 6), P("lamp", 10, 2, 10, 6),
        P("wire", 10, 6, 6, 6), P("wire", 6, 6, 2, 6),
      ],
    },
    {
      key: "exLed",
      steps: () => [P("battery", 2, 6, 2, 2), P("wire", 2, 2, 4, 2), P("resistor", 4, 2, 7, 2), P("led", 7, 2, 10, 2), P("wire", 10, 2, 10, 6), P("wire", 10, 6, 2, 6)],
    },
    {
      key: "exMotor",
      steps: () => [P("battery", 2, 6, 2, 2), P("wire", 2, 2, 5, 2), P("button", 5, 2, 8, 2), P("motor", 8, 2, 8, 6), P("wire", 8, 6, 2, 6), P("buzzer", 8, 2, 11, 2), P("wire", 11, 2, 11, 6), P("wire", 11, 6, 8, 6)],
    },
    {
      // NPN schaltet "unten": Basis bekommt über Widerstand + Taster Plus
      key: "exNpn",
      steps: () => [
        P("battery", 9, 4, 9, 7), P("npn", 4, 4), P("wire", 6, 4, 9, 4), P("resistor", 5, 4, 5, 6), P("button", 5, 6, 5, 7),
        P("wire", 4, 4, 1, 4), P("lamp", 1, 4, 1, 7), P("wire", 1, 7, 9, 7),
      ],
    },
    {
      // PNP schaltet "oben": Emitter an Plus, Basis bekommt über Widerstand + Taster Minus
      key: "exPnp",
      steps: () => [
        P("battery", 9, 7, 9, 4), P("pnp", 4, 4), P("wire", 6, 4, 9, 4), P("resistor", 5, 4, 5, 6), P("button", 5, 6, 5, 7),
        P("wire", 4, 4, 1, 4), P("lamp", 1, 4, 1, 7), P("wire", 1, 7, 9, 7),
      ],
    },
    {
      // Solar-Ventilator: Motor dreht nur bei genug Sonne, die LED glimmt schon bei wenig
      key: "exSolar",
      steps: () => [
        P("solar", 2, 6, 2, 2), P("wire", 2, 2, 4, 2), P("resistor", 4, 2, 4, 4), P("led", 4, 4, 4, 6),
        P("switch", 4, 2, 7, 2), P("motor", 7, 2, 7, 6), P("wire", 7, 6, 2, 6),
      ],
    },
    {
      // Wechselstrom: zwei LEDs gegeneinander – sie leuchten abwechselnd, je nach Stromrichtung
      key: "exAc",
      steps: () => {
        const s = [
          P("ac", 2, 6, 2, 2), P("wire", 2, 2, 5, 2), P("resistor", 5, 2, 8, 2), P("led", 8, 2, 8, 6),
          P("wire", 8, 2, 10, 2), P("led", 10, 6, 10, 2), P("wire", 10, 6, 8, 6), P("wire", 8, 6, 2, 6),
        ];
        const second = s[5];
        if (second.kind === "add") second.part.color = "green";
        return s;
      },
    },
    {
      // Wechselstrom mit Lampe: die Lampe wird in Zeitlupe heller und dunkler
      key: "exAcLamp",
      steps: () => [P("ac", 2, 6, 2, 2), P("wire", 2, 2, 6, 2), P("switch", 6, 2, 9, 2), P("lamp", 9, 2, 9, 6), P("wire", 9, 6, 2, 6)],
    },
    {
      key: "exArduino",
      steps: () => [P("arduino", 2, 4), P("wire", 4, 4, 4, 6), P("resistor", 4, 6, 7, 6), P("led", 7, 6, 10, 6), P("wire", 10, 6, 10, 7), P("wire", 10, 7, 2, 7), P("wire", 2, 7, 2, 4)],
    },
  ];
}

export const newPartId = id;
