"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { getApi } from "@/lib/data";
import { useI18n } from "@/lib/i18n";
import { LEGAL_DEFAULTS, LEGAL_KEYS, LEGAL_MAX, LEGAL_TITLES, LEGAL_VERSIONS_KEEP, type LegalKey, type LegalVersion } from "@/lib/legal";

export function AdminLegal() {
  const { t, lang } = useI18n();
  const api = getApi();
  const [versions, setVersions] = useState<LegalVersion[]>([]);
  const [openHistory, setOpenHistory] = useState<LegalKey | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const loadVersions = () => api.listLegalVersions().then(setVersions).catch(() => setVersions([]));
  useEffect(() => {
    loadVersions();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [api]);
  const [texts, setTexts] = useState<Record<LegalKey, string> | null>(null);
  const [saved, setSaved] = useState<Record<LegalKey, string> | null>(null);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    api
      .getLegal()
      .then((stored) => {
        const full = Object.fromEntries(LEGAL_KEYS.map((k) => [k, stored[k] ?? LEGAL_DEFAULTS[k]])) as Record<LegalKey, string>;
        setTexts(full);
        setSaved(full);
      })
      .catch((e) => setMsg({ ok: false, text: String(e?.message ?? e) }));
  }, [api]);

  if (!texts || !saved) return <p>{msg ? `⚠️ ${msg.text}` : t("loading")}</p>;

  const changed = LEGAL_KEYS.filter((k) => texts[k] !== saved[k]);
  const placeholders = LEGAL_KEYS.filter((k) => /\[[^\]]+\]/.test(texts[k]));

  const saveAll = async () => {
    setBusy(true);
    setMsg(null);
    try {
      for (const k of changed) await api.saveLegal(k, texts[k].trim());
      setSaved({ ...texts });
      setMsg({ ok: true, text: t("legalSaved") });
      loadVersions();
    } catch (e) {
      const m = String((e as Error)?.message ?? e);
      setMsg({ ok: false, text: /site_texts|PGRST205|42P01|schema cache/.test(m) ? t("legalNoTable") : m });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="card form">
      <div className="row" style={{ justifyContent: "space-between" }}>
        <h2 style={{ margin: 0 }}>📄 {t("tabLegal")}</h2>
        <Link href="/rechtliches" target="_blank" className="muted">👀 {t("legalView")} ↗</Link>
      </div>
      <p className="muted" style={{ margin: 0 }}>{t("legalIntro")}</p>
      {placeholders.length > 0 && (
        <p className="pill" style={{ alignSelf: "flex-start", whiteSpace: "normal" }}>
          ⚠️ {t("legalPlaceholders")}: {placeholders.map((k) => LEGAL_TITLES[k]).join(", ")}
        </p>
      )}
      {LEGAL_KEYS.map((k) => (
        <label key={k} className="field">
          <span>
            <strong>{LEGAL_TITLES[k]}</strong> {texts[k] !== saved[k] && <span className="muted">• {t("legalUnsaved")}</span>}
          </span>
          <textarea
            rows={k === "datenschutz" ? 12 : 6}
            maxLength={LEGAL_MAX}
            value={texts[k]}
            onChange={(e) => setTexts({ ...texts, [k]: e.target.value })}
          />
          <span className="row" style={{ justifyContent: "space-between" }}>
            <span className="muted" style={{ fontSize: "0.8rem" }}>{texts[k].length} / {LEGAL_MAX}</span>
            <span className="row" style={{ gap: 6 }}>
            <button type="button" className="btn small secondary" onClick={() => { setOpenHistory(openHistory === k ? null : k); setPreview(null); }}>
              🕘 {t("legalHistory")} ({versions.filter((v) => v.key === k).length})
            </button>
            {texts[k] !== LEGAL_DEFAULTS[k] && (
              <button type="button" className="btn small secondary" onClick={() => confirm(t("legalResetQ")) && setTexts({ ...texts, [k]: LEGAL_DEFAULTS[k] })}>
                ↺ {t("legalReset")}
              </button>
            )}
            </span>
          </span>
          {openHistory === k && (
            <div className="legal-history">
              {versions.filter((v) => v.key === k).length === 0 ? (
                <p className="muted" style={{ margin: 0 }}>{t("legalHistoryEmpty")}</p>
              ) : (
                versions
                  .filter((v) => v.key === k)
                  .map((v, i) => {
                    const current = v.body === saved[k].trim();
                    return (
                      <div key={v.id} className="legal-version">
                        <div className="row" style={{ justifyContent: "space-between", gap: 6 }}>
                          <span>
                            <strong>{new Date(v.created_at).toLocaleString(lang, { dateStyle: "medium", timeStyle: "short" })}</strong>
                            {v.created_by && <span className="muted"> · {v.created_by}</span>}
                            {i === 0 && current && <span className="pill" style={{ marginLeft: 6 }}>{t("legalCurrent")}</span>}
                          </span>
                          <span className="row" style={{ gap: 6 }}>
                            <button type="button" className="btn small secondary" onClick={() => setPreview(preview === v.id ? null : v.id)}>
                              👀 {preview === v.id ? t("legalHide") : t("legalShow")}
                            </button>
                            {!(texts[k] === v.body) && (
                              <button type="button" className="btn small" onClick={() => { setTexts({ ...texts, [k]: v.body }); setMsg({ ok: true, text: t("legalRestored") }); }}>
                                ↩️ {t("legalRestore")}
                              </button>
                            )}
                          </span>
                        </div>
                        {preview === v.id ? (
                          <pre className="legal-preview">{v.body}</pre>
                        ) : (
                          <p className="muted" style={{ margin: "4px 0 0", fontSize: "0.85rem" }}>{v.body.slice(0, 120)}{v.body.length > 120 ? " …" : ""}</p>
                        )}
                      </div>
                    );
                  })
              )}
              <p className="muted" style={{ margin: 0, fontSize: "0.8rem" }}>{t("legalHistoryKeep").replace("{n}", String(LEGAL_VERSIONS_KEEP))}</p>
            </div>
          )}
        </label>
      ))}
      <div className="row">
        <button className="btn" onClick={saveAll} disabled={busy || changed.length === 0}>
          💾 {t("save")}{changed.length ? ` (${changed.length})` : ""}
        </button>
        {msg && <span style={{ color: msg.ok ? "var(--ok, #1f9d55)" : "var(--danger, #d64545)", fontWeight: 700 }}>{msg.ok ? "✅" : "⚠️"} {msg.text}</span>}
      </div>
    </div>
  );
}
