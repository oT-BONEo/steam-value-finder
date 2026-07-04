export const runtime = "nodejs";
export const maxDuration = 60;

import { fetchSteamWithRetry, parallelWithLimit } from "@/lib/steamApi";
import { getCachedOrFetch } from "@/lib/cache";
import { errorToResponse } from "@/lib/errors";
import type { SteamAppDetailsResponse, SteamGame } from "@/types/steam";

type AppError = {
  appid: number;
  stage: "appdetails";
  code: string;
  message: string;
};

function mapType(type: string): SteamGame["type"] {
  switch (type?.toLowerCase()) {
    case "game": return "game";
    case "dlc": return "dlc";
    case "demo": return "demo";
    case "software": return "software";
    default: return "unknown";
  }
}

/**
 * Parse release date strings from Steam API.
 * Handles German formats ("18. M\u00e4rz 2026", "Q4 2026", "Demn\u00e4chst")
 * and English formats ("18 Mar 2026", "Mar 18 2026").
 * Returns null timestamp for unparseable dates.
 */
function parseReleaseDate(dateStr: string): { text: string | null; timestamp: number | null; comingSoon: boolean } {
  if (!dateStr) return { text: null, timestamp: null, comingSoon: false };

  const trimmed = dateStr.trim();

  // Quarter strings (e.g. "Q4 2026")
  const quarterMatch = trimmed.match(/^Q([1-4])\s+(\d{4})$/i);
  if (quarterMatch) {
    const quarter = parseInt(quarterMatch[1], 10);
    const year = parseInt(quarterMatch[2], 10);
    const month = (quarter - 1) * 3; // Q1=Jan, Q2=Apr, Q3=Jul, Q4=Oct
    const date = new Date(year, month, 1);
    return {
      text: trimmed,
      timestamp: date.getTime(),
      comingSoon: true,
    };
  }

  // Coming-soon keywords (German/English)
  const comingSoonKeywords = [
    "demn\u00e4chst", "bald", "coming soon", "soon", "tba", "tbd",
    "in entwicklung", "in development", "to be announced",
  ];
  if (comingSoonKeywords.some((kw) => trimmed.toLowerCase() === kw)) {
    return { text: trimmed, timestamp: null, comingSoon: true };
  }

  // German format: "18. M\u00e4rz 2026" or "18. Mrz 2026"
  const germanMonthMap: Record<string, number> = {
    "januar": 0, "jan": 0,
    "februar": 1, "feb": 1,
    "m\u00e4rz": 2, "mrz": 2, "m\u00e4r": 2,
    "april": 3, "apr": 3,
    "mai": 4,
    "juni": 5, "jun": 5,
    "juli": 6, "jul": 6,
    "august": 7, "aug": 7,
    "september": 8, "sep": 8,
    "oktober": 9, "okt": 9,
    "november": 10, "nov": 10,
    "dezember": 11, "dez": 11,
  };

  const germanMatch = trimmed.match(/^(\d{1,2})\.?\s+([a-z\u00e4]+)\s+(\d{4})$/i);
  if (germanMatch) {
    const day = parseInt(germanMatch[1], 10);
    const monthName = germanMatch[2].toLowerCase();
    const year = parseInt(germanMatch[3], 10);
    const month = germanMonthMap[monthName];
    if (month !== undefined && !isNaN(day) && !isNaN(year)) {
      const date = new Date(year, month, day);
      return {
        text: trimmed,
        timestamp: date.getTime(),
        comingSoon: date.getTime() > Date.now(),
      };
    }
  }

  // English format: "18 Mar 2026"
  const engMatch = trimmed.match(/^(\d{1,2})\s+([a-z]+)\s+(\d{4})$/i);
  if (engMatch) {
    const date = new Date(trimmed);
    if (!isNaN(date.getTime())) {
      return {
        text: trimmed,
        timestamp: date.getTime(),
        comingSoon: date.getTime() > Date.now(),
      };
    }
  }

  // English format: "Mar 18, 2026" or "March 18, 2026"
  const usMatch = trimmed.match(/^([a-z]+)\s+(\d{1,2}),?\s+(\d{4})$/i);
  if (usMatch) {
    const date = new Date(trimmed);
    if (!isNaN(date.getTime())) {
      return {
        text: trimmed,
        timestamp: date.getTime(),
        comingSoon: date.getTime() > Date.now(),
      };
    }
  }

  // Generic fallback for ISO-like or numeric formats
  const timestamp = Date.parse(trimmed);
  if (!isNaN(timestamp)) {
    return {
      text: trimmed,
      timestamp,
      comingSoon: timestamp > Date.now(),
    };
  }

  // Unparseable – return null timestamp
  return { text: trimmed, timestamp: null, comingSoon: false };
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
                 (data.about_the_game || "").toLowerCase().includes("early access") ||
                 (data.short_description || "").toLowerCase().includes("fr\u00fcher zugriff") ||
                 (data.about_the_game || "").toLowerCase().includes("fr\u00fcher zugriff"),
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
  return getCachedOrFetch(
    "appdetails",
    String(appid),
    43_200,
    async () => {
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
  );
}

function validateAppIds(body: unknown): number[] {
  if (body === null || typeof body !== "object") {
    throw new Error("Request body must be a JSON object");
  }

  const { appids } = body as Record<string, unknown>;

  if (!Array.isArray(appids)) {
    throw new Error("'appids' must be an array");
  }

  if (appids.length === 0) {
    return [];
  }

  if (appids.length > 100) {
    throw new Error("Maximum 100 appids allowed per request");
  }

  const validated: number[] = [];
  for (const id of appids) {
    if (!Number.isInteger(id) || id <= 0) {
      throw new Error(`Invalid appid: ${String(id)}. Must be a positive integer`);
    }
    validated.push(id);
  }

  // Deduplicate while preserving order
  return [...new Set(validated)];
}

export async function POST(request: Request): Promise<Response> {
  try {
    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return Response.json({ error: "Invalid JSON body" }, { status: 400 });
    }

    const appids = validateAppIds(body);

    if (appids.length === 0) {
      return Response.json({ games: [], errors: [] });
    }

    const errors: AppError[] = [];

    const games = await parallelWithLimit(
      appids,
      async (appid) => {
        try {
          return await fetchAppDetails(appid);
        } catch (err) {
          errors.push({
            appid,
            stage: "appdetails",
            code: (err as Error).name || "fetch_error",
            message: (err as Error).message || "Anfrage fehlgeschlagen",
          });
          return normalizeAppData(appid, undefined);
        }
      },
      5
    );

    return Response.json({ games, errors });
  } catch (error) {
    if (error instanceof Error) {
      return Response.json({ error: error.message }, { status: 400 });
    }
    return errorToResponse(error);
  }
}
