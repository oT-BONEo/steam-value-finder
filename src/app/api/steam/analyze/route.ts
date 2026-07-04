export const runtime = "nodejs";
export const maxDuration = 60;

import { fetchSteamWithRetry, parallelWithLimit } from "@/lib/steamApi";
import {
  InvalidSteamIdError,
  WishlistPrivateError,
  WishlistEmptyError,
  SteamUnavailableError,
  errorToResponse,
} from "@/lib/errors";
import type {
  SteamWishlistResponse,
  SteamAppDetailsResponse,
  SteamReviewsResponse,
  WishlistItem,
  SteamGame,
} from "@/types/steam";

function isValidSteamId(steamid: string): boolean {
  return /^\d{17}$/.test(steamid);
}

async function fetchWishlist(steamid: string): Promise<WishlistItem[]> {
  const data = await fetchSteamWithRetry<SteamWishlistResponse>(
    `https://api.steampowered.com/IWishlistService/GetWishlist/v1/?steamid=${steamid}`
  );

  const items = data.response?.items;
  if (!items || items.length === 0) {
    throw new WishlistEmptyError();
  }

  return items.map((item) => ({
    appid: item.appid,
    priority: item.priority,
    dateAdded: item.date_added ? new Date(item.date_added * 1000).toISOString() : null,
  }));
}

function mapType(type: string): SteamGame["type"] {
  switch (type?.toLowerCase()) {
    case "game": return "game";
    case "dlc": return "dlc";
    case "demo": return "demo";
    case "software": return "software";
    default: return "unknown";
  }
}

function parseReleaseDate(dateStr: string): { text: string | null; timestamp: number | null; comingSoon: boolean } {
  if (!dateStr) return { text: null, timestamp: null, comingSoon: false };
  const timestamp = Date.parse(dateStr);
  return {
    text: dateStr,
    timestamp: isNaN(timestamp) ? null : timestamp,
    comingSoon: timestamp > Date.now(),
  };
}

function normalizeAppData(appid: number, data?: SteamAppDetailsResponse[string]["data"]): Partial<SteamGame> {
  if (!data) {
    return {
      appid,
      name: "Unknown",
      type: "unknown",
      storeUrl: `https://store.steampowered.com/app/${appid}`,
      imageUrl: null,
      shortDescription: null,
      wishlistPriority: 0,
      dateAdded: null,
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
  }

  const priceOverview = data.price_overview;
  const isFree = data.is_free || false;
  const releaseInfo = parseReleaseDate(data.release_date?.date || "");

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
    appid: data.steam_appid || appid,
    name: data.name || "Unknown",
    type: mapType(data.type),
    storeUrl: `https://store.steampowered.com/app/${data.steam_appid || appid}`,
    imageUrl: data.header_image || null,
    shortDescription: data.short_description || null,
    wishlistPriority: 0,
    dateAdded: null,
    isFree,
    currentPriceCents,
    originalPriceCents,
    discountPercent,
    currency,
    hasKnownPrice,
    releaseDateText: releaseInfo.text,
    releaseTimestamp: releaseInfo.timestamp,
    comingSoon: data.release_date?.coming_soon || releaseInfo.comingSoon,
    earlyAccess: (data.short_description || "").toLowerCase().includes("early access") ||
                 (data.about_the_game || "").toLowerCase().includes("early access"),
    genres: (data.genres || []).map((g) => ({ id: g.id, description: g.description })),
    categories: (data.categories || []).map((c) => ({ id: c.id, description: c.description })),
    developers: data.developers || [],
    publishers: data.publishers || [],
    reviewPercent: null,
    reviewCount: null,
    reviewLabel: null,
    metacritic: data.metacritic?.score || null,
    platforms: data.platforms || { windows: false, mac: false, linux: false },
    fetchStatus: "ok",
    fetchedAt: new Date().toISOString(),
  };
}

async function fetchAppDetails(appid: number): Promise<Partial<SteamGame>> {
  try {
    const data = await fetchSteamWithRetry<SteamAppDetailsResponse>(
      `https://store.steampowered.com/api/appdetails?appids=${appid}&cc=de&l=german`
    );
    const result = data[String(appid)];
    if (!result || !result.success) {
      return normalizeAppData(appid, undefined);
    }
    return normalizeAppData(appid, result.data);
  } catch {
    return {
      ...normalizeAppData(appid, undefined),
      fetchStatus: "failed" as const,
    };
  }
}

async function fetchReviewsForApp(appid: number): Promise<{ reviewPercent: number | null; reviewCount: number | null; reviewLabel: string | null }> {
  try {
    const data = await fetchSteamWithRetry<SteamReviewsResponse>(
      `https://store.steampowered.com/appreviews/${appid}?json=1&language=all&purchase_type=all&num_per_page=0`
    );

    const summary = data.query_summary;
    if (!summary || summary.total_reviews === 0) {
      return { reviewPercent: null, reviewCount: null, reviewLabel: null };
    }

    const totalReviews = summary.total_reviews;
    const totalPositive = summary.total_positive;
    const reviewPercent = totalReviews > 0
      ? Math.round((totalPositive / totalReviews) * 100 * 100) / 100
      : null;

    return {
      reviewPercent,
      reviewCount: totalReviews,
      reviewLabel: summary.review_score_desc || null,
    };
  } catch {
    return { reviewPercent: null, reviewCount: null, reviewLabel: null };
  }
}

export async function GET(request: Request): Promise<Response> {
  try {
    const { searchParams } = new URL(request.url);
    const steamid = searchParams.get("steamid");

    if (!steamid || !isValidSteamId(steamid)) {
      throw new InvalidSteamIdError();
    }

    const wishlist = await fetchWishlist(steamid);
    const appids = wishlist.map((w) => w.appid);

    const appDetails = await parallelWithLimit(
      appids,
      (appid) => fetchAppDetails(appid),
      5
    );

    const reviews = await parallelWithLimit(
      appids,
      (appid) => fetchReviewsForApp(appid),
      5
    );

    const reviewMap = new Map(
      reviews.map((r, i) => [appids[i], r])
    );

    const games = appDetails.map((details, i) => {
      const wishlistItem = wishlist[i];
      const review = reviewMap.get(wishlistItem.appid);

      return {
        ...details,
        appid: wishlistItem.appid,
        wishlistPriority: wishlistItem.priority,
        dateAdded: wishlistItem.dateAdded,
        reviewPercent: review?.reviewPercent ?? null,
        reviewCount: review?.reviewCount ?? null,
        reviewLabel: review?.reviewLabel ?? null,
      };
    });

    const partialCount = games.filter((g) => g.fetchStatus === "partial" || g.fetchStatus === "failed").length;

    return Response.json({
      games,
      total: games.length,
      partial: partialCount,
      steamid,
    });
  } catch (error) {
    if (error instanceof InvalidSteamIdError) {
      return errorToResponse(error);
    }
    if (error instanceof WishlistEmptyError) {
      return errorToResponse(error);
    }
    if (error instanceof WishlistPrivateError) {
      return errorToResponse(error);
    }
    return errorToResponse(new SteamUnavailableError());
  }
}
