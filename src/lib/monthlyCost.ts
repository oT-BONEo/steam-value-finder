export interface MonthlyCostCalculationInput {
  totalPlaytimeHours: number;
  hoursPerPlayDay: number;
  playDaysPerWeek: number;
  monthlyCostTotalCents: number;
  billingMode: "full-months" | "prorated";
}

export interface MonthlyCostCalculationResult {
  weeklyHours: number;
  calendarDays: number;
  exactMonths: number;
  billedMonths: number;
  totalMonthlyCostCents: number;
}

const DAYS_PER_MONTH = 30.436875;
const MAX_HOURS_PER_DAY = 24;
const MAX_DAYS_PER_WEEK = 7;
const MIN_DAYS_PER_WEEK = 1;

function validateInput(input: MonthlyCostCalculationInput): void {
  const { totalPlaytimeHours, hoursPerPlayDay, playDaysPerWeek, monthlyCostTotalCents, billingMode } = input;

  // Spielzeit
  if (!Number.isFinite(totalPlaytimeHours) || totalPlaytimeHours < 0) {
    throw new Error("Ungueltige Gesamtspielzeit");
  }

  // Stunden pro Spieltag
  if (!Number.isFinite(hoursPerPlayDay) || hoursPerPlayDay <= 0 || hoursPerPlayDay > MAX_HOURS_PER_DAY) {
    throw new Error("Ungueltige Stunden pro Spieltag");
  }

  // Spieltage pro Woche
  if (
    !Number.isFinite(playDaysPerWeek) ||
    !Number.isInteger(playDaysPerWeek) ||
    playDaysPerWeek < MIN_DAYS_PER_WEEK ||
    playDaysPerWeek > MAX_DAYS_PER_WEEK
  ) {
    throw new Error("Ungueltige Spieltage pro Woche");
  }

  // Monatliche Kosten
  if (!Number.isFinite(monthlyCostTotalCents) || monthlyCostTotalCents < 0) {
    throw new Error("Ungueltige monatliche Kosten");
  }

  // Abrechnungsmodus
  if (billingMode !== "full-months" && billingMode !== "prorated") {
    throw new Error("Ungueltiger Abrechnungsmodus");
  }
}

export function calculateMonthlyCosts(
  input: MonthlyCostCalculationInput
): MonthlyCostCalculationResult {
  // Zuerst validieren
  validateInput(input);

  const { totalPlaytimeHours, hoursPerPlayDay, playDaysPerWeek, monthlyCostTotalCents, billingMode } = input;

  const weeklyHours = hoursPerPlayDay * playDaysPerWeek;

  // Spielzeit 0 → Nutzungsdauer 0, aber trotzdem gültige Wochenstunden
  if (totalPlaytimeHours === 0) {
    return {
      weeklyHours,
      calendarDays: 0,
      exactMonths: 0,
      billedMonths: 0,
      totalMonthlyCostCents: 0,
    };
  }

  const calendarDays = (totalPlaytimeHours / weeklyHours) * 7;
  const exactMonths = calendarDays / DAYS_PER_MONTH;
  const billedMonths = billingMode === "full-months" ? Math.ceil(exactMonths) : exactMonths;
  const totalMonthlyCostCents = Math.round((monthlyCostTotalCents / 100) * billedMonths * 100);

  // Keine stillen ungültigen Ergebnisse
  if (!Number.isFinite(calendarDays) || calendarDays < 0) {
    throw new Error("Berechnungsfehler: Kalendertage ungueltig");
  }
  if (!Number.isFinite(exactMonths) || exactMonths < 0) {
    throw new Error("Berechnungsfehler: Monate ungueltig");
  }
  if (!Number.isFinite(totalMonthlyCostCents) || totalMonthlyCostCents < 0) {
    throw new Error("Berechnungsfehler: Kosten ungueltig");
  }

  return {
    weeklyHours,
    calendarDays,
    exactMonths,
    billedMonths,
    totalMonthlyCostCents,
  };
}
