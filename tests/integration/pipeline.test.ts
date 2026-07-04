import { describe, it, expect } from "vitest";
import { scoreGames } from "@/lib/scoring";
import { sortGames } from "@/lib/sort";
import { filterGames } from "@/lib/filter";
import type { SteamGame, ScoredGame, GameUserSettings, ActiveFilters } from "@/types/steam";
import { getAppDetailsGames } from "../fixtures/appdetails";
import { ALL_REVIEWS_RESPONSE } from "../fixtures/reviews";
import { PUBLIC_WISHLIST_ITEMS } from "../fixtures/wishlist";
import { FAILED_APP_WISHLIST_ITEM } from "../fixtures/failedApp";
import { F2P_WISHLIST_ITEM } from "../fixtures/freeToPlay";
import { EARLY_ACCESS_WISHLIST_ITEM } from "../fixtures/earlyAccess";
import { DLC_WISHLIST_ITEM } from "../fixtures/dlc";
import { DEMO_WISHLIST_ITEM } from "../fixtures/demo";

const DEFAULT_SETTINGS: Record<number, GameUserSettings> = {};

/**
 * Hilfsfunktion: Fuehrt den kompletten Pipeline-Schritt durch:
 * Wishlist -> Appdetails + Reviews -> Merge -> Normalisierung -> Scoring -> Sortierung
 */
type ReviewResult = {
  appid: number;
  reviewPercent: number | null;
  reviewCount: number | null;
  reviewLabel: string | null;
};

function runPipeline(
  wishlistItems: typeof PUBLIC_WISHLIST_ITEMS,
  appDetailsGames: Partial<SteamGame>[],
  reviews: ReviewResult[],
  settings: Record<number, GameUserSettings> = DEFAULT_SETTINGS,
  profile: "focused" | "normal" | "completionist" = "normal"
): ScoredGame[] {
  // Step 1: Merge Appdetails mit Wishlist
  const mergedGames: SteamGame[] = wishlistItems.map((item) => {
    const details = appDetailsGames.find((g) => g.appid === item.appid) || {};
    const review = reviews.find((r) => r.appid === item.appid);

    return {
      ...details,
      appid: item.appid,
      wishlistPriority: item.priority,
      dateAdded: item.dateAdded,
      reviewPercent: review?.reviewPercent ?? (details as SteamGame).reviewPercent ?? null,
      reviewCount: review?.reviewCount ?? (details as SteamGame).reviewCount ?? null,
      reviewLabel: review?.reviewLabel ?? (details as SteamGame).reviewLabel ?? null,
      fetchStatus: (details as SteamGame).fetchStatus || "ok",
      fetchedAt: (details as SteamGame).fetchedAt || new Date().toISOString(),
    } as SteamGame;
  });

  // Step 2: Scoring
  const scored = scoreGames(mergedGames, settings, profile);

  // Step 3: Sortierung
  return sortGames(scored, "best_value");
}

describe("Pipeline: Wishlist -> Scored Results", () => {
  it("verarbeitet 5 Wishlist-Spiele vollstaendig durch", () => {
    const appDetails = getAppDetailsGames();
    const result = runPipeline(PUBLIC_WISHLIST_ITEMS, appDetails, ALL_REVIEWS_RESPONSE.reviews);

    expect(result).toHaveLength(5);
    // Alle muessen einen Wert haben
    expect(result.every((g) => g.valueClass !== undefined)).toBe(true);
    // F2P-Spiele sind "free"
    const f2pGames = result.filter((g) => g.isFree);
    expect(f2pGames.every((g) => g.valueClass === "free")).toBe(true);
    // Bezahlte Spiele haben berechnete Wertklassen
    const paidGames = result.filter((g) => !g.isFree && g.hasKnownPrice);
    expect(paidGames.length).toBeGreaterThan(0);
    expect(paidGames.every((g) => ["godlike", "good", "below_target"].includes(g.valueClass))).toBe(true);
  });

  it("sortiert Ergebnisse nach best_value: godlike zuerst", () => {
    const appDetails = getAppDetailsGames();
    const result = runPipeline(PUBLIC_WISHLIST_ITEMS, appDetails, ALL_REVIEWS_RESPONSE.reviews);

    const classOrder = ["godlike", "good", "below_target", "free", "unknown"];
    for (let i = 0; i < result.length - 1; i++) {
      const currentOrder = classOrder.indexOf(result[i].valueClass);
      const nextOrder = classOrder.indexOf(result[i + 1].valueClass);
      expect(currentOrder).toBeLessThanOrEqual(nextOrder);
    }
  });

  it("ein fehlerhaftes Spiel darf die uebrigen nicht zerstoeren", () => {
    // Wishlist mit 4 gueltigen + 1 fehlgeschlagenen Eintrag
    const mixedWishlist = [
      ...PUBLIC_WISHLIST_ITEMS.slice(0, 2),
      FAILED_APP_WISHLIST_ITEM, // appid 999999 - wird fehlschlagen
      ...PUBLIC_WISHLIST_ITEMS.slice(2, 4),
    ];

    // Appdetails fuer 999999 liefern failed-Ergebnis
    const appDetails = getAppDetailsGames();
    const failedGame: Partial<SteamGame> = {
      appid: 999999,
      name: "Unknown",
      type: "unknown",
      storeUrl: "https://store.steampowered.com/app/999999",
      imageUrl: null,
      shortDescription: null,
      wishlistPriority: 1,
      dateAdded: "2024-01-01T00:00:00.000Z",
      isFree: false,
      currentPriceCents: null,
      originalPriceCents: null,
      discountPercent: 0,
      currency: null,
      hasKnownPrice: false,
      releaseDateText: null,
      releaseTimestamp: null,
      comingSoon: false,
      earlyAccess: false,
      genres: [],
      categories: [],
      developers: [],
      publishers: [],
      reviewPercent: null,
      reviewCount: null,
      reviewLabel: null,
      metacritic: null,
      platforms: { windows: false, mac: false, linux: false },
      fetchStatus: "failed",
      fetchedAt: new Date().toISOString(),
    };
    appDetails.push(failedGame);

    const reviews = [
      ...ALL_REVIEWS_RESPONSE.reviews,
      { appid: 999999, reviewPercent: null, reviewCount: null, reviewLabel: null },
    ];

    const result = runPipeline(mixedWishlist, appDetails, reviews);

    // Alle 5 Eintraege sollten vorhanden sein
    expect(result).toHaveLength(5);

    // Das fehlgeschlagene Spiel sollte "unknown" sein
    const failedResult = result.find((g) => g.appid === 999999);
    expect(failedResult).toBeDefined();
    expect(failedResult!.valueClass).toBe("unknown");
    expect(failedResult!.fetchStatus).toBe("failed");

    // Die anderen Spiele sollten trotzdem korrekt verarbeitet sein
    const validGames = result.filter((g) => g.appid !== 999999 && g.hasKnownPrice);
    expect(validGames.length).toBeGreaterThan(0);
    expect(validGames.every((g) => g.valueClass !== "unknown")).toBe(true);
  });

  it("mittleres Spiel fehlt -> nachfolgende Spiele behalten korrekte App-ID", () => {
    // Simuliere: Wishlist-Eintrag existiert, aber Appdetails liefern success: false
    // Die wishlist items sind: 730, 570, (892970 missing), 1245620
    const partialWishlist = [
      PUBLIC_WISHLIST_ITEMS[0], // 730
      PUBLIC_WISHLIST_ITEMS[1], // 570
      // 1172470 fehlt!
      PUBLIC_WISHLIST_ITEMS[3], // 892970
      PUBLIC_WISHLIST_ITEMS[4], // 1245620
    ];

    // Appdetails nur fuer die vorhandenen
    const allAppDetails = getAppDetailsGames();
    const filteredAppDetails = allAppDetails.filter((g) =>
      partialWishlist.some((w) => w.appid === g.appid)
    );

    const reviews = ALL_REVIEWS_RESPONSE.reviews.filter((r) =>
      partialWishlist.some((w) => w.appid === r.appid)
    );

    const result = runPipeline(partialWishlist, filteredAppDetails, reviews);

    // Pruefe dass alle App-IDs korrekt sind
    expect(result).toHaveLength(4);
    const appIds = result.map((g) => g.appid);
    expect(appIds).toContain(730);
    expect(appIds).toContain(570);
    expect(appIds).not.toContain(1172470); // nicht vorhanden
    expect(appIds).toContain(892970);
    expect(appIds).toContain(1245620);

    // Pruefe dass 892970 und 1245620 korrekt zugeordnet sind
    const valheim = result.find((g) => g.appid === 892970);
    expect(valheim).toBeDefined();
    expect(valheim!.name).toBe("Valheim");

    const eldenRing = result.find((g) => g.appid === 1245620);
    expect(eldenRing).toBeDefined();
    expect(eldenRing!.name).toBe("ELDEN RING");
  });

  it("F2P-Spiel wird als 'free' klassifiziert", () => {
    const f2pWishlist = [F2P_WISHLIST_ITEM];
    const f2pAppDetails: Partial<SteamGame>[] = [
      {
        appid: 440,
        name: "Team Fortress 2",
        type: "game",
        storeUrl: "https://store.steampowered.com/app/440",
        imageUrl: null,
        shortDescription: null,
        wishlistPriority: 1,
        dateAdded: "2024-01-15T10:00:00.000Z",
        isFree: true,
        currentPriceCents: 0,
        originalPriceCents: 0,
        discountPercent: 0,
        currency: "EUR",
        hasKnownPrice: true,
        releaseDateText: "10. Okt. 2007",
        releaseTimestamp: new Date("2007-10-10").getTime(),
        comingSoon: false,
        earlyAccess: false,
        genres: [{ id: "1", description: "Action" }, { id: "7", description: "Shooter" }],
        categories: [{ id: 1, description: "Mehrspieler" }],
        developers: ["Valve"],
        publishers: ["Valve"],
        reviewPercent: 95,
        reviewCount: 10300000,
        reviewLabel: "Ueberwaeltigend positiv",
        metacritic: 92,
        platforms: { windows: true, mac: true, linux: true },
        fetchStatus: "ok",
        fetchedAt: new Date().toISOString(),
      },
    ];
    const f2pReviews = [{ appid: 440, reviewPercent: 95.15, reviewCount: 10300000, reviewLabel: "Ueberwaeltigend positiv" }];

    const result = runPipeline(f2pWishlist, f2pAppDetails, f2pReviews);

    expect(result).toHaveLength(1);
    expect(result[0].isFree).toBe(true);
    expect(result[0].valueClass).toBe("free");
    expect(result[0].effectivePriceCents).toBe(0);
    expect(result[0].costPerHour).toBe(null);
  });

  it("Early Access Spiel wird als earlyAccess markiert", () => {
    const eaWishlist = [EARLY_ACCESS_WISHLIST_ITEM];
    const eaAppDetails: Partial<SteamGame>[] = [
      {
        appid: 1145350,
        name: "Hades II",
        type: "game",
        storeUrl: "https://store.steampowered.com/app/1145350",
        imageUrl: null,
        shortDescription: "Early Access Fortsetzung des preisgekroenten Rogue-likes.",
        wishlistPriority: 1,
        dateAdded: "2024-06-15T13:00:00.000Z",
        isFree: false,
        currentPriceCents: 2499,
        originalPriceCents: 2499,
        discountPercent: 0,
        currency: "EUR",
        hasKnownPrice: true,
        releaseDateText: "6. Mai 2024",
        releaseTimestamp: new Date("2024-05-06").getTime(),
        comingSoon: false,
        earlyAccess: true,
        genres: [{ id: "1", description: "Action" }, { id: "3", description: "RPG" }],
        categories: [{ id: 2, description: "Einzelspieler" }],
        developers: ["Supergiant Games"],
        publishers: ["Supergiant Games"],
        reviewPercent: 94,
        reviewCount: 26500,
        reviewLabel: "Sehr positiv",
        metacritic: null,
        platforms: { windows: true, mac: false, linux: false },
        fetchStatus: "ok",
        fetchedAt: new Date().toISOString(),
      },
    ];
    const eaReviews = [{ appid: 1145350, reviewPercent: 94.34, reviewCount: 26500, reviewLabel: "Sehr positiv" }];

    const result = runPipeline(eaWishlist, eaAppDetails, eaReviews);

    expect(result).toHaveLength(1);
    expect(result[0].earlyAccess).toBe(true);
    expect(result[0].hasKnownPrice).toBe(true);
  });

  it("DLC wird als Typ 'dlc' erkannt und korrekt gescored", () => {
    const dlcWishlist = [DLC_WISHLIST_ITEM];
    const dlcAppDetails: Partial<SteamGame>[] = [
      {
        appid: 2778580,
        name: "ELDEN RING Shadow of the Erdtree",
        type: "dlc",
        storeUrl: "https://store.steampowered.com/app/2778580",
        imageUrl: null,
        shortDescription: "DLC fuer Elden Ring.",
        wishlistPriority: 1,
        dateAdded: "2024-06-01T08:00:00.000Z",
        isFree: false,
        currentPriceCents: 3999,
        originalPriceCents: 3999,
        discountPercent: 0,
        currency: "EUR",
        hasKnownPrice: true,
        releaseDateText: "21. Jun. 2024",
        releaseTimestamp: new Date("2024-06-21").getTime(),
        comingSoon: false,
        earlyAccess: false,
        genres: [{ id: "1", description: "Action" }, { id: "3", description: "RPG" }],
        categories: [{ id: 2, description: "Einzelspieler" }],
        developers: ["FromSoftware Inc."],
        publishers: ["Bandai Namco Entertainment"],
        reviewPercent: 90,
        reviewCount: 200000,
        reviewLabel: "Sehr positiv",
        metacritic: 95,
        platforms: { windows: true, mac: false, linux: false },
        fetchStatus: "ok",
        fetchedAt: new Date().toISOString(),
      },
    ];
    const dlcReviews = [{ appid: 2778580, reviewPercent: 90, reviewCount: 200000, reviewLabel: "Sehr positiv" }];

    const result = runPipeline(dlcWishlist, dlcAppDetails, dlcReviews);

    expect(result).toHaveLength(1);
    expect(result[0].type).toBe("dlc");
    expect(result[0].currentPriceCents).toBe(3999);
    expect(result[0].hasKnownPrice).toBe(true);
  });

  it("Demo wird als Typ 'demo' erkannt", () => {
    const demoWishlist = [DEMO_WISHLIST_ITEM];
    const demoAppDetails: Partial<SteamGame>[] = [
      {
        appid: 2490760,
        name: "SteamWorld Build Demo",
        type: "demo",
        storeUrl: "https://store.steampowered.com/app/2490760",
        imageUrl: null,
        shortDescription: "Demo-Version.",
        wishlistPriority: 1,
        dateAdded: "2024-03-15T10:00:00.000Z",
        isFree: true,
        currentPriceCents: 0,
        originalPriceCents: 0,
        discountPercent: 0,
        currency: "EUR",
        hasKnownPrice: true,
        releaseDateText: "1. Dez. 2023",
        releaseTimestamp: new Date("2023-12-01").getTime(),
        comingSoon: false,
        earlyAccess: false,
        genres: [{ id: "2", description: "Strategie" }],
        categories: [{ id: 2, description: "Einzelspieler" }],
        developers: ["The Station"],
        publishers: ["Thunderful Publishing"],
        reviewPercent: 91,
        reviewCount: 550,
        reviewLabel: "Sehr positiv",
        metacritic: null,
        platforms: { windows: true, mac: false, linux: false },
        fetchStatus: "ok",
        fetchedAt: new Date().toISOString(),
      },
    ];
    const demoReviews = [{ appid: 2490760, reviewPercent: 90.91, reviewCount: 550, reviewLabel: "Sehr positiv" }];

    const result = runPipeline(demoWishlist, demoAppDetails, demoReviews);

    expect(result).toHaveLength(1);
    expect(result[0].type).toBe("demo");
  });

  it("Filter funktionieren nach dem Scoring", () => {
    const appDetails = getAppDetailsGames();
    const result = runPipeline(PUBLIC_WISHLIST_ITEMS, appDetails, ALL_REVIEWS_RESPONSE.reviews);

    // Nur Spiele mit mindestens 80% Bewertung
    const highRatedFilter: ActiveFilters = {
      priceRange: null,
      genres: [],
      modes: [],
      status: [],
      minRating: 80,
      minReviewCount: null,
      showDiscountedOnly: false,
      showFreeGames: true,
      showUnknownPrice: true,
      showDLC: false,
      showDemos: false,
      showHidden: false,
    };

    const filtered = filterGames(result, highRatedFilter);
    expect(filtered.every((g) => (g.reviewPercent ?? 0) >= 80)).toBe(true);
  });

  it("manuelle Stunden aendern die Wertklasse", () => {
    const appDetails = getAppDetailsGames();
    // Elden Ring: 29.99 EUR -> bei ~30h = good, bei ~60h = godlike
    const eldenRingAppId = 1245620;

    // Mit wenigen Stunden -> below_target oder good
    const lowHoursSettings: Record<number, GameUserSettings> = {
      [eldenRingAppId]: { manualHours: 10, additionalCosts: 0, additionalCostItems: [], monthlyCostSettings: null, assumedPrice: null, note: "" },
    };
    const resultLow = runPipeline(PUBLIC_WISHLIST_ITEMS, appDetails, ALL_REVIEWS_RESPONSE.reviews, lowHoursSettings);
    const eldenLow = resultLow.find((g) => g.appid === eldenRingAppId);
    expect(eldenLow).toBeDefined();
    expect(eldenLow!.estimatedHours).toBe(10);

    // Mit vielen Stunden -> godlike
    const highHoursSettings: Record<number, GameUserSettings> = {
      [eldenRingAppId]: { manualHours: 80, additionalCosts: 0, additionalCostItems: [], monthlyCostSettings: null, assumedPrice: null, note: "" },
    };
    const resultHigh = runPipeline(PUBLIC_WISHLIST_ITEMS, appDetails, ALL_REVIEWS_RESPONSE.reviews, highHoursSettings);
    const eldenHigh = resultHigh.find((g) => g.appid === eldenRingAppId);
    expect(eldenHigh).toBeDefined();
    expect(eldenHigh!.estimatedHours).toBe(80);
    expect(eldenHigh!.valueClass).toBe("godlike");
  });

  it("verschiedene Profile aendern die Stundenschaetzung", () => {
    const appDetails = getAppDetailsGames();

    const normalResult = runPipeline(PUBLIC_WISHLIST_ITEMS, appDetails, ALL_REVIEWS_RESPONSE.reviews, DEFAULT_SETTINGS, "normal");
    const focusedResult = runPipeline(PUBLIC_WISHLIST_ITEMS, appDetails, ALL_REVIEWS_RESPONSE.reviews, DEFAULT_SETTINGS, "focused");
    const completionistResult = runPipeline(PUBLIC_WISHLIST_ITEMS, appDetails, ALL_REVIEWS_RESPONSE.reviews, DEFAULT_SETTINGS, "completionist");

    // Fokussiert sollte weniger Stunden haben als Normal
    const gameId = 1245620; // Elden Ring
    const normalGame = normalResult.find((g) => g.appid === gameId);
    const focusedGame = focusedResult.find((g) => g.appid === gameId);
    const completionistGame = completionistResult.find((g) => g.appid === gameId);

    expect(focusedGame!.estimatedHours).toBeLessThan(normalGame!.estimatedHours);
    expect(completionistGame!.estimatedHours).toBeGreaterThan(normalGame!.estimatedHours);
  });
});
