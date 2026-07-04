import type { SteamAppDetailsResponse, SteamReviewsResponse } from "@/types/steam";

/**
 * F2P-Spiel: Team Fortress 2
 * is_free: true, kein price_overview
 */
export const F2P_APPDETAILS: SteamAppDetailsResponse = {
  "440": {
    success: true,
    data: {
      type: "game",
      name: "Team Fortress 2",
      steam_appid: 440,
      required_age: 0,
      is_free: true,
      detailed_description: "Neun unterschiedliche Klassen...",
      about_the_game: "Neun unterschiedliche Klassen...",
      short_description: "Neun unterschiedliche Klassen bieten eine grosse Bandbreite...",
      header_image: "https://cdn.akamai.steamstatic.com/steam/apps/440/header.jpg",
      developers: ["Valve"],
      publishers: ["Valve"],
      categories: [
        { id: 1, description: "Mehrspieler" },
        { id: 49, description: "PvP" },
        { id: 36, description: "Online-PvP" },
      ],
      genres: [
        { id: "1", description: "Action" },
        { id: "7", description: "Shooter" },
      ],
      platforms: { windows: true, mac: true, linux: true },
      metacritic: { score: 92 },
      release_date: { coming_soon: false, date: "10. Okt. 2007" },
      price_overview: undefined,
    },
  },
};

export const F2P_REVIEWS: SteamReviewsResponse = {
  success: 1,
  query_summary: {
    total_positive: 9800000,
    total_negative: 500000,
    total_reviews: 10300000,
    review_score: 9,
    review_score_desc: "Ueberwaeltigend positiv",
  },
};

/**
 * Wunschlisteneintrag fuer ein F2P-Spiel.
 */
export const F2P_WISHLIST_ITEM = {
  appid: 440,
  priority: 1,
  dateAdded: "2024-01-15T10:00:00.000Z",
};
