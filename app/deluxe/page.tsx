"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useEffect, useRef, useState } from "react";
import { notifyAuthChanged } from "@/lib/adminEvents";
import { getApi } from "@/lib/data";
import { PROFESSOR_ENABLED } from "@/lib/features";
import { useI18n, type DictKey } from "@/lib/i18n";
import { jingle } from "@/lib/sound";
import { useAccount } from "@/lib/useAccount";
import { formatPrice } from "@/lib/useData";

const PERKS: { icon: string; title: DictKey; sub: DictKey; href?: string; soon?: boolean }[] = [
  { icon: "🏆", title: "dlxPerkBoard", sub: "dlxPerkBoardSub", href: "/deluxe/bestenliste" },
  ...(PROFESSOR_ENABLED ? [{ icon: "🤖", title: "dlxPerkProf", sub: "dlxPerkProfSub", href: "/deluxe/professor" } as const] : []),
  { icon: "🪙", title: "dlxPerkTaler", sub: "dlxPerkTalerSub", href: "/deluxe/taler" },
  { icon: "📌", title: "dlxPerkPinboard", sub: "dlxPerkPinboardSub", href: "/deluxe/pinnwand" },
  { icon: "📡", title: "dlxPerkRadio", sub: "dlxPerkRadioSub", href: "/deluxe/funkraum" },
  { icon: "📞", title: "dlxPerkPrivate", sub: "dlxPerkPrivateSub", href: "/deluxe/funkraum" },
  { icon: "💎", title: "dlxPerkBadge", sub: "dlxPerkBadgeSub" },
];

export default function DeluxePage() {
  return (
    <Suspense>
      <Deluxe />
    </Suspense>
  );
}

function Deluxe() {
  const { t, lang } = useI18n();
  const api = getApi();
  const params = useSearchParams();
  const sessionId = params.get("session_id");
  const cancelled = params.get("cancelled");
  const { profile, membership, isDeluxe, loading, reload } = useAccount();

  const [consentStart, setConsentStart] = useState(false);
  const [consentAdult, setConsentAdult] = useState(false);
  const [state, setState] = useState<"idle" | "redirecting" | "checking" | "welcome">("idle");
  const [error, setError] = useState<DictKey | null>(null);
  const confirmed = useRef(false);

  // Zurück von der Bezahlseite: Zahlung prüfen und speichern
  useEffect(() => {
    if (!sessionId || !profile || confirmed.current) return;
    confirmed.current = true;
    setState("checking");
    api
      .confirmCheckout(sessionId)
      .then(async (ok) => {
        if (ok) await welcome();
        else {
          setState("idle");
          setError("dlxNotPaid");
        }
      })
      .catch(() => {
        setState("idle");
        setError("dlxNotPaid");
      });
  }, [sessionId, profile, api, reload]);

  const welcome = async () => {
    setState("welcome");
    jingle([523, 659, 784, 1047, 1319]);
    await reload();
    notifyAuthChanged();
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const buy = async () => {
    setError(null);
    setState("redirecting");
    try {
      const url = await api.startCheckout(lang);
      window.location.href = url;
    } catch (e) {
      const m = e instanceof Error ? e.message : "";
      setState("idle");
      if (m === "already-member") await reload();
      else setError(m === "not-configured" ? "dlxNotConfigured" : "errorGeneric");
    }
  };

  return (
    <>
      <section className="hero">
        <span className="badge">💎 DELUXE</span>
        <h1>{t("dlxTitle")}</h1>
        <p>{t("dlxIntro")}</p>
      </section>

      {state === "welcome" && (
        <div className="card" style={{ textAlign: "center", marginBottom: 18 }}>
          <div style={{ fontSize: "4rem" }}>🎉💎🚀</div>
          <h2>{t("dlxWelcome")}</h2>
        </div>
      )}
      {cancelled && !isDeluxe && <p className="card muted">{t("dlxCancelled")}</p>}

      {isDeluxe && <h2 className="section-title">💎 {t("dlxHub")}</h2>}
      <div className="grid">
        {PERKS.map((p) => {
          const inner = (
            <>
              <span className="icon">{p.icon}</span>
              <span className="title">{t(p.title)}</span>
              <span className="sub">{t(p.sub)}</span>
              {p.soon && <span className="pill" style={{ alignSelf: "flex-start" }}>⏳ {t("dlxSoon")}</span>}
              {isDeluxe && p.href && <span className="btn small" style={{ alignSelf: "flex-start", marginTop: "auto" }}>{t("open")} →</span>}
            </>
          );
          return isDeluxe && p.href ? (
            <Link key={p.title} href={p.href} className="tile blue" style={{ minHeight: 0 }}>
              {inner}
            </Link>
          ) : (
            <div key={p.title} className="tile yellow" style={{ minHeight: 0 }}>
              {inner}
            </div>
          );
        })}
      </div>

      <div className="card deluxe-buy">
        {loading || state === "checking" ? (
          <p>{state === "checking" ? t("dlxChecking") : t("loading")}</p>
        ) : isDeluxe && membership ? (
          <>
            <div style={{ fontSize: "3rem" }}>💎</div>
            <h2>{t("dlxIsMember")}</h2>
            <p className="muted">
              {t("dlxSince")} {new Date(membership.paid_at).toLocaleDateString(lang)}
            </p>
            <Link href="/konto" className="btn">
              🪪 {t("navAccount")}
            </Link>
          </>
        ) : (
          <>
            <div className="price" style={{ fontSize: "2.4rem" }}>{formatPrice(10.5, lang)}</div>
            <p className="muted" style={{ marginTop: 0 }}>{t("dlxOnce")}</p>
            {!profile ? (
              <Link href="/konto?next=/deluxe" className="btn yellow" style={{ fontSize: "1.2rem" }}>
                🪪 {t("dlxLoginFirst")}
              </Link>
            ) : (
              <div className="form" style={{ textAlign: "left" }}>
                {api.mode === "demo" && <p className="muted">🧪 {t("dlxDemo")}</p>}
                <label className="row" style={{ flexWrap: "nowrap", alignItems: "flex-start", fontWeight: 700 }}>
                  <input type="checkbox" checked={consentAdult} onChange={(e) => setConsentAdult(e.target.checked)} style={{ marginTop: 5 }} />
                  <span>{t("dlxConsentAdult")}</span>
                </label>
                <label className="row" style={{ flexWrap: "nowrap", alignItems: "flex-start", fontWeight: 700 }}>
                  <input type="checkbox" checked={consentStart} onChange={(e) => setConsentStart(e.target.checked)} style={{ marginTop: 5 }} />
                  <span>{t("dlxConsentStart")}</span>
                </label>
                <p className="muted" style={{ margin: 0, fontSize: "0.9rem" }}>
                  📄 <Link href="/rechtliches">{t("dlxTerms")}</Link>
                </p>
                <button
                  className="btn yellow"
                  style={{ fontSize: "1.2rem" }}
                  disabled={!consentAdult || !consentStart || state === "redirecting" || !!profile.blocked}
                  onClick={buy}
                >
                  💎 {state === "redirecting" ? t("dlxRedirecting") : `${t("dlxBuy")} · ${formatPrice(10.5, lang)}`}
                </button>
                <p className="muted" style={{ margin: 0, fontSize: "0.85rem", textAlign: "center" }}>🔒 Stripe</p>
                <CodeBox onDone={welcome} />
              </div>
            )}
          </>
        )}
        {error && <p className="err">{t(error)}</p>}
      </div>
    </>
  );
}

function CodeBox({ onDone }: { onDone: () => Promise<void> }) {
  const { t } = useI18n();
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<DictKey | null>(null);

  const redeem = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const result = await getApi().redeemCode(code);
      if (result === "invalid") setError("codeInvalid");
      else await onDone();
    } catch (err) {
      setError(err instanceof Error && err.message === "too-many-attempts" ? "codeTooMany" : "errorGeneric");
    } finally {
      setBusy(false);
    }
  };

  return (
    <form className="code-box" onSubmit={redeem}>
      <strong>🎟️ {t("codeTitle")}</strong>
      <span className="muted" style={{ fontSize: "0.9rem" }}>{t("codeSub")}</span>
      <div className="row" style={{ flexWrap: "nowrap" }}>
        <input
          value={code}
          onChange={(e) => setCode(e.target.value.toUpperCase())}
          placeholder="TPWE-XXXX-XXXX"
          maxLength={32}
          autoCapitalize="characters"
          autoComplete="off"
          spellCheck={false}
          style={{ flex: 1, minWidth: 0, fontFamily: "ui-monospace, monospace", letterSpacing: "0.05em" }}
        />
        <button className="btn" disabled={busy || code.trim().length < 4}>
          {t("codeRedeem")}
        </button>
      </div>
      {error && <span className="err">{t(error)}</span>}
    </form>
  );
}
