import type { SteamGame, ConfidenceLevel } from "@/types/steam";

export function calculateConfidence(game: SteamGame): ConfidenceLevel {
  const isReleased = !game.comingSoon && game.releaseTimestamp !== null && game.releaseTimestamp < Date.now();
  const hasPrice = game.hasKnownPrice;
  const reviewCount = game.reviewCount ?? 0;

  // Pruefe auf widerspruechliche Daten
  const hasContradictions =
    (game.reviewPercent !== null && game.reviewCount === 0) ||
    (game.reviewCount !== null && game.reviewCount > 0 && game.reviewPercent === null);

  // Klarer Archetyp
  const hasClearArchetype = game.genres.length > 0 && game.genres.some(
    (g) => !g.description.toLowerCase().includes("indie") || game.genres.length > 1
  );

  // Hoch
  if (
    isReleased &&
    reviewCount >= 10000 &&
    hasClearArchetype &&
    hasPrice &&
    !hasContradictions
  ) {
    return "high";
  }

  // Mittel
  if (
    reviewCount >= 1000 &&
    hasClearArchetype
  ) {
    return "medium";
  }

  if (
    game.earlyAccess &&
    reviewCount >= 1000
  ) {
    return "medium";
  }

  // Niedrig
  return "low";
}
