import type { SteamCategory } from "@/types/steam";

// Verifizierte Steam-Kategorie-IDs
const CATEGORY_MAP: Record<number, { en: string; de: string }> = {
  1: { en: "Multi-player", de: "Mehrspieler" },
  2: { en: "Single-player", de: "Einzelspieler" },
  9: { en: "Co-op", de: "Koop" },
  36: { en: "Online PvP", de: "Online-PvP" },
  37: { en: "Shared/Split Screen PvP", de: "Geteilter Bildschirm PvP" },
  38: { en: "Online Co-op", de: "Online-Koop" },
  39: { en: "Shared/Split Screen Co-op", de: "Geteilter Bildschirm Koop" },
  47: { en: "LAN Co-op", de: "LAN-Koop" },
  48: { en: "LAN PvP", de: "LAN-PvP" },
  49: { en: "PvP", de: "PvP" },
  24: { en: "Shared/Split Screen", de: "Geteilter Bildschirm" },
  27: { en: "Cross-Platform Multiplayer", de: "Plattformuebergreifender Mehrspieler" },
  20: { en: "MMORPG", de: "MMORPG" },
  22: { en: "Steam Achievements", de: "Steam-Erfolge" },
  23: { en: "Steam Cloud", de: "Steam Cloud" },
  28: { en: "Full controller support", de: "Volle Controllerunterstuetzung" },
  29: { en: "Steam Trading Cards", de: "Steam-Sammelkarten" },
  56: { en: "Full controller support", de: "Volle Controllerunterstuetzung" },
  57: { en: "Partial Controller Support", de: "Teilweise Controllerunterstuetzung" },
};

export function getCategoryDescription(id: number): SteamCategory {
  const mapped = CATEGORY_MAP[id];
  if (mapped) {
    return { id, description: mapped.de };
  }
  return { id, description: `Kategorie ${id}` };
}

export function normalizeCategories(categories: SteamCategory[]): SteamCategory[] {
  return categories.map((c) => {
    const mapped = CATEGORY_MAP[c.id];
    if (mapped) {
      return { id: c.id, description: mapped.de };
    }
    // Falsche ID ueberschreibt nicht korrekten Beschreibungstext
    if (c.description && c.description.length > 0 && c.id > 0) {
      return { id: c.id, description: c.description };
    }
    return { id: c.id, description: `Kategorie ${c.id}` };
  });
}

// Wichtige Kategorie-IDs fuer Scoring
export const CATEGORY_IDS = {
  ONLINE_COOP: 38,
  SHARED_SPLIT_SCREEN_COOP: 39,
  SHARED_SPLIT_SCREEN_PVP: 37,
  PVP: 49,
  ONLINE_PVP: 36,
  SINGLE_PLAYER: 2,
  MULTI_PLAYER: 1,
  LAN_COOP: 47,
  LAN_PVP: 48,
} as const;

export function hasCategory(categories: SteamCategory[], id: number): boolean {
  return categories.some((c) => c.id === id);
}
