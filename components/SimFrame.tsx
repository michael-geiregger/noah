"use client";

import { useI18n } from "@/lib/i18n";
import { SIM_INFO } from "@/lib/simulations";

/** Eine Simulation der App, eingebettet (groß oder als Mini-Bild in der Ecke). */
export function SimFrame({ sim, mini, onToggle }: { sim: string; mini?: boolean; onToggle?: () => void }) {
  const { t } = useI18n();
  const info = SIM_INFO[sim];
  if (!info) return null;
  return (
    <div className={mini ? "sim-pip" : "sim-full"}>
      <iframe src={`${info.href}?embed=1`} title={`${info.icon} ${t(info.label)}`} loading="lazy" />
      {onToggle && (
        <button type="button" className="sim-size-btn" onClick={onToggle} aria-label={mini ? t("podSimBigger") : t("podSimSmaller")}>
          {mini ? `⤢ ${t("podSimBigger")}` : `⤡ ${t("podSimSmaller")}`}
        </button>
      )}
    </div>
  );
}
