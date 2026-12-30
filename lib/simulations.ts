import type { DictKey } from "./i18n";

/** Die Simulationen, die zu einer Podcast-Folge gehören können */
export const SIM_INFO: Record<string, { href: string; icon: string; label: DictKey }> = {
  rakete: { href: "/spielen/rakete", icon: "🚀", label: "simRocket" },
  planeten: { href: "/spielen/planeten", icon: "🪐", label: "simGravity" },
  wippe: { href: "/spielen/wippe", icon: "⚖️", label: "simLever" },
  stromkreis: { href: "/spielen/stromkreis", icon: "💡", label: "simCircuit" },
};
