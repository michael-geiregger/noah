"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { getApi } from "@/lib/data";
import { LEGAL_DEFAULTS, LEGAL_KEYS, LEGAL_TITLES, type LegalTexts } from "@/lib/legal";

// Die Texte bearbeitet der Admin im Admin-Bereich (Reiter "📄 Rechtliches").
// Solange dort nichts gespeichert ist, stehen hier die Vorlagen mit [PLATZHALTERN].
export default function LegalPage() {
  const api = getApi();
  const [texts, setTexts] = useState<LegalTexts | null>(null);
  const [admin, setAdmin] = useState(false);

  useEffect(() => {
    api.getLegal().then(setTexts).catch(() => setTexts({}));
    api.isAdmin().then(setAdmin).catch(() => setAdmin(false));
  }, [api]);

  return (
    <div className="card form" style={{ maxWidth: 760, margin: "0 auto" }}>
      <div className="row" style={{ justifyContent: "space-between" }}>
        <h1 style={{ margin: 0 }}>📄 Rechtliches</h1>
        {admin && (
          <Link href="/admin?tab=legal" className="btn small secondary">
            ✏️ Bearbeiten
          </Link>
        )}
      </div>
      {texts === null ? (
        <p className="muted">…</p>
      ) : (
        LEGAL_KEYS.map((k) => (
          <section key={k} id={k}>
            <h2>{LEGAL_TITLES[k]}</h2>
            {/* reiner Text, Zeilenumbrüche bleiben erhalten – kein HTML */}
            <p style={{ whiteSpace: "pre-wrap" }}>{texts[k] ?? LEGAL_DEFAULTS[k]}</p>
          </section>
        ))
      )}
    </div>
  );
}
