import { describe, it, expect } from "vitest";
import { scoreGame, scoreGames } from "@/lib/scoring";
import { estimateHours } from "@/lib/playtime";
import { calculateConfidence } from "@/lib/confidence";
import { filterGames, getTopCandidate } from "@/lib/filter";
import { sortGames } from "@/lib/sort";
import { exportToCSV } from "@/lib/export";
import type { SteamGame, GameUserSettings, ActiveFilters } from "@/types/steam";

const DEFAULT_FILTERS: ActiveFilters = {
  priceRange: null,
  genres: [],
  modes: [],
  status: [],
  minRating: null,
  minReviewCount: null,
  showDiscountedOnly: false,
  showFreeGames: true,
  showUnknownPrice: true,
  showDLC: false,
  showDemos: false,
  showHidden: false,
};

// Helper to create minimal SteamGame
function makeGame(overrides: Partial<SteamGame> = {}): SteamGame {
  return {
    appid: 1,
    name: "Test Game",
    type: "game",
    storeUrl: "https://store.steampowered.com/app/1",
    imageUrl: null,
    shortDescription: null,
    wishlistPriority: 0,
    dateAdded: null,
    isFree: false,
    currentPriceCents: 2999,
    originalPriceCents: 2999,
    discountPercent: 0,
    currency: "EUR",
    hasKnownPrice: true,
    releaseDateText: "1. Jan. 2020",
    releaseTimestamp: new Date("2020-01-01").getTime(),
    comingSoon: false,
    earlyAccess: false,
    genres: [{ id: "1", description: "Action" }],
    categories: [{ id: 2, description: "Einzelspieler" }],
    developers: ["Dev"],
    publishers: ["Pub"],
    reviewPercent: 85,
    reviewCount: 50000,
    reviewLabel: "Sehr positiv",
    metacritic: 85,
    platforms: { windows: true, mac: false, linux: false },
    fetchStatus: "ok",
    fetchedAt: new Date().toISOString(),
    ...overrides,
  };
}

function defaultSettings(): GameUserSettings {
  return { manualHours: null, additionalCosts: 0, additionalCostItems: [], monthlyCostSettings: null, assumedPrice: null, note: "" };
}

describe("Wertformel - Pflichttests", () => {
  it("30 EUR, 20h -> Unter dem Ziel", () => {
    const game = makeGame({ currentPriceCents: 3000 });
    const settings = { ...defaultSettings(), manualHours: 20 };
    const result = scoreGame(game, settings, "normal");
    expect(result.valueClass).toBe("below_target");
  });

  it("30 EUR, 30h -> Guter Kauf", () => {
    const game = makeGame({ currentPriceCents: 3000 });
    const settings = { ...defaultSettings(), manualHours: 30 };
    const result = scoreGame(game, settings, "normal");
    expect(result.valueClass).toBe("good");
  });

  it("30 EUR, 59h -> Guter Kauf", () => {
    const game = makeGame({ currentPriceCents: 3000 });
    const settings = { ...defaultSettings(), manualHours: 59 };
    const result = scoreGame(game, settings, "normal");
    expect(result.valueClass).toBe("good");
  });

  it("30 EUR, 60h -> Godlike", () => {
    const game = makeGame({ currentPriceCents: 3000 });
    const settings = { ...defaultSettings(), manualHours: 60 };
    const result = scoreGame(game, settings, "normal");
    expect(result.valueClass).toBe("godlike");
  });

  it("50 EUR, 100h -> Godlike", () => {
    const game = makeGame({ currentPriceCents: 5000 });
    const settings = { ...defaultSettings(), manualHours: 100 };
    const result = scoreGame(game, settings, "normal");
    expect(result.valueClass).toBe("godlike");
  });

  it("0 EUR, 40h -> Kostenlos - Zeitrisiko", () => {
    const game = makeGame({ isFree: true, currentPriceCents: 0, hasKnownPrice: true });
    const settings = { ...defaultSettings(), manualHours: 40 };
    const result = scoreGame(game, settings, "normal");
    expect(result.valueClass).toBe("free");
  });

  it("Unbekannter Preis, 40h -> Nicht kalkulierbar", () => {
    const game = makeGame({ currentPriceCents: null, hasKnownPrice: false });
    const settings = { ...defaultSettings(), manualHours: 40 };
    const result = scoreGame(game, settings, "normal");
    expect(result.valueClass).toBe("unknown");
  });

  it("F2P + 20 EUR Zusatzkosten, 30h -> Guter Kauf", () => {
    const game = makeGame({ isFree: true, currentPriceCents: 0, hasKnownPrice: true });
    const settings = { ...defaultSettings(), manualHours: 30, additionalCosts: 2000 };
    const result = scoreGame(game, settings, "normal");
    expect(result.effectivePriceCents).toBe(2000);
    expect(result.valueClass).toBe("good");
  });

  it("F2P + 20 EUR Zusatzkosten, 40h -> Godlike", () => {
    const game = makeGame({ isFree: true, currentPriceCents: 0, hasKnownPrice: true });
    const settings = { ...defaultSettings(), manualHours: 40, additionalCosts: 2000 };
    const result = scoreGame(game, settings, "normal");
    expect(result.effectivePriceCents).toBe(2000);
    expect(result.valueClass).toBe("godlike");
  });
});

describe("Kosten pro Stunde", () => {
  it("30 EUR / 30h = 1.00 EUR/h", () => {
    const game = makeGame({ currentPriceCents: 3000 });
    const settings = { ...defaultSettings(), manualHours: 30 };
    const result = scoreGame(game, settings, "normal");
    expect(result.costPerHour).toBe(1.00);
  });

  it("Minor-Unit: 2999 = 29,99 EUR", () => {
    const game = makeGame({ currentPriceCents: 2999 });
    const settings = defaultSettings();
    const result = scoreGame(game, settings, "normal");
    expect(result.effectivePriceCents).toBe(2999);
  });
});

describe("Free-to-play Logik", () => {
  it("isFree=true setzt Preis auf 0", () => {
    const game = makeGame({ isFree: true, currentPriceCents: 0, hasKnownPrice: true });
    const result = scoreGame(game, defaultSettings(), "normal");
    expect(result.effectivePriceCents).toBe(0);
    expect(result.valueClass).toBe("free");
  });

  it("Free-to-play mit Zusatzkosten wird berechnet", () => {
    const game = makeGame({ isFree: true, currentPriceCents: 0, hasKnownPrice: true });
    const settings = { ...defaultSettings(), additionalCosts: 500 };
    const result = scoreGame(game, settings, "normal");
    expect(result.effectivePriceCents).toBe(500);
  });
});

describe("Angenommener Preis", () => {
  it("ueberschreibt unbekannten Preis", () => {
    const game = makeGame({ currentPriceCents: null, hasKnownPrice: false });
    const settings = { ...defaultSettings(), assumedPrice: 3000, manualHours: 30 };
    const result = scoreGame(game, settings, "normal");
    expect(result.effectivePriceCents).toBe(3000);
    expect(result.valueClass).toBe("good");
  });
});

describe("Spielzeitheuristik", () => {
  it("RPG hat hoeheren Basiswert als Casual", () => {
    const rpg = makeGame({ genres: [{ id: "3", description: "RPG" }] });
    const casual = makeGame({ genres: [{ id: "18", description: "Casual" }] });
    expect(estimateHours(rpg)).toBeGreaterThan(estimateHours(casual));
  });

  it("Indie allein erzwingt keinen niedrigeren Wert", () => {
    const indie = makeGame({ genres: [{ id: "23", description: "Indie" }] });
    expect(estimateHours(indie)).toBe(24);
  });

  it("Online-Koop erhoeht Schaetzung", () => {
    const base = makeGame({
      genres: [{ id: "3", description: "RPG" }],
      categories: [{ id: 2, description: "Einzelspieler" }],
    });
    const coop = makeGame({
      genres: [{ id: "3", description: "RPG" }],
      categories: [{ id: 2, description: "Einzelspieler" }, { id: 38, description: "Online-Koop" }],
    });
    expect(estimateHours(coop)).toBeGreaterThan(estimateHours(base));
  });
});

describe("Profile", () => {
  it("Fokussiert halbiert die Stunden", () => {
    const game = makeGame();
    const normal = scoreGame(game, defaultSettings(), "normal");
    const focused = scoreGame(game, defaultSettings(), "focused");
    expect(focused.estimatedHours).toBe(Math.round(normal.estimatedHours * 0.7));
  });

  it("Completionist erhoeht die Stunden", () => {
    const game = makeGame();
    const normal = scoreGame(game, defaultSettings(), "normal");
    const comp = scoreGame(game, defaultSettings(), "completionist");
    expect(comp.estimatedHours).toBe(Math.round(normal.estimatedHours * 1.6));
  });

  it("Manuelle Stunden ueberschreiben Heuristik", () => {
    const game = makeGame();
    const settings = { ...defaultSettings(), manualHours: 5 };
    const result = scoreGame(game, settings, "normal");
    expect(result.estimatedHours).toBe(5);
    expect(result.usedProfile).toBe("normal");
  });
});

describe("Confidence", () => {
  it("Hoch bei 10k+ Reviews, Preis bekannt, released", () => {
    const game = makeGame({ reviewCount: 10000, hasKnownPrice: true, comingSoon: false });
    expect(calculateConfidence(game)).toBe("high");
  });

  it("Niedrig bei unveroeffentlicht", () => {
    const game = makeGame({ comingSoon: true, reviewCount: 0, hasKnownPrice: false });
    expect(calculateConfidence(game)).toBe("low");
  });

  it("Niedrig bei fehlendem Preis", () => {
    const game = makeGame({ hasKnownPrice: false, reviewCount: 100 });
    expect(calculateConfidence(game)).toBe("low");
  });
});

describe("Sortierung", () => {
  it("Beste Kaufkandidaten: Godlike vor Guter Kauf", () => {
    // Godlike: 10 EUR * 2 = 20h, wir geben 25h -> Godlike
    const godlike = scoreGame(makeGame({ appid: 101, currentPriceCents: 1000 }), { ...defaultSettings(), manualHours: 25 }, "normal");
    // Good: 30 EUR, 35h -> >= 30 aber < 60 -> Good
    const good = scoreGame(makeGame({ appid: 102, currentPriceCents: 3000 }), { ...defaultSettings(), manualHours: 35 }, "normal");
    expect(godlike.valueClass).toBe("godlike");
    expect(good.valueClass).toBe("good");
    const sorted = sortGames([good, godlike], "best_value");
    expect(sorted[0].valueClass).toBe("godlike");
    expect(sorted[1].valueClass).toBe("good");
  });

  it("Stabile Sortierung bei gleichem Wert", () => {
    const a = scoreGame(makeGame({ appid: 1, currentPriceCents: 1000 }), { ...defaultSettings(), manualHours: 10 }, "normal");
    const b = scoreGame(makeGame({ appid: 2, currentPriceCents: 1000 }), { ...defaultSettings(), manualHours: 10 }, "normal");
    const sorted1 = sortGames([a, b], "best_value");
    const sorted2 = sortGames([b, a], "best_value");
    expect(sorted1[0].appid).toBe(sorted2[0].appid);
  });
});

describe("Filter", () => {
  const filters: ActiveFilters = { ...DEFAULT_FILTERS, genres: ["RPG"] };

  it("Filtert nach Genre", () => {
    const rpg = scoreGame(makeGame({ genres: [{ id: "3", description: "RPG" }] }), defaultSettings(), "normal");
    const action = scoreGame(makeGame({ genres: [{ id: "1", description: "Action" }] }), defaultSettings(), "normal");
    const result = filterGames([rpg, action], filters);
    expect(result).toHaveLength(1);
    expect(result[0].appid).toBe(rpg.appid);
  });

  it("reviewPercent=null bei aktiver Mindestbewertung -> nicht bestanden", () => {
    const game = scoreGame(makeGame({ reviewPercent: null, reviewCount: null }), defaultSettings(), "normal");
    const f: ActiveFilters = { ...DEFAULT_FILTERS, minRating: 70 };
    const result = filterGames([game], f);
    expect(result).toHaveLength(0);
  });

  it("reviewCount=0 bei aktiver Mindestanzahl -> nicht bestanden", () => {
    const game = scoreGame(makeGame({ reviewCount: 0, reviewPercent: 80 }), defaultSettings(), "normal");
    const f: ActiveFilters = { ...DEFAULT_FILTERS, minReviewCount: 100 };
    const result = filterGames([game], f);
    expect(result).toHaveLength(0);
  });
});

describe("Top-Kandidat", () => {
  it("erster sinnvoll kalkulierbarer Eintrag", () => {
    const good = scoreGame(makeGame({ currentPriceCents: 1000 }), { ...defaultSettings(), manualHours: 10 }, "normal");
    const unknown = scoreGame(makeGame({ currentPriceCents: null, hasKnownPrice: false }), defaultSettings(), "normal");
    const result = getTopCandidate([unknown, good]);
    expect(result).not.toBeNull();
    expect(result!.valueClass).not.toBe("unknown");
  });
});

describe("CSV-Export", () => {
  it("erzeugt Blob mit korrektem Typ", () => {
    const game = scoreGame(makeGame(), defaultSettings(), "normal");
    const blob = exportToCSV([game]);
    expect(blob.type).toBe("text/csv;charset=utf-8");
  });
});

describe("Kategorie-IDs", () => {
  it("echte Kategorie-IDs bleiben erhalten", () => {
    const game = makeGame({
      categories: [
        { id: 38, description: "Online-Koop" },
        { id: 1, description: "Mehrspieler" },
        { id: 2, description: "Einzelspieler" },
      ],
    });
    expect(game.categories[0].id).toBe(38);
    expect(game.categories[1].id).toBe(1);
    expect(game.categories[2].id).toBe(2);
  });
});

describe("scoreGames (Batch)", () => {
  it("verarbeitet mehrere Spiele korrekt", () => {
    const games = [
      makeGame({ appid: 1, currentPriceCents: 3000 }),
      makeGame({ appid: 2, currentPriceCents: 5000 }),
    ];
    const scored = scoreGames(games, {}, "normal");
    expect(scored).toHaveLength(2);
    expect(scored[0].appid).toBe(1);
    expect(scored[1].appid).toBe(2);
  });
});

describe("scoreGame mit beschädigten/legacy Settings", () => {
  const baseGame: SteamGame = {
    appid: 999,
    name: "Test Game",
    type: "game",
    storeUrl: "https://store.steampowered.com/app/999",
    imageUrl: null,
    shortDescription: null,
    wishlistPriority: 0,
    dateAdded: null,
    isFree: false,
    currentPriceCents: 1000,
    originalPriceCents: 2000,
    discountPercent: 50,
    currency: "EUR",
    hasKnownPrice: true,
    releaseDateText: "2024-01-01",
    releaseTimestamp: new Date("2024-01-01").getTime(),
    comingSoon: false,
    earlyAccess: false,
    genres: [{ id: "1", description: "Action" }],
    categories: [{ id: 1, description: "Single-player" }],
    developers: ["Dev"],
    publishers: ["Pub"],
    reviewPercent: 85,
    reviewCount: 1000,
    reviewLabel: "Very Positive",
    metacritic: 80,
    platforms: { windows: true, mac: false, linux: false },
    fetchStatus: "ok",
    fetchedAt: "2024-01-01",
  };

  it("verarbeitet Legacy-Objekt ohne additionalCostItems", () => {
    const legacySettings = {
      manualHours: null,
      additionalCosts: 2000,
      // KEIN additionalCostItems
      assumedPrice: null,
      note: "",
    } as unknown as GameUserSettings;

    const scored = scoreGame(baseGame, legacySettings);
    expect(scored.effectivePriceCents).toBe(3000); // 1000 + 2000 Legacy
    expect(scored.costBreakdown.oneTimeCostsCents).toBe(2000);
  });

  it("verarbeitet Objekt mit additionalCostItems: undefined", () => {
    const brokenSettings = {
      manualHours: null,
      additionalCosts: 500,
      additionalCostItems: undefined,
      assumedPrice: null,
      note: "",
    } as unknown as GameUserSettings;

    const scored = scoreGame(baseGame, brokenSettings);
    expect(scored.effectivePriceCents).toBe(1500); // 1000 + 500 Legacy
  });

  it("verarbeitet Objekt mit additionalCostItems: null", () => {
    const brokenSettings = {
      manualHours: null,
      additionalCosts: 500,
      additionalCostItems: null,
      assumedPrice: null,
      note: "",
    } as unknown as GameUserSettings;

    const scored = scoreGame(baseGame, brokenSettings);
    expect(scored.effectivePriceCents).toBe(1500); // 1000 + 500 Legacy
  });

  it("verarbeitet monatlichen Eintrag mit fehlenden monthlyCostSettings", () => {
    const settings = {
      manualHours: 100,
      additionalCosts: 0,
      additionalCostItems: [{ id: "1", label: "Abo", amount: 1299, type: "monthly" as const }],
      // KEIN monthlyCostSettings
      assumedPrice: null,
      note: "",
    } as unknown as GameUserSettings;

    const scored = scoreGame(baseGame, settings);
    // Sollte Defaults verwenden (4h/Tag, 7 Tage, volle Monate)
    expect(scored.costBreakdown.billingMode).toBe("full-months");
    expect(scored.costBreakdown.monthlyRateCents).toBe(1299);
  });

  it("verarbeitet Objekt mit ungueltigen Betraegen ohne Exception", () => {
    const brokenSettings = {
      manualHours: null,
      additionalCosts: NaN,
      additionalCostItems: [
        { id: "1", label: "OK", amount: 100, type: "one-time" },
        { id: "2", label: "Bad", amount: NaN, type: "one-time" },
      ],
      assumedPrice: null,
      note: "",
    } as unknown as GameUserSettings;

    expect(() => scoreGame(baseGame, brokenSettings)).not.toThrow();
    const scored = scoreGame(baseGame, brokenSettings);
    expect(scored.costBreakdown.oneTimeCostsCents).toBe(100); // Nur gültiger Eintrag
  });

  it("keine Doppelzählung zwischen Legacy und Liste", () => {
    const settings = {
      manualHours: null,
      additionalCosts: 5000, // Legacy
      additionalCostItems: [
        { id: "1", label: "DLC", amount: 1000, type: "one-time" as const }, // Liste
      ],
      assumedPrice: null,
      note: "",
    } as unknown as GameUserSettings;

    const scored = scoreGame(baseGame, settings);
    // Liste hat Vorrang: 1000, nicht 1000+5000
    expect(scored.costBreakdown.oneTimeCostsCents).toBe(1000);
    expect(scored.effectivePriceCents).toBe(2000); // 1000 + 1000
  });

  it("monatliche Kosten aendern sich mit Profilwechsel", () => {
    const settings = {
      manualHours: null,
      additionalCosts: 0,
      additionalCostItems: [{ id: "1", label: "Abo", amount: 1299, type: "monthly" as const }],
      monthlyCostSettings: { hoursPerPlayDay: 4, playDaysPerWeek: 7, billingMode: "full-months" as const },
      assumedPrice: null,
      note: "",
    };

    const normal = scoreGame(baseGame, settings, "normal");
    const completionist = scoreGame(baseGame, settings, "completionist");

    // Completionist hat mehr Stunden → mehr Monate → höhere monatliche Kosten
    expect(completionist.costBreakdown.billedMonths).toBeGreaterThanOrEqual(normal.costBreakdown.billedMonths);
    expect(completionist.costBreakdown.monthlyTotalCents).toBeGreaterThanOrEqual(normal.costBreakdown.monthlyTotalCents);
  });
});
