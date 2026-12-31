// Versionsverlauf der App – neueste Version zuerst.
// Große Updates: neue Version oben (1.3, 1.4 …); kleine Ergänzungen: Punkt in der aktuellen Version ergänzen.
// Die Startseite zeigt automatisch die neueste Nummer.
type T = { de: string; en: string; ja: string };
export type Release = { version: string; date: string; emoji: string; title: T; items: T[] };

export const CHANGELOG: Release[] = [
  {
    version: "1.2",
    date: "2026-12-31",
    emoji: "🎙️",
    title: { de: "Podcast & Stromkreis-Baukasten", en: "Podcast & circuit kit", ja: "ポッドキャストと電気回路キット" },
    items: [
      { de: "TPWE-Podcast mit eigenem Menüpunkt und Startseiten-Kachel", en: "TPWE podcast with its own menu item and start tile", ja: "メニューとタイルつきのTPWEポッドキャスト" },
      { de: "Schalter „Video anzeigen“ und „Kinder-Version“, Simulation als Bild im Bild", en: "Switches “Show video” and “Kids version”, simulation as picture-in-picture", ja: "「動画を表示」「キッズ版」スイッチ、シミュレーションを小さく表示" },
      { de: "Stromkreis-Baukasten, der sich synchron zum Podcast-Video aufbaut", en: "Circuit kit that builds up in sync with the podcast video", ja: "ポッドキャストの動画に合わせてできあがる電気回路キット" },
      { de: "NPN- und PNP-Transistoren, Widerstände von 10 Ω bis 1 MΩ mit echten Farbringen", en: "NPN and PNP transistors, resistors from 10 Ω to 1 MΩ with real colour bands", ja: "NPN・PNPトランジスタ、本物のカラーコードの抵抗（10Ω〜1MΩ）" },
      { de: "Solarpanel mit Sonnen-Regler", en: "Solar panel with sun slider", ja: "日光スライダーつきソーラーパネル" },
      { de: "Wechselstrom in Zeitlupe – mit Vorlagen: zwei LEDs blinken abwechselnd, Lampe", en: "AC in slow motion – with templates: two LEDs blink in turn, lamp", ja: "スローの交流（テンプレート：交互に光る2つのLED、電球）" },
      { de: "Baukasten speichern: „Meine Schaltungen“, automatisches Zwischenspeichern, als Datei auf ein anderes Gerät", en: "Save the kit: “My circuits”, autosave, as a file to another device", ja: "キットを保存：「わたしの回路」、自動保存、ファイルで別の端末へ" },
      { de: "LEDs in Rot, Grün, Gelb und Blau", en: "LEDs in red, green, yellow and blue", ja: "赤・緑・黄・青のLED" },
      { de: "Admin: Rechtliches bearbeiten, mit Versionsverlauf", en: "Admin: edit legal pages, with version history", ja: "管理画面：法的情報の編集と履歴" },
      { de: "Versionsnummer auf der Startseite und diese Seite „Was ist neu?“", en: "Version number on the start page and this “What's new?” page", ja: "トップページのバージョン番号と、この新着情報ページ" },
    ],
  },
  {
    version: "1.1",
    date: "2026-11-26",
    emoji: "💎",
    title: { de: "TPWE DELUXE", en: "TPWE DELUXE", ja: "TPWE DELUXE" },
    items: [
      { de: "Konten, Erfinder-Ausweis und Bezahlung", en: "Accounts, inventor ID card and payment", ja: "アカウント・発明家カード・支払い" },
      { de: "Bestenliste, Professor Zahnrad, TPWE-Taler und Pinnwand", en: "Leaderboard, Professor Cog, TPWE coins and pinboard", ja: "ランキング・歯車博士・TPWEコイン・掲示板" },
      { de: "Funkraum: Video-Treffen samstags 13:00–13:30 mit Schutzregeln", en: "Radio room: video meetups on Saturdays 13:00–13:30 with safety rules", ja: "無線室：土曜13:00〜13:30のビデオ集会（安全ルールつき）" },
      { de: "DELUXE mit Gutschein-Code freischalten", en: "Unlock DELUXE with a voucher code", ja: "クーポンでDELUXEを開放" },
      { de: "Admin: auf diesem Gerät angemeldet bleiben", en: "Admin: stay signed in on this device", ja: "管理者：この端末でログインしたまま" },
    ],
  },
  {
    version: "1.0",
    date: "2026-10-11",
    emoji: "🎉",
    title: { de: "Die erste TPWE-App", en: "The first TPWE app", ja: "最初のTPWEアプリ" },
    items: [
      { de: "Spielen, Shop, Videos und Admin-Bereich", en: "Play, shop, videos and admin area", ja: "あそぶ・ショップ・動画・管理画面" },
      { de: "Raketen-Start mit Countdown-Stimme", en: "Rocket launch with countdown voice", ja: "カウントダウンつきロケット発射" },
    ],
  },
];

export const CURRENT_VERSION = CHANGELOG[0].version;
