"use client";

import { useEffect } from "react";
import { BackLink } from "@/components/BackLink";
import { CHANGELOG, CURRENT_VERSION } from "@/lib/changelog";
import { useI18n } from "@/lib/i18n";

export default function WhatsNewPage() {
  const { t, lang } = useI18n();
  // gesehen → der "Neu"-Punkt auf der Startseite verschwindet
  useEffect(() => {
    try {
      localStorage.setItem("tpwe-seen-version", CURRENT_VERSION);
    } catch {}
  }, []);

  return (
    <>
      <BackLink href="/" />
      <h1>🚀 {t("verTitle")}</h1>
      <p className="muted">{t("verIntro")}</p>
      <div className="releases">
        {CHANGELOG.map((r, i) => (
          <article key={r.version} className={`card release ${i === 0 ? "latest" : ""}`}>
            <div className="row" style={{ justifyContent: "space-between", gap: 8 }}>
              <h2 style={{ margin: 0 }}>
                <span aria-hidden>{r.emoji}</span> {t("verVersion")} {r.version}
                {i === 0 && <span className="pill" style={{ marginLeft: 8 }}>{t("verLatest")}</span>}
              </h2>
              <span className="muted">{new Date(r.date + "T12:00:00").toLocaleDateString(lang, { dateStyle: "medium" })}</span>
            </div>
            <strong>{r.title[lang]}</strong>
            <ul>
              {r.items.map((it) => (
                <li key={it.de}>{it[lang]}</li>
              ))}
            </ul>
          </article>
        ))}
      </div>
    </>
  );
}
