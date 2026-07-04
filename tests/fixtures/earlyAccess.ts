import type { SteamAppDetailsResponse, SteamReviewsResponse } from "@/types/steam";

/**
 * Early Access Spiel: Hades II
 * Enthaelt "Early Access" in der Beschreibung
 */
export const EARLY_ACCESS_APPDETAILS: SteamAppDetailsResponse = {
  "1145350": {
    success: true,
    data: {
      type: "game",
      name: "Hades II",
      steam_appid: 1145350,
      required_age: 12,
      is_free: false,
      detailed_description: "Battle beyond the Underworld using dark sorcery...",
      about_the_game: "Battle beyond the Underworld using dark sorcery in this bewitching... Early Access",
      short_description: "Early Access Fortsetzung des preisgekroenten Rogue-likes.",
      header_image: "https://cdn.akamai.steamstatic.com/steam/apps/1145350/header.jpg",
      developers: ["Supergiant Games"],
      publishers: ["Supergiant Games"],
      categories: [
        { id: 2, description: "Einzelspieler" },
      ],
      genres: [
        { id: "1", description: "Action" },
        { id: "3", description: "RPG" },
        { id: "23", description: "Roguelike" },
      ],
      platforms: { windows: true, mac: false, linux: false },
      release_date: { coming_soon: false, date: "6. Mai 2024" },
      price_overview: {
        currency: "EUR",
        initial: 2499,
        final: 2499,
        discount_percent: 0,
        final_formatted: "24,99 EUR",
      },
    },
  },
};

export const EARLY_ACCESS_REVIEWS: SteamReviewsResponse = {
  success: 1,
  query_summary: {
    total_positive: 25000,
    total_negative: 1500,
    total_reviews: 26500,
    review_score: 9,
    review_score_desc: "Sehr positiv",
  },
};

export const EARLY_ACCESS_WISHLIST_ITEM = {
  appid: 1145350,
  priority: 1,
  dateAdded: "2024-06-15T13:00:00.000Z",
};
