import { describe, it, expect } from "vitest";
import { exportToCSV, exportToJSON } from "@/lib/export";
import type { ScoredGame } from "@/types/steam";

describe("export mit monatlichen Kosten", () => {
  // Mathematisch konsistente Testdaten:
  // 200h / (4h/Tag * 7 Tage/Woche) = 50 Tage / 30.436875 = 1.6427 Monate
  // Volle Monate: ceil(1.6427) = 2 Abrechnungsmonate
  // 12.99 EUR/Monat * 2 Monate = 25.98 EUR
  const mockGame: ScoredGame = {
    appid: 1,
    name: "Test Game",
    type: "game",
    storeUrl: "https://store.steampowered.com/app/1",
    imageUrl: null,
    shortDescription: null,
    wishlistPriority: 0,
    dateAdded: null,
    currentPriceCents: 0,
    originalPriceCents: 0,
    discountPercent: 0,
    currency: "EUR",
    hasKnownPrice: true,
    isFree: true,
    genres: [{ id: "1", description: "Action" }],
    categories: [{ id: 1, description: "Single-player" }],
    developers: ["Dev"],
    publishers: ["Pub"],
    reviewPercent: 85,
    reviewCount: 1000,
    reviewLabel: "Very Positive",
    metacritic: 80,
    platforms: { windows: true, mac: false, linux: false },
    fetchStatus: "ok",
    fetchedAt: "2024-01-01",
    earlyAccess: false,
    releaseDateText: "2024-01-01",
    releaseTimestamp: new Date("2024-01-01").getTime(),
    comingSoon: false,
    userSettings: {
      manualHours: 200,
      additionalCosts: 500,
      additionalCostItems: [
        { id: "1", label: "DLC", amount: 500, type: "one-time" },
        { id: "2", label: "Abo", amount: 1299, type: "monthly" },
      ],
      monthlyCostSettings: { hoursPerPlayDay: 4, playDaysPerWeek: 7, billingMode: "full-months" },
      assumedPrice: null,
      note: "",
    },
    estimatedHours: 200,
    estimatedHoursMin: 130,
    estimatedHoursMax: 440,
    effectivePriceCents: 0 + 500 + 2598, // Basis + Einmalig + Monatlich
    costPerHour: 0.07,
    valueClass: "godlike",
    valueLabel: "Godlike",
    reasoning: "Test",
    confidence: "high",
    usedProfile: "normal",
    costBreakdown: {
      basePriceCents: 0,
      oneTimeCostsCents: 500,
      monthlyRateCents: 1299,
      monthlyTotalCents: 2598,
      calendarDays: 50,
      exactMonths: 50 / 30.436875,
      billedMonths: 2,
      billingMode: "full-months",
    },
  };

  it("CSV enthaelt monatliche Kosten Spalten", async () => {
    const blob = exportToCSV([mockGame]);
    const csv = await blob.text();
    expect(csv).toContain("Einmalige Zusatzkosten (EUR)");
    expect(csv).toContain("Monatliche Tarife pro Monat (EUR)");
    expect(csv).toContain("Berechnete Monate");
    expect(csv).toContain("Berechnete monatliche Zusatzkosten (EUR)");
    expect(csv).toContain("Abrechnungsart");
  });

  it("CSV enthaelt korrekte Werte", async () => {
    const blob = exportToCSV([mockGame]);
    const csv = await blob.text();
    expect(csv).toContain("5.00"); // Einmalig
    expect(csv).toContain("12.99"); // Monatlicher Tarif
    expect(csv).toContain("2"); // Berechnete Monate
    expect(csv).toContain("25.98"); // Berechnete monatliche Kosten
    expect(csv).toContain("Volle Monate"); // Abrechnungsart
  });

  it("JSON enthaelt costBreakdown", async () => {
    const blob = exportToJSON([mockGame]);
    const text = await blob.text();
    const json = JSON.parse(text);
    expect(json[0].costBreakdown).toBeDefined();
    expect(json[0].costBreakdown.monthlyTotal).toBe(25.98);
    expect(json[0].costBreakdown.billingMode).toBe("full-months");
    expect(json[0].costBreakdown.billedMonths).toBe(2);
  });

  it("JSON enthaelt monthlyCostSettings", async () => {
    const blob = exportToJSON([mockGame]);
    const text = await blob.text();
    const json = JSON.parse(text);
    expect(json[0].monthlyCostSettings).toBeDefined();
    expect(json[0].monthlyCostSettings.hoursPerPlayDay).toBe(4);
    expect(json[0].monthlyCostSettings.billingMode).toBe("full-months");
  });
});
