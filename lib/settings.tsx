"use client";

// Die zwei Schalter oben in der Leiste – jedes Gerät merkt sich seine Auswahl.
import { createContext, useContext, useEffect, useState, type ReactNode } from "react";

export const SIMULATIONS = ["rakete", "planeten", "wippe", "stromkreis"] as const;
export type SimulationKey = (typeof SIMULATIONS)[number];

type Settings = {
  /** Schalter 1: Videos in der ganzen App anzeigen */
  showVideos: boolean;
  /** Schalter 2: Kinder-Version = nur Simulation; aus = Simulation + echtes Experiment */
  kidsMode: boolean;
  setShowVideos: (on: boolean) => void;
  setKidsMode: (on: boolean) => void;
};

const KEY = "tpwe-settings";
const SettingsContext = createContext<Settings | null>(null);

export function SettingsProvider({ children }: { children: ReactNode }) {
  const [showVideos, setShowVideosState] = useState(true);
  const [kidsMode, setKidsModeState] = useState(false);

  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(KEY) ?? "{}");
      if (typeof saved.showVideos === "boolean") setShowVideosState(saved.showVideos);
      if (typeof saved.kidsMode === "boolean") setKidsModeState(saved.kidsMode);
    } catch {}
  }, []);

  const persist = (next: { showVideos: boolean; kidsMode: boolean }) => {
    try {
      localStorage.setItem(KEY, JSON.stringify(next));
    } catch {}
  };

  const setShowVideos = (on: boolean) => {
    setShowVideosState(on);
    persist({ showVideos: on, kidsMode });
  };
  const setKidsMode = (on: boolean) => {
    setKidsModeState(on);
    persist({ showVideos, kidsMode: on });
  };

  return (
    <SettingsContext.Provider value={{ showVideos, kidsMode, setShowVideos, setKidsMode }}>{children}</SettingsContext.Provider>
  );
}

export function useSettings() {
  const ctx = useContext(SettingsContext);
  if (!ctx) throw new Error("useSettings outside SettingsProvider");
  return ctx;
}
