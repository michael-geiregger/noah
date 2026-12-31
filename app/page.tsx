"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { CHANGELOG, CURRENT_VERSION } from "@/lib/changelog";
import { Tile } from "@/components/Tile";
import { useI18n } from "@/lib/i18n";
import { useAccount } from "@/lib/useAccount";

export default function Home() {
  const { t, lang } = useI18n();
  const { isDeluxe } = useAccount();
  // "Neu"-Punkt, solange die neueste Version noch nicht angeschaut wurde
  const [unseen, setUnseen] = useState(false);
  useEffect(() => {
    try {
      setUnseen(localStorage.getItem("tpwe-seen-version") !== CURRENT_VERSION);
    } catch {}
  }, []);

  return (
    <>
      <section className="hero">
        <span className="badge">{t("appLong")}</span>
        <h1>{t("welcome")}</h1>
        <p>{t("welcomeSub")}</p>
      </section>

      <div className="grid-4">
        <Tile href="/spielen" icon="🎮" title={t("navPlay")} sub={t("tilePlay")} variant="blue" big />
        <Tile href="/shop" icon="🛒" title={t("navShop")} sub={t("tileShop")} variant="yellow" big />
        <Tile href="/videos" icon="🎬" title={t("navVideos")} sub={t("tileVideos")} variant="blue" big />
        <Tile href="/podcast" icon="🎙️" title={t("navPodcast")} sub={t("tilePodcast")} variant="yellow" big />
      </div>

      <Link href="/deluxe" className="deluxe-banner">
        <span className="icon">💎</span>
        <span style={{ flex: 1 }}>
          <span className="title">TPWE DELUXE</span>
          <span className="sub">{isDeluxe ? t("dlxHub") : t("dlxBannerSub")}</span>
        </span>
        <span className="btn yellow">{isDeluxe ? `${t("open")} →` : t("dlxBuy")}</span>
      </Link>

      <Link href="/neu" className="version-badge" aria-label={`${t("verVersion")} ${CURRENT_VERSION} – ${t("verTitle")}`}>
        <span aria-hidden>🚀</span>
        <strong>
          {t("verVersion")} {CURRENT_VERSION}
        </strong>
        <span className="muted">· {CHANGELOG[0].title[lang]}</span>
        {unseen && <span className="version-new">{t("verNew")}</span>}
        <span aria-hidden>→</span>
      </Link>
    </>
  );
}
