import type { ScoredGame, SortOption } from "@/types/steam";

const VALUE_CLASS_ORDER: Record<string, number> = {
  godlike: 0,
  good: 1,
  below_target: 2,
  free: 3,
  unknown: 4,
};

export function sortGames(games: ScoredGame[], sort: SortOption): ScoredGame[] {
  const sorted = [...games];

  switch (sort) {
    case "best_value":
      sorted.sort((a, b) => {
        const orderA = VALUE_CLASS_ORDER[a.valueClass] ?? 99;
        const orderB = VALUE_CLASS_ORDER[b.valueClass] ?? 99;
        if (orderA !== orderB) return orderA - orderB;

        // Gleiche Klasse: niedrigere Kosten pro Stunde
        const costA = a.costPerHour ?? Infinity;
        const costB = b.costPerHour ?? Infinity;
        if (costA !== costB) return costA - costB;

        // Dann: hoehere Bewertung
        const ratingA = a.reviewPercent ?? 0;
        const ratingB = b.reviewPercent ?? 0;
        if (ratingA !== ratingB) return ratingB - ratingA;

        // Dann: hoehere Review-Anzahl
        const countA = a.reviewCount ?? 0;
        const countB = b.reviewCount ?? 0;
        if (countA !== countB) return countB - countA;

        // Stabil: App-ID
        return a.appid - b.appid;
      });
      break;

    case "lowest_cost_per_hour":
      sorted.sort((a, b) => {
        const costA = a.costPerHour ?? Infinity;
        const costB = b.costPerHour ?? Infinity;
        if (costA !== costB) return costA - costB;
        return a.appid - b.appid;
      });
      break;

    case "highest_rating":
      sorted.sort((a, b) => {
        const ra = a.reviewPercent ?? -1;
        const rb = b.reviewPercent ?? -1;
        if (ra !== rb) return rb - ra;
        return a.appid - b.appid;
      });
      break;

    case "highest_review_count":
      sorted.sort((a, b) => {
        const ca = a.reviewCount ?? -1;
        const cb = b.reviewCount ?? -1;
        if (ca !== cb) return cb - ca;
        return a.appid - b.appid;
      });
      break;

    case "biggest_discount":
      sorted.sort((a, b) => {
        if (b.discountPercent !== a.discountPercent) return b.discountPercent - a.discountPercent;
        return a.appid - b.appid;
      });
      break;

    case "price_asc":
      sorted.sort((a, b) => {
        const pa = a.currentPriceCents ?? Infinity;
        const pb = b.currentPriceCents ?? Infinity;
        if (pa !== pb) return pa - pb;
        return a.appid - b.appid;
      });
      break;

    case "price_desc":
      sorted.sort((a, b) => {
        const pa = a.currentPriceCents ?? -Infinity;
        const pb = b.currentPriceCents ?? -Infinity;
        if (pa !== pb) return pb - pa;
        return a.appid - b.appid;
      });
      break;

    case "newest_release":
      sorted.sort((a, b) => {
        const ra = b.releaseTimestamp ?? 0;
        const rb = a.releaseTimestamp ?? 0;
        if (ra !== rb) return ra - rb;
        return a.appid - b.appid;
      });
      break;

    case "recently_added": {
      sorted.sort((a, b) => {
        const da = b.dateAdded ? new Date(b.dateAdded).getTime() : 0;
        const db = a.dateAdded ? new Date(a.dateAdded).getTime() : 0;
        if (da !== db) return da - db;
        return a.appid - b.appid;
      });
      break;
    }

    case "oldest_added": {
      sorted.sort((a, b) => {
        const da = a.dateAdded ? new Date(a.dateAdded).getTime() : Infinity;
        const db = b.dateAdded ? new Date(b.dateAdded).getTime() : Infinity;
        if (da !== db) return da - db;
        return a.appid - b.appid;
      });
      break;
    }
  }

  return sorted;
}
