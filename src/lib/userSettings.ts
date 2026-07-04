import type { GameUserSettings, AdditionalCost, AdditionalCostType, MonthlyCostSettings } from "@/types/steam";

const STORAGE_KEY = "svf_user_settings";

type SettingsMap = Record<number, GameUserSettings>;

const DEFAULT_SETTINGS: GameUserSettings = {
  manualHours: null,
  additionalCosts: 0,
  additionalCostItems: [],
  monthlyCostSettings: null,
  assumedPrice: null,
  note: "",
};

function isValidString(value: unknown): value is string {
  return typeof value === "string" && value.length > 0;
}

function isValidNumber(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value) && !Number.isNaN(value);
}

function generateId(): string {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

/**
 * Normalisiert ein beliebiges GameUserSettings-Objekt.
 * - Migriert alte Daten
 - Repariert ungültige Einträge
 * - Gibt immer ein vollständig gültiges Objekt zurück
 * - Mutiert das Eingangsobjekt nicht direkt
 */
export function normalizeGameUserSettings(raw: unknown): GameUserSettings {
  if (!raw || typeof raw !== "object") {
    return { ...DEFAULT_SETTINGS };
  }

  const r = raw as Record<string, unknown>;

  // manualHours
  let manualHours: number | null = null;
  if (r.manualHours !== null && r.manualHours !== undefined) {
    const mh = Number(r.manualHours);
    if (Number.isFinite(mh) && mh >= 0) {
      manualHours = mh;
    }
  }

  // assumedPrice
  let assumedPrice: number | null = null;
  if (r.assumedPrice !== null && r.assumedPrice !== undefined) {
    const ap = Number(r.assumedPrice);
    if (Number.isFinite(ap) && ap >= 0) {
      assumedPrice = ap;
    }
  }

  // note
  const note = typeof r.note === "string" ? r.note : "";

  // additionalCostItems normalisieren
  let costItems: AdditionalCost[] = [];
  if (Array.isArray(r.additionalCostItems)) {
    costItems = r.additionalCostItems
      .map((item: unknown): AdditionalCost | null => {
        if (!item || typeof item !== "object") return null;
        const i = item as Record<string, unknown>;

        // ID
        const id = isValidString(i.id) ? i.id : generateId();

        // Label
        const label = isValidString(i.label) ? i.label : "";

        // Betrag
        let amount = 0;
        if (isValidNumber(i.amount) && i.amount >= 0) {
          amount = Math.round(i.amount);
        }

        // Typ - fehlender type → "one-time"
        let type: AdditionalCostType = "one-time";
        if (i.type === "monthly") {
          type = "monthly";
        }

        return { id, label, amount, type };
      })
      .filter((item): item is AdditionalCost => item !== null);
  }

  // Legacy additionalCosts als Fallback
  let legacyAdditionalCosts = 0;
  if (r.additionalCosts !== null && r.additionalCosts !== undefined) {
    const ac = Number(r.additionalCosts);
    if (Number.isFinite(ac) && ac >= 0) {
      legacyAdditionalCosts = Math.round(ac);
    }
  }

  // Wenn keine gültigen einmaligen Listeneinträge, aber positiver Legacy-Wert → migrieren
  const hasOneTimeItems = costItems.some((item) => item.type === "one-time");
  if (!hasOneTimeItems && legacyAdditionalCosts > 0) {
    costItems.push({
      id: `legacy-${generateId()}`,
      label: "Zusatzkosten",
      amount: legacyAdditionalCosts,
      type: "one-time",
    });
  }

  // Einmalige Summe berechnen und als Legacy-Feld setzen
  const oneTimeSum = costItems
    .filter((item) => item.type === "one-time")
    .reduce((sum, item) => sum + item.amount, 0);

  // monthlyCostSettings normalisieren
  let monthlyCostSettings: MonthlyCostSettings | null = null;
  const hasMonthly = costItems.some((item) => item.type === "monthly");
  if (hasMonthly) {
    if (r.monthlyCostSettings && typeof r.monthlyCostSettings === "object") {
      const m = r.monthlyCostSettings as Record<string, unknown>;

      // Statt clampen: validieren mit Fallback auf sichere Defaults
      const rawHours = Number(m.hoursPerPlayDay);
      const hoursPerPlayDay =
        Number.isFinite(rawHours) && rawHours > 0 && rawHours <= 24
          ? rawHours
          : 4;

      const rawDays = Number(m.playDaysPerWeek);
      const playDaysPerWeek =
        Number.isInteger(rawDays) && rawDays >= 1 && rawDays <= 7
          ? rawDays
          : 7;

      const billingMode: MonthlyCostSettings["billingMode"] =
        m.billingMode === "prorated" ? "prorated" : "full-months";

      const nextMonthlySettings: MonthlyCostSettings = {
        hoursPerPlayDay,
        playDaysPerWeek,
        billingMode,
      };
      monthlyCostSettings = nextMonthlySettings;
    } else {
      // Default wenn monatliche Einträge aber keine Settings
      monthlyCostSettings = { hoursPerPlayDay: 4, playDaysPerWeek: 7, billingMode: "full-months" };
    }
  }

  return {
    manualHours,
    additionalCosts: oneTimeSum,
    additionalCostItems: costItems,
    monthlyCostSettings,
    assumedPrice,
    note,
  };
}

export function loadSettings(): SettingsMap {
  if (typeof window === "undefined") return {};
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    const result: SettingsMap = {};

    for (const appid of Object.keys(parsed)) {
      const normalized = normalizeGameUserSettings(parsed[appid]);
      result[Number(appid)] = normalized;
    }

    // Nach Migration sofort speichern, damit Altbestand nicht erneut migriert wird
    const rawKeys = Object.keys(parsed);
    const normalizedKeys = Object.keys(result);
    const hasChanges = rawKeys.length !== normalizedKeys.length ||
      rawKeys.some((key) => JSON.stringify(parsed[key]) !== JSON.stringify(result[Number(key)]));

    if (hasChanges) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(result));
    }

    return result;
  } catch {
    return {};
  }
}

export function saveSettings(settings: SettingsMap): void {
  if (typeof window === "undefined") return;
  localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
}

export function getGameSettings(
  settings: SettingsMap,
  appid: number
): GameUserSettings {
  const raw = settings[appid];
  if (!raw) {
    return { ...DEFAULT_SETTINGS };
  }
  // Auch hier normalisieren, falls Daten direkt übergeben werden (nicht durch loadSettings)
  return normalizeGameUserSettings(raw);
}

export function updateGameSettings(
  settings: SettingsMap,
  appid: number,
  update: Partial<GameUserSettings>
): SettingsMap {
  const current = getGameSettings(settings, appid);
  const updated: SettingsMap = {
    ...settings,
    [appid]: { ...current, ...update },
  };
  // Legacy: additionalCosts sync mit Summe der Einmalig-Kosten
  const gameSettings = updated[appid];
  if (gameSettings) {
    const oneTimeSum = gameSettings.additionalCostItems
      .filter((item) => item.type === "one-time")
      .reduce((sum, item) => sum + item.amount, 0);
    gameSettings.additionalCosts = oneTimeSum;
  }
  saveSettings(updated);
  return updated;
}

export function resetGameSettings(
  settings: SettingsMap,
  appid: number
): SettingsMap {
  const updated = { ...settings };
  delete updated[appid];
  saveSettings(updated);
  return updated;
}

// Hilfsfunktion: Summe aller einmaligen Kosten
export function getOneTimeCostsSum(costItems: AdditionalCost[]): number {
  return costItems
    .filter((item) => item.type === "one-time")
    .reduce((sum, item) => sum + item.amount, 0);
}

// Hilfsfunktion: Summe aller monatlichen Kosten (pro Monat, in Cent)
export function getMonthlyCostsSum(costItems: AdditionalCost[]): number {
  return costItems
    .filter((item) => item.type === "monthly")
    .reduce((sum, item) => sum + item.amount, 0);
}

// Hilfsfunktion: Hat monatliche Kosten?
export function hasMonthlyCosts(costItems: AdditionalCost[]): boolean {
  return costItems.some((item) => item.type === "monthly");
}

/**
 * Berechnet die Summe einmaliger Kosten mit Legacy-Fallback.
 * Wenn keine gültigen einmaligen Listeneinträge existieren, aber das
 * Legacy-Feld additionalCosts positiv ist, wird dieser verwendet.
 * Keine Doppelzählung.
 */
export function getOneTimeCostsWithLegacy(settings: GameUserSettings): number {
  const listSum = getOneTimeCostsSum(settings.additionalCostItems);
  // Wenn Listeneinträge vorhanden → diese verwenden (kein Fallback)
  if (listSum > 0) {
    return listSum;
  }
  // Wenn Liste leer aber Legacy-Feld positiv → Fallback
  if (settings.additionalCosts > 0 && Number.isFinite(settings.additionalCosts)) {
    return settings.additionalCosts;
  }
  return 0;
}

// Berechnet den effektiven Preis in Cent unter Beruecksichtigung aller Kosten
export function getEffectivePriceCents(
  currentPriceCents: number | null,
  hasKnownPrice: boolean,
  assumedPrice: number | null,
  oneTimeCostsSum: number,
  totalMonthlyCostsCents: number
): number {
  const basePrice = hasKnownPrice ? (currentPriceCents ?? 0) : (assumedPrice ?? 0);
  return basePrice + oneTimeCostsSum + totalMonthlyCostsCents;
}
