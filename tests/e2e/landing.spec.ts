import { test, expect } from "@playwright/test";

/**
 * E2E-Tests fuer die Landingpage.
 * Prueft grundlegende Navigation, Eingabevalidierung und Demo-Link.
 */

test.describe("Landingpage", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/");
  });

  test("Landingpage laedt mit korrekten Elementen", async ({ page }) => {
    // Ueberschrift sollte sichtbar sein
    await expect(page.getByRole("heading", { name: /Finde das naechste Spiel/ })).toBeVisible();

    // Steam-ID Input sollte vorhanden sein
    await expect(page.getByPlaceholder("Steam64-ID (17 Ziffern)")).toBeVisible();

    // Analysieren-Link sollte vorhanden sein
    await expect(page.getByRole("link", { name: "Wunschliste analysieren" })).toBeVisible();

    // Demo-Link sollte vorhanden sein
    await expect(page.getByRole("link", { name: "Demo ansehen" })).toBeVisible();

    // Bewertungsformeln-Sektion
    await expect(page.getByRole("heading", { name: "So funktioniert die Bewertung" })).toBeVisible();
  });

  test("Seite hat korrekten Titel", async ({ page }) => {
    await expect(page).toHaveTitle(/Steam Value Finder/);
  });

  test("gueltige Steam64-ID wird uebernommen", async ({ page }) => {
    const validSteamId = "76561197960434622";
    const input = page.getByPlaceholder("Steam64-ID (17 Ziffern)");

    await input.fill(validSteamId);
    await expect(input).toHaveValue(validSteamId);

    // Der Link sollte zur Analyze-Seite mit der SteamID fuehren
    const analyzeLink = page.getByRole("link", { name: "Wunschliste analysieren" });
    await expect(analyzeLink).toHaveAttribute("href", `/analyze?steamid=${validSteamId}`);
  });

  test("ungueltige Steam64-ID zeigt keinen gueltigen Link", async ({ page }) => {
    const input = page.getByPlaceholder("Steam64-ID (17 Ziffern)");

    // Zu kurze ID
    await input.fill("12345");
    const analyzeLink = page.getByRole("link", { name: "Wunschliste analysieren" });
    await expect(analyzeLink).toHaveAttribute("href", "/analyze");

    // Buchstaben enthalten
    await input.fill("7656119796043462a");
    await expect(analyzeLink).toHaveAttribute("href", "/analyze");

    // 16 statt 17 Ziffern
    await input.fill("7656119796043462");
    await expect(analyzeLink).toHaveAttribute("href", "/analyze");
  });

  test("Demo-Link laedt Demodaten automatisch", async ({ page }) => {
    const demoLink = page.getByRole("link", { name: "Demo ansehen" });
    await expect(demoLink).toHaveAttribute("href", "/analyze?demo=true");

    await demoLink.click();

    // Auf der Analyzer-Seite sollte der Demo-Modus angezeigt werden
    await expect(page.getByText("Demo-Modus")).toBeVisible();

    // Spiele sollten angezeigt werden
    await expect(page.getByText(/Civilization VI|Hollow Knight|FIFA 2024/)).toBeVisible();
  });

  test("Steam-ID wird im localStorage gespeichert", async ({ page }) => {
    const validSteamId = "76561197960434622";
    const input = page.getByPlaceholder("Steam64-ID (17 Ziffern)");

    await input.fill(validSteamId);

    // Nach Reload sollte die ID noch im Input stehen
    await page.reload();
    await expect(page.getByPlaceholder("Steam64-ID (17 Ziffern)")).toHaveValue(validSteamId);
  });

  test("Formular zeigt Hilfetext an", async ({ page }) => {
    await expect(page.getByText("Deine Steam64-ID findest du auf deinem Steam-Profil oder auf steamid.io")).toBeVisible();
  });

  test("Bewertungskarten werden angezeigt", async ({ page }) => {
    await expect(page.getByText("Guter Kauf")).toBeVisible();
    await expect(page.getByText("Godlike")).toBeVisible();
  });

  test("'So funktioniert es'-Sektion ist sichtbar", async ({ page }) => {
    await expect(page.getByRole("heading", { name: "So funktioniert es" })).toBeVisible();
    await expect(page.getByText("Steam64-ID eingeben")).toBeVisible();
    await expect(page.getByText("Wunschliste laden")).toBeVisible();
    await expect(page.getByText("Beste Kauefe finden")).toBeVisible();
  });

  test("Datenschutz-Sektion ist sichtbar", async ({ page }) => {
    await expect(page.getByRole("heading", { name: "Datenschutz und Hinweise" })).toBeVisible();
    await expect(page.getByText("Kein Steam-Login erforderlich")).toBeVisible();
    await expect(page.getByText("Kein Steam-Passwort wird jemals abgefragt")).toBeVisible();
  });

  test("Footer ist sichtbar", async ({ page }) => {
    await expect(page.getByText("Steam Value Finder - Unabhaengiges Tool zur Steam-Wunschlisten-Analyse")).toBeVisible();
  });

  test("Input hat korrekte Attribute fuer numerische Eingabe", async ({ page }) => {
    const input = page.getByPlaceholder("Steam64-ID (17 Ziffern)");
    await expect(input).toHaveAttribute("inputMode", "numeric");
    await expect(input).toHaveAttribute("pattern", "\\d{17}");
  });

  test("leere Steam-ID zeigt keine Fehlermeldung auf Landingpage", async ({ page }) => {
    // Auf der Landingpage sollte bei leerer ID keine Fehlermeldung stehen
    await expect(page.getByRole("alert")).not.toBeVisible();
  });
});
