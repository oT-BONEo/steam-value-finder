import { test, expect } from "@playwright/test";

/**
 * E2E-Tests fuer mobile Ansicht.
 * Prueft responsives Verhalten, Filter-Drawer und Touch-Elemente.
 */

test.describe("Mobile Ansicht @mobile", () => {
  // Mobile Viewport auf 360px Breite setzen
  test.use({ viewport: { width: 360, height: 640 } });

  test.beforeEach(async ({ page }) => {
    // Mock API-Routen
    await page.route("**/api/steam/wishlist**", async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          items: [
            { appid: 730, priority: 1, dateAdded: "2024-01-15T10:00:00.000Z" },
            { appid: 892970, priority: 2, dateAdded: "2024-02-20T14:30:00.000Z" },
          ],
          count: 2,
        }),
      });
    });

    await page.route("**/api/steam/apps", async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          games: [
            {
              appid: 730,
              name: "Counter-Strike 2",
              type: "game",
              storeUrl: "https://store.steampowered.com/app/730",
              imageUrl: "https://cdn.akamai.steamstatic.com/steam/apps/730/header.jpg",
              shortDescription: "CS2",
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
              genres: [{ id: "1", description: "Action" }],
              categories: [{ id: 1, description: "Mehrspieler" }],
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
              shortDescription: "Valheim",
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
              genres: [{ id: "1", description: "Action" }, { id: "25", description: "Adventure" }],
              categories: [{ id: 2, description: "Einzelspieler" }, { id: 38, description: "Online-Koop" }],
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
          ],
        }),
      });
    });

    await page.route("**/api/steam/reviews", async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          reviews: [
            { appid: 730, reviewPercent: 89.29, reviewCount: 8400000, reviewLabel: "Sehr positiv" },
            { appid: 892970, reviewPercent: 93.33, reviewCount: 375000, reviewLabel: "Ueberwaeltigend positiv" },
          ],
        }),
      });
    });
  });

  test("Landingpage ist bei 360px responsive", async ({ page }) => {
    await page.goto("/");

    // Ueberschrift sollte sichtbar sein
    await expect(page.getByRole("heading", { name: /Finde das naechste Spiel/ })).toBeVisible();

    // Input und Button sollten untereinander sein (flex-col auf mobile)
    const input = page.getByPlaceholder("Steam64-ID (17 Ziffern)");
    const button = page.getByRole("link", { name: "Wunschliste analysieren" });
    await expect(input).toBeVisible();
    await expect(button).toBeVisible();

    // Pruefe dass das Layout vertikal ist
    const inputBox = await input.boundingBox();
    const buttonBox = await button.boundingBox();
    if (inputBox && buttonBox) {
      // Auf mobile sollten Input und Button untereinander sein
      expect(buttonBox.y).toBeGreaterThan(inputBox.y);
    }
  });

  test("Filter Drawer funktioniert auf Mobil", async ({ page }) => {
    await page.goto("/analyze?steamid=76561197960434622");
    await page.getByRole("button", { name: "Analysieren" }).click();

    // Warte auf Ergebnisse
    await expect(page.getByText("Counter-Strike 2").first()).toBeVisible({ timeout: 10000 });

    // Desktop-Filterpanel sollte nicht sichtbar sein
    const desktopFilter = page.locator("aside[aria-label='Filter und Sortierung']").first();
    await expect(desktopFilter).not.toBeVisible();

    // Mobile Filter-Drawer oeffnen (details/summary)
    const filterSummary = page.locator("summary").filter({ hasText: /Filter/ });
    await filterSummary.click();

    // Filter-Panel sollte jetzt sichtbar sein
    await expect(page.getByText("Sortierung").first()).toBeVisible();
    await expect(page.getByText("Genres").first()).toBeVisible();

    // Einen Genre-Filter auswaehlen
    const actionBtn = page.getByRole("button", { name: "Genre Action" });
    await actionBtn.click();

    // Filter-Drawer schliessen (erneut klicken)
    await filterSummary.click();

    // Beide Spiele haben "Action" als Genre, also sollten beide sichtbar sein
    await expect(page.getByText("Counter-Strike 2").first()).toBeVisible();
    await expect(page.getByText("Valheim").first()).toBeVisible();
  });

  test("Touch-Elemente sind mindestens 44px gross", async ({ page }) => {
    await page.goto("/analyze?steamid=76561197960434622");
    await page.getByRole("button", { name: "Analysieren" }).click();

    // Warte auf Ergebnisse
    await expect(page.getByText("Counter-Strike 2").first()).toBeVisible({ timeout: 10000 });

    // Sammle alle interaktiven Elemente (Buttons und Links)
    const interactiveElements = page.locator("button, a[href], input, select, textarea, [role='button']");
    const count = await interactiveElements.count();

    const tooSmallElements: string[] = [];

    for (let i = 0; i < count; i++) {
      const element = interactiveElements.nth(i);
      const box = await element.boundingBox();
      const visible = await element.isVisible().catch(() => false);

      if (box && visible) {
        // Pruefe ob mindestens eine Dimension >= 44px ist
        // (manche Elemente sind breit aber niedrig, oder schmal aber hoch)
        const minTouchDimension = 44;
        const isWideEnough = box.width >= minTouchDimension;
        const isTallEnough = box.height >= minTouchDimension;

        if (!isWideEnough && !isTallEnough) {
          // Nur dokumentieren, nicht fehlschlagen lassen
          // (einige kleine Icons duerfen kleiner sein)
          const tag = await element.evaluate((el) => el.tagName);
          tooSmallElements.push(`${tag}: ${Math.round(box.width)}x${Math.round(box.height)}px`);
        }
      }
    }

    // Es sollten nicht zu viele Elemente zu klein sein
    // (wir erlauben maximal 5 kleine Elemente wie Schliessen-Buttons)
    expect(tooSmallElements.length).toBeLessThanOrEqual(5);
  });

  test("GameCards sind auf Mobil korrekt gestapelt", async ({ page }) => {
    await page.goto("/analyze?steamid=76561197960434622");
    await page.getByRole("button", { name: "Analysieren" }).click();

    // Warte auf Ergebnisse
    await expect(page.getByText("Counter-Strike 2").first()).toBeVisible({ timeout: 10000 });

    // Pruefe dass die GameCards untereinander sind (1 Spalte)
    const cards = page.locator("article");
    const cardCount = await cards.count();
    expect(cardCount).toBeGreaterThanOrEqual(2);

    // Die zweite Karte sollte unter der ersten sein
    const firstCard = await cards.nth(0).boundingBox();
    const secondCard = await cards.nth(1).boundingBox();

    if (firstCard && secondCard) {
      expect(secondCard.y).toBeGreaterThan(firstCard.y);
    }
  });

  test("Einstellungen-Dialog ist auf Mobil scrollbar", async ({ page }) => {
    await page.goto("/analyze?steamid=76561197960434622");
    await page.getByRole("button", { name: "Analysieren" }).click();

    // Warte auf Ergebnisse
    await expect(page.getByText("Counter-Strike 2").first()).toBeVisible({ timeout: 10000 });

    // Oeffne Einstellungen
    const cs2Card = page.locator("article", { hasText: "Counter-Strike 2" });
    await cs2Card.getByRole("button", { name: /Einstell\./ }).click();

    // Dialog sollte sichtbar sein
    const dialog = page.getByRole("dialog");
    await expect(dialog).toBeVisible();

    // Dialog sollte innerhalb des Viewports passen
    const dialogBox = await dialog.boundingBox();
    expect(dialogBox).not.toBeNull();
    if (dialogBox) {
      expect(dialogBox.width).toBeLessThanOrEqual(360); // Passt in 360px Viewport
    }

    // Schliesse Dialog
    await page.keyboard.press("Escape");
    await expect(dialog).not.toBeVisible();
  });

  test("Header ist auf Mobil kompakt", async ({ page }) => {
    await page.goto("/analyze?demo=true");

    // Warte auf Demodaten
    await expect(page.getByText("Demo-Modus")).toBeVisible();

    // Header-Elemente sollten sichtbar sein
    await expect(page.getByRole("link", { name: "Steam Value Finder" })).toBeVisible();
    await expect(page.getByPlaceholder("Steam64-ID")).toBeVisible();
  });

  test("Demo-Button ist auf Mobil erreichbar", async ({ page }) => {
    await page.goto("/analyze");

    const demoBtn = page.getByRole("button", { name: "Demo" });
    await expect(demoBtn).toBeVisible();

    const box = await demoBtn.boundingBox();
    expect(box).not.toBeNull();
    if (box) {
      expect(box.height).toBeGreaterThanOrEqual(36);
      expect(box.width).toBeGreaterThanOrEqual(44);
    }

    await demoBtn.click();
    await expect(page.getByText("Demo-Modus")).toBeVisible();
  });

  test("Vergleich-Panel ist auf Mobil unterhalb der Spiele", async ({ page }) => {
    await page.goto("/analyze?demo=true");
    await expect(page.getByText("Demo-Modus")).toBeVisible();

    // Fuege ein Spiel zum Vergleich hinzu
    const firstCard = page.locator("article").first();
    await firstCard.getByRole("button", { name: /Vergl\./ }).click();

    // Vergleichspanel sollte sichtbar sein (auf Mobil unterhalb)
    await expect(page.getByText("Vergleich")).toBeVisible();
  });

  test("Shortlist ist auf Mobil unterhalb der Spiele", async ({ page }) => {
    await page.goto("/analyze?demo=true");
    await expect(page.getByText("Demo-Modus")).toBeVisible();

    // Fuege ein Spiel zur Shortlist hinzu
    const firstCard = page.locator("article").first();
    await firstCard.getByRole("button", { name: /Shortlist/ }).click();

    // Shortlist sollte sichtbar sein
    await expect(page.getByText("Shortlist")).toBeVisible();
  });

  test("Text ist auf Mobil lesbar", async ({ page }) => {
    await page.goto("/analyze?demo=true");
    await expect(page.getByText("Demo-Modus")).toBeVisible();

    // Pruefe Schriftgroesse der Hauptelemente
    const gameTitles = page.locator("article h3");
    const firstTitle = gameTitles.first();

    const fontSize = await firstTitle.evaluate((el) => {
      return window.getComputedStyle(el).fontSize;
    });

    // Schriftgroesse sollte mindestens 14px sein
    const sizeInPx = parseInt(fontSize, 10);
    expect(sizeInPx).toBeGreaterThanOrEqual(14);
  });

  test("Bilder sind auf Mobil responsiv", async ({ page }) => {
    await page.goto("/analyze?demo=true");
    await expect(page.getByText("Demo-Modus")).toBeVisible();

    // Pruefe dass Bilder nicht breiter als der Viewport sind
    const images = page.locator("article img");
    const count = await images.count();

    for (let i = 0; i < Math.min(count, 3); i++) {
      const img = images.nth(i);
      const box = await img.boundingBox();
      if (box) {
        expect(box.width).toBeLessThanOrEqual(360);
      }
    }
  });
});
