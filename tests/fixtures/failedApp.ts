import type { SteamAppDetailsResponse } from "@/types/steam";

/**
 * Fehlgeschlagene Appdetails: App existiert nicht oder API liefert success: false.
 * Dies simuliert einen Fall, bei dem die Steam-API keine Daten zurueckgibt.
 */
export const FAILED_APP_APPDETAILS: SteamAppDetailsResponse = {
  "999999": {
    success: false,
    data: undefined,
  },
};

/**
 * Fehlgeschlagene Reviews: App existiert nicht oder hat keine Reviews.
 */
export const FAILED_APP_REVIEWS = {
  success: 0,
  query_summary: undefined,
};

/**
 * Wunschlisteneintrag fuer ein nicht-existierendes/fehlgeschlagenes Spiel.
 */
export const FAILED_APP_WISHLIST_ITEM = {
  appid: 999999,
  priority: 1,
  dateAdded: "2024-01-01T00:00:00.000Z",
};

/**
 * Das erwartete Ergebnis nach Normalisierung eines fehlgeschlagenen Spiels.
 */
export const FAILED_APP_NORMALIZED = {
  appid: 999999,
  name: "Unknown",
  type: "unknown" as const,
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
  fetchStatus: "failed" as const,
  fetchedAt: "2024-01-01T00:00:00.000Z",
};
