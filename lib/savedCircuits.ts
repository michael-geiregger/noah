// "Meine Schaltungen": gespeicherte Baukasten-Schaltungen auf diesem Gerät (localStorage)
import { COLS, LED_COLORS, ROWS, type Circuit, type Part, type PartType, type Step } from "./circuit";

export type SavedCircuit = { id: string; name: string; circuit: Circuit; savedAt: string };

const LIST_KEY = "tpwe-circuits";
const DRAFT_KEY = "tpwe-circuit-draft";
export const MAX_SAVED = 50;
const PART_TYPES: PartType[] = ["battery", "wire", "lamp", "switch", "button", "led", "resistor", "motor", "buzzer", "arduino", "npn", "pnp", "solar", "ac"];

const okPt = (p: unknown): p is { x: number; y: number } =>
  !!p && typeof p === "object" && Number.isInteger((p as { x: number }).x) && Number.isInteger((p as { y: number }).y) &&
  (p as { x: number }).x >= 0 && (p as { x: number }).x < COLS && (p as { y: number }).y >= 0 && (p as { y: number }).y < ROWS;
const okId = (v: unknown): v is string => typeof v === "string" && v.length > 0 && v.length <= 40;
const okT = (v: unknown) => typeof v === "number" && isFinite(v) && v >= 0 && v < 100000;

/** Prüft eine Schaltung (z. B. aus einer Datei) und lässt nur gültige Schritte durch */
export function sanitizeCircuit(raw: unknown): Circuit | null {
  if (!raw || typeof raw !== "object" || !Array.isArray((raw as Circuit).steps)) return null;
  const steps: Step[] = [];
  for (const s of (raw as Circuit).steps.slice(0, 2000) as Step[]) {
    if (!s || typeof s !== "object" || !okT(s.t)) continue;
    if (s.kind === "add") {
      const p = s.part as Part;
      if (!p || !okId(p.id) || !PART_TYPES.includes(p.type) || !okPt(p.a) || (p.b !== undefined && !okPt(p.b))) continue;
      const part: Part = { id: p.id, type: p.type, a: { x: p.a.x, y: p.a.y }, ...(p.b ? { b: { x: p.b.x, y: p.b.y } } : {}) };
      if (typeof p.ohm === "number" && p.ohm >= 1 && p.ohm <= 1e7) part.ohm = p.ohm;
      if (p.color && LED_COLORS.includes(p.color)) part.color = p.color;
      steps.push({ t: s.t, kind: "add", part });
    } else if (s.kind === "remove" && okId(s.id)) steps.push({ t: s.t, kind: "remove", id: s.id });
    else if (s.kind === "toggle" && okId(s.id)) steps.push({ t: s.t, kind: "toggle", id: s.id, on: !!s.on });
    else if (s.kind === "value" && okId(s.id) && typeof s.ohm === "number" && s.ohm >= 1 && s.ohm <= 1e7) steps.push({ t: s.t, kind: "value", id: s.id, ohm: s.ohm });
  }
  return { v: 1, steps };
}

function read<T>(key: string, fallback: T): T {
  try {
    const v = localStorage.getItem(key);
    return v ? (JSON.parse(v) as T) : fallback;
  } catch {
    return fallback;
  }
}
function write(key: string, value: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

export function listSaved(): SavedCircuit[] {
  const raw = read<SavedCircuit[]>(LIST_KEY, []);
  return (Array.isArray(raw) ? raw : [])
    .map((s) => ({ ...s, circuit: sanitizeCircuit(s?.circuit) }))
    .filter((s): s is SavedCircuit => !!s.circuit && okId(s.id) && typeof s.name === "string")
    .sort((a, b) => b.savedAt.localeCompare(a.savedAt));
}

export function saveCircuit(name: string, circuit: Circuit, id?: string): SavedCircuit | null {
  const list = listSaved();
  const entry: SavedCircuit = { id: id ?? `c${Date.now().toString(36)}`, name: name.trim().slice(0, 60) || "Schaltung", circuit, savedAt: new Date().toISOString() };
  const rest = list.filter((s) => s.id !== entry.id);
  if (!id && rest.length >= MAX_SAVED) return null;
  return write(LIST_KEY, [entry, ...rest]) ? entry : null;
}

export function renameSaved(id: string, name: string) {
  write(LIST_KEY, listSaved().map((s) => (s.id === id ? { ...s, name: name.trim().slice(0, 60) || s.name } : s)));
}

export function deleteSaved(id: string) {
  write(LIST_KEY, listSaved().filter((s) => s.id !== id));
}

export function readDraft(): Circuit | null {
  return sanitizeCircuit(read<unknown>(DRAFT_KEY, null));
}
export function writeDraft(c: Circuit) {
  write(DRAFT_KEY, c);
}
/** Welche gespeicherte Schaltung gerade offen ist (für den Namen nach dem Neuladen) */
export function readCurrent(): { id: string; name: string } | null {
  const c = read<{ id?: unknown; name?: unknown } | null>(DRAFT_KEY + "-current", null);
  if (!c || !okId(c.id) || typeof c.name !== "string") return null;
  return listSaved().some((s) => s.id === c.id) ? { id: c.id, name: c.name } : null;
}
export function writeCurrent(c: { id: string; name: string } | null) {
  write(DRAFT_KEY + "-current", c);
}
