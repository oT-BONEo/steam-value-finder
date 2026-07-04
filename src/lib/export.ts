import type { ScoredGame, ShortlistEntry } from "@/types/steam";

function escapeCsvField(field: string): string {
  const needsEscaping =
    field.includes(";") ||
    field.includes('"') ||
    field.includes("\n") ||
    field.includes("\r");

  if (needsEscaping) {
    const escaped = field.replace(/"/g, '""');
    return `"${escaped}"`;
  }
  return field;
}

export function exportToCSV(games: ScoredGame[]): Blob {
  const BOM = "\uFEFF";
  const headers = [
    "Name",
    "Steam-Preis (EUR)",
    "Originalpreis (EUR)",
    "Rabatt (%)",
    "Effektiver Preis (EUR)",
    "Geschätzte Stunden",
    "Kosten pro Stunde (EUR)",
    "Wertklasse",
    "Bewertung (%)",
    "Reviews",
    "Genres",
    "Release",
    "Early Access",
    "Einmalige Zusatzkosten (EUR)",
    "Monatliche Tarife pro Monat (EUR)",
    "Berechnete Monate",
    "Berechnete monatliche Zusatzkosten (EUR)",
    "Abrechnungsart",
    "Store-URL",
  ];

  const rows = games.map((game) => [
    game.name,
    game.currentPriceCents !== null ? (game.currentPriceCents / 100).toFixed(2) : "",
    game.originalPriceCents !== null ? (game.originalPriceCents / 100).toFixed(2) : "",
    String(game.discountPercent),
    (game.effectivePriceCents / 100).toFixed(2),
    String(game.estimatedHours),
    game.costPerHour !== null ? game.costPerHour.toFixed(2) : "",
    game.valueLabel,
    game.reviewPercent !== null ? String(game.reviewPercent) : "",
    game.reviewCount !== null ? String(game.reviewCount) : "",
    game.genres.map((g) => g.description).join(", "),
    game.releaseDateText || "",
    game.earlyAccess ? "Ja" : "Nein",
    (game.costBreakdown.oneTimeCostsCents / 100).toFixed(2),
    (game.costBreakdown.monthlyRateCents / 100).toFixed(2),
    game.costBreakdown.billingMode !== null ? game.costBreakdown.billedMonths.toFixed(game.costBreakdown.billingMode === "full-months" ? 0 : 2) : "",
    (game.costBreakdown.monthlyTotalCents / 100).toFixed(2),
    game.costBreakdown.billingMode === "full-months" ? "Volle Monate" : game.costBreakdown.billingMode === "prorated" ? "Anteilig" : "",
    game.storeUrl,
  ]);

  const csvContent =
    BOM +
    headers.map(escapeCsvField).join(";") +
    "\n" +
    rows.map((row) => row.map(escapeCsvField).join(";")).join("\n") +
    "\n";

  return new Blob([csvContent], { type: "text/csv;charset=utf-8" });
}

export function exportToJSON(games: ScoredGame[]): Blob {
  const exportData = games.map((game) => ({
    appid: game.appid,
    name: game.name,
    type: game.type,
    storeUrl: game.storeUrl,
    imageUrl: game.imageUrl,
    steamPrice: game.currentPriceCents !== null ? game.currentPriceCents / 100 : null,
    originalPrice: game.originalPriceCents !== null ? game.originalPriceCents / 100 : null,
    discountPercent: game.discountPercent,
    effectivePrice: game.effectivePriceCents / 100,
    additionalCosts: game.userSettings.additionalCosts / 100,
    additionalCostItems: game.userSettings.additionalCostItems?.map(item => ({
      label: item.label,
      amount: item.amount / 100,
      type: item.type,
    })) || [],
    monthlyCostSettings: game.userSettings.monthlyCostSettings,
    estimatedHours: game.estimatedHours,
    estimatedHoursMin: game.estimatedHoursMin,
    estimatedHoursMax: game.estimatedHoursMax,
    costPerHour: game.costPerHour,
    valueClass: game.valueClass,
    valueLabel: game.valueLabel,
    reasoning: game.reasoning,
    confidence: game.confidence,
    reviewPercent: game.reviewPercent,
    reviewCount: game.reviewCount,
    genres: game.genres.map((g) => g.description),
    categories: game.categories.map((c) => c.description),
    releaseDate: game.releaseDateText,
    earlyAccess: game.earlyAccess,
    platforms: game.platforms,
    costBreakdown: {
      basePrice: game.costBreakdown.basePriceCents / 100,
      oneTimeCosts: game.costBreakdown.oneTimeCostsCents / 100,
      monthlyRate: game.costBreakdown.monthlyRateCents / 100,
      monthlyTotal: game.costBreakdown.monthlyTotalCents / 100,
      calendarDays: game.costBreakdown.calendarDays,
      exactMonths: game.costBreakdown.exactMonths,
      billedMonths: game.costBreakdown.billedMonths,
      billingMode: game.costBreakdown.billingMode,
    },
  }));

  return new Blob([JSON.stringify(exportData, null, 2)], { type: "application/json" });
}

export function exportShortlistToCSV(entries: ShortlistEntry[], gamesMap: Map<number, ScoredGame>): Blob {
  const BOM = "\uFEFF";
  const headers = ["Name", "Notiz", "Hinzugefügt am", "Effektiver Preis (EUR)", "Geschätzte Stunden", "Wertklasse"];

  const rows = entries.map((entry) => {
    const game = gamesMap.get(entry.appid);
    return [
      game?.name || `App ${entry.appid}`,
      entry.note,
      entry.addedAt,
      game ? (game.effectivePriceCents / 100).toFixed(2) : "",
      game ? String(game.estimatedHours) : "",
      game?.valueLabel || "",
    ];
  });

  const csvContent =
    BOM +
    headers.map(escapeCsvField).join(";") +
    "\n" +
    rows.map((row) => row.map(escapeCsvField).join(";")).join("\n") +
    "\n";

  return new Blob([csvContent], { type: "text/csv;charset=utf-8" });
}

export function exportShortlistToJSON(entries: ShortlistEntry[], gamesMap: Map<number, ScoredGame>): Blob {
  const exportData = entries.map((entry) => {
    const game = gamesMap.get(entry.appid);
    return {
      appid: entry.appid,
      name: game?.name || `App ${entry.appid}`,
      note: entry.note || "",
      addedAt: entry.addedAt,
      storeUrl: game?.storeUrl || `https://store.steampowered.com/app/${entry.appid}`,
      effectivePrice: game ? game.effectivePriceCents / 100 : null,
      estimatedHours: game?.estimatedHours ?? null,
      valueClass: game?.valueClass ?? null,
      valueLabel: game?.valueLabel ?? null,
    };
  });

  return new Blob([JSON.stringify(exportData, null, 2)], { type: "application/json" });
}

export function downloadBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
