"use client";

import { useEffect, useRef, useState } from "react";
import { useI18n, type DictKey } from "@/lib/i18n";
import { useSettings } from "@/lib/settings";

/** 🎛️-Knopf oben: öffnet die zwei Schalter (Videos, Kinder-Version). */
export function SwitchPanel() {
  const { t } = useI18n();
  const { showVideos, kidsMode, setShowVideos, setKidsMode } = useSettings();
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);

  // Schließen bei Klick daneben oder Escape
  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      if (box.current && !box.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div className="switch-panel" ref={box}>
      <button
        className={`account-btn ${open ? "active" : ""}`}
        onClick={() => setOpen(!open)}
        aria-expanded={open}
        aria-label={t("setTitle")}
        title={t("setTitle")}
      >
        🎛️
      </button>
      {open && (
        <div className="switch-pop" role="dialog" aria-label={t("setTitle")}>
          <Switch icon="🎥" label="setVideos" sub="setVideosSub" on={showVideos} onChange={setShowVideos} />
          <Switch icon="🧒" label="setKids" sub="setKidsSub" on={kidsMode} onChange={setKidsMode} />
        </div>
      )}
    </div>
  );
}

function Switch({ icon, label, sub, on, onChange }: { icon: string; label: DictKey; sub: DictKey; on: boolean; onChange: (on: boolean) => void }) {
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
