// Versionsverlauf der App – neueste Version zuerst.
// Bei jedem Update oben einen Eintrag ergänzen; die Startseite zeigt automatisch die neueste Nummer.
type T = { de: string; en: string; ja: string };
export type Release = { version: string; date: string; emoji: string; title: T; items: T[] };

export const CHANGELOG: Release[] = [
  {
    version: "1.12",
    date: "2026-12-31",
    emoji: "🚀",
    title: { de: "Versionsnummer & Was ist neu?", en: "Version number & What's new?", ja: "バージョン番号と新着情報" },
    items: [{ de: "Die Startseite zeigt die Versionsnummer – mit diesem Verlauf zum Nachlesen", en: "The start page shows the version number – with this history to read", ja: "トップページにバージョン番号を表示。この履歴も読めるよ" }],
  },
  {
    version: "1.11",
    date: "2026-12-31",
    emoji: "📄",
    title: { de: "Rechtliches im Admin", en: "Legal pages in admin", ja: "管理画面で法的情報" },
    items: [
      { de: "Impressum, AGB, Widerruf und Datenschutz im Admin bearbeiten", en: "Edit imprint, terms, cancellation and privacy in admin", ja: "インプリント・規約・撤回・プライバシーを編集" },
      { de: "Versionsverlauf: alte Fassungen ansehen und wiederherstellen", en: "Version history: view and restore old versions", ja: "履歴：古い版を見る・もどす" },
    ],
  },
  {
    version: "1.10",
    date: "2026-12-31",
    emoji: "☀️",
    title: { de: "Solarpanel", en: "Solar panel", ja: "ソーラーパネル" },
    items: [{ de: "Solarpanel mit Sonnen-Regler im Stromkreis-Baukasten", en: "Solar panel with sun slider in the circuit kit", ja: "日光スライダーつきソーラーパネル" }],
  },
  {
    version: "1.9",
    date: "2026-12-31",
    emoji: "🎚️",
    title: { de: "Widerstandswerte", en: "Resistor values", ja: "抵抗の値" },
    items: [
      { de: "Widerstände von 10 Ω bis 1 MΩ mit echten Farbringen", en: "Resistors from 10 Ω to 1 MΩ with real colour bands", ja: "10Ω〜1MΩの抵抗、本物のカラーコード" },
      { de: "LED-Helligkeit hängt vom Strom ab", en: "LED brightness depends on the current", ja: "LEDの明るさは電流しだい" },
    ],
  },
  {
    version: "1.8",
    date: "2026-12-31",
    emoji: "⚫",
    title: { de: "Transistoren", en: "Transistors", ja: "トランジスタ" },
    items: [
      { de: "NPN- und PNP-Transistoren (Beine C-B-E wie BC547/BC557)", en: "NPN and PNP transistors (legs C-B-E like BC547/BC557)", ja: "NPN・PNPトランジスタ（BC547/BC557と同じC-B-E）" },
      { de: "Bauteile auf der Kabelmitte sind verbunden – wie auf dem Steckbrett", en: "Parts in the middle of a wire are connected – like on a breadboard", ja: "導線の途中にさした部品もつながる" },
    ],
  },
  {
    version: "1.7",
    date: "2026-12-30",
    emoji: "⚡",
    title: { de: "Stromkreis-Baukasten", en: "Circuit kit", ja: "電気回路キット" },
    items: [
      { de: "Batterie, Kabel, Lampe, Schalter, Taster, LED, Motor, Summer, Arduino", en: "Battery, wire, lamp, switch, button, LED, motor, buzzer, Arduino", ja: "電池・導線・電球・スイッチ・ボタン・LED・モーター・ブザー・Arduino" },
      { de: "Die Schaltung baut sich synchron zum Podcast-Video auf", en: "The circuit builds up in sync with the podcast video", ja: "ポッドキャストの動画に合わせて回路ができあがる" },
    ],
  },
  {
    version: "1.6",
    date: "2026-12-30",
    emoji: "🎛️",
    title: { de: "Podcast-Schalter", en: "Podcast switches", ja: "ポッドキャストのスイッチ" },
    items: [
      { de: "Schalter „Video anzeigen“ und „Kinder-Version“", en: "Switches “Show video” and “Kids version”", ja: "「動画を表示」「キッズ版」スイッチ" },
      { de: "Simulation als Bild im Bild über dem echten Experiment", en: "Simulation as picture-in-picture over the real experiment", ja: "本物の実験の上にシミュレーションを小さく表示" },
    ],
  },
  {
    version: "1.5",
    date: "2026-12-30",
    emoji: "🎙️",
    title: { de: "TPWE-Podcast", en: "TPWE podcast", ja: "TPWEポッドキャスト" },
    items: [{ de: "Neuer Menüpunkt und Startseiten-Kachel für Noahs Podcast", en: "New menu item and start tile for Noah's podcast", ja: "ノアのポッドキャストのメニューとタイル" }],
  },
  {
    version: "1.4",
    date: "2026-11-26",
    emoji: "🎟️",
    title: { de: "Gutschein-Codes", en: "Voucher codes", ja: "クーポンコード" },
    items: [
      { de: "DELUXE mit Gutschein-Code freischalten", en: "Unlock DELUXE with a voucher code", ja: "クーポンでDELUXEを開放" },
      { de: "Admin: auf diesem Gerät angemeldet bleiben", en: "Admin: stay signed in on this device", ja: "管理者：この端末でログインしたまま" },
    ],
  },
  {
    version: "1.3",
    date: "2026-10-31",
    emoji: "📡",
    title: { de: "Funkraum", en: "Radio room", ja: "無線室" },
    items: [{ de: "Video-Treffen samstags 13:00–13:30 mit Schutzregeln", en: "Video meetups on Saturdays 13:00–13:30 with safety rules", ja: "土曜13:00〜13:30のビデオ集会（安全ルールつき）" }],
  },
  {
    version: "1.2",
    date: "2026-10-31",
    emoji: "🏆",
    title: { de: "DELUXE-Extras", en: "DELUXE extras", ja: "DELUXEのおまけ" },
    items: [{ de: "Bestenliste, Professor Zahnrad, TPWE-Taler und Pinnwand", en: "Leaderboard, Professor Cog, TPWE coins and pinboard", ja: "ランキング・歯車博士・TPWEコイン・掲示板" }],
  },
  {
    version: "1.1",
    date: "2026-10-31",
    emoji: "💎",
    title: { de: "TPWE DELUXE", en: "TPWE DELUXE", ja: "TPWE DELUXE" },
    items: [{ de: "Konten, Erfinder-Ausweis und Bezahlung", en: "Accounts, inventor ID card and payment", ja: "アカウント・発明家カード・支払い" }],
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
