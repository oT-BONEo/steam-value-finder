"use client";

import type { ScoredGame } from "@/types/steam";
import ValueBadge from "./ValueBadge";
import ConfidenceBadge from "./ConfidenceBadge";

type Props = {
  games: ScoredGame[];
  compareIds: number[];
  onRemove: (appid: number) => void;
  onClear: () => void;
};

export default function ComparePanel({ games, compareIds, onRemove, onClear }: Props) {
  const comparedGames = games.filter((g) => compareIds.includes(g.appid));

  if (comparedGames.length === 0) return null;

  return (
    <section className="rounded-xl border border-[var(--panel-border)] bg-[var(--panel-bg)] p-4" aria-label="Vergleich" data-testid="compare-panel">
      <div className="mb-3 flex items-center justify-between">
        <h2 className="text-lg font-bold text-[var(--text-primary)]">Vergleich ({comparedGames.length}/3)</h2>
        <button
          onClick={onClear}
          className="text-sm text-[var(--danger)] hover:text-[var(--danger)] focus:outline-none focus:ring-2 focus:ring-[var(--danger)]"
        >
          Zuruecksetzen
        </button>
      </div>

      {/* Desktop: Table */}
      <div className="hidden overflow-x-auto md:block">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-[var(--panel-border)] text-left text-[var(--text-secondary)]">
              <th className="pb-2 pr-4">Eigenschaft</th>
              {comparedGames.map((g) => (
                <th key={g.appid} className="pb-2 pr-4">
                  <div className="flex items-center gap-2">
                    <span className="text-[var(--text-primary)]">{g.name}</span>
                    <button
                      onClick={() => onRemove(g.appid)}
                      className="text-[var(--danger)] hover:text-[var(--danger)]"
                      aria-label={`Entfernen: ${g.name}`}
                      title="Entfernen"
                    >
                      &#x2715;
                    </button>
                  </div>
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="text-[var(--text-secondary)]">
            <tr className="border-b border-[var(--panel-border)]/50">
              <td className="py-2 pr-4 text-[var(--text-secondary)]">Wertklasse</td>
              {comparedGames.map((g) => (
                <td key={g.appid} className="py-2 pr-4">
                  <ValueBadge valueClass={g.valueClass} label={g.valueLabel} />
                </td>
              ))}
            </tr>
            <tr className="border-b border-[var(--panel-border)]/50">
              <td className="py-2 pr-4 text-[var(--text-secondary)]">Steam-Preis</td>
              {comparedGames.map((g) => (
                <td key={g.appid} className="py-2 pr-4">
                  {g.isFree ? "Kostenlos" : g.hasKnownPrice && g.currentPriceCents !== null
                    ? `${(g.currentPriceCents / 100).toFixed(2)} EUR`
                    : "Unbekannt"}
                </td>
              ))}
            </tr>
            <tr className="border-b border-[var(--panel-border)]/50">
              <td className="py-2 pr-4 text-[var(--text-secondary)]">Zusatzkosten</td>
              {comparedGames.map((g) => (
                <td key={g.appid} className="py-2 pr-4" data-testid="compare-additional">
                  {g.costBreakdown.oneTimeCostsCents > 0 && (
                    <p className="text-[var(--text-primary)]">
                      {(g.costBreakdown.oneTimeCostsCents / 100).toFixed(2)} EUR einmalig
                    </p>
                  )}
                  {g.costBreakdown.monthlyTotalCents > 0 && (
                    <p className="text-[var(--text-primary)]">
                      {(g.costBreakdown.monthlyTotalCents / 100).toFixed(2)} EUR monatlich
                      ({g.costBreakdown.billedMonths.toFixed(g.costBreakdown.billingMode === "full-months" ? 0 : 2)} Monate)
                    </p>
                  )}
                  {g.costBreakdown.oneTimeCostsCents === 0 && g.costBreakdown.monthlyTotalCents === 0 && "-"}
                </td>
              ))}
            </tr>
            <tr className="border-b border-[var(--panel-border)]/50">
              <td className="py-2 pr-4 text-[var(--text-secondary)]">Effektiver Preis</td>
              {comparedGames.map((g) => (
                <td key={g.appid} className="py-2 pr-4 font-semibold text-[var(--success)]">
                  {(g.effectivePriceCents / 100).toFixed(2)} EUR
                </td>
              ))}
            </tr>
            <tr className="border-b border-[var(--panel-border)]/50">
              <td className="py-2 pr-4 text-[var(--text-secondary)]">Stunden</td>
              {comparedGames.map((g) => (
                <td key={g.appid} className="py-2 pr-4">{g.estimatedHours} h</td>
              ))}
            </tr>
            <tr className="border-b border-[var(--panel-border)]/50">
              <td className="py-2 pr-4 text-[var(--text-secondary)]">Kosten/Stunde</td>
              {comparedGames.map((g) => (
                <td key={g.appid} className="py-2 pr-4">
                  {g.costPerHour !== null ? `${g.costPerHour.toFixed(2)} EUR` : "N/A"}
                </td>
              ))}
            </tr>
            <tr className="border-b border-[var(--panel-border)]/50">
              <td className="py-2 pr-4 text-[var(--text-secondary)]">Bewertung</td>
              {comparedGames.map((g) => (
                <td key={g.appid} className="py-2 pr-4">
                  {g.reviewPercent !== null ? `${g.reviewPercent}%` : "-"}
                  {g.reviewCount !== null ? ` (${g.reviewCount.toLocaleString("de-DE")})` : ""}
                </td>
              ))}
            </tr>
            <tr className="border-b border-[var(--panel-border)]/50">
              <td className="py-2 pr-4 text-[var(--text-secondary)]">Rabatt</td>
              {comparedGames.map((g) => (
                <td key={g.appid} className="py-2 pr-4">
                  {g.discountPercent > 0 ? `-${g.discountPercent}%` : "-"}
                </td>
              ))}
            </tr>
            <tr className="border-b border-[var(--panel-border)]/50">
              <td className="py-2 pr-4 text-[var(--text-secondary)]">Release</td>
              {comparedGames.map((g) => (
                <td key={g.appid} className="py-2 pr-4">
                  {g.releaseDateText || "-"}
                  {g.earlyAccess ? " (EA)" : ""}
                </td>
              ))}
            </tr>
            <tr className="border-b border-[var(--panel-border)]/50">
              <td className="py-2 pr-4 text-[var(--text-secondary)]">Confidence</td>
              {comparedGames.map((g) => (
                <td key={g.appid} className="py-2 pr-4"><ConfidenceBadge level={g.confidence} /></td>
              ))}
            </tr>
            <tr>
              <td className="py-2 pr-4 text-[var(--text-secondary)]">Begruendung</td>
              {comparedGames.map((g) => (
                <td key={g.appid} className="py-2 pr-4 text-xs italic">{g.reasoning}</td>
              ))}
            </tr>
          </tbody>
        </table>
      </div>

      {/* Mobile: Cards */}
      <div className="space-y-4 md:hidden">
        {comparedGames.map((g) => (
          <div key={g.appid} className="rounded-lg border border-[var(--input-border)] bg-[var(--page-bg)] p-4">
            <div className="mb-2 flex items-center justify-between">
              <h3 className="font-bold text-[var(--text-primary)]">{g.name}</h3>
              <button
                onClick={() => onRemove(g.appid)}
                className="text-[var(--danger)] hover:text-[var(--danger)]"
                aria-label={`Entfernen: ${g.name}`}
              >
                &#x2715;
              </button>
            </div>
            <dl className="space-y-1 text-sm">
              <div className="flex justify-between"><dt className="text-[var(--text-secondary)]">Wertklasse</dt><dd><ValueBadge valueClass={g.valueClass} label={g.valueLabel} /></dd></div>
              <div className="flex justify-between"><dt className="text-[var(--text-secondary)]">Preis</dt><dd className="text-[var(--text-primary)]">{(g.effectivePriceCents / 100).toFixed(2)} EUR</dd></div>
              <div className="flex justify-between"><dt className="text-[var(--text-secondary)]">Zusatzkosten</dt><dd className="text-[var(--text-primary)]" data-testid="compare-mobile-additional">
                {g.costBreakdown.oneTimeCostsCents > 0 && (
                  <div>{(g.costBreakdown.oneTimeCostsCents / 100).toFixed(2).replace(".", ",")} EUR einmalig</div>
                )}
                {g.costBreakdown.monthlyTotalCents > 0 && (
                  <div>{(g.costBreakdown.monthlyTotalCents / 100).toFixed(2).replace(".", ",")} EUR monatlich</div>
                )}
                {g.costBreakdown.oneTimeCostsCents === 0 && g.costBreakdown.monthlyTotalCents === 0 && "-"}
              </dd></div>
              <div className="flex justify-between"><dt className="text-[var(--text-secondary)]">Stunden</dt><dd className="text-[var(--text-primary)]">{g.estimatedHours} h</dd></div>
              <div className="flex justify-between"><dt className="text-[var(--text-secondary)]">Kosten/h</dt><dd className="text-[var(--text-primary)]">{g.costPerHour?.toFixed(2) ?? "N/A"} EUR</dd></div>
              <div className="flex justify-between"><dt className="text-[var(--text-secondary)]">Bewertung</dt><dd className="text-[var(--text-primary)]">{g.reviewPercent ?? "-"}%</dd></div>
            </dl>
          </div>
        ))}
      </div>
    </section>
  );
}
