import { describe, it, expect } from "vitest";
import { calculateMonthlyCosts } from "@/lib/monthlyCost";

describe("calculateMonthlyCosts", () => {
  it("Fall 1: 200h, 4h/Tag, 7 Tage/Woche, volle Monate", () => {
    const result = calculateMonthlyCosts({
      totalPlaytimeHours: 200,
      hoursPerPlayDay: 4,
      playDaysPerWeek: 7,
      monthlyCostTotalCents: 1299,
      billingMode: "full-months",
    });
    expect(result.weeklyHours).toBe(28);
    expect(result.calendarDays).toBeCloseTo(50, 0);
    expect(result.exactMonths).toBeCloseTo(1.6427, 3);
    expect(result.billedMonths).toBe(2);
    expect(result.totalMonthlyCostCents).toBe(2598);
  });

  it("Fall 2: 200h, 4h/Tag, 5 Tage/Woche, volle Monate", () => {
    const result = calculateMonthlyCosts({
      totalPlaytimeHours: 200,
      hoursPerPlayDay: 4,
      playDaysPerWeek: 5,
      monthlyCostTotalCents: 1299,
      billingMode: "full-months",
    });
    expect(result.weeklyHours).toBe(20);
    expect(result.calendarDays).toBeCloseTo(70, 0);
    expect(result.exactMonths).toBeCloseTo(2.30, 1);
    expect(result.billedMonths).toBe(3);
    expect(result.totalMonthlyCostCents).toBe(3897);
  });

  it("Fall 3: anteilige Berechnung", () => {
    const result = calculateMonthlyCosts({
      totalPlaytimeHours: 200,
      hoursPerPlayDay: 4,
      playDaysPerWeek: 7,
      monthlyCostTotalCents: 1299,
      billingMode: "prorated",
    });
    expect(result.billedMonths).toBe(result.exactMonths);
    expect(result.totalMonthlyCostCents).toBeCloseTo(2134, -1);
  });

  it("Fall 4: 0 Stunden Spielzeit", () => {
    const result = calculateMonthlyCosts({
      totalPlaytimeHours: 0,
      hoursPerPlayDay: 4,
      playDaysPerWeek: 7,
      monthlyCostTotalCents: 1299,
      billingMode: "full-months",
    });
    expect(result.calendarDays).toBe(0);
    expect(result.exactMonths).toBe(0);
    expect(result.billedMonths).toBe(0);
    expect(result.totalMonthlyCostCents).toBe(0);
  });

  it("Fall 5: ungueltige Tagesstunden (0)", () => {
    expect(() =>
      calculateMonthlyCosts({
        totalPlaytimeHours: 200,
        hoursPerPlayDay: 0,
        playDaysPerWeek: 7,
        monthlyCostTotalCents: 1299,
        billingMode: "full-months",
      })
    ).toThrow();
  });

  it("Fall 6: ungueltige Spieltage (0, 8, negativ)", () => {
    expect(() =>
      calculateMonthlyCosts({
        totalPlaytimeHours: 200,
        hoursPerPlayDay: 4,
        playDaysPerWeek: 0,
        monthlyCostTotalCents: 1299,
        billingMode: "full-months",
      })
    ).toThrow();

    expect(() =>
      calculateMonthlyCosts({
        totalPlaytimeHours: 200,
        hoursPerPlayDay: 4,
        playDaysPerWeek: 8,
        monthlyCostTotalCents: 1299,
        billingMode: "full-months",
      })
    ).toThrow();

    expect(() =>
      calculateMonthlyCosts({
        totalPlaytimeHours: 200,
        hoursPerPlayDay: 4,
        playDaysPerWeek: -1,
        monthlyCostTotalCents: 1299,
        billingMode: "full-months",
      })
    ).toThrow();
  });

  it("Fall 7: mehrere monatliche Kosten", () => {
    // Premium 9,99 + Komfort 4,99 = 14,98
    const result = calculateMonthlyCosts({
      totalPlaytimeHours: 100,
      hoursPerPlayDay: 4,
      playDaysPerWeek: 7,
      monthlyCostTotalCents: 1498,
      billingMode: "full-months",
    });
    expect(result.totalMonthlyCostCents).toBe(1498 * result.billedMonths);
  });

  it("Fall 8: Kombination einmalig + monatlich im Gesamtpreis", () => {
    // Simuliert: getEffectivePriceCents(1000, true, null, 500, 2598)
    const basePrice = 1000;
    const oneTime = 500;
    const monthlyResult = calculateMonthlyCosts({
      totalPlaytimeHours: 200,
      hoursPerPlayDay: 4,
      playDaysPerWeek: 7,
      monthlyCostTotalCents: 1299,
      billingMode: "full-months",
    });
    const effective = basePrice + oneTime + monthlyResult.totalMonthlyCostCents;
    expect(effective).toBe(1000 + 500 + 2598);
  });

  it("Fall 9: volle Monate - minimale Nutzungsdauer ergibt 1 Monat", () => {
    const result = calculateMonthlyCosts({
      totalPlaytimeHours: 1,
      hoursPerPlayDay: 4,
      playDaysPerWeek: 7,
      monthlyCostTotalCents: 1299,
      billingMode: "full-months",
    });
    expect(result.billedMonths).toBe(1);
  });
});

describe("calculateMonthlyCosts - erweiterte Validierung", () => {
  it("monatlicher Preis 0 mit gueltigem Rhythmus berechnet Dauer, Kosten bleiben 0", () => {
    const result = calculateMonthlyCosts({
      totalPlaytimeHours: 100,
      hoursPerPlayDay: 4,
      playDaysPerWeek: 7,
      monthlyCostTotalCents: 0,
      billingMode: "full-months",
    });
    expect(result.calendarDays).toBeGreaterThan(0);
    expect(result.totalMonthlyCostCents).toBe(0);
  });

  it("monatlicher Preis 0 mit ungueltigem Rhythmus erzeugt Validierungsfehler", () => {
    expect(() =>
      calculateMonthlyCosts({
        totalPlaytimeHours: 100,
        hoursPerPlayDay: 0,
        playDaysPerWeek: 7,
        monthlyCostTotalCents: 0,
        billingMode: "full-months",
      })
    ).toThrow();
  });

  it("negative Spielzeit wirft Fehler", () => {
    expect(() =>
      calculateMonthlyCosts({
        totalPlaytimeHours: -10,
        hoursPerPlayDay: 4,
        playDaysPerWeek: 7,
        monthlyCostTotalCents: 1299,
        billingMode: "full-months",
      })
    ).toThrow();
  });

  it("NaN als Spielzeit wirft Fehler", () => {
    expect(() =>
      calculateMonthlyCosts({
        totalPlaytimeHours: NaN,
        hoursPerPlayDay: 4,
        playDaysPerWeek: 7,
        monthlyCostTotalCents: 1299,
        billingMode: "full-months",
      })
    ).toThrow();
  });

  it("Infinity als Spielzeit wirft Fehler", () => {
    expect(() =>
      calculateMonthlyCosts({
        totalPlaytimeHours: Infinity,
        hoursPerPlayDay: 4,
        playDaysPerWeek: 7,
        monthlyCostTotalCents: 1299,
        billingMode: "full-months",
      })
    ).toThrow();
  });

  it("NaN bei Tagesstunden wirft Fehler", () => {
    expect(() =>
      calculateMonthlyCosts({
        totalPlaytimeHours: 200,
        hoursPerPlayDay: NaN,
        playDaysPerWeek: 7,
        monthlyCostTotalCents: 1299,
        billingMode: "full-months",
      })
    ).toThrow();
  });

  it("mehr als 24 Tagesstunden wirft Fehler", () => {
    expect(() =>
      calculateMonthlyCosts({
        totalPlaytimeHours: 200,
        hoursPerPlayDay: 25,
        playDaysPerWeek: 7,
        monthlyCostTotalCents: 1299,
        billingMode: "full-months",
      })
    ).toThrow();
  });

  it("nicht ganzzahlige Spieltage wirft Fehler", () => {
    expect(() =>
      calculateMonthlyCosts({
        totalPlaytimeHours: 200,
        hoursPerPlayDay: 4,
        playDaysPerWeek: 3.5,
        monthlyCostTotalCents: 1299,
        billingMode: "full-months",
      })
    ).toThrow();
  });

  it("negativer Monatsbetrag wirft Fehler", () => {
    expect(() =>
      calculateMonthlyCosts({
        totalPlaytimeHours: 200,
        hoursPerPlayDay: 4,
        playDaysPerWeek: 7,
        monthlyCostTotalCents: -100,
        billingMode: "full-months",
      })
    ).toThrow();
  });

  it("ungueltiger Abrechnungsmodus wirft Fehler", () => {
    expect(() =>
      calculateMonthlyCosts({
        totalPlaytimeHours: 200,
        hoursPerPlayDay: 4,
        playDaysPerWeek: 7,
        monthlyCostTotalCents: 1299,
        billingMode: "invalid" as "full-months",
      })
    ).toThrow();
  });
});
