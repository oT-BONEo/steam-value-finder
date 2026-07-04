import type { SteamGame, ScoredGame, ValueClass, GameUserSettings, PlaytimeProfile, CostBreakdown } from "@/types/steam";
import { estimateHours } from "./playtime";
import { calculateConfidence } from "./confidence";
import {
  getOneTimeCostsWithLegacy,
  getMonthlyCostsSum,
  hasMonthlyCosts,
  getEffectivePriceCents,
  normalizeGameUserSettings,
} from "./userSettings";
import { calculateMonthlyCosts } from "./monthlyCost";

function getValueClassAndReasoning(
  effectivePriceCents: number,
  estimatedHours: number,
  hasKnownOrAssumedPrice: boolean
): { valueClass: ValueClass; reasoning: string } {
  if (!hasKnownOrAssumedPrice) {
    return {
      valueClass: "unknown",
      reasoning: "Preis oder ausreichende Daten fehlen. Der Kaufwert ist noch nicht serioes berechenbar.",
    };
  }

  if (effectivePriceCents === 0) {
    return {
      valueClass: "free",
      reasoning: "Kostenlos - Zeitrisiko",
    };
  }

  const effectivePrice = effectivePriceCents / 100;

  if (estimatedHours >= effectivePrice * 2) {
    return {
      valueClass: "godlike",
      reasoning: "Erreicht die Godlike-Schwelle bereits mit der verwendeten Spielzeitschaetzung.",
    };
  }

  if (estimatedHours >= effectivePrice) {
    const costPerHour = effectivePrice / estimatedHours;
    if (costPerHour <= 0.6) {
      return {
        valueClass: "good",
        reasoning: "Erfuellt 1 EUR pro Stunde und verfehlt Godlike nur knapp.",
      };
    }
    if (costPerHour <= 0.8) {
      return {
        valueClass: "good",
        reasoning: "Klarer guter Kauf mit solidem Verhaeltnis aus Preis und erwarteter Spielzeit.",
      };
    }
    return {
      valueClass: "good",
      reasoning: "Erreicht die persoenliche 1-EUR/h-Grenze nur knapp.",
    };
  }

  return {
    valueClass: "below_target",
    reasoning: "Unter dem persoenlichen Ziel",
  };
}

export function scoreGame(
  game: SteamGame,
  rawUserSettings: GameUserSettings,
  profile: PlaytimeProfile = "normal"
): ScoredGame {
  // Eingehende Settings normalisieren – robust gegen beschädigte/legacy Daten
  const userSettings = normalizeGameUserSettings(rawUserSettings);

  const hasKnownOrAssumedPrice = game.hasKnownPrice || userSettings.assumedPrice !== null;

  // Geschaetzte Stunden ermitteln
  let estimatedHours: number;
  if (userSettings.manualHours !== null) {
    estimatedHours = userSettings.manualHours;
  } else {
    const baseHours = estimateHours(game);
    const profileMultiplier =
      profile === "focused" ? 0.7 :
      profile === "completionist" ? 1.6 :
      1.0;
    estimatedHours = Math.round(baseHours * profileMultiplier);
  }

  // Einmalige Kosten: Listeneinträge mit Legacy-Fallback
  const oneTimeSum = getOneTimeCostsWithLegacy(userSettings);

  // Monatliche Kosten berechnen falls vorhanden
  let totalMonthlyCostsCents = 0;
  let costBreakdown: CostBreakdown = {
    basePriceCents: game.hasKnownPrice ? (game.currentPriceCents ?? 0) : (userSettings.assumedPrice ?? 0),
    oneTimeCostsCents: oneTimeSum,
    monthlyRateCents: 0,
    monthlyTotalCents: 0,
    calendarDays: 0,
    exactMonths: 0,
    billedMonths: 0,
    billingMode: null,
  };

  const monthlySettings = userSettings.monthlyCostSettings;
  if (monthlySettings && hasMonthlyCosts(userSettings.additionalCostItems)) {
    try {
      const monthlySum = getMonthlyCostsSum(userSettings.additionalCostItems);
      const result = calculateMonthlyCosts({
        totalPlaytimeHours: estimatedHours,
        hoursPerPlayDay: monthlySettings.hoursPerPlayDay,
        playDaysPerWeek: monthlySettings.playDaysPerWeek,
        monthlyCostTotalCents: monthlySum,
        billingMode: monthlySettings.billingMode,
      });
      totalMonthlyCostsCents = result.totalMonthlyCostCents;

      costBreakdown = {
        basePriceCents: game.hasKnownPrice ? (game.currentPriceCents ?? 0) : (userSettings.assumedPrice ?? 0),
        oneTimeCostsCents: oneTimeSum,
        monthlyRateCents: monthlySum,
        monthlyTotalCents: result.totalMonthlyCostCents,
        calendarDays: result.calendarDays,
        exactMonths: result.exactMonths,
        billedMonths: result.billedMonths,
        billingMode: monthlySettings.billingMode,
      };
    } catch {
      totalMonthlyCostsCents = 0;
      // costBreakdown bleibt mit Default-Werten
    }
  }

  const effectivePriceCents = getEffectivePriceCents(
    game.currentPriceCents,
    game.hasKnownPrice,
    userSettings.assumedPrice,
    oneTimeSum,
    totalMonthlyCostsCents
  );

  const { valueClass, reasoning } = getValueClassAndReasoning(
    effectivePriceCents,
    estimatedHours,
    hasKnownOrAssumedPrice
  );

  const costPerHour =
    effectivePriceCents > 0 && estimatedHours > 0
      ? Math.round((effectivePriceCents / 100 / estimatedHours) * 100) / 100
      : null;

  const confidence = calculateConfidence(game);

  const { min, max } = (() => {
    const min = Math.round(estimatedHours * 0.65);
    const cats = game.categories;
    const isReplayable = cats.some((c) =>
      [38, 1, 49, 36].includes(c.id)
    );
    const max = isReplayable
      ? Math.round(estimatedHours * 2.20)
      : Math.round(estimatedHours * 1.45);
    return { min, max };
  })();

  return {
    ...game,
    userSettings,
    estimatedHours,
    estimatedHoursMin: min,
    estimatedHoursMax: max,
    effectivePriceCents,
    costPerHour,
    valueClass,
    valueLabel: getValueLabel(valueClass),
    reasoning,
    confidence,
    usedProfile: profile,
    costBreakdown,
  };
}

function getValueLabel(valueClass: ValueClass): string {
  switch (valueClass) {
    case "godlike": return "Godlike";
    case "good": return "Guter Kauf";
    case "below_target": return "Unter dem Ziel";
    case "free": return "Kostenlos - Zeitrisiko";
    case "unknown": return "Nicht kalkulierbar";
  }
}

export function scoreGames(
  games: SteamGame[],
  settingsMap: Record<number, GameUserSettings>,
  profile: PlaytimeProfile = "normal"
): ScoredGame[] {
  return games.map((game) => {
    const settings = settingsMap[game.appid] ?? {
      manualHours: null,
      additionalCosts: 0,
      additionalCostItems: [],
      monthlyCostSettings: null,
      assumedPrice: null,
      note: "",
    };
    return scoreGame(game, settings, profile);
  });
}
