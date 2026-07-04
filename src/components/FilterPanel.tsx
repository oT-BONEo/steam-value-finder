"use client";

import type { ActiveFilters, SortOption } from "@/types/steam";
import type { GenreFacet } from "@/lib/genres";
import DualRangeSlider from "./DualRangeSlider";

type Props = {
  filters: ActiveFilters;
  sort: SortOption;
  onFiltersChange: (filters: ActiveFilters) => void;
  onSortChange: (sort: SortOption) => void;
  onReset: () => void;
  genreFacets: GenreFacet[];
  activeFilterCount: number;
};

const SORT_OPTIONS: { value: SortOption; label: string }[] = [
  { value: "best_value", label: "Beste Kaufkandidaten" },
  { value: "lowest_cost_per_hour", label: "Niedrigste Kosten pro Stunde" },
  { value: "highest_rating", label: "Hoechste Nutzerwertung" },
  { value: "highest_review_count", label: "Hoechste Review-Anzahl" },
  { value: "biggest_discount", label: "Groesster Rabatt" },
  { value: "price_asc", label: "Preis aufsteigend" },
  { value: "price_desc", label: "Preis absteigend" },
  { value: "newest_release", label: "Neuestes Release" },
  { value: "recently_added", label: "Zuletzt hinzugefuegt" },
  { value: "oldest_added", label: "Zuerst hinzugefuegt" },
];

const MODE_OPTIONS = [
  { value: "singleplayer", label: "Singleplayer" },
  { value: "online_multiplayer", label: "Online-Multiplayer" },
  { value: "online_coop", label: "Online-Koop" },
  { value: "local_coop", label: "Lokaler Koop" },
  { value: "pvp", label: "PvP" },
  { value: "mmo", label: "MMO" },
];

const STATUS_OPTIONS = [
  { value: "released", label: "Veroeffentlicht" },
  { value: "early_access", label: "Early Access" },
  { value: "unreleased", label: "Unveroeffentlicht" },
];

export default function FilterPanel({
  filters,
  sort,
  onFiltersChange,
  onSortChange,
  onReset,
  genreFacets,
  activeFilterCount,
}: Props) {
  const update = (partial: Partial<ActiveFilters>) => {
    onFiltersChange({ ...filters, ...partial });
  };

  const toggleGenre = (genre: string) => {
    const genres = filters.genres.includes(genre)
      ? filters.genres.filter((g) => g !== genre)
      : [...filters.genres, genre];
    update({ genres });
  };

  const toggleMode = (mode: string) => {
    const modes = filters.modes.includes(mode)
      ? filters.modes.filter((m) => m !== mode)
      : [...filters.modes, mode];
    update({ modes });
  };

  const toggleStatus = (status: string) => {
    const statusArr = filters.status.includes(status)
      ? filters.status.filter((s) => s !== status)
      : [...filters.status, status];
    update({ status: statusArr });
  };

  return (
    <aside className="rounded-xl border border-[var(--panel-border)] bg-[var(--panel-bg)] p-4" aria-label="Filter und Sortierung">
      {/* Sort */}
      <div className="mb-4">
        <label htmlFor="sort-select" className="mb-1 block text-sm font-semibold text-[var(--text-primary)]">
          Sortierung
        </label>
        <select
          id="sort-select"
          value={sort}
          onChange={(e) => onSortChange(e.target.value as SortOption)}
          className="w-full rounded border border-[var(--input-border)] bg-[var(--input-bg)] px-3 py-2 text-sm text-[var(--text-primary)] focus:border-[var(--accent)] focus:ring-2 focus:ring-[var(--accent)]"
        >
          {SORT_OPTIONS.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>
      </div>

      {/* Active Filters Count */}
      {activeFilterCount > 0 && (
        <div className="mb-3 flex items-center justify-between">
          <span className="text-sm text-[var(--warning)]">{activeFilterCount} Filter aktiv</span>
          <button
            onClick={onReset}
            className="text-sm text-[var(--accent)] hover:text-[var(--accent)] focus:outline-none focus:ring-2 focus:ring-[var(--accent)]"
          >
            Zuruecksetzen
          </button>
        </div>
      )}

      {/* Price Range */}
      <fieldset className="mb-4">
        <legend className="mb-2 text-sm font-semibold text-[var(--text-primary)]">Preisbereich (EUR)</legend>
        <DualRangeSlider
          min={0}
          max={120}
          minValue={filters.priceRange?.min ?? 0}
          maxValue={filters.priceRange?.max ?? 120}
          onChange={(min, max) => update({ priceRange: { min, max } })}
          label=""
        />
        <div className="mt-2 flex items-center gap-2">
          <input
            type="number"
            min={0}
            max={120}
            value={filters.priceRange?.min ?? 0}
            onChange={(e) => update({
              priceRange: {
                min: Math.min(Number(e.target.value) || 0, filters.priceRange?.max ?? 120),
                max: filters.priceRange?.max ?? 120,
              },
            })}
            className="w-20 rounded border border-[var(--input-border)] bg-[var(--input-bg)] px-2 py-1 text-sm text-[var(--text-primary)]"
            aria-label="Mindestpreis"
          />
          <span className="text-[var(--text-secondary)]">-</span>
          <input
            type="number"
            min={0}
            max={120}
            value={filters.priceRange?.max ?? 120}
            onChange={(e) => update({
              priceRange: {
                min: filters.priceRange?.min ?? 0,
                max: Math.max(Number(e.target.value) || 120, filters.priceRange?.min ?? 0),
              },
            })}
            className="w-20 rounded border border-[var(--input-border)] bg-[var(--input-bg)] px-2 py-1 text-sm text-[var(--text-primary)]"
            aria-label="Hoechstpreis"
          />
        </div>
      </fieldset>

      {/* Genres – Dynamische Facetten */}
      <fieldset className="mb-4">
        <legend className="mb-2 text-sm font-semibold text-[var(--text-primary)]">
          Genres {genreFacets.length > 0 && `(${genreFacets.length})`}
        </legend>
        {genreFacets.length === 0 ? (
          <p className="text-xs text-[var(--text-secondary)]">Keine Genres verfuegbar</p>
        ) : (
          <div className="flex flex-wrap gap-1">
            {genreFacets.map((facet) => (
              <button
                key={facet.genre}
                data-testid={`genre-filter-${facet.genre}`}
                aria-label={`Genre ${facet.label}${facet.selected ? " – aktiv" : ""}`}
                onClick={() => toggleGenre(facet.genre)}
                className={`inline-flex items-center gap-1 rounded px-2 py-1 text-xs transition-colors focus:outline-none focus:ring-2 focus:ring-[var(--accent)] ${
                  facet.selected
                    ? "bg-[var(--accent)] text-white"
                    : "bg-[var(--input-bg)] text-[var(--text-secondary)] hover:bg-[var(--input-border)]"
                }`}
                aria-pressed={facet.selected}
                title={facet.selected ? `${facet.label} – aktiv` : `${facet.label} – ${facet.count} Treffer`}
              >
                {facet.label}
                {!facet.selected && facet.count > 0 && (
                  <span className="ml-0.5 text-[10px] opacity-70">{facet.count}</span>
                )}
              </button>
            ))}
          </div>
        )}
      </fieldset>

      {/* Modes */}
      <fieldset className="mb-4">
        <legend className="mb-2 text-sm font-semibold text-[var(--text-primary)]">Modi</legend>
        <div className="flex flex-wrap gap-1">
          {MODE_OPTIONS.map((mode) => (
            <button
              key={mode.value}
              onClick={() => toggleMode(mode.value)}
              className={`rounded px-2 py-1 text-xs transition-colors focus:outline-none focus:ring-2 focus:ring-[var(--accent)] ${
                filters.modes.includes(mode.value)
                  ? "bg-[var(--accent)] text-[var(--text-primary)]"
                  : "bg-[var(--input-bg)] text-[var(--text-secondary)] hover:bg-[var(--input-border)]"
              }`}
              aria-pressed={filters.modes.includes(mode.value)}
            >
              {mode.label}
            </button>
          ))}
        </div>
      </fieldset>

      {/* Status */}
      <fieldset className="mb-4">
        <legend className="mb-2 text-sm font-semibold text-[var(--text-primary)]">Status</legend>
        <div className="flex flex-wrap gap-1">
          {STATUS_OPTIONS.map((status) => (
            <button
              key={status.value}
              onClick={() => toggleStatus(status.value)}
              className={`rounded px-2 py-1 text-xs transition-colors focus:outline-none focus:ring-2 focus:ring-[var(--accent)] ${
                filters.status.includes(status.value)
                  ? "bg-[var(--accent)] text-[var(--text-primary)]"
                  : "bg-[var(--input-bg)] text-[var(--text-secondary)] hover:bg-[var(--input-border)]"
              }`}
              aria-pressed={filters.status.includes(status.value)}
            >
              {status.label}
            </button>
          ))}
        </div>
      </fieldset>

      {/* Rating */}
      <div className="mb-4">
        <label htmlFor="min-rating" className="mb-1 block text-sm font-semibold text-[var(--text-primary)]">
          Mindestbewertung
        </label>
        <select
          id="min-rating"
          value={filters.minRating ?? ""}
          onChange={(e) => update({ minRating: e.target.value ? Number(e.target.value) : null })}
          className="w-full rounded border border-[var(--input-border)] bg-[var(--input-bg)] px-3 py-2 text-sm text-[var(--text-primary)] focus:border-[var(--accent)] focus:ring-2 focus:ring-[var(--accent)]"
        >
          <option value="">Egal</option>
          <option value="70">Mindestens 70%</option>
          <option value="80">Mindestens 80%</option>
          <option value="90">Mindestens 90%</option>
        </select>
      </div>

      {/* Review Count */}
      <div className="mb-4">
        <label htmlFor="min-reviews" className="mb-1 block text-sm font-semibold text-[var(--text-primary)]">
          Mindestanzahl Reviews
        </label>
        <select
          id="min-reviews"
          value={filters.minReviewCount ?? ""}
          onChange={(e) => update({ minReviewCount: e.target.value ? Number(e.target.value) : null })}
          className="w-full rounded border border-[var(--input-border)] bg-[var(--input-bg)] px-3 py-2 text-sm text-[var(--text-primary)] focus:border-[var(--accent)] focus:ring-2 focus:ring-[var(--accent)]"
        >
          <option value="">Egal</option>
          <option value="100">Mindestens 100</option>
          <option value="1000">Mindestens 1.000</option>
          <option value="10000">Mindestens 10.000</option>
        </select>
      </div>

      {/* Toggles */}
      <fieldset className="space-y-2">
        <legend className="mb-2 text-sm font-semibold text-[var(--text-primary)]">Weitere Optionen</legend>
        {[
          { key: "showDiscountedOnly" as const, label: "Nur reduzierte Spiele" },
          { key: "showFreeGames" as const, label: "Kostenlose Spiele anzeigen" },
          { key: "showUnknownPrice" as const, label: "Spiele ohne Preis anzeigen" },
          { key: "showDLC" as const, label: "DLCs anzeigen" },
          { key: "showDemos" as const, label: "Demos anzeigen" },
        ].map((toggle) => (
          <label key={toggle.key} className="flex items-center gap-2 text-sm text-[var(--text-secondary)]">
            <input
              type="checkbox"
              checked={filters[toggle.key]}
              onChange={(e) => update({ [toggle.key]: e.target.checked })}
              className="h-4 w-4 rounded border-[var(--input-border)] bg-[var(--input-bg)] text-blue-600 focus:ring-[var(--accent)]"
            />
            {toggle.label}
          </label>
        ))}
      </fieldset>
    </aside>
  );
}
