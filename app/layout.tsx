import type { Metadata, Viewport } from "next";
import "./globals.css";
import { I18nProvider } from "@/lib/i18n";
import { SettingsProvider } from "@/lib/settings";
import { TopBar } from "@/components/TopBar";
import { Footer } from "@/components/Footer";

export const metadata: Metadata = {
  title: "TPWE – Noahs Erfinder-Welt",
  description: "Technik, Physik, Wissenschaft und Erfindungen – die App von Noah.",
  manifest: "/manifest.webmanifest",
  appleWebApp: { capable: true, title: "TPWE", statusBarStyle: "default" },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#fffbe3",
};

// Setzt Hell/Dunkel vor dem ersten Zeichnen, damit nichts aufblitzt.
const themeScript = `try{var t=localStorage.getItem('tpwe-theme');if(!t)t=matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light';document.documentElement.dataset.theme=t}catch(e){}`;
// ?embed=1: Seite ohne Leiste/Fußzeile, z. B. die Simulation im Podcast-Video
const embedScript = `try{if(/[?&]embed=1/.test(location.search))document.documentElement.dataset.embed="1"}catch(e){}`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="de" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
        <script dangerouslySetInnerHTML={{ __html: embedScript }} />
      </head>
      <body>
        <I18nProvider>
          <SettingsProvider>
          <TopBar />
          <main className="container">{children}</main>
          <Footer />
          </SettingsProvider>
        </I18nProvider>
      </body>
    </html>
  );
}
