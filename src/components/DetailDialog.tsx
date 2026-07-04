"use client";

import { useEffect, useRef } from "react";
import type { ScoredGame } from "@/types/steam";
import ValueBadge from "./ValueBadge";
import ConfidenceBadge from "./ConfidenceBadge";

type Props = {
  game: ScoredGame | null;
  onClose: () => void;
  onSettings: (game: ScoredGame) => void;
};

export default function DetailDialog({ game, onClose, onSettings }: Props) {
  const dialogRef = useRef<HTMLDivElement>(null);
  const prevFocus = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (game) {
      prevFocus.current = document.activeElement as HTMLElement;
      dialogRef.current?.focus();
      document.body.style.overflow = "hidden";
    }
    return () => {
      document.body.style.overflow = "";
    };
  }, [game]);

  useEffect(() => {
    function handleKey(e: KeyboardEvent) {
      if (e.key === "Escape" && game) {
        e.stopPropagation();
        onClose();
        prevFocus.current?.focus();
      }
      if (e.key === "Tab" && dialogRef.current) {
        const focusable = dialogRef.current.querySelectorAll<HTMLElement>(
          'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
        );
        if (focusable.length === 0) return;
        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    }
    document.addEventListener("keydown", handleKey);
    return () => document.removeEventListener("keydown", handleKey);
  }, [game, onClose]);

  if (!game) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/70 p-4 pt-10"
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          onClose();
        }
      }}
      role="presentation"
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="detail-title"
        tabIndex={-1}
        className="w-full max-w-2xl rounded-xl border border-[var(--panel-border)] bg-[var(--panel-bg)] shadow-2xl"
      >
        {/* Header */}
        <div className="flex items-start justify-between border-b border-[var(--panel-border)] p-4">
          <h2 id="detail-title" className="text-xl font-bold text-[var(--text-primary)]">
            {game.name}
          </h2>
          <button
            onClick={onClose}
            className="rounded p-1 text-[var(--text-secondary)] hover:bg-[var(--input-bg)] hover:text-[var(--text-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--accent)]"
            aria-label="Schliessen"
          >
            &#x2715;
          </button>
        </div>

        {/* Body */}
        <div className="max-h-[70vh] overflow-y-auto p-4">
          {game.imageUrl && (
            <img
              src={game.imageUrl}
              alt={`${game.name} Header`}
              className="mb-4 w-full rounded-lg"
            />
          )}

          <div className="mb-4 flex flex-wrap items-center gap-2">
            <ValueBadge valueClass={game.valueClass} label={game.valueLabel} />
            <ConfidenceBadge level={game.confidence} />
            {game.earlyAccess && (
              <span className="rounded bg-[var(--warning)] px-2 py-1 text-xs font-bold text-[var(--text-primary)]">
                Early Access
              </span>
            )}
          </div>

          {game.shortDescription && (
            <p className="mb-4 text-sm text-[var(--text-secondary)]">{game.shortDescription}</p>
          )}

          {/* Details Grid */}
          <dl className="mb-4 grid grid-cols-2 gap-3 text-sm">
            <div className="rounded bg-[var(--page-bg)] p-3">
              <dt className="text-[var(--text-secondary)]">Steam-Preis</dt>
              <dd className="font-semibold text-[var(--text-primary)]">
                {game.isFree
                  ? "Kostenlos"
                  : game.hasKnownPrice && game.currentPriceCents !== null
                  ? `${(game.currentPriceCents / 100).toFixed(2)} EUR`
                  : "Unbekannt"}
              </dd>
            </div>
            <div className="rounded bg-[var(--page-bg)] p-3">
              <dt className="text-[var(--text-secondary)]">Originalpreis</dt>
              <dd className="font-semibold text-[var(--text-primary)]">
                {game.originalPriceCents !== null
                  ? `${(game.originalPriceCents / 100).toFixed(2)} EUR`
                  : "-"}
              </dd>
            </div>
            <div className="rounded bg-[var(--page-bg)] p-3">
              <dt className="text-[var(--text-secondary)]">Rabatt</dt>
              <dd className={`font-semibold ${game.discountPercent > 0 ? "text-[var(--success)]" : "text-[var(--text-primary)]"}`}>
                {game.discountPercent > 0 ? `-${game.discountPercent}%` : "-"}
              </dd>
            </div>
            <div className="rounded bg-[var(--page-bg)] p-3">
              <dt className="text-[var(--text-secondary)]">Effektiver Preis</dt>
              <dd className="font-semibold text-[var(--success)]">
                {(game.effectivePriceCents / 100).toFixed(2)} EUR
              </dd>
            </div>
            {/* Kostenaufschlüsselung */}
            {(game.costBreakdown.oneTimeCostsCents > 0 || game.costBreakdown.monthlyRateCents > 0 || game.effectivePriceCents !== game.costBreakdown.basePriceCents) && (
              <div className="col-span-2 rounded bg-[var(--page-bg)] p-3" data-testid="detail-costbreakdown">
                <dt className="text-[var(--text-secondary)]">Kostenaufschlüsselung</dt>
                <dd className="space-y-1 text-xs">
                  <p className="text-[var(--text-primary)]">
                    Basispreis: {(game.costBreakdown.basePriceCents / 100).toFixed(2)} EUR
                  </p>
                  {game.costBreakdown.oneTimeCostsCents > 0 && (
                    <p className="text-[var(--text-primary)]">
                      + Einmalig: {(game.costBreakdown.oneTimeCostsCents / 100).toFixed(2)} EUR
                    </p>
                  )}
                  {game.costBreakdown.billingMode !== null && (
                    <p className="text-[var(--text-primary)]">
                      + Monatlich: {(game.costBreakdown.monthlyRateCents / 100).toFixed(2)} EUR/Monat
                      {" "}× {game.costBreakdown.billedMonths.toFixed(game.costBreakdown.billingMode === "full-months" ? 0 : 2)} Monate
                      = {(game.costBreakdown.monthlyTotalCents / 100).toFixed(2)} EUR
                    </p>
                  )}
                  {game.costBreakdown.billingMode !== null && (
                    <p className="text-[var(--text-primary)]">
                      ({game.costBreakdown.calendarDays.toFixed(0)} Tage / {game.costBreakdown.exactMonths.toFixed(2)} Monate geschätzt)
                    </p>
                  )}
                  <p className="font-semibold text-[var(--success)]">
                    = Effektiv: {(game.effectivePriceCents / 100).toFixed(2)} EUR
                  </p>
                </dd>
              </div>
            )}
            <div className="rounded bg-[var(--page-bg)] p-3">
              <dt className="text-[var(--text-secondary)]">Geschätzte Stunden</dt>
              <dd className="font-semibold text-[var(--text-primary)]">
                {game.estimatedHours} h
                <span className="ml-1 text-xs text-[var(--text-secondary)]">
                  ({game.estimatedHoursMin}-{game.estimatedHoursMax} h)
                </span>
              </dd>
            </div>
            <div className="rounded bg-[var(--page-bg)] p-3">
              <dt className="text-[var(--text-secondary)]">Kosten pro Stunde</dt>
              <dd className="font-semibold text-[var(--text-primary)]">
                {game.costPerHour !== null ? `${game.costPerHour.toFixed(2)} EUR` : "N/A"}
              </dd>
            </div>
            <div className="rounded bg-[var(--page-bg)] p-3">
              <dt className="text-[var(--text-secondary)]">Bewertung</dt>
              <dd className="font-semibold text-[var(--text-primary)]">
                {game.reviewPercent !== null ? `${game.reviewPercent}%` : "-"}
                {game.reviewCount !== null ? ` (${game.reviewCount.toLocaleString("de-DE")})` : ""}
              </dd>
            </div>
            <div className="rounded bg-[var(--page-bg)] p-3">
              <dt className="text-[var(--text-secondary)]">Metacritic</dt>
              <dd className="font-semibold text-[var(--text-primary)]">
                {game.metacritic ?? "-"}
              </dd>
            </div>
          </dl>

          {/* Genres & Categories */}
          {game.genres.length > 0 && (
            <div className="mb-3">
              <h3 className="mb-1 text-sm font-semibold text-[var(--text-primary)]">Genres</h3>
              <p className="text-sm text-[var(--text-secondary)]">
                {game.genres.map((g) => g.description).join(", ")}
              </p>
            </div>
          )}
          {game.categories.length > 0 && (
            <div className="mb-3">
              <h3 className="mb-1 text-sm font-semibold text-[var(--text-primary)]">Kategorien</h3>
              <p className="text-sm text-[var(--text-secondary)]">
                {game.categories.map((c) => c.description).join(", ")}
              </p>
            </div>
          )}

          {/* Reasoning */}
          <div className="rounded bg-[var(--page-bg)] p-3">
            <h3 className="mb-1 text-sm font-semibold text-[var(--text-primary)]">Begruendung</h3>
            <p className="text-sm text-[var(--text-secondary)]">{game.reasoning}</p>
          </div>
        </div>

        {/* Footer */}
        <div className="flex justify-between border-t border-[var(--panel-border)] p-4">
          <button
            onClick={() => onSettings(game)}
            className="rounded bg-[var(--input-bg)] px-4 py-2 text-sm text-[var(--text-primary)] hover:bg-[var(--input-border)] focus:outline-none focus:ring-2 focus:ring-[var(--accent)]"
          >
            Einstellungen
          </button>
          <a
            href={game.storeUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="rounded bg-[var(--accent)] px-4 py-2 text-sm font-semibold text-[var(--text-primary)] hover:bg-[var(--accent-hover)] focus:outline-none focus:ring-2 focus:ring-[var(--accent)]"
          >
            Auf Steam oeffnen
          </a>
        </div>
      </div>
    </div>
  );
}
