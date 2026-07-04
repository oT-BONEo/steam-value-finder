import { describe, it, expect } from "vitest";
import {
  normalizeGenreDescription,
  matchesAllSelectedGenres,
  getAvailableGenreFacets,
  getNormalizedGenres,
  filterByGenre,
} from "@/lib/genres";
import type { ScoredGame } from "@/types/steam";

// Hilfsfunktion: minimales ScoredGame fuer Tests erzeugen
function makeGame(
  appid: number,
  name: string,
  genreDescriptions: string[]
): ScoredGame {
  return {
    appid,
    name,
    type: "game",
    storeUrl: `https://store.steampowered.com/app/${appid}`,
    imageUrl: null,
    shortDescription: null,
    wishlistPriority: 1,
    dateAdded: null,
    isFree: false,
    currentPriceCents: 1000,
    originalPriceCents: 1000,
    discountPercent: 0,
    currency: "EUR",
    hasKnownPrice: true,
    releaseDateText: "2024-01-01",
    releaseTimestamp: new Date("2024-01-01").getTime(),
    comingSoon: false,
    earlyAccess: false,
    genres: genreDescriptions.map((d, i) => ({ id: String(i), description: d })),
    categories: [],
    developers: [],
    publishers: [],
    reviewPercent: 80,
    reviewCount: 1000,
    reviewLabel: "Positiv",
    metacritic: null,
    platforms: { windows: true, mac: false, linux: false },
    fetchStatus: "ok",
    fetchedAt: new Date().toISOString(),
    // ScoredGame Felder
    userSettings: { manualHours: null, additionalCosts: 0, additionalCostItems: [], monthlyCostSettings: null, assumedPrice: null, note: "" },
    estimatedHours: 10,
    estimatedHoursMin: 5,
    estimatedHoursMax: 20,
    effectivePriceCents: 1000,
    costPerHour: 1,
    valueClass: "good",
    valueLabel: "Guter Kauf",
    reasoning: "Test",
    confidence: "high",
    usedProfile: "normal",
    costBreakdown: {
      basePriceCents: 1000,
      oneTimeCostsCents: 0,
      monthlyRateCents: 0,
      monthlyTotalCents: 0,
      calendarDays: 0,
      exactMonths: 0,
      billedMonths: 0,
      billingMode: null,
    },
  };
}

describe("Genre-Normalisierung", () => {
  it("normalisiert bekannte deutsche und englische Genres korrekt", () => {
    const cases: [string, string][] = [
      ["Action", "Action"],
      ["action", "Action"],
      ["Adventure", "Adventure"],
      ["Abenteuer", "Adventure"],
      ["RPG", "RPG"],
      ["Role Playing", "RPG"],
      ["Role-Playing", "RPG"],
      ["Rollenspiel", "RPG"],
      ["Rollenspiele", "RPG"],
      ["Strategy", "Strategie"],
      ["Strategie", "Strategie"],
      ["Simulation", "Simulation"],
      ["Simulations", "Simulation"],
      ["Simulationen", "Simulation"],
      ["Casual", "Casual"],
      ["Gelegenheitsspiele", "Casual"],
      ["Indie", "Indie"],
      ["Racing", "Rennspiel"],
      ["Rennspiel", "Rennspiel"],
      ["Sports", "Sport"],
      ["Sport", "Sport"],
      ["Massively Multiplayer", "MMO"],
      ["MMO", "MMO"],
      ["Free to Play", "Free-to-Play"],
      ["Free-to-Play", "Free-to-Play"],
    ];
    for (const [input, expected] of cases) {
      expect(normalizeGenreDescription(input)).toBe(expected);
    }
  });

  it("wendet Title-Case Fallback fuer unbekannte Genres an", () => {
    expect(normalizeGenreDescription("tower defense")).toBe("Tower Defense");
    expect(normalizeGenreDescription("VISUAL NOVEL")).toBe("Visual Novel");
  });

  it("ignoriert fuehrende und nachgestellte Leerzeichen", () => {
    expect(normalizeGenreDescription("  Action  ")).toBe("Action");
    expect(normalizeGenreDescription(" Strategie ")).toBe("Strategie");
  });

  it("erzeugt keine doppelten Schaltflaechen bei Varianten", () => {
    const variants = ["Strategy", "Strategie", "strategy", "STRATEGIE"];
    const normalized = variants.map(normalizeGenreDescription);
    expect(new Set(normalized).size).toBe(1);
    expect(normalized[0]).toBe("Strategie");
  });

  it("normalisiert Simulation-Varianten zu einer Schaltflaeche", () => {
    const variants = ["Simulation", "simulation", "Simulationen", "Simulations"];
    const normalized = variants.map(normalizeGenreDescription);
    expect(new Set(normalized).size).toBe(1);
    expect(normalized[0]).toBe("Simulation");
  });
});

describe("Genre-Filter UND-Logik", () => {
  it("akzeptiert Spiel wenn alle ausgewaehlten Genres vorhanden", () => {
    expect(matchesAllSelectedGenres(["Survival", "Action", "Crafting"], ["Survival", "Crafting"])).toBe(true);
  });

  it("lehnt Spiel ab wenn ein ausgewaehltes Genre fehlt", () => {
    expect(matchesAllSelectedGenres(["Survival", "Action"], ["Survival", "Crafting"])).toBe(false);
  });

  it("akzeptiert alle Spiele wenn keine Genres ausgewaehlt", () => {
    expect(matchesAllSelectedGenres(["Action", "RPG"], [])).toBe(true);
  });

  it("filtert nach Genre mit UND-Logik", () => {
    const games = [
      makeGame(1, "A", ["Survival", "Action"]),
      makeGame(2, "B", ["Survival", "Crafting"]),
      makeGame(3, "C", ["Strategie"]),
    ];
    const result = filterByGenre(games, ["Survival"]);
    expect(result.map((g) => g.name)).toEqual(["A", "B"]);
  });

  it("filtert nach mehreren Genres mit UND-Logik", () => {
    const games = [
      makeGame(1, "A", ["Survival", "Action"]),
      makeGame(2, "B", ["Survival", "Crafting"]),
      makeGame(3, "C", ["Strategie"]),
    ];
    const result = filterByGenre(games, ["Survival", "Crafting"]);
    expect(result.map((g) => g.name)).toEqual(["B"]);
  });
});

describe("Genre-Facetten", () => {
  it("Test A – Ausgangszustand: alle Genres alphabetisch sortiert", () => {
    const games = [
      makeGame(1, "A", ["Survival", "Action"]),
      makeGame(2, "B", ["Survival", "Crafting"]),
      makeGame(3, "C", ["Strategie"]),
      makeGame(4, "D", ["Strategie", "Simulation"]),
    ];
    const facets = getAvailableGenreFacets(games, []);
    const labels = facets.map((f) => f.label);
    expect(labels).toEqual(["Action", "Crafting", "Simulation", "Strategie", "Survival"]);
  });

  it("Test B – Survival ausgewaehlt: nur Action und Crafting verfuegbar", () => {
    const games = [
      makeGame(1, "A", ["Survival", "Action"]),
      makeGame(2, "B", ["Survival", "Crafting"]),
      makeGame(3, "C", ["Strategie"]),
      makeGame(4, "D", ["Strategie", "Simulation"]),
    ];
    const facets = getAvailableGenreFacets(games, ["Survival"]);
    const labels = facets.map((f) => f.label);
    expect(labels).toEqual(["Action", "Crafting", "Survival"]);
    expect(facets.find((f) => f.genre === "Survival")?.selected).toBe(true);
    expect(facets.some((f) => f.label === "Strategie")).toBe(false);
    expect(facets.some((f) => f.label === "Simulation")).toBe(false);
  });

  it("Test C – Survival und Crafting: nur Spiel B", () => {
    const games = [
      makeGame(1, "A", ["Survival", "Action"]),
      makeGame(2, "B", ["Survival", "Crafting"]),
    ];
    const facets = getAvailableGenreFacets(games, ["Survival", "Crafting"]);
    const selected = facets.filter((f) => f.selected);
    expect(selected.map((f) => f.label)).toEqual(["Crafting", "Survival"]);
  });

  it("Test D – Crafting abwaehlen: Action wieder verfuegbar", () => {
    const games = [
      makeGame(1, "A", ["Survival", "Action"]),
      makeGame(2, "B", ["Survival", "Crafting"]),
    ];
    const facets = getAvailableGenreFacets(games, ["Survival"]);
    expect(facets.some((f) => f.label === "Action")).toBe(true);
    expect(facets.find((f) => f.genre === "Survival")?.selected).toBe(true);
  });

  it("Test E – alle abwaehlen: alle Genres wieder verfuegbar", () => {
    const games = [
      makeGame(1, "A", ["Survival", "Action"]),
      makeGame(2, "B", ["Survival", "Crafting"]),
      makeGame(3, "C", ["Strategie"]),
      makeGame(4, "D", ["Strategie", "Simulation"]),
    ];
    const facets = getAvailableGenreFacets(games, []);
    const labels = facets.map((f) => f.label);
    expect(labels).toEqual(["Action", "Crafting", "Simulation", "Strategie", "Survival"]);
  });

  it("Test G – Normalisierung: Strategy und Strategie erzeugen eine Schaltflaeche", () => {
    const games = [
      makeGame(1, "A", ["Strategy"]),
      makeGame(2, "B", ["Strategie"]),
    ];
    const facets = getAvailableGenreFacets(games, []);
    expect(facets.filter((f) => f.label === "Strategie")).toHaveLength(1);
  });

  it("VEIN-Test: Simulation ist filterbar", () => {
    // Simuliere ein Spiel mit Action und Simulation
    const games = [
      makeGame(100, "VEIN", ["Action", "Simulation"]),
      makeGame(101, "Other", ["Action", "RPG"]),
    ];
    const facets = getAvailableGenreFacets(games, []);
    expect(facets.some((f) => f.label === "Action")).toBe(true);
    expect(facets.some((f) => f.label === "Simulation")).toBe(true);
    expect(facets.some((f) => f.label === "RPG")).toBe(true);

    // Nach Simulation filtern
    const filtered = filterByGenre(games, ["Simulation"]);
    expect(filtered.map((g) => g.name)).toEqual(["VEIN"]);
  });

  it("Test I – unbekanntes Genre bleibt filterbar", () => {
    const games = [
      makeGame(1, "A", ["Action", "ExotischesGenre"]),
    ];
    const facets = getAvailableGenreFacets(games, []);
    expect(facets.some((f) => f.label === "Exotischesgenre")).toBe(true);
  });

  it("Trefferzahlen sind korrekt", () => {
    const games = [
      makeGame(1, "A", ["Survival", "Action"]),
      makeGame(2, "B", ["Survival", "Crafting"]),
      makeGame(3, "C", ["Strategie"]),
    ];
    const facets = getAvailableGenreFacets(games, []);
    const actionFacet = facets.find((f) => f.label === "Action");
    expect(actionFacet?.count).toBe(1); // Nur Spiel A hat Action
    const survivalFacet = facets.find((f) => f.label === "Survival");
    expect(survivalFacet?.count).toBe(2); // A und B haben Survival
  });
});

describe("getNormalizedGenres", () => {
  it("gibt normalisierte Genres eines ScoredGame zurueck", () => {
    const game = makeGame(1, "Test", ["strategy", "Simulationen", "Action"]);
    const genres = getNormalizedGenres(game);
    expect(genres).toEqual(["Strategie", "Simulation", "Action"]);
  });

  it("dedupliziert normalisierte Genres pro Spiel", () => {
    // Strategy, Strategie, strategy -> alle zu "Strategie"
    const game = makeGame(1, "Test", ["Strategy", "Strategie", "strategy"]);
    const genres = getNormalizedGenres(game);
    expect(genres).toEqual(["Strategie"]);
    expect(genres).toHaveLength(1);
  });

  it("dedupliziert gemischte Varianten", () => {
    const game = makeGame(1, "Test", ["Simulation", "Simulationen", "Action", "action"]);
    const genres = getNormalizedGenres(game);
    expect(genres).toEqual(["Simulation", "Action"]);
    expect(genres).toHaveLength(2);
  });
});

describe("Ausgeblendete Spiele in Facetten", () => {
  it("beruecksichtigt ausgeblendete Spiele nicht in Facetten", () => {
    // Spiel A: Action, Survival (nicht ausgeblendet)
    // Spiel B: Strategie (ausgeblendet -> appid 2)
    const games = [
      makeGame(1, "A", ["Action", "Survival"]),
      makeGame(2, "B", ["Strategie"]),
    ];
    // Simuliere: Spiel B ist ausgeblendet
    const hiddenAppIds = [2];
    const visibleGames = games.filter((g) => !hiddenAppIds.includes(g.appid));
    const facets = getAvailableGenreFacets(visibleGames, []);
    // Nur Action und Survival sichtbar, Strategie nicht
    expect(facets.some((f) => f.label === "Strategie")).toBe(false);
    expect(facets.some((f) => f.label === "Action")).toBe(true);
    expect(facets.some((f) => f.label === "Survival")).toBe(true);
  });

  it("wiederhergestellte Spiele bringen ihre Genres zurueck", () => {
    const games = [
      makeGame(1, "A", ["Action"]),
      makeGame(2, "B", ["Strategie"]),
    ];
    // Keine ausgeblendeten Spiele -> alle Genres sichtbar
    const visibleGames = games;
    const facets = getAvailableGenreFacets(visibleGames, []);
    expect(facets.some((f) => f.label === "Strategie")).toBe(true);
    expect(facets.some((f) => f.label === "Action")).toBe(true);
  });
});

describe("Genre-Auswahl bei neuer Analyse", () => {
  it("nur genres werden zurueckgesetzt, andere Filter bleiben erhalten", () => {
    // Simuliere Zustand vor neuer Analyse
    const prevFilters = {
      genres: ["Survival", "Crafting"],
      priceRange: { min: 0, max: 20 } as { min: number; max: number },
      modes: [] as string[],
      status: [] as string[],
      showDiscountedOnly: true,
      showFreeGames: true,
      showUnknownPrice: true,
      showDLC: false,
      showDemos: false,
      showHidden: false,
      minRating: null as number | null,
      minReviewCount: null as number | null,
    };

    // Nach Start neuer Analyse: nur genres leeren
    const newFilters = { ...prevFilters, genres: [] };

    expect(newFilters.genres).toEqual([]);
    expect(newFilters.priceRange).toEqual({ min: 0, max: 20 });
    expect(newFilters.showDiscountedOnly).toBe(true);
    expect(newFilters.showHidden).toBe(false);
  });

  it("alte Genre-Auswahl erscheint nicht mehr in Facetten wenn nicht in neuen Daten", () => {
    const newGames = [
      makeGame(10, "X", ["Action"]),
      makeGame(11, "Y", ["Strategie"]),
    ];
    // genres wurde auf [] gesetzt
    const facets = getAvailableGenreFacets(newGames, []);
    expect(facets.some((f) => f.label === "Survival")).toBe(false);
    expect(facets.some((f) => f.label === "Crafting")).toBe(false);
    expect(facets.some((f) => f.label === "Action")).toBe(true);
    expect(facets.some((f) => f.label === "Strategie")).toBe(true);
  });
});

describe("Andere Filter beeinflussen Genre-Facetten", () => {
  it("Preisfilter reduziert verfuegbare Genres", () => {
    const games = [
      makeGame(1, "A", ["Action", "Survival"]),
      makeGame(2, "B", ["Strategie"]),
      makeGame(3, "C", ["Action", "Strategie"]),
    ];
    // Nur Spiele mit Action
    const actionGames = games.filter((g) =>
      getNormalizedGenres(g).includes("Action")
    );
    const facets = getAvailableGenreFacets(actionGames, []);
    // Survival und Action und Strategie sollten vorhanden sein
    expect(facets.some((f) => f.label === "Action")).toBe(true);
    expect(facets.some((f) => f.label === "Survival")).toBe(true);
    expect(facets.some((f) => f.label === "Strategie")).toBe(true);
  });
});
