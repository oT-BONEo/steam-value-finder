export const runtime = "nodejs";
export const maxDuration = 60;

import { fetchSteamWithRetry } from "@/lib/steamApi";
import { getCachedOrFetch } from "@/lib/cache";
import {
  InvalidSteamIdError,
  WishlistPrivateError,
  WishlistEmptyError,
  SteamUnavailableError,
  errorToResponse,
} from "@/lib/errors";
import type { SteamWishlistResponse, WishlistItem } from "@/types/steam";

function isValidSteamId(steamid: string): boolean {
  return /^\d{17}$/.test(steamid);
}

async function fetchWishlist(steamid: string): Promise<WishlistItem[]> {
  return getCachedOrFetch(
    "wishlist",
    steamid,
    600,
    async () => {
      try {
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
      } catch (error) {
        if (
          error instanceof WishlistEmptyError ||
          error instanceof WishlistPrivateError
        ) {
          throw error;
        }
        if (error instanceof Error) {
          if (
            error.message.includes("500") ||
            error.message.includes("502") ||
            error.message.includes("503") ||
            error.message.includes("404")
          ) {
            throw new WishlistPrivateError();
          }
        }
        throw new SteamUnavailableError();
      }
    }
  );
}

export async function GET(request: Request): Promise<Response> {
  try {
    const { searchParams } = new URL(request.url);
    const steamid = searchParams.get("steamid");

    if (!steamid || !isValidSteamId(steamid)) {
      throw new InvalidSteamIdError();
    }

    const wishlist = await fetchWishlist(steamid);
    return Response.json({ items: wishlist, count: wishlist.length });
  } catch (error) {
    return errorToResponse(error);
  }
}
