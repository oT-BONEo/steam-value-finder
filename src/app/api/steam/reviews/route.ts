export const runtime = "nodejs";
export const maxDuration = 60;

import { fetchSteamWithRetry, parallelWithLimit } from "@/lib/steamApi";
import { getCachedOrFetch } from "@/lib/cache";
import { errorToResponse } from "@/lib/errors";
import type { SteamReviewsResponse } from "@/types/steam";

type ReviewError = {
  appid: number;
  stage: "reviews";
  code: string;
  message: string;
};

type ReviewResult = {
  appid: number;
  reviewPercent: number | null;
  reviewCount: number | null;
  reviewLabel: string | null;
};

async function fetchReviewsForApp(appid: number): Promise<ReviewResult> {
  return getCachedOrFetch(
    "reviews",
    String(appid),
    10_800,
    async () => {
      try {
        const data = await fetchSteamWithRetry<SteamReviewsResponse>(
          `https://store.steampowered.com/appreviews/${appid}?json=1&language=all&purchase_type=all&num_per_page=0`
        );

        const summary = data.query_summary;
        if (!summary || summary.total_reviews === 0) {
          return {
            appid,
            reviewPercent: null,
            reviewCount: null,
            reviewLabel: null,
          };
        }

        const totalReviews = summary.total_reviews;
        const totalPositive = summary.total_positive;
        const reviewPercent = totalReviews > 0
          ? Math.round((totalPositive / totalReviews) * 100 * 100) / 100
          : null;

        return {
          appid,
          reviewPercent,
          reviewCount: totalReviews,
          reviewLabel: summary.review_score_desc || null,
        };
      } catch {
        return {
          appid,
          reviewPercent: null,
          reviewCount: null,
          reviewLabel: null,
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
      return Response.json({ reviews: [], errors: [] });
    }

    const errors: ReviewError[] = [];

    const reviews = await parallelWithLimit(
      appids,
      async (appid) => {
        try {
          return await fetchReviewsForApp(appid);
        } catch (err) {
          errors.push({
            appid,
            stage: "reviews",
            code: (err as Error).name || "fetch_error",
            message: (err as Error).message || "Anfrage fehlgeschlagen",
          });
          return {
            appid,
            reviewPercent: null,
            reviewCount: null,
            reviewLabel: null,
          };
        }
      },
      5
    );

    return Response.json({ reviews, errors });
  } catch (error) {
    if (error instanceof Error) {
      return Response.json({ error: error.message }, { status: 400 });
    }
    return errorToResponse(error);
  }
}
