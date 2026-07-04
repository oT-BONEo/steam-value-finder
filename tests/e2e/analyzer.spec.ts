import { test, expect } from "@playwright/test";

/**
 * Mock-Daten fuer die Steam-API-Routen.
 * Diese Daten werden statt echter API-Aufrufe zurueckgegeben.
 */
const MOCK_WISHLIST = {
  items: [
    { appid: 730, priority: 1, dateAdded: "2024-01-15T10:00:00.000Z" },
    { appid: 892970, priority: 2, dateAdded: "2024-02-20T14:30:00.000Z" },
    { appid: 1245620, priority: 3, dateAdded: "2024-03-10T09:00:00.000Z" },
  ],
  count: 3,
};

const MOCK_APPDETAILS = {
  games: [
    {
      appid: 730,
      name: "Counter-Strike 2",
      type: "game",
      storeUrl: "https://store.steampowered.com/app/730",
      imageUrl: "https://cdn.akamai.steamstatic.com/steam/apps/730/header.jpg",
      shortDescription: "Counter-Strike 2 erweitert die Serie.",
      wishlistPriority: 0,
      dateAdded: null,
      isFree: true,
      currentPriceCents: 0,
      originalPriceCents: 0,
      discountPercent: 0,
      currency: "EUR",
      hasKnownPrice: true,
      releaseDateText: "27. Sep. 2023",
      releaseTimestamp: new Date("2023-09-27").getTime(),
      comingSoon: false,
      earlyAccess: false,
      genres: [
        { id: "1", description: "Action" },
        { id: "7", description: "Shooter" },
      ],
      categories: [
        { id: 1, description: "Mehrspieler" },
        { id: 36, description: "Online-PvP" },
      ],
      developers: ["Valve"],
      publishers: ["Valve"],
      reviewPercent: null,
      reviewCount: null,
      reviewLabel: null,
      metacritic: 83,
      platforms: { windows: true, mac: false, linux: true },
      fetchStatus: "ok",
      fetchedAt: new Date().toISOString(),
    },
    {
      appid: 892970,
      name: "Valheim",
      type: "game",
      storeUrl: "https://store.steampowered.com/app/892970",
      imageUrl: "https://cdn.akamai.steamstatic.com/steam/apps/892970/header.jpg",
      shortDescription: "Ein brutales Entdeckungs- und Abenteuerspiel.",
      wishlistPriority: 0,
      dateAdded: null,
      isFree: false,
      currentPriceCents: 999,
      originalPriceCents: 1999,
      discountPercent: 50,
      currency: "EUR",
      hasKnownPrice: true,
      releaseDateText: "2. Feb. 2021",
      releaseTimestamp: new Date("2021-02-02").getTime(),
      comingSoon: false,
      earlyAccess: false,
      genres: [
        { id: "1", description: "Action" },
        { id: "25", description: "Adventure" },
        { id: "29", description: "Survival" },
      ],
      categories: [
        { id: 1, description: "Mehrspieler" },
        { id: 38, description: "Online-Koop" },
        { id: 2, description: "Einzelspieler" },
      ],
      developers: ["Iron Gate AB"],
      publishers: ["Coffee Stain Publishing"],
      reviewPercent: null,
      reviewCount: null,
      reviewLabel: null,
      metacritic: 84,
      platforms: { windows: true, mac: false, linux: true },
      fetchStatus: "ok",
      fetchedAt: new Date().toISOString(),
    },
    {
      appid: 1245620,
      name: "ELDEN RING",
      type: "game",
      storeUrl: "https://store.steampowered.com/app/1245620",
      imageUrl: "https://cdn.akamai.steamstatic.com/steam/apps/1245620/header.jpg",
      shortDescription: "THE NEW FANTASY ACTION RPG.",
      wishlistPriority: 0,
      dateAdded: null,
      isFree: false,
      currentPriceCents: 2999,
      originalPriceCents: 5999,
      discountPercent: 50,
      currency: "EUR",
      hasKnownPrice: true,
      releaseDateText: "25. Feb. 2022",
      releaseTimestamp: new Date("2022-02-25").getTime(),
      comingSoon: false,
      earlyAccess: false,
      genres: [
        { id: "1", description: "Action" },
        { id: "3", description: "RPG" },
      ],
      categories: [
        { id: 2, description: "Einzelspieler" },
        { id: 1, description: "Mehrspieler" },
        { id: 36, description: "Online-PvP" },
      ],
      developers: ["FromSoftware Inc."],
      publishers: ["Bandai Namco Entertainment"],
      reviewPercent: null,
      reviewCount: null,
      reviewLabel: null,
      metacritic: 94,
      platforms: { windows: true, mac: false, linux: false },
      fetchStatus: "ok",
      fetchedAt: new Date().toISOString(),
    },
  ],
};

const MOCK_REVIEWS = {
  reviews: [
    { appid: 730, reviewPercent: 89.29, reviewCount: 8400000, reviewLabel: "Sehr positiv" },
    { appid: 892970, reviewPercent: 93.33, reviewCount: 375000, reviewLabel: "Ueberwaeltigend positiv" },
    { appid: 1245620, reviewPercent: 92.04, reviewCount: 565000, reviewLabel: "Ueberwaeltigend positiv" },
  ],
};

/**
 * Richtet die Mocks fuer die Steam-API ein.
 */
async function setupMocks(page: import("@playwright/test").Page) {
  await page.route("**/api/steam/wishlist**", async (route) => {
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify(MOCK_WISHLIST),
    });
  });

  await page.route("**/api/steam/apps", async (route) => {
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify(MOCK_APPDETAILS),
    });
  });

  await page.route("**/api/steam/reviews", async (route) => {
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify(MOCK_REVIEWS),
    });
  });
}

/**
 * Hilfsfunktion: Wartet bis die Analyse abgeschlossen ist und Ergebnisse angezeigt werden.
 */
async function waitForAnalysisComplete(page: import("@playwright/test").Page) {
  // Warte bis der Lade-Status verschwindet und Ergebnisse erscheinen
  await page.waitForSelector("text=Wunschliste wird geladen...", { state: "hidden", timeout: 10000 }).catch(() => {});
  await page.waitForSelector("text=Spieldaten", { state: "hidden", timeout: 10000 }).catch(() => {});
  await page.waitForSelector("text=Bewertungen werden ergaenzt...", { state: "hidden", timeout: 10000 }).catch(() => {});
  // Warte auf die Ergebnis-Anzeige (Spielnamen)
  await expect(page.getByText("Counter-Strike 2", { exact: false }).first()).toBeVisible({ timeout: 10000 });
}

test.describe("Analyzer", () => {
  test.beforeEach(async ({ page }) => {
    await setupMocks(page);
  });

  test("Analyzer zeigt Ergebnisse nach Analyse", async ({ page }) => {
    await page.goto("/analyze?steamid=76561197960434622");

    // Analysieren-Button klicken
    const analyzeBtn = page.getByRole("button", { name: "Analysieren" });
    await expect(analyzeBtn).toBeVisible();
    await analyzeBtn.click();

    await waitForAnalysisComplete(page);

    // Alle 3 Spiele sollten angezeigt werden
    await expect(page.getByText("Counter-Strike 2").first()).toBeVisible();
    await expect(page.getByText("Valheim").first()).toBeVisible();
    await expect(page.getByText("ELDEN RING").first()).toBeVisible();
  });

  test("Preisfilter funktioniert", async ({ page }) => {
    await page.goto("/analyze?steamid=76561197960434622");
    await page.getByRole("button", { name: "Analysieren" }).click();
    await waitForAnalysisComplete(page);

    // Oeffne Filter auf Desktop (immer sichtbar auf lg)
    // Setze Maximalpreis auf 15 EUR
    const maxPriceInput = page.locator("[aria-label='Hoechstpreis']");
    await maxPriceInput.fill("15");
    await maxPriceInput.blur();

    // Elden Ring kostet 29.99 EUR -> sollte nicht mehr sichtbar sein
    await expect(page.getByText("ELDEN RING").first()).not.toBeVisible();

    // Valheim kostet 9.99 EUR -> sollte noch sichtbar sein
    await expect(page.getByText("Valheim").first()).toBeVisible();
  });

  test("Genre-Filter funktioniert", async ({ page }) => {
    await page.goto("/analyze?steamid=76561197960434622");
    await page.getByRole("button", { name: "Analysieren" }).click();
    await waitForAnalysisComplete(page);

    // Klicke auf "Shooter" Genre-Filter
    const shooterBtn = page.getByRole("button", { name: "Genre Shooter" });
    await shooterBtn.click();

    // Nur CS2 hat Shooter als Genre
    await expect(page.getByText("Counter-Strike 2").first()).toBeVisible();
    await expect(page.getByText("Valheim").first()).not.toBeVisible();
    await expect(page.getByText("ELDEN RING").first()).not.toBeVisible();
  });

  test("Statusfilter funktioniert", async ({ page }) => {
    await page.goto("/analyze?steamid=76561197960434622");
    await page.getByRole("button", { name: "Analysieren" }).click();
    await waitForAnalysisComplete(page);

    // Klicke auf "Veroeffentlicht" Status-Filter
    const releasedBtn = page.locator("button").filter({ hasText: /^Veroeffentlicht$/ });
    await releasedBtn.click();

    // Alle Spiele sind veroeffentlicht
    await expect(page.getByText("Counter-Strike 2").first()).toBeVisible();
    await expect(page.getByText("Valheim").first()).toBeVisible();
    await expect(page.getByText("ELDEN RING").first()).toBeVisible();
  });

  test("manuelle Stunden aendern die Wertklasse", async ({ page }) => {
    await page.goto("/analyze?steamid=76561197960434622");
    await page.getByRole("button", { name: "Analysieren" }).click();
    await waitForAnalysisComplete(page);

    // Oeffne Einstellungen fuer Elden Ring
    const eldenRingCard = page.locator("article", { hasText: "ELDEN RING" });
    await eldenRingCard.getByRole("button", { name: /Einstell\./ }).click();

    // Gebe manuelle Stunden ein (80h -> bei 29.99 EUR = godlike)
    const hoursInput = page.locator("#manual-hours");
    await hoursInput.fill("80");

    // Speichern
    await page.getByRole("button", { name: "Speichern" }).click();

    // Elden Ring sollte jetzt "Godlike" anzeigen
    await expect(eldenRingCard.getByText("Godlike")).toBeVisible();
  });

  test("Zusatzkosten aendern die Wertklasse", async ({ page }) => {
    await page.goto("/analyze?steamid=76561197960434622");
    await page.getByRole("button", { name: "Analysieren" }).click();
    await waitForAnalysisComplete(page);

    // Oeffne Einstellungen fuer Valheim
    const valheimCard = page.locator("article", { hasText: "Valheim" });
    await valheimCard.getByRole("button", { name: /Einstell\./ }).click();

    // Gebe Zusatzkosten ein (20 EUR -> Gesamtkosten 29.99 EUR)
    const costsInput = page.locator("#additional-costs");
    await costsInput.fill("20");

    // Speichern
    await page.getByRole("button", { name: "Speichern" }).click();

    // Valheim sollte jetzt hoehere Kosten anzeigen
    await expect(valheimCard.getByText(/Zusatzkosten/)).toBeVisible();
  });

  test("angenommener Preis funktioniert fuer Spiele ohne Preis", async ({ page }) => {
    // Mock mit Spiel ohne Preis
    await page.route("**/api/steam/apps", async (route) => {
      const body = {
        games: [
          ...MOCK_APPDETAILS.games,
          {
            appid: 999999,
            name: "Unannounced Game",
            type: "game",
            storeUrl: "https://store.steampowered.com/app/999999",
            imageUrl: null,
            shortDescription: "Noch nicht angekuendigt.",
            wishlistPriority: 0,
            dateAdded: null,
            isFree: false,
            currentPriceCents: null,
            originalPriceCents: null,
            discountPercent: 0,
            currency: null,
            hasKnownPrice: false,
            releaseDateText: "Demnaechst",
            releaseTimestamp: null,
            comingSoon: true,
            earlyAccess: false,
            genres: [{ id: "3", description: "RPG" }],
            categories: [{ id: 2, description: "Einzelspieler" }],
            developers: ["Unknown"],
            publishers: ["Unknown"],
            reviewPercent: null,
            reviewCount: null,
            reviewLabel: null,
            metacritic: null,
            platforms: { windows: true, mac: false, linux: false },
            fetchStatus: "ok",
            fetchedAt: new Date().toISOString(),
          },
        ],
      };
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify(body),
      });
    });

    // Mock wishlist mit dem neuen Spiel
    await page.route("**/api/steam/wishlist**", async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          items: [
            ...MOCK_WISHLIST.items,
            { appid: 999999, priority: 4, dateAdded: "2024-04-01T00:00:00.000Z" },
          ],
          count: 4,
        }),
      });
    });

    await page.goto("/analyze?steamid=76561197960434622");
    await page.getByRole("button", { name: "Analysieren" }).click();
    await waitForAnalysisComplete(page);

    // Oeffne Einstellungen fuer Unannounced Game
    const unannouncedCard = page.locator("article", { hasText: "Unannounced Game" });
    await unannouncedCard.getByRole("button", { name: /Einstell\./ }).click();

    // Gebe angenommenen Preis ein
    const assumedPriceInput = page.locator("#assumed-price");
    await assumedPriceInput.fill("30");

    // Gebe manuelle Stunden ein
    const hoursInput = page.locator("#manual-hours");
    await hoursInput.fill("50");

    // Speichern
    await page.getByRole("button", { name: "Speichern" }).click();

    // Spiel sollte jetzt berechnet sein
    await expect(unannouncedCard.getByText(/Effektiv/)).toBeVisible();
  });

  test("Spiel ausblenden und wieder einblenden", async ({ page }) => {
    await page.goto("/analyze?steamid=76561197960434622");
    await page.getByRole("button", { name: "Analysieren" }).click();
    await waitForAnalysisComplete(page);

    // Blende Counter-Strike 2 aus
    const cs2Card = page.locator("article", { hasText: "Counter-Strike 2" });
    await cs2Card.locator("button[aria-label^='Ausblenden']").click();

    // CS2 sollte nicht mehr sichtbar sein
    await expect(page.getByText("Counter-Strike 2").first()).not.toBeVisible();

    // Wiederherstellen-Button sollte sichtbar sein
    await page.getByRole("button", { name: "Alle wiederherstellen" }).click();

    // CS2 sollte wieder sichtbar sein
    await expect(page.getByText("Counter-Strike 2").first()).toBeVisible();
  });

  test("Vergleich oeffnen", async ({ page }) => {
    await page.goto("/analyze?steamid=76561197960434622");
    await page.getByRole("button", { name: "Analysieren" }).click();
    await waitForAnalysisComplete(page);

    // Fuege Valheim zum Vergleich hinzu
    const valheimCard = page.locator("article", { hasText: "Valheim" });
    await valheimCard.getByRole("button", { name: /Vergl\./ }).click();

    // Vergleichspanel sollte Valheim anzeigen
    await expect(page.getByText("Vergleich")).toBeVisible();
    await expect(page.getByText("Valheim")).toBeVisible();
  });

  test("Shortlist hinzufuegen", async ({ page }) => {
    await page.goto("/analyze?steamid=76561197960434622");
    await page.getByRole("button", { name: "Analysieren" }).click();
    await waitForAnalysisComplete(page);

    // Fuege Elden Ring zur Shortlist hinzu
    const eldenRingCard = page.locator("article", { hasText: "ELDEN RING" });
    await eldenRingCard.getByRole("button", { name: /Shortlist/ }).click();

    // Shortlist sollte Elden Ring anzeigen
    await expect(page.getByText("Shortlist")).toBeVisible();

    // Button sollte jetzt aussehen wie "in Shortlist"
    const shortlistBtn = eldenRingCard.getByRole("button", { name: /Shortlist/ });
    await expect(shortlistBtn).toHaveClass(/bg-emerald/);
  });

  test("Shortlist exportieren", async ({ page }) => {
    await page.goto("/analyze?steamid=76561197960434622");
    await page.getByRole("button", { name: "Analysieren" }).click();
    await waitForAnalysisComplete(page);

    // Warte auf Download-Event
    const downloadPromise = page.waitForEvent("download");

    // CSV Export
    await page.getByRole("button", { name: "CSV Export" }).click();

    const download = await downloadPromise;
    expect(download.suggestedFilename()).toMatch(/steam-value-finder-export\.csv/);
  });

  test("LocalStorage bleibt nach Reload erhalten", async ({ page }) => {
    await page.goto("/analyze?steamid=76561197960434622");
    await page.getByRole("button", { name: "Analysieren" }).click();
    await waitForAnalysisComplete(page);

    // Blende ein Spiel aus
    const cs2Card = page.locator("article", { hasText: "Counter-Strike 2" });
    await cs2Card.locator("button[aria-label^='Ausblenden']").click();

    // Warte bis ausgeblendet
    await expect(page.getByText("Counter-Strike 2").first()).not.toBeVisible();

    // Reload
    await page.reload();

    // Warte auf Mocks nach Reload
    await setupMocks(page);
    await page.getByRole("button", { name: "Analysieren" }).click();
    await waitForAnalysisComplete(page);

    // CS2 sollte immer noch ausgeblendet sein
    await expect(page.getByText("Counter-Strike 2").first()).not.toBeVisible();

    // "Alle wiederherstellen" sollte sichtbar sein
    await expect(page.getByRole("button", { name: "Alle wiederherstellen" })).toBeVisible();
  });

  test("Dialog per Escape schliessen", async ({ page }) => {
    await page.goto("/analyze?steamid=76561197960434622");
    await page.getByRole("button", { name: "Analysieren" }).click();
    await waitForAnalysisComplete(page);

    // Oeffne Einstellungen
    const valheimCard = page.locator("article", { hasText: "Valheim" });
    await valheimCard.getByRole("button", { name: /Einstell\./ }).click();

    // Dialog sollte sichtbar sein
    await expect(page.getByRole("dialog")).toBeVisible();

    // Escape druecken
    await page.keyboard.press("Escape");

    // Dialog sollte geschlossen sein
    await expect(page.getByRole("dialog")).not.toBeVisible();
  });

  test("Demo-Button laedt Demodaten", async ({ page }) => {
    await page.goto("/analyze");

    // Klicke Demo
    await page.getByRole("button", { name: "Demo" }).click();

    // Demodaten sollten angezeigt werden
    await expect(page.getByText("Demo-Modus")).toBeVisible();
    await expect(page.getByText(/Civilization VI|Hollow Knight|FIFA 2024|Apex Legends/)).toBeVisible();
  });

  test("Sortierung aendert die Reihenfolge", async ({ page }) => {
    await page.goto("/analyze?steamid=76561197960434622");
    await page.getByRole("button", { name: "Analysieren" }).click();
    await waitForAnalysisComplete(page);

    // Sortiere nach Preis aufsteigend
    const sortSelect = page.locator("#sort-select");
    await sortSelect.selectOption("price_asc");

    // Valheim (9.99) sollte vor Elden Ring (29.99) kommen
    const pageContent = await page.content();
    const valheimIndex = pageContent.indexOf("Valheim");
    const eldenIndex = pageContent.indexOf("ELDEN RING");
    expect(valheimIndex).toBeLessThan(eldenIndex);
  });

  test("Stats-Bar zeigt korrekte Zahlen", async ({ page }) => {
    await page.goto("/analyze?steamid=76561197960434622");
    await page.getByRole("button", { name: "Analysieren" }).click();
    await waitForAnalysisComplete(page);

    // Sollte die Anzahl Spiele anzeigen
    await expect(page.getByText(/\d+ Spiele/)).toBeVisible();

    // Sollte gefilterte Anzahl anzeigen
    await expect(page.getByText(/\d+ Gefiltert/)).toBeVisible();
  });

  test("Abbrechen-Button funktioniert", async ({ page }) => {
    await page.goto("/analyze?steamid=76561197960434622");

    // Langsamen Mock einrichten
    await page.route("**/api/steam/wishlist**", async (route) => {
      await new Promise((r) => setTimeout(r, 5000));
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify(MOCK_WISHLIST),
      });
    });

    await page.getByRole("button", { name: "Analysieren" }).click();

    // Warte bis der Lade-Status sichtbar ist
    await expect(page.getByText("Wunschliste wird geladen...")).toBeVisible();

    // Klicke Abbrechen
    await page.getByRole("button", { name: "Abbrechen" }).click();

    // Lade-Status sollte verschwinden
    await expect(page.getByText("Wunschliste wird geladen...")).not.toBeVisible();
  });

  test("Neu laden Button funktioniert", async ({ page }) => {
    await page.goto("/analyze?steamid=76561197960434622");
    await page.getByRole("button", { name: "Analysieren" }).click();
    await waitForAnalysisComplete(page);

    // Neu laden
    await page.getByRole("button", { name: "Neu laden" }).click();

    // Ergebnisse sollten nach kurzer Zeit wieder da sein
    await expect(page.getByText("Counter-Strike 2").first()).toBeVisible({ timeout: 10000 });
  });

  test("ungueltige Steam-ID auf Analyzer zeigt Fehler", async ({ page }) => {
    await page.goto("/analyze?steamid=invalid");

    const analyzeBtn = page.getByRole("button", { name: "Analysieren" });
    await analyzeBtn.click();

    // Fehlermeldung sollte angezeigt werden
    await expect(page.getByText("17 Ziffern")).toBeVisible();
  });

  test("Demo-Modus laedt neun Steam-CDN-Spielbilder", async ({ page }) => {
    // Steam-CDN-Bildrequests mit 1x1 PNG mocken (unabhaengig von Steam-Verfuegbarkeit)
    await page.route(
      "https://cdn.akamai.steamstatic.com/steam/apps/**/header.jpg",
      async (route) => {
        const onePixelPng = Buffer.from(
          "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAusB9Y9Z8ZkAAAAASUVORK5CYII=",
          "base64"
        );
        await route.fulfill({
          status: 200,
          contentType: "image/png",
          body: onePixelPng,
        });
      }
    );

    await page.goto("/analyze?demo=true");
    await expect(page.getByText("Demo-Modus")).toBeVisible();

    const images = page.locator("article img");
    await expect(images).toHaveCount(9);

    await expect
      .poll(async () => {
        return images.evaluateAll((elements) =>
          elements.every((element) => {
            const image = element as HTMLImageElement;
            return image.complete && image.naturalWidth > 0 && image.naturalHeight > 0;
          })
        );
      })
      .toBe(true);

    await expect(page.getByText("Kein Bild", { exact: true })).toHaveCount(1);

    // Alle Bild-srcs muessen Steam-CDN-URLs verwenden
    const srcs = await images.evaluateAll((elements) =>
      elements.map((el) => (el as HTMLImageElement).src)
    );
    for (const src of srcs) {
      expect(src).toContain("cdn.akamai.steamstatic.com/steam/apps/");
      expect(src).not.toContain("/demo-games/");
      const forbidden = ["via", "placeholder", "com"].join(".");
      expect(src).not.toContain(forbidden);
    }
  });
});
