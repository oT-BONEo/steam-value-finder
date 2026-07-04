import { describe, it, expect } from "vitest";
import {
  normalizeGameUserSettings,
  getOneTimeCostsWithLegacy,
  getOneTimeCostsSum,
  getMonthlyCostsSum,
  hasMonthlyCosts,
} from "@/lib/userSettings";

describe("normalizeGameUserSettings", () => {
  it("gibt Default fuer null", () => {
    const result = normalizeGameUserSettings(null);
    expect(result.additionalCostItems).toEqual([]);
    expect(result.additionalCosts).toBe(0);
    expect(result.monthlyCostSettings).toBeNull();
  });

  it("migriert Legacy additionalCosts", () => {
    const result = normalizeGameUserSettings({
      additionalCosts: 2000,
    });
    expect(result.additionalCostItems).toHaveLength(1);
    expect(result.additionalCostItems[0].type).toBe("one-time");
    expect(result.additionalCostItems[0].amount).toBe(2000);
    expect(result.additionalCosts).toBe(2000);
  });

  it("verwendet Listeneintraege wenn vorhanden, ignoriert Legacy", () => {
    const result = normalizeGameUserSettings({
      additionalCosts: 2000,
      additionalCostItems: [{ id: "1", label: "DLC", amount: 500, type: "one-time" }],
    });
    expect(result.additionalCostItems).toHaveLength(1);
    expect(result.additionalCostItems[0].amount).toBe(500);
    expect(result.additionalCosts).toBe(500);
  });

  it("behandelt fehlenden type als one-time", () => {
    const result = normalizeGameUserSettings({
      additionalCostItems: [{ id: "1", label: "Test", amount: 100 }],
    });
    expect(result.additionalCostItems[0].type).toBe("one-time");
  });

  it("verwirft ungueltige Eintraege (null, String), setzt NaN-Betrag auf 0", () => {
    const result = normalizeGameUserSettings({
      additionalCostItems: [
        { id: "1", label: "OK", amount: 100, type: "one-time" },
        { id: "2", label: "Bad", amount: NaN, type: "one-time" },
        null,
        "invalid",
      ],
    });
    // Gueltiger Eintrag + NaN-Eintrag (amount wird zu 0) = 2 Eintraege
    // null und String werden verworfen
    expect(result.additionalCostItems).toHaveLength(2);
    expect(result.additionalCostItems[0].amount).toBe(100);
    expect(result.additionalCostItems[1].amount).toBe(0);
  });

  it("initialisiert MonthlySettings bei monatlichen Eintraegen", () => {
    const result = normalizeGameUserSettings({
      additionalCostItems: [{ id: "1", label: "Abo", amount: 1299, type: "monthly" }],
    });
    expect(result.monthlyCostSettings).not.toBeNull();
    expect(result.monthlyCostSettings!.hoursPerPlayDay).toBe(4);
    expect(result.monthlyCostSettings!.playDaysPerWeek).toBe(7);
    expect(result.monthlyCostSettings!.billingMode).toBe("full-months");
  });

  it("normalisiert ungueltige MonthlySettings", () => {
    const result = normalizeGameUserSettings({
      additionalCostItems: [{ id: "1", label: "Abo", amount: 1299, type: "monthly" }],
      monthlyCostSettings: { hoursPerPlayDay: -1, playDaysPerWeek: 99, billingMode: "invalid" },
    });
    expect(result.monthlyCostSettings!.hoursPerPlayDay).toBe(4);
    expect(result.monthlyCostSettings!.playDaysPerWeek).toBe(7);
    expect(result.monthlyCostSettings!.billingMode).toBe("full-months");
  });

  it("behandelt NaN/Infinity in manualHours als null", () => {
    const resultNaN = normalizeGameUserSettings({ manualHours: NaN });
    expect(resultNaN.manualHours).toBeNull();

    const resultInf = normalizeGameUserSettings({ manualHours: Infinity });
    expect(resultInf.manualHours).toBeNull();
  });

  it("behandelt negative manualHours als null", () => {
    const result = normalizeGameUserSettings({ manualHours: -5 });
    expect(result.manualHours).toBeNull();
  });
});

describe("getOneTimeCostsWithLegacy", () => {
  it("verwendet Listeneintraege wenn vorhanden", () => {
    const result = getOneTimeCostsWithLegacy({
      manualHours: null,
      additionalCosts: 2000,
      additionalCostItems: [{ id: "1", label: "DLC", amount: 500, type: "one-time" }],
      monthlyCostSettings: null,
      assumedPrice: null,
      note: "",
    });
    expect(result).toBe(500);
  });

  it("verwendet Legacy-Fallback wenn Liste leer", () => {
    const result = getOneTimeCostsWithLegacy({
      manualHours: null,
      additionalCosts: 2000,
      additionalCostItems: [],
      monthlyCostSettings: null,
      assumedPrice: null,
      note: "",
    });
    expect(result).toBe(2000);
  });

  it("gibt 0 zurueck wenn nichts vorhanden", () => {
    const result = getOneTimeCostsWithLegacy({
      manualHours: null,
      additionalCosts: 0,
      additionalCostItems: [],
      monthlyCostSettings: null,
      assumedPrice: null,
      note: "",
    });
    expect(result).toBe(0);
  });

  it("behandelt monatliche Eintraege plus Legacy korrekt", () => {
    const result = getOneTimeCostsWithLegacy({
      manualHours: null,
      additionalCosts: 2000,
      additionalCostItems: [{ id: "1", label: "Abo", amount: 1299, type: "monthly" }],
      monthlyCostSettings: null,
      assumedPrice: null,
      note: "",
    });
    // Keine einmaligen Listeneintraege -> Legacy-Fallback
    expect(result).toBe(2000);
  });

  it("ignoriert ungueltiges Legacy-Feld", () => {
    const result = getOneTimeCostsWithLegacy({
      manualHours: null,
      additionalCosts: NaN,
      additionalCostItems: [],
      monthlyCostSettings: null,
      assumedPrice: null,
      note: "",
    });
    expect(result).toBe(0);
  });
});

describe("getOneTimeCostsSum", () => {
  it("summiert einmalige Kosten korrekt", () => {
    const result = getOneTimeCostsSum([
      { id: "1", label: "DLC", amount: 500, type: "one-time" },
      { id: "2", label: "Season Pass", amount: 1500, type: "one-time" },
    ]);
    expect(result).toBe(2000);
  });

  it("ignoriert monatliche Eintraege", () => {
    const result = getOneTimeCostsSum([
      { id: "1", label: "DLC", amount: 500, type: "one-time" },
      { id: "2", label: "Abo", amount: 1299, type: "monthly" },
    ]);
    expect(result).toBe(500);
  });

  it("gibt 0 fuer leere Liste zurueck", () => {
    const result = getOneTimeCostsSum([]);
    expect(result).toBe(0);
  });
});

describe("getMonthlyCostsSum", () => {
  it("summiert monatliche Kosten korrekt", () => {
    const result = getMonthlyCostsSum([
      { id: "1", label: "Premium", amount: 999, type: "monthly" },
      { id: "2", label: "Komfort", amount: 499, type: "monthly" },
    ]);
    expect(result).toBe(1498);
  });

  it("ignoriert einmalige Eintraege", () => {
    const result = getMonthlyCostsSum([
      { id: "1", label: "DLC", amount: 500, type: "one-time" },
      { id: "2", label: "Abo", amount: 1299, type: "monthly" },
    ]);
    expect(result).toBe(1299);
  });

  it("gibt 0 fuer leere Liste zurueck", () => {
    const result = getMonthlyCostsSum([]);
    expect(result).toBe(0);
  });
});

describe("hasMonthlyCosts", () => {
  it("erkennt monatliche Kosten", () => {
    const result = hasMonthlyCosts([
      { id: "1", label: "Abo", amount: 1299, type: "monthly" },
    ]);
    expect(result).toBe(true);
  });

  it("gibt false wenn nur einmalige Kosten vorhanden", () => {
    const result = hasMonthlyCosts([
      { id: "1", label: "DLC", amount: 500, type: "one-time" },
    ]);
    expect(result).toBe(false);
  });

  it("gibt false fuer leere Liste zurueck", () => {
    const result = hasMonthlyCosts([]);
    expect(result).toBe(false);
  });
});
