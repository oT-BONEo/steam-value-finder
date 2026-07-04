import type { SteamAppDetailsResponse, SteamReviewsResponse } from "@/types/steam";

/**
 * DLC: Elden Ring Shadow of the Erdtree
 * type: "dlc", hat price_overview
 */
export const DLC_APPDETAILS: SteamAppDetailsResponse = {
  "2778580": {
    success: true,
    data: {
      type: "dlc",
      name: "ELDEN RING Shadow of the Erdtree",
      steam_appid: 2778580,
      required_age: 16,
      is_free: false,
      detailed_description: "Shadow of the Erdtree ist die einzige Erweiterung...",
      about_the_game: "Shadow of the Erdtree ist die einzige Erweiterung...",
      short_description: "Shadow of the Erdtree ist die einzige Erweiterung...",
      header_image: "https://cdn.akamai.steamstatic.com/steam/apps/2778580/header.jpg",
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
      metacritic: { score: 95 },
      release_date: { coming_soon: false, date: "21. Jun. 2024" },
      price_overview: {
        currency: "EUR",
        initial: 3999,
        final: 3999,
        discount_percent: 0,
        final_formatted: "39,99 EUR",
      },
    },
  },
};

export const DLC_REVIEWS: SteamReviewsResponse = {
  success: 1,
  query_summary: {
    total_positive: 180000,
    total_negative: 20000,
    total_reviews: 200000,
    review_score: 9,
    review_score_desc: "Sehr positiv",
  },
};

export const DLC_WISHLIST_ITEM = {
  appid: 2778580,
  priority: 1,
  dateAdded: "2024-06-01T08:00:00.000Z",
};
