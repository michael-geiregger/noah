"use client";

import { useState } from "react";
import { PROFESSOR_ENABLED } from "@/lib/features";
import { getApi, type Challenge, type GameName, type Reward } from "@/lib/data";
import { useI18n } from "@/lib/i18n";
import { useData } from "@/lib/useData";

type Sub = "codes" | "challenges" | "taler" | "board" | "professor";

export function AdminDeluxe() {
  const { t } = useI18n();
  const [sub, setSub] = useState<Sub>("codes");
  const subs: { key: Sub; label: string }[] = [
    { key: "codes", label: `🎟️ ${t("admCodes")}` },
    { key: "challenges", label: `🎯 ${t("admChallenges")}` },
    { key: "taler", label: `🪙 ${t("admTalerShop")}` },
    { key: "board", label: `📌 ${t("admBoard")}` },
    ...(PROFESSOR_ENABLED ? [{ key: "professor" as const, label: `🤖 ${t("admProfessor")}` }] : []),
  ];
  return (
    <>
      <div className="tabs">
        {subs.map((s) => (
          <button key={s.key} className={sub === s.key ? "on" : ""} onClick={() => setSub(s.key)} style={{ fontSize: "0.9rem" }}>
            {s.label}
          </button>
        ))}
      </div>
      {sub === "codes" && <Codes />}
      {sub === "challenges" && <Challenges />}
      {sub === "taler" && <TalerShop />}
      {sub === "board" && <Board />}
      {sub === "professor" && <Professor />}
    </>
  );
}

// Ohne verwechselbare Zeichen (0/O, 1/I/L)
const CODE_ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";

function randomCode() {
  const bytes = new Uint8Array(8);
  crypto.getRandomValues(bytes);
  const chars = [...bytes].map((b) => CODE_ALPHABET[b % CODE_ALPHABET.length]).join("");
  return `TPWE-${chars.slice(0, 4)}-${chars.slice(4)}`;
}

function Codes() {
  const { t, lang } = useI18n();
  const api = getApi();
  const { data, reload } = useData(() => api.listPromoCodes());
  const [note, setNote] = useState("");
  const [uses, setUses] = useState(1);
  const [expires, setExpires] = useState("");
  const [copied, setCopied] = useState<string | null>(null);
  const [error, setError] = useState(false);

  const create = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(false);
    try {
      await api.createPromoCode({
        code: randomCode(),
        note: note.trim() || null,
        max_uses: Math.min(1000, Math.max(1, uses || 1)),
        expires_at: expires ? new Date(`${expires}T23:59:59`).toISOString() : null,
      });
      setNote("");
      setUses(1);
      setExpires("");
      reload();
    } catch {
      setError(true);
    }
  };

  const copy = async (code: string) => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(code);
      setTimeout(() => setCopied(null), 1500);
    } catch {}
  };

  const now = new Date().toISOString();
  return (
    <div className="form">
      <form className="card form" onSubmit={create}>
        <h2 style={{ margin: 0 }}>🎟️ {t("admNewCode")}</h2>
        <div className="row">
          <label className="field" style={{ flex: "2 1 200px" }}>
            {t("admCodeNote")}
            <input value={note} onChange={(e) => setNote(e.target.value)} maxLength={100} />
          </label>
          <label className="field" style={{ flex: "1 1 110px" }}>
            {t("admCodeUses")}
            <input type="number" min={1} max={1000} value={uses} onChange={(e) => setUses(Number(e.target.value))} />
          </label>
          <label className="field" style={{ flex: "1 1 160px" }}>
            {t("admCodeExpires")}
            <input type="date" value={expires} onChange={(e) => setExpires(e.target.value)} />
          </label>
        </div>
        <div>
          <button className="btn yellow">✨ {t("admNewCode")}</button>
        </div>
        {error && <p className="err">{t("errorGeneric")}</p>}
      </form>

      {data && data.length === 0 && <p className="muted">{t("admNoCodes")}</p>}
      <div className="list">
        {data?.map((c) => {
          const expired = !!c.expires_at && c.expires_at < now;
          const usedUp = c.uses >= c.max_uses;
          return (
            <div key={c.code} className="card list-item" style={{ opacity: c.active && !expired && !usedUp ? 1 : 0.6 }}>
              <div className="grow">
                <code className="promo-code">{c.code}</code>
                <div className="muted" style={{ fontSize: "0.9rem" }}>
                  {c.note && `${c.note} · `}
                  {c.uses}/{c.max_uses} {t("admCodeUsed")}
                  {c.expires_at && ` · ⏳ ${new Date(c.expires_at).toLocaleDateString(lang)}`}
                  {expired && ` · ${t("admCodeExpired")}`}
                  {!c.active && ` · 🙈 ${t("hidden")}`}
                </div>
              </div>
              <button className="btn small" onClick={() => copy(c.code)}>
                {copied === c.code ? t("admCodeCopied") : `📋 ${t("admCodeCopy")}`}
              </button>
              <button
                className="btn small secondary"
                onClick={async () => {
                  await api.setPromoCodeActive(c.code, !c.active);
                  reload();
                }}
              >
                {c.active ? t("admCodeOff") : t("admCodeOn")}
              </button>
              <button
                className="btn small danger"
                onClick={async () => {
                  if (!confirm(t("confirmDelete"))) return;
                  await api.deletePromoCode(c.code);
                  reload();
                }}
              >
                🗑️
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}

/** Namen der Mitglieder für Anzeigen (id → "🤖 Lena") */
function useMemberNames() {
  const { data } = useData(() => getApi().listMembers());
  return (id: string) => {
    const m = data?.find((x) => x.id === id);
    return m ? `${m.avatar} ${m.display_name}` : "…";
  };
}

const toLocalInput = (iso: string) => {
  const d = new Date(iso);
  d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
  return d.toISOString().slice(0, 16);
};

function Challenges() {
  const { t, lang } = useI18n();
  const api = getApi();
  const { data, reload } = useData(() => api.listChallenges());
  const [edit, setEdit] = useState<Partial<Challenge> | null>(null);

  const startNew = () => {
    const start = new Date();
    start.setHours(0, 0, 0, 0);
    const end = new Date(start.getTime() + 7 * 24 * 3600 * 1000);
    setEdit({ title: "", game: "rocket", prize: "", starts_at: start.toISOString(), ends_at: end.toISOString() });
  };

  if (edit)
    return (
      <form
        className="card form"
        onSubmit={async (e) => {
          e.preventDefault();
          await api.saveChallenge(edit);
          setEdit(null);
          reload();
        }}
      >
        <label className="field">
          {t("fTitle")}
          <input value={edit.title ?? ""} onChange={(e) => setEdit({ ...edit, title: e.target.value })} required placeholder="Mond-Woche 🌕" />
        </label>
        <div className="row">
          <label className="field" style={{ flex: 1 }}>
            {t("admGame")}
            <select value={edit.game} onChange={(e) => setEdit({ ...edit, game: e.target.value as GameName })}>
              <option value="rocket">🚀 {t("gameRocket")}</option>
              <option value="quiz">❓ {t("gameQuiz")}</option>
            </select>
          </label>
          <label className="field" style={{ flex: 2 }}>
            🎁 {t("chPrize")}
            <input value={edit.prize ?? ""} onChange={(e) => setEdit({ ...edit, prize: e.target.value })} />
          </label>
        </div>
        <div className="row">
          <label className="field" style={{ flex: 1 }}>
            {t("admStart")}
            <input type="datetime-local" value={toLocalInput(edit.starts_at!)} onChange={(e) => setEdit({ ...edit, starts_at: new Date(e.target.value).toISOString() })} required />
          </label>
          <label className="field" style={{ flex: 1 }}>
            {t("admEnd")}
            <input type="datetime-local" value={toLocalInput(edit.ends_at!)} onChange={(e) => setEdit({ ...edit, ends_at: new Date(e.target.value).toISOString() })} required />
          </label>
        </div>
        <details className="translations">
          <summary>🌍 {t("fTranslations")}</summary>
          <label className="field">
            {t("fTitle")} (English)
            <input value={edit.title_en ?? ""} onChange={(e) => setEdit({ ...edit, title_en: e.target.value })} />
          </label>
          <label className="field">
            {t("fTitle")} (日本語)
            <input value={edit.title_ja ?? ""} onChange={(e) => setEdit({ ...edit, title_ja: e.target.value })} />
          </label>
        </details>
        <div className="row">
          <button className="btn">💾 {t("save")}</button>
          <button type="button" className="btn secondary" onClick={() => setEdit(null)}>
            {t("cancel")}
          </button>
        </div>
      </form>
    );

  const now = new Date().toISOString();
  return (
    <div className="form">
      <div>
        <button className="btn yellow" onClick={startNew}>
          ➕ {t("admNewChallenge")}
        </button>
      </div>
      <div className="list">
        {data?.map((c) => (
          <div key={c.id} className="card list-item">
            <div className="thumb">{c.game === "rocket" ? "🚀" : "❓"}</div>
            <div className="grow">
              <strong>{c.title}</strong> {c.starts_at <= now && now < c.ends_at && <span className="pill">🟢 live</span>}
              <div className="muted" style={{ fontSize: "0.9rem" }}>
                {new Date(c.starts_at).toLocaleString(lang)} – {new Date(c.ends_at).toLocaleString(lang)}
                {c.prize && ` · 🎁 ${c.prize}`}
              </div>
            </div>
            <button className="btn small" onClick={() => setEdit(c)}>
              ✏️ {t("edit")}
            </button>
            <button
              className="btn small danger"
              onClick={async () => {
                if (!confirm(t("confirmDelete"))) return;
                await api.deleteChallenge(c.id);
                reload();
              }}
            >
              🗑️
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}

function TalerShop() {
  const { t, lang } = useI18n();
  const api = getApi();
  const name = useMemberNames();
  const { data, reload } = useData(async () => {
    const [rewards, redemptions] = await Promise.all([api.listRewards(true), api.listRedemptions()]);
    return { rewards, redemptions };
  });
  const [edit, setEdit] = useState<Partial<Reward> | null>(null);

  return (
    <div className="form">
      <h2>🎁 {t("talerRewards")}</h2>
      {edit ? (
        <form
          className="card form"
          onSubmit={async (e) => {
            e.preventDefault();
            await api.saveReward({ ...edit, cost: Math.max(1, Number(edit.cost) || 1) });
            setEdit(null);
            reload();
          }}
        >
          <div className="row">
            <label className="field" style={{ flex: 3 }}>
              {t("fTitle")}
              <input value={edit.title ?? ""} onChange={(e) => setEdit({ ...edit, title: e.target.value })} required />
            </label>
            <label className="field" style={{ flex: 1 }}>
              Emoji
              <input value={edit.emoji ?? ""} onChange={(e) => setEdit({ ...edit, emoji: e.target.value })} maxLength={8} />
            </label>
            <label className="field" style={{ flex: 1 }}>
              🪙 {t("admCost")}
              <input type="number" min={1} value={edit.cost ?? 10} onChange={(e) => setEdit({ ...edit, cost: Number(e.target.value) })} />
            </label>
          </div>
          <label className="row" style={{ fontWeight: 700 }}>
            <input type="checkbox" checked={!!edit.active} onChange={(e) => setEdit({ ...edit, active: e.target.checked })} />
            {t("admActive")}
          </label>
          <details className="translations">
            <summary>🌍 {t("fTranslations")}</summary>
            <label className="field">
              {t("fTitle")} (English)
              <input value={edit.title_en ?? ""} onChange={(e) => setEdit({ ...edit, title_en: e.target.value })} />
            </label>
            <label className="field">
              {t("fTitle")} (日本語)
              <input value={edit.title_ja ?? ""} onChange={(e) => setEdit({ ...edit, title_ja: e.target.value })} />
            </label>
          </details>
          <div className="row">
            <button className="btn">💾 {t("save")}</button>
            <button type="button" className="btn secondary" onClick={() => setEdit(null)}>
              {t("cancel")}
            </button>
          </div>
        </form>
      ) : (
        <div>
          <button className="btn yellow" onClick={() => setEdit({ title: "", emoji: "🎁", cost: 20, active: true })}>
            ➕ {t("admNewReward")}
          </button>
        </div>
      )}
      <div className="list">
        {data?.rewards.map((r) => (
          <div key={r.id} className="card list-item" style={{ opacity: r.active ? 1 : 0.6 }}>
            <div className="thumb">{r.emoji}</div>
            <div className="grow">
              <strong>{r.title}</strong> <span className="muted">· 🪙 {r.cost}</span> {!r.active && <span className="pill">🙈 {t("hidden")}</span>}
            </div>
            <button className="btn small" onClick={() => setEdit(r)}>
              ✏️
            </button>
            <button
              className="btn small danger"
              onClick={async () => {
                if (!confirm(t("confirmDelete"))) return;
                await api.deleteReward(r.id);
                reload();
              }}
            >
              🗑️
            </button>
          </div>
        ))}
      </div>

      <h2 className="section-title">📜 {t("admRedemptions")}</h2>
      {data?.redemptions.length === 0 && <p className="muted">{t("admNoRedemptions")}</p>}
      <div className="list">
        {data?.redemptions.map((r) => (
          <div key={r.id} className="card list-item">
            <div className="grow">
              <strong>{r.reward_title}</strong> <span className="muted">· 🪙 {r.cost}</span>
              <div className="muted" style={{ fontSize: "0.9rem" }}>
                {name(r.user_id)} · {new Date(r.created_at).toLocaleString(lang)}
              </div>
            </div>
            {r.status === "neu" ? (
              <>
                <button
                  className="btn small"
                  onClick={async () => {
                    await api.setRedemptionStatus(r.id, "erledigt");
                    reload();
                  }}
                >
                  ✅ {t("admDone")}
                </button>
                <button
                  className="btn small secondary"
                  onClick={async () => {
                    await api.setRedemptionStatus(r.id, "abgelehnt");
                    reload();
                  }}
                >
                  ↩️ {t("admDecline")}
                </button>
              </>
            ) : (
              <span className="pill">{r.status === "erledigt" ? `✅ ${t("talerStatusErledigt")}` : `↩️ ${t("talerStatusAbgelehnt")}`}</span>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

function Board() {
  const { t, lang } = useI18n();
  const api = getApi();
  const { data, reload } = useData(() => api.listBoardPosts());
  if (data && data.length === 0) return <div className="card">{t("pinEmpty")}</div>;
  return (
    <div className="list">
      {data?.map((p) => (
        <div key={p.id} className="card form" style={{ gap: 6 }}>
          <div className="row" style={{ justifyContent: "space-between" }}>
            <strong>
              {p.author_avatar} {p.author_name}
            </strong>
            <span className="muted">{new Date(p.created_at).toLocaleString(lang)}</span>
          </div>
          <p style={{ margin: 0, whiteSpace: "pre-wrap", overflowWrap: "anywhere" }}>{p.text}</p>
          <div className="row">
            {!p.approved && <span className="pill">⏳ {t("waiting")}</span>}
            <button
              className={`btn small ${p.approved ? "secondary" : ""}`}
              onClick={async () => {
                await api.setBoardPostApproved(p.id, !p.approved);
                reload();
              }}
            >
              {p.approved ? `🙈 ${t("unapprove")}` : `✅ ${t("approve")}`}
            </button>
            <button
              className="btn small danger"
              onClick={async () => {
                if (!confirm(t("confirmDelete"))) return;
                await api.deleteBoardPost(p.id);
                reload();
              }}
            >
              🗑️
            </button>
          </div>
        </div>
      ))}
    </div>
  );
}

function Professor() {
  const { t, lang } = useI18n();
  const name = useMemberNames();
  const { data } = useData(() => getApi().listAiQuestions());
  if (data && data.length === 0) return <div className="card">{t("admNoQuestions")}</div>;
  return (
    <div className="list">
      {data?.map((q) => (
        <details key={q.id} className="card">
          <summary style={{ cursor: "pointer" }}>
            <strong>{q.question}</strong>
            <div className="muted" style={{ fontSize: "0.85rem" }}>
              {name(q.user_id)} · {new Date(q.created_at).toLocaleString(lang)} · {q.lang.toUpperCase()}
            </div>
          </summary>
          <p style={{ whiteSpace: "pre-wrap", marginBottom: 0 }}>⚙️ {q.answer}</p>
        </details>
      ))}
    </div>
  );
}
