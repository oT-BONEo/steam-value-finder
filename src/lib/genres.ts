import type { ScoredGame } from "@/types/steam";

// ============================================================
// Genre-Normalisierung
// Bekannte Steam-Genre-Varianten -> kanonischer deutscher Name
// ============================================================

const GENRE_SYNONYMS: Map<string, string> = new Map([
  // Action
  ["action", "Action"],
  // Adventure
  ["adventure", "Adventure"],
  ["abenteuer", "Adventure"],
  // RPG
  ["rpg", "RPG"],
  ["role playing", "RPG"],
  ["role-playing", "RPG"],
  ["rollenspiel", "RPG"],
  ["rollenspiele", "RPG"],
  // Strategie
  ["strategy", "Strategie"],
  ["strategie", "Strategie"],
  // Simulation
  ["simulation", "Simulation"],
  ["simulations", "Simulation"],
  ["simulationen", "Simulation"],
  // Casual
  ["casual", "Casual"],
  ["gelegenheitsspiele", "Casual"],
  // Indie
  ["indie", "Indie"],
  // Rennspiel
  ["racing", "Rennspiel"],
  ["rennspiel", "Rennspiel"],
  ["rennspiele", "Rennspiel"],
  // Sport
  ["sports", "Sport"],
  ["sport", "Sport"],
  ["sportspiele", "Sport"],
  // MMO
  ["massively multiplayer", "MMO"],
  ["massively-multiplayer", "MMO"],
  ["mmo", "MMO"],
  // Free-to-Play
  ["free to play", "Free-to-Play"],
  ["free-to-play", "Free-to-Play"],
  ["kostenlos spielbar", "Free-to-Play"],
  // Weitere
  ["jrpg", "JRPG"],
  ["survival", "Survival"],
  ["crafting", "Crafting"],
  ["open world", "Open World"],
  ["shooter", "Shooter"],
  ["roguelike", "Roguelike"],
  ["roguelite", "Roguelite"],
  ["puzzle", "Puzzle"],
  ["horror", "Horror"],
  ["sandbox", "Sandbox"],
  ["management", "Management"],
  ["building", "Building"],
  ["platformer", "Platformer"],
  ["fighting", "Fighting"],
  ["deckbuilding", "Deckbuilding"],
  ["tower defense", "Tower Defense"],
  ["visual novel", "Visual Novel"],
  ["metroidvania", "Metroidvania"],
  ["turn-based", "Rundenbasiert"],
  ["turn based", "Rundenbasiert"],
  ["rundenbasiert", "Rundenbasiert"],
  ["exploration", "Exploration"],
  ["mmoarpg", "MMO"],
  ["mmorpg", "MMO"],
]);

/**
 * Normalisiert eine einzelne Genre-Beschreibung.
 * - Trimmt Leerzeichen
 * - Lowercase für Lookup
 * - Singular/Plural Bindestrich-Varianten aufgelöst
 * - Fallback: Title-Case des Originals
 */
export function normalizeGenreDescription(description: string): string {
  const trimmed = description.trim();
  const lower = trimmed.toLowerCase();
  return GENRE_SYNONYMS.get(lower) ?? toTitleCase(trimmed);
}

/**
 * Wandelt einen String in Title-Case um (erster Buchstabe jedes Worts groß).
 */
function toTitleCase(str: string): string {
  return str
    .toLowerCase()
    .split(/\s+/)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
}

/**
 * Gibt alle eindeutigen normalisierten Genres eines Spiels zurück.
 * Duplikate werden entfernt (z.B. ["Strategy", "Strategie"] -> ["Strategie"]).
 */
export function getNormalizedGenres(game: ScoredGame): string[] {
  return [...new Set(game.genres.map((g) => normalizeGenreDescription(g.description)))];
}

// ============================================================
// Facettenlogik
// ============================================================

export type GenreFacet = {
  genre: string;
  label: string;
  count: number;
  selected: boolean;
};

const collator = new Intl.Collator("de", {
  sensitivity: "base",
  numeric: true,
});

/**
 * Prüft ob ein Spiel alle ausgewählten Genres besitzt (UND-Logik).
 */
export function matchesAllSelectedGenres(
  gameNormalizedGenres: string[],
  selectedGenres: string[]
): boolean {
  return selectedGenres.every((genre) =>
    gameNormalizedGenres.includes(genre)
  );
}

/**
 * Berechnet verfügbare Genre-Facetten aus der aktuellen Ergebnismenge.
 *
 * @param gamesAfterNonGenreFilters - Spiele nach Anwendung aller NICHT-Genre-Filter
 * @param selectedGenres - Aktuell ausgewählte Genres
 * @returns Alphabetisch sortierte Facetten mit Trefferzahlen
 */
export function getAvailableGenreFacets(
  gamesAfterNonGenreFilters: ScoredGame[],
  selectedGenres: string[]
): GenreFacet[] {
  // Spiele die alle ausgewählten Genres besitzen
  const gamesMatchingSelection = gamesAfterNonGenreFilters.filter((game) =>
    matchesAllSelectedGenres(getNormalizedGenres(game), selectedGenres)
  );

  // Zähle zusätzliche Genres (nicht bereits ausgewählte)
  const counts = new Map<string, number>();
  for (const game of gamesMatchingSelection) {
    for (const genre of getNormalizedGenres(game)) {
      if (selectedGenres.includes(genre)) continue;
      counts.set(genre, (counts.get(genre) ?? 0) + 1);
    }
  }

  // Ausgewählte Genres als Facetten (mit Gesamtzahl der passenden Spiele)
  const selectedFacets: GenreFacet[] = selectedGenres.map((genre) => ({
    genre,
    label: genre,
    count: gamesMatchingSelection.length,
    selected: true,
  }));

  // Verfügbare zusätzliche Genres (nur mit count > 0)
  const availableFacets: GenreFacet[] = [...counts.entries()]
    .filter(([, count]) => count > 0)
    .map(([genre, count]) => ({
      genre,
      label: genre,
      count,
      selected: false,
    }));

  // Kombinieren und alphabetisch sortieren
  const combined = [...selectedFacets, ...availableFacets];

  // Deduplizieren (falls ein Genre sowohl selected als auch available ist)
  const deduped = new Map<string, GenreFacet>();
  for (const facet of combined) {
    const existing = deduped.get(facet.genre);
    if (!existing || facet.selected) {
      deduped.set(facet.genre, facet);
    }
  }

  return [...deduped.values()].sort((a, b) =>
    collator.compare(a.label, b.label)
  );
}

/**
 * Filtert Spiele nach Genre mit UND-Logik.
 */
export function filterByGenre(
  games: ScoredGame[],
  selectedGenres: string[]
): ScoredGame[] {
  if (selectedGenres.length === 0) return games;
  return games.filter((game) =>
    matchesAllSelectedGenres(getNormalizedGenres(game), selectedGenres)
  );
}
