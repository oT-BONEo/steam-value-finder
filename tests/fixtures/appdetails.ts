import type { SteamAppDetailsResponse, SteamGame } from "@/types/steam";

/**
 * Appdetails fuer die 5 Spiele aus der PUBLIC_WISHLIST.
 * Alle erfolgreich (success: true).
 */
export const APPDETAILS_SUCCESS: SteamAppDetailsResponse = {
  "730": {
    success: true,
    data: {
      type: "game",
      name: "Counter-Strike 2",
      steam_appid: 730,
      required_age: 18,
      is_free: true,
      detailed_description: "Counter-Strike 2 erweitert das weltweit beliebte...",
      about_the_game: "Counter-Strike 2 erweitert das weltweit beliebte...",
      short_description: "Fuer mehr als zwei Jahrzehnte war Counter-Strike die unangefochtene...",
      header_image: "https://cdn.akamai.steamstatic.com/steam/apps/730/header.jpg",
      developers: ["Valve"],
      publishers: ["Valve"],
      categories: [
        { id: 1, description: "Mehrspieler" },
        { id: 36, description: "Online-PvP" },
        { id: 9, description: "Koop" },
      ],
      genres: [
        { id: "1", description: "Action" },
        { id: "7", description: "Shooter" },
      ],
      platforms: { windows: true, mac: false, linux: true },
      metacritic: { score: 83 },
      release_date: { coming_soon: false, date: "27. Sep. 2023" },
      price_overview: undefined, // Free-to-play
    },
  },
  "570": {
    success: true,
    data: {
      type: "game",
      name: "Dota 2",
      steam_appid: 570,
      required_age: 0,
      is_free: true,
      detailed_description: "Die am taeglich meistgespielte Spiel auf Steam...",
      about_the_game: "Die am taeglich meistgespielte Spiel auf Steam...",
      short_description: "Die am taeglich meistgespielte Spiel auf Steam...",
      header_image: "https://cdn.akamai.steamstatic.com/steam/apps/570/header.jpg",
      developers: ["Valve"],
      publishers: ["Valve"],
      categories: [
        { id: 1, description: "Mehrspieler" },
        { id: 36, description: "Online-PvP" },
      ],
      genres: [
        { id: "1", description: "Action" },
        { id: "3", description: "RPG" },
        { id: "2", description: "Strategie" },
      ],
      platforms: { windows: true, mac: true, linux: true },
      metacritic: { score: 90 },
      release_date: { coming_soon: false, date: "9. Jul. 2013" },
      price_overview: undefined,
    },
  },
  "1172470": {
    success: true,
    data: {
      type: "game",
      name: "Apex Legends",
      steam_appid: 1172470,
      required_age: 16,
      is_free: true,
      detailed_description: "Conquer with character in Apex Legends...",
      about_the_game: "Conquer with character in Apex Legends...",
      short_description: "Conquer with character in Apex Legends...",
      header_image: "https://cdn.akamai.steamstatic.com/steam/apps/1172470/header.jpg",
      developers: ["Respawn Entertainment"],
      publishers: ["Electronic Arts"],
      categories: [
        { id: 1, description: "Mehrspieler" },
        { id: 36, description: "Online-PvP" },
        { id: 20, description: "MMO" },
      ],
      genres: [
        { id: "1", description: "Action" },
        { id: "7", description: "Shooter" },
      ],
      platforms: { windows: true, mac: false, linux: false },
      metacritic: { score: 88 },
      release_date: { coming_soon: false, date: "5. Nov. 2020" },
      price_overview: undefined,
    },
  },
  "892970": {
    success: true,
    data: {
      type: "game",
      name: "Valheim",
      steam_appid: 892970,
      required_age: 12,
      is_free: false,
      detailed_description: "Ein brutales Entdeckungs- und Abenteuerspiel...",
      about_the_game: "Ein brutales Entdeckungs- und Abenteuerspiel...",
      short_description: "Ein brutales Entdeckungs- und Abenteuerspiel...",
      header_image: "https://cdn.akamai.steamstatic.com/steam/apps/892970/header.jpg",
      developers: ["Iron Gate AB"],
      publishers: ["Coffee Stain Publishing"],
      categories: [
        { id: 1, description: "Mehrspieler" },
        { id: 36, description: "Online-PvP" },
        { id: 38, description: "Online-Koop" },
        { id: 2, description: "Einzelspieler" },
      ],
      genres: [
        { id: "1", description: "Action" },
        { id: "25", description: "Adventure" },
        { id: "29", description: "Survival" },
      ],
      platforms: { windows: true, mac: false, linux: true },
      metacritic: { score: 84 },
      release_date: { coming_soon: false, date: "2. Feb. 2021" },
      price_overview: {
        currency: "EUR",
        initial: 1999,
        final: 999,
        discount_percent: 50,
        final_formatted: "9,99 EUR",
      },
    },
  },
  "1245620": {
    success: true,
    data: {
      type: "game",
      name: "ELDEN RING",
      steam_appid: 1245620,
      required_age: 16,
      is_free: false,
      detailed_description: "THE NEW FANTASY ACTION RPG. Rise, Tarnished...",
      about_the_game: "THE NEW FANTASY ACTION RPG. Rise, Tarnished...",
      short_description: "THE NEW FANTASY ACTION RPG. Rise, Tarnished...",
      header_image: "https://cdn.akamai.steamstatic.com/steam/apps/1245620/header.jpg",
      developers: ["FromSoftware Inc."],
      publishers: ["FromSoftware Inc.", "Bandai Namco Entertainment"],
      categories: [
        { id: 2, description: "Einzelspieler" },
        { id: 1, description: "Mehrspieler" },
        { id: 36, description: "Online-PvP" },
        { id: 38, description: "Online-Koop" },
      ],
      genres: [
        { id: "1", description: "Action" },
        { id: "3", description: "RPG" },
      ],
      platforms: { windows: true, mac: false, linux: false },
      metacritic: { score: 94 },
      release_date: { coming_soon: false, date: "25. Feb. 2022" },
      price_overview: {
        currency: "EUR",
        initial: 5999,
        final: 2999,
        discount_percent: 50,
        final_formatted: "29,99 EUR",
      },
    },
  },
};

/**
 * Extrahiert die Partial<SteamGame>-Daten aus den Appdetails.
 * Diese sind das Ergebnis der normalisierung durch die API-Route.
 */
export function getAppDetailsGames(): Partial<SteamGame>[] {
  // Simuliert das Ergebnis der POST /api/steam/apps Route
  return Object.values(APPDETAILS_SUCCESS).map((entry) => {
    if (!entry.success || !entry.data) return null;
    const d = entry.data;
    const isFree = d.is_free;
    const priceOverview = d.price_overview;

    let currentPriceCents: number | null = null;
    let originalPriceCents: number | null = null;
    let discountPercent = 0;
    let currency: string | null = null;
    let hasKnownPrice = false;

    if (isFree) {
      currentPriceCents = 0;
      originalPriceCents = 0;
      hasKnownPrice = true;
    } else if (priceOverview) {
      currentPriceCents = priceOverview.final;
      originalPriceCents = priceOverview.initial;
      discountPercent = priceOverview.discount_percent;
      currency = priceOverview.currency;
      hasKnownPrice = true;
    }

    return {
      appid: d.steam_appid,
      name: d.name,
      type: d.type,
      storeUrl: `https://store.steampowered.com/app/${d.steam_appid}`,
      imageUrl: d.header_image || null,
      shortDescription: d.short_description || null,
      wishlistPriority: 0,
      dateAdded: null,
      isFree,
      currentPriceCents,
      originalPriceCents,
      discountPercent,
      currency,
      hasKnownPrice,
      releaseDateText: d.release_date?.date || null,
      releaseTimestamp: d.release_date?.date ? Date.parse(d.release_date.date) : null,
      comingSoon: d.release_date?.coming_soon || false,
      earlyAccess: (d.short_description || "").toLowerCase().includes("early access"),
      genres: (d.genres || []).map((g) => ({ id: g.id, description: g.description })),
      categories: (d.categories || []).map((c) => ({ id: c.id, description: c.description })),
      developers: d.developers || [],
      publishers: d.publishers || [],
      reviewPercent: null,
      reviewCount: null,
      reviewLabel: null,
      metacritic: d.metacritic?.score || null,
      platforms: d.platforms || { windows: false, mac: false, linux: false },
      fetchStatus: "ok" as const,
      fetchedAt: new Date().toISOString(),
    };
  }).filter(Boolean) as Partial<SteamGame>[];
}
