import type { SteamReviewsResponse } from "@/types/steam";

/**
 * Reviews fuer jedes Spiel aus der PUBLIC_WISHLIST.
 * Alle mit positiven Bewertungen.
 */
export const REVIEWS_730: SteamReviewsResponse = {
  success: 1,
  query_summary: {
    total_positive: 7500000,
    total_negative: 900000,
    total_reviews: 8400000,
    review_score: 9,
    review_score_desc: "Sehr positiv",
  },
};

export const REVIEWS_570: SteamReviewsResponse = {
  success: 1,
  query_summary: {
    total_positive: 1800000,
    total_negative: 400000,
    total_reviews: 2200000,
    review_score: 9,
    review_score_desc: "Sehr positiv",
  },
};

export const REVIEWS_1172470: SteamReviewsResponse = {
  success: 1,
  query_summary: {
    total_positive: 450000,
    total_negative: 100000,
    total_reviews: 550000,
    review_score: 8,
    review_score_desc: "Sehr positiv",
  },
};

export const REVIEWS_892970: SteamReviewsResponse = {
  success: 1,
  query_summary: {
    total_positive: 350000,
    total_negative: 25000,
    total_reviews: 375000,
    review_score: 9,
    review_score_desc: "Ueberwaeltigend positiv",
  },
};

export const REVIEWS_1245620: SteamReviewsResponse = {
  success: 1,
  query_summary: {
    total_positive: 520000,
    total_negative: 45000,
    total_reviews: 565000,
    review_score: 9,
    review_score_desc: "Ueberwaeltigend positiv",
  },
};

/**
 * Alle Reviews zusammengefasst als API-Antwort der Reviews-Route.
 */
export const ALL_REVIEWS_RESPONSE = {
  reviews: [
    { appid: 730, reviewPercent: 89.29, reviewCount: 8400000, reviewLabel: "Sehr positiv" },
    { appid: 570, reviewPercent: 81.82, reviewCount: 2200000, reviewLabel: "Sehr positiv" },
    { appid: 1172470, reviewPercent: 81.82, reviewCount: 550000, reviewLabel: "Sehr positiv" },
    { appid: 892970, reviewPercent: 93.33, reviewCount: 375000, reviewLabel: "Ueberwaeltigend positiv" },
    { appid: 1245620, reviewPercent: 92.04, reviewCount: 565000, reviewLabel: "Ueberwaeltigend positiv" },
  ],
};

/**
 * Einzelne Review-Antworten als Map fuer einfacheren Zugriff.
 */
export const REVIEWS_MAP: Record<number, SteamReviewsResponse> = {
  730: REVIEWS_730,
  570: REVIEWS_570,
  1172470: REVIEWS_1172470,
  892970: REVIEWS_892970,
  1245620: REVIEWS_1245620,
};
