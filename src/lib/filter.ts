import type { ScoredGame, ActiveFilters } from "@/types/steam";
import { hasCategory, CATEGORY_IDS } from "./categories";
import { matchesAllSelectedGenres, getNormalizedGenres } from "./genres";

export function filterGames(games: ScoredGame[], filters: ActiveFilters): ScoredGame[] {
  return games.filter((game) => {
    // Preis-Filter
    // showUnknownPrice = false -> ausblenden
    // showUnknownPrice = true -> unabhaengig vom Preisregler anzeigen
    // Angenommener Preis -> normal mit Preisregler filtern
    const hasUnknownPrice = !game.hasKnownPrice && !game.isFree;
    if (hasUnknownPrice && !filters.showUnknownPrice) {
      return false;
    }

    if (filters.priceRange && !hasUnknownPrice) {
      const price = game.hasKnownPrice
        ? (game.currentPriceCents ?? 0) / 100
        : (game.userSettings.assumedPrice ?? Infinity) / 100;

      if (price < filters.priceRange.min || (filters.priceRange.max < 120 && price > filters.priceRange.max)) {
        return false;
      }
    }

    // Genres – UND-Logik: Spiel muss ALLE ausgewählten Genres besitzen
    if (filters.genres.length > 0) {
      const gameGenres = getNormalizedGenres(game);
      if (!matchesAllSelectedGenres(gameGenres, filters.genres)) {
        return false;
      }
    }

    // Modi
    if (filters.modes.length > 0) {
      const hasMatch = filters.modes.some((mode) => {
        switch (mode) {
          case "singleplayer":
            return hasCategory(game.categories, CATEGORY_IDS.SINGLE_PLAYER);
          case "online_multiplayer":
            return hasCategory(game.categories, CATEGORY_IDS.MULTI_PLAYER) ||
                   hasCategory(game.categories, CATEGORY_IDS.ONLINE_PVP) ||
                   hasCategory(game.categories, CATEGORY_IDS.ONLINE_COOP);
          case "online_coop":
            return hasCategory(game.categories, CATEGORY_IDS.ONLINE_COOP);
          case "local_coop":
            return hasCategory(game.categories, CATEGORY_IDS.SHARED_SPLIT_SCREEN_COOP);
          case "pvp":
            return hasCategory(game.categories, CATEGORY_IDS.PVP) ||
                   hasCategory(game.categories, CATEGORY_IDS.ONLINE_PVP) ||
                   hasCategory(game.categories, CATEGORY_IDS.SHARED_SPLIT_SCREEN_PVP) ||
                   hasCategory(game.categories, CATEGORY_IDS.LAN_PVP);
          case "mmo":
            return game.genres.some((g) =>
              g.description.toLowerCase().includes("massively multiplayer") ||
              g.description.toLowerCase().includes("mmo")
            );
          default:
            return false;
        }
      });
      if (!hasMatch) return false;
    }

    // Status - Mehrfachauswahl als OR
    if (filters.status.length > 0) {
      const matchesAnyStatus = filters.status.some((status) => {
        switch (status) {
          case "released":
            return !game.comingSoon;
          case "early_access":
            return game.earlyAccess;
          case "unreleased":
            return game.comingSoon;
          default:
            return false;
        }
      });
      if (!matchesAnyStatus) return false;
    }

    // Bewertung
    if (filters.minRating !== null) {
      if (game.reviewPercent === null) return false;
      if (game.reviewPercent < filters.minRating) return false;
    }

    // Bewertungsanzahl
    if (filters.minReviewCount !== null) {
      if (game.reviewCount === null || game.reviewCount === 0) return false;
      if (game.reviewCount < filters.minReviewCount) return false;
    }

    // Nur reduzierte Spiele
    if (filters.showDiscountedOnly && game.discountPercent <= 0) {
      return false;
    }

    // Kostenlose Spiele anzeigen
    if (!filters.showFreeGames && game.isFree) {
      return false;
    }

    // DLCs anzeigen
    if (!filters.showDLC && game.type === "dlc") {
      return false;
    }

    // Demos anzeigen
    if (!filters.showDemos && game.type === "demo") {
      return false;
    }

    return true;
  });
}

/**
 * Wendet alle Filter AUSSER Genre an.
 * Wird für die Facettenberechnung verwendet: Genre-Facetten entstehen
 * aus der durch alle anderen Filter verbleibenden Grundmenge.
 */
export function filterGamesExcludingGenre(
  games: ScoredGame[],
  filters: ActiveFilters
): ScoredGame[] {
  return games.filter((game) => {
    const hasUnknownPrice = !game.hasKnownPrice && !game.isFree;
    if (hasUnknownPrice && !filters.showUnknownPrice) return false;

    if (filters.priceRange && !hasUnknownPrice) {
      const price = game.hasKnownPrice
        ? (game.currentPriceCents ?? 0) / 100
        : (game.userSettings.assumedPrice ?? Infinity) / 100;
      if (price < filters.priceRange.min || (filters.priceRange.max < 120 && price > filters.priceRange.max)) {
        return false;
      }
    }

    // Modi
    if (filters.modes.length > 0) {
      const hasMatch = filters.modes.some((mode) => {
        switch (mode) {
          case "singleplayer":
            return hasCategory(game.categories, CATEGORY_IDS.SINGLE_PLAYER);
          case "online_multiplayer":
            return hasCategory(game.categories, CATEGORY_IDS.MULTI_PLAYER) ||
                   hasCategory(game.categories, CATEGORY_IDS.ONLINE_PVP) ||
                   hasCategory(game.categories, CATEGORY_IDS.ONLINE_COOP);
          case "online_coop":
            return hasCategory(game.categories, CATEGORY_IDS.ONLINE_COOP);
          case "local_coop":
            return hasCategory(game.categories, CATEGORY_IDS.SHARED_SPLIT_SCREEN_COOP);
          case "pvp":
            return hasCategory(game.categories, CATEGORY_IDS.PVP) ||
                   hasCategory(game.categories, CATEGORY_IDS.ONLINE_PVP) ||
                   hasCategory(game.categories, CATEGORY_IDS.SHARED_SPLIT_SCREEN_PVP) ||
                   hasCategory(game.categories, CATEGORY_IDS.LAN_PVP);
          case "mmo":
            return game.genres.some((g) =>
              g.description.toLowerCase().includes("massively multiplayer") ||
              g.description.toLowerCase().includes("mmo")
            );
          default:
            return false;
        }
      });
      if (!hasMatch) return false;
    }

    // Status
    if (filters.status.length > 0) {
      const matchesAnyStatus = filters.status.some((status) => {
        switch (status) {
          case "released": return !game.comingSoon;
          case "early_access": return game.earlyAccess;
          case "unreleased": return game.comingSoon;
          default: return false;
        }
      });
      if (!matchesAnyStatus) return false;
    }

    // Bewertung
    if (filters.minRating !== null) {
      if (game.reviewPercent === null) return false;
      if (game.reviewPercent < filters.minRating) return false;
    }

    // Bewertungsanzahl
    if (filters.minReviewCount !== null) {
      if (game.reviewCount === null || game.reviewCount === 0) return false;
      if (game.reviewCount < filters.minReviewCount) return false;
    }

    if (filters.showDiscountedOnly && game.discountPercent <= 0) return false;
    if (!filters.showFreeGames && game.isFree) return false;
    if (!filters.showDLC && game.type === "dlc") return false;
    if (!filters.showDemos && game.type === "demo") return false;

    return true;
  });
}

export function getTopCandidate(games: ScoredGame[]): ScoredGame | null {
  // Erster sinnvoll kalkulierbarer Eintrag
  return (
    games.find((g) => g.valueClass !== "unknown" && g.valueClass !== "free") ??
    games[0] ??
    null
  );
}
