import type { SteamAppDetailsResponse, SteamReviewsResponse } from "@/types/steam";

/**
 * Demo: SteamWorld Build Demo
 * type: "demo", ist kostenlos
 */
export const DEMO_APPDETAILS: SteamAppDetailsResponse = {
  "2490760": {
    success: true,
    data: {
      type: "demo",
      name: "SteamWorld Build Demo",
      steam_appid: 2490760,
      required_age: 0,
      is_free: true,
      detailed_description: "Baue deine eigene Stadt in SteamWorld Build!",
      about_the_game: "Baue deine eigene Stadt in SteamWorld Build!",
      short_description: "Baue deine eigene Stadt in SteamWorld Build!",
      header_image: "https://cdn.akamai.steamstatic.com/steam/apps/2490760/header.jpg",
      developers: ["The Station"],
      publishers: ["Thunderful Publishing"],
      categories: [
        { id: 2, description: "Einzelspieler" },
      ],
      genres: [
        { id: "2", description: "Strategie" },
        { id: "28", description: "Simulation" },
      ],
      platforms: { windows: true, mac: false, linux: false },
      release_date: { coming_soon: false, date: "1. Dez. 2023" },
      price_overview: undefined,
    },
  },
};

export const DEMO_REVIEWS: SteamReviewsResponse = {
  success: 1,
  query_summary: {
    total_positive: 500,
    total_negative: 50,
    total_reviews: 550,
    review_score: 8,
    review_score_desc: "Sehr positiv",
  },
};

export const DEMO_WISHLIST_ITEM = {
  appid: 2490760,
  priority: 1,
  dateAdded: "2024-03-15T10:00:00.000Z",
};
