"use client";

import { useState } from "react";
import type { ScoredGame } from "@/types/steam";
import ValueBadge from "./ValueBadge";
import ConfidenceBadge from "./ConfidenceBadge";

type Props = {
  game: ScoredGame;
  isHidden: boolean;
  isInShortlist: boolean;
  isInCompare: boolean;
  onHide: (appid: number) => void;
  onCompare: (appid: number) => void;
  onShortlist: (appid: number) => void;
  onDetail: (game: ScoredGame) => void;
  onSettings: (game: ScoredGame) => void;
};

export default function GameCard({
  game,
  isHidden,
  isInShortlist,
  isInCompare,
  onHide,
  onCompare,
  onShortlist,
  onDetail,
  onSettings,
}: Props) {
  const [imgError, setImgError] = useState(false);

  if (isHidden) return null;

  return (
    <article
      data-testid="game-card"
      className="flex flex-col overflow-hidden rounded-xl border border-[var(--panel-border)] bg-[var(--panel-bg)] shadow-lg transition-shadow hover:shadow-xl"
      aria-label={`${game.name}, ${game.valueLabel}`}
    >
      {/* Header Image */}
      <button
        onClick={() => onDetail(game)}
        className="relative aspect-[460/215] w-full overflow-hidden bg-[var(--page-bg)]"
        aria-label={`Details anzeigen: ${game.name}`}
        data-testid="details-button"
      >
        {game.imageUrl && !imgError ? (
          <img
            src={game.imageUrl}
            alt={`${game.name} Header`}
            className="h-full w-full object-cover"
            loading="lazy"
            onError={() => setImgError(true)}
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center bg-[var(--page-bg)] text-[var(--text-secondary)]">
            <span className="text-sm">Kein Bild</span>
          </div>
        )}
        {game.discountPercent > 0 && (
          <span className="absolute right-2 top-2 rounded bg-[var(--success)] px-2 py-1 text-xs font-bold text-[var(--text-primary)]">
            -{game.discountPercent}%
          </span>
        )}
        {game.earlyAccess && (
          <span className="absolute left-2 top-2 rounded bg-[var(--warning)] px-2 py-1 text-xs font-bold text-[var(--text-primary)]">
            Early Access
          </span>
        )}
      </button>

      {/* Content */}
      <div className="flex flex-1 flex-col p-4">
        <div className="mb-2 flex items-start justify-between gap-2">
          <h3 className="text-base font-bold text-[var(--text-primary)]">{game.name}</h3>
          <ValueBadge valueClass={game.valueClass} label={game.valueLabel} />
        </div>

        {/* Price Info */}
        <div className="mb-2 space-y-1 text-sm">
          <div className="flex items-center gap-2">
            {game.isFree ? (
              <span className="font-semibold text-[var(--accent)]">Kostenlos</span>
            ) : game.hasKnownPrice ? (
              <>
                <span className="font-semibold text-[var(--text-primary)]">
                  {game.currentPriceCents !== null
                    ? `${(game.currentPriceCents / 100).toFixed(2)} EUR`
                    : "Preis unbekannt"}
                </span>
                {game.originalPriceCents !== null &&
                  game.originalPriceCents > (game.currentPriceCents ?? 0) && (
                  <span className="text-sm text-[var(--text-secondary)] line-through">
                    {(game.originalPriceCents / 100).toFixed(2)} EUR
                  </span>
                )}
              </>
            ) : (
              <span className="text-[var(--text-secondary)]">Preis unbekannt</span>
            )}
          </div>
          {/* Einmalige Zusatzkosten */}
          {game.costBreakdown.oneTimeCostsCents > 0 && (
            <p className="text-xs text-[var(--warning)]" data-testid="gamecard-onetime">
              + Einmalig: {(game.costBreakdown.oneTimeCostsCents / 100).toFixed(2)} EUR
            </p>
          )}
          {/* Monatliche Kosten - Gesamtberechnung */}
          {game.costBreakdown.billingMode !== null && game.costBreakdown.monthlyTotalCents > 0 && (
            <p className="text-xs text-[var(--warning)]" data-testid="gamecard-monthly">
              + Monatlich: {(game.costBreakdown.monthlyTotalCents / 100).toFixed(2)} EUR
              ({game.costBreakdown.billedMonths.toFixed(game.costBreakdown.billingMode === "full-months" ? 0 : 2)}{" "}
              {game.costBreakdown.billingMode === "full-months" ? "volle Monate" : "Monate anteilig"})
            </p>
          )}
          {/* Kombination aus einmalig und monatlich = Gesamtsumme */}
          {game.costBreakdown.oneTimeCostsCents > 0 && game.costBreakdown.monthlyTotalCents > 0 && (
            <p className="text-xs text-[var(--text-secondary)]" data-testid="gamecard-total">
              = {(game.effectivePriceCents / 100).toFixed(2)} EUR gesamt
            </p>
          )}
          {game.userSettings.assumedPrice !== null && !game.hasKnownPrice && (
            <p className="text-xs text-[var(--accent)]">
              Angenommen: {(game.userSettings.assumedPrice / 100).toFixed(2)} EUR
            </p>
          )}
          <p className="font-semibold text-[var(--success)]">
            Effektiv: {(game.effectivePriceCents / 100).toFixed(2)} EUR
          </p>
        </div>

        {/* Hours & Cost */}
        <div className="mb-2 rounded bg-[var(--page-bg)] p-2 text-sm">
          <div className="flex justify-between">
            <span className="text-[var(--text-secondary)]">Schaetzung:</span>
            <span className="text-[var(--text-primary)]">{game.estimatedHours} h</span>
          </div>
          {game.costPerHour !== null && (
            <div className="flex justify-between">
              <span className="text-[var(--text-secondary)]">Kosten/Stunde:</span>
              <span className="text-[var(--text-primary)]">{game.costPerHour.toFixed(2)} EUR</span>
            </div>
          )}
          <div className="mt-1 flex items-center justify-between">
            <ConfidenceBadge level={game.confidence} />
            <span className="text-xs text-[var(--text-secondary)]">
              {game.estimatedHoursMin}-{game.estimatedHoursMax} h
            </span>
          </div>
        </div>

        {/* Reviews */}
        {game.reviewPercent !== null ? (
          <p className="mb-2 text-xs text-[var(--text-secondary)]">
            {game.reviewPercent}% positiv
            {game.reviewCount !== null ? ` (${game.reviewCount.toLocaleString("de-DE")} Reviews)` : ""}
          </p>
        ) : (
          <p className="mb-2 text-xs text-[var(--text-secondary)] italic">Bewertungen werden geladen...</p>
        )}

        {/* Genres */}
        {game.genres.length > 0 && (
          <p className="mb-3 text-xs text-[var(--text-secondary)]">
            {game.genres.map((g) => g.description).join(", ")}
          </p>
        )}

        {/* Reasoning */}
        <p className="mb-3 text-xs italic text-[var(--text-secondary)]">{game.reasoning}</p>

        {/* Action Buttons */}
        <div className="mt-auto flex flex-wrap gap-2">
          <button
            onClick={() => onDetail(game)}
            className="rounded bg-[var(--input-bg)] px-3 py-1.5 text-xs text-[var(--text-primary)] hover:bg-[var(--input-border)] focus:outline-none focus:ring-2 focus:ring-[var(--accent)]"
            aria-label={`Details: ${game.name}`}
            title="Details anzeigen"
          >
            Details
          </button>
          <button
            onClick={() => onSettings(game)}
            className="rounded bg-[var(--input-bg)] px-3 py-1.5 text-xs text-[var(--text-primary)] hover:bg-[var(--input-border)] focus:outline-none focus:ring-2 focus:ring-[var(--accent)]"
            aria-label={`Einstellungen: ${game.name}`}
            title="Einstellungen"
          >
            Einstell.
          </button>
          <button
            onClick={() => onCompare(game.appid)}
            disabled={isInCompare}
            className="rounded bg-[var(--input-bg)] px-3 py-1.5 text-xs text-[var(--text-primary)] hover:bg-[var(--input-border)] focus:outline-none focus:ring-2 focus:ring-[var(--accent)] disabled:opacity-40"
            aria-label={`Vergleichen: ${game.name}`}
            title={isInCompare ? "Im Vergleich" : "Zum Vergleich hinzufuegen"}
          >
            {isInCompare ? "Vergl." : "Vergl."}
          </button>
          <button
            onClick={() => onShortlist(game.appid)}
            className={`rounded px-3 py-1.5 text-xs focus:outline-none focus:ring-2 focus:ring-[var(--accent)] ${
              isInShortlist
                ? "bg-[var(--success)] text-[var(--text-primary)] hover:bg-[var(--success)]"
                : "bg-[var(--input-bg)] text-[var(--text-primary)] hover:bg-[var(--input-border)]"
            }`}
            aria-label={isInShortlist ? `In Shortlist: ${game.name}` : `Zur Shortlist: ${game.name}`}
            title={isInShortlist ? "In Shortlist" : "Zur Shortlist"}
          >
            {isInShortlist ? "Shortlist" : "Shortlist"}
          </button>
          <button
            onClick={() => onHide(game.appid)}
            className="ml-auto rounded bg-[var(--danger-bg)]/50 px-3 py-1.5 text-xs text-[var(--danger)] hover:bg-[var(--danger-bg)]/70 focus:outline-none focus:ring-2 focus:ring-[var(--danger)]"
            aria-label={`Ausblenden: ${game.name}`}
            title="Ausblenden"
          >
            &#x2715;
          </button>
        </div>
      </div>
    </article>
  );
}
