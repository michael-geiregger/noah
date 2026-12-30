"use client";

import { useI18n, type DictKey } from "@/lib/i18n";

/** Ein beschrifteter An/Aus-Schalter */
export function Toggle({ icon, label, sub, on, onChange }: { icon: string; label: DictKey; sub: DictKey; on: boolean; onChange: (on: boolean) => void }) {
  const { t } = useI18n();
  return (
    <div className="switch-row">
      <span style={{ fontSize: "1.5rem" }} aria-hidden>
        {icon}
      </span>
      <span style={{ flex: 1, minWidth: 0 }}>
        <strong>{t(label)}</strong>
        <span className="muted" style={{ display: "block", fontSize: "0.85rem" }}>{t(sub)}</span>
      </span>
      <button role="switch" aria-checked={on} aria-label={t(label)} className={`toggle ${on ? "on" : ""}`} onClick={() => onChange(!on)}>
        <span className="knob" />
        <span className="toggle-text">{on ? t("setOn") : t("setOff")}</span>
      </button>
    </div>
  );
}
