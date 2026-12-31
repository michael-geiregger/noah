"use client";

import { useEffect, useRef, useState } from "react";
import { notifyAdminChanged } from "@/lib/adminEvents";
import { getApi } from "@/lib/data";
import { useI18n } from "@/lib/i18n";
import { AdminProducts } from "./AdminProducts";
import { AdminVideos } from "./AdminVideos";
import { AdminOrders } from "./AdminOrders";
import { AdminComments } from "./AdminComments";
import { AdminMembers } from "./AdminMembers";
import { AdminDeluxe } from "./AdminDeluxe";
import { AdminFunk } from "./AdminFunk";
import { AdminPodcast } from "./AdminPodcast";
import { AdminLegal } from "./AdminLegal";

type Tab = "products" | "videos" | "podcast" | "orders" | "comments" | "members" | "deluxe" | "funk" | "legal";

export default function AdminPage() {
  const { t } = useI18n();
  const api = getApi();
  const [admin, setAdmin] = useState<boolean | null>(null);
  const [tab, setTab] = useState<Tab>("products");
  const [timedOut, setTimedOut] = useState(false);

  useEffect(() => {
    api.isAdmin().then(setAdmin).catch(() => setAdmin(false));
  }, [api]);
  // Direkt-Link auf einen Reiter, z. B. /admin?tab=legal (vom ✏️-Knopf auf "Rechtliches")
  useEffect(() => {
    const wanted = new URLSearchParams(location.search).get("tab");
    if (wanted === "legal") setTab("legal");
  }, []);

  const [remember, setRemember] = useState(false);
  useEffect(() => setRemember(readRemember()), [admin]);

  useAutoLogout(!!admin && !remember, async () => {
    await api.logout();
    notifyAdminChanged();
    setTimedOut(true);
    setAdmin(false);
  });

  if (admin === null) return <p>{t("loading")}</p>;
  if (!admin)
    return (
      <>
        {timedOut && <p className="card muted" style={{ maxWidth: 420, margin: "20px auto 0" }}>⏰ {t("adminAutoLogout")}</p>}
        <Login
          onDone={() => {
            setTimedOut(false);
            notifyAdminChanged();
            setAdmin(true);
          }}
        />
      </>
    );

  const tabs: { key: Tab; label: string }[] = [
    { key: "products", label: `💡 ${t("tabProducts")}` },
    { key: "videos", label: `🎬 ${t("tabVideos")}` },
    { key: "podcast", label: `🎙️ ${t("admPodcast")}` },
    { key: "orders", label: `📦 ${t("tabOrders")}` },
    { key: "comments", label: `💬 ${t("tabComments")}` },
    { key: "members", label: `👥 ${t("tabMembers")}` },
    { key: "deluxe", label: `💎 ${t("tabDeluxe")}` },
    { key: "funk", label: `📡 ${t("tabFunk")}` },
    { key: "legal", label: `📄 ${t("tabLegal")}` },
  ];

  return (
    <>
      <div className="row" style={{ justifyContent: "space-between" }}>
        <h1>🔧 {t("adminTitle")}</h1>
        <div className="row">
          <span className="pill">{api.mode === "demo" ? `🧪 ${t("modeDemo")}` : `🌐 ${t("modeOnline")}`}</span>
          <button
            className="btn secondary small"
            onClick={async () => {
              writeRemember(false);
              await api.logout();
              notifyAdminChanged();
              setAdmin(false);
            }}
          >
            {t("adminLogout")}
          </button>
        </div>
      </div>
      {api.mode === "demo" && <p className="muted">{t("adminDemoHint")}</p>}
      {remember && <p className="muted" style={{ marginTop: 0 }}>📌 {t("adminRemembered")}</p>}
      <div className="tabs">
        {tabs.map((tb) => (
          <button key={tb.key} className={tab === tb.key ? "on" : ""} onClick={() => setTab(tb.key)}>
            {tb.label}
          </button>
        ))}
      </div>
      {tab === "products" && <AdminProducts />}
      {tab === "videos" && <AdminVideos />}
      {tab === "podcast" && <AdminPodcast />}
      {tab === "orders" && <AdminOrders />}
      {tab === "comments" && <AdminComments />}
      {tab === "members" && <AdminMembers />}
      {tab === "deluxe" && <AdminDeluxe />}
      {tab === "funk" && <AdminFunk />}
      {tab === "legal" && <AdminLegal />}
    </>
  );
}

function Login({ onDone }: { onDone: () => void }) {
  const { t } = useI18n();
  const api = getApi();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<false | "wrong" | "network" | "server-unreachable">(false);
  const [busy, setBusy] = useState(false);
  const [stay, setStay] = useState(true);
  const [lockedUntil, setLockedUntil] = useState(0);
  const fails = useRef(0);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (Date.now() < lockedUntil) return;
    setBusy(true);
    setError(false);
    try {
      await api.login(email, password);
      if (await api.isAdmin()) {
        writeRemember(stay);
        onDone();
      }
      else {
        await api.logout();
        setError("wrong");
      }
    } catch (err) {
      const m = err instanceof Error ? err.message : "";
      setError(m === "network" || m === "server-unreachable" ? m : "wrong");
      // Nach 5 Fehlversuchen eine Minute Pause
      fails.current += 1;
      if (fails.current >= 5) {
        fails.current = 0;
        setLockedUntil(Date.now() + 60_000);
        setTimeout(() => setLockedUntil(0), 60_000);
      }
    } finally {
      setBusy(false);
    }
  };
  const locked = lockedUntil > 0;

  return (
    <div className="card" style={{ maxWidth: 420, margin: "20px auto" }}>
      <form className="form" onSubmit={submit}>
        <h1>🔐 {t("adminTitle")}</h1>
        <p className="muted" style={{ margin: 0 }}>{t("adminSecure")}</p>
        {api.mode === "demo" ? null : (
          <label className="field">
            {t("adminEmail")}
            <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required autoComplete="username" />
          </label>
        )}
        <label className="field">
          {t("adminPassword")}
          <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} required autoComplete="current-password" />
        </label>
        <label className="row" style={{ flexWrap: "nowrap", alignItems: "flex-start", fontWeight: 700 }}>
          <input type="checkbox" checked={stay} onChange={(e) => setStay(e.target.checked)} style={{ marginTop: 5 }} />
          <span>
            📌 {t("adminRemember")}
            <br />
            <span className="muted" style={{ fontWeight: 400, fontSize: "0.9rem" }}>{t("adminRememberHint")}</span>
          </span>
        </label>
        {error && !locked && (
          <p className="err">{error === "network" ? t("accNetwork") : error === "server-unreachable" ? t("accServerDown") : t("adminWrong")}</p>
        )}
        {locked && <p className="err">{t("adminTooMany")}</p>}
        <button className="btn" disabled={busy || locked}>
          {t("adminLogin")}
        </button>
      </form>
    </div>
  );
}

const IDLE_MS = 30 * 60 * 1000;
const REMEMBER_KEY = "tpwe-admin-remember";

/** Bleibt dieses Gerät angemeldet (keine Auto-Abmeldung)? */
function readRemember() {
  try {
    return localStorage.getItem(REMEMBER_KEY) === "1";
  } catch {
    return false;
  }
}
function writeRemember(on: boolean) {
  try {
    if (on) localStorage.setItem(REMEMBER_KEY, "1");
    else localStorage.removeItem(REMEMBER_KEY);
  } catch {}
}

/** Meldet nach 30 Minuten ohne Klicken/Tippen automatisch ab. */
function useAutoLogout(active: boolean, onTimeout: () => void) {
  const cb = useRef(onTimeout);
  cb.current = onTimeout;
  useEffect(() => {
    if (!active) return;
    let timer = setTimeout(() => cb.current(), IDLE_MS);
    const reset = () => {
      clearTimeout(timer);
      timer = setTimeout(() => cb.current(), IDLE_MS);
    };
    const events = ["pointerdown", "keydown", "scroll"] as const;
    events.forEach((e) => window.addEventListener(e, reset, { passive: true }));
    return () => {
      clearTimeout(timer);
      events.forEach((e) => window.removeEventListener(e, reset));
    };
  }, [active]);
}
