import { test, expect } from "@playwright/test";

test.describe("Monatliche Zusatzkosten", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/analyze?demo=true");
    await page.waitForSelector("[data-testid=\"game-card\"]", { timeout: 10000 });
  });

  test("Einstellungsdialog oeffnen", async ({ page }) => {
    const firstCard = page.locator("[data-testid=\"game-card\"]").first();
    await firstCard.locator("button", { hasText: "Einstell." }).click();
    await expect(page.getByRole("dialog")).toBeVisible();
  });

  test("Zusatzkosteneintrag hinzufuegen und auf monatlich umstellen", async ({ page }) => {
    const firstCard = page.locator("[data-testid=\"game-card\"]").first();
    await firstCard.locator("button", { hasText: "Einstell." }).click();

    await page.getByTestId("add-cost-button").click();
    await page.getByTestId("cost-label-0").fill("Premium-Abo");
    await page.getByTestId("cost-amount-0").fill("12.99");
    await page.getByTestId("cost-type-monthly-0").check();

    // Spielrhythmus-Bereich sollte erscheinen
    await expect(page.getByTestId("hours-per-playday")).toBeVisible();
    await expect(page.getByTestId("playdays-per-week")).toBeVisible();
  });

  test("Standardwerte sind 4 Stunden und 7 Tage", async ({ page }) => {
    const firstCard = page.locator("[data-testid=\"game-card\"]").first();
    await firstCard.locator("button", { hasText: "Einstell." }).click();

    await page.getByTestId("add-cost-button").click();
    await page.getByTestId("cost-type-monthly-0").check();

    await expect(page.getByTestId("hours-per-playday")).toHaveValue("4");
    await expect(page.getByTestId("playdays-per-week")).toHaveValue("7");
  });

  test("Vorschau reagiert auf Aenderung der manuellen Spielzeit", async ({ page }) => {
    const firstCard = page.locator("[data-testid=\"game-card\"]").first();
    await firstCard.locator("button", { hasText: "Einstell." }).click();

    await page.getByTestId("add-cost-button").click();
    await page.getByTestId("cost-amount-0").fill("12.99");
    await page.getByTestId("cost-type-monthly-0").check();

    // Manuelle Spielzeit setzen
    await page.getByLabel("Eigene erwartete Spielzeit (Stunden)").fill("200");

    // Vorschau sollte aktualisiert werden (50 Tage bei 200h / 28h/Woche)
    await expect(page.getByText(/Geschaetzte Nutzungsdauer/)).toContainText("50");
  });

  test("Ungueltige Stunden lassen den Dialog geoeffnet", async ({ page }) => {
    const firstCard = page.locator("[data-testid=\"game-card\"]").first();
    await firstCard.locator("button", { hasText: "Einstell." }).click();

    await page.getByTestId("add-cost-button").click();
    await page.getByTestId("cost-type-monthly-0").check();

    // Ungueltige Stunden
    await page.getByTestId("hours-per-playday").fill("0");

    // Speichern versuchen
    const saveButton = page.getByTestId("save-settings-button");
    await saveButton.click();

    // Dialog sollte noch geoeffnet sein
    await expect(page.getByRole("dialog")).toBeVisible();
    await expect(page.getByRole("alert")).toContainText("0");
  });

  test("Letzter monatlicher Eintrag entfernt blendet Rhythmusbereich aus", async ({ page }) => {
    const firstCard = page.locator("[data-testid=\"game-card\"]").first();
    await firstCard.locator("button", { hasText: "Einstell." }).click();

    await page.getByTestId("add-cost-button").click();
    await page.getByTestId("cost-type-monthly-0").check();

    await expect(page.getByTestId("hours-per-playday")).toBeVisible();

    // Eintrag entfernen
    await page.getByTestId("cost-remove-0").click();

    // Rhythmusbereich sollte ausgeblendet sein
    await expect(page.getByTestId("hours-per-playday")).not.toBeVisible();
  });

  test("Abrechnungsmodus Wechsel aktualisiert Vorschau", async ({ page }) => {
    const firstCard = page.locator("[data-testid=\"game-card\"]").first();
    await firstCard.locator("button", { hasText: "Einstell." }).click();

    await page.getByTestId("add-cost-button").click();
    await page.getByTestId("cost-amount-0").fill("12.99");
    await page.getByTestId("cost-type-monthly-0").check();
    await page.getByLabel("Eigene erwartete Spielzeit (Stunden)").fill("200");

    // Volle Monate → Anteilig wechseln
    await page.getByTestId("billing-prorated").click();

    // Vorschau sollte anteilige Monate zeigen (z.B. 1.64 statt 2)
    await expect(page.getByText(/1[,.]6/)).toBeVisible();
  });

  test("Vergleichsansicht zeigt monatliche Kosten", async ({ page }) => {
    // Erstes Spiel: monatliche Kosten hinzufuegen
    const firstCard = page.locator("[data-testid=\"game-card\"]").first();
    await firstCard.locator("button", { hasText: "Einstell." }).click();
    await page.getByTestId("add-cost-button").click();
    await page.getByTestId("cost-amount-0").fill("12.99");
    await page.getByTestId("cost-type-monthly-0").check();

    // Referenzfall erzwingen: 200h / (4h x 7 Tage) = 50 Tage = ~1.64 Monate = 2 volle Monate
    await page.getByTestId("manual-hours-input").fill("200");

    const saveButton = page.getByTestId("save-settings-button");
    await saveButton.scrollIntoViewIfNeeded();
    await saveButton.click();

    // Warten bis Dialog geschlossen
    await expect(page.getByRole("dialog")).not.toBeVisible();

    // Vergleich hinzufuegen (Panel erscheint automatisch)
    await firstCard.locator("button[title=\"Zum Vergleich hinzufuegen\"]").click();

    // Vergleichspanel sollte sichtbar sein
    const comparePanel = page.getByTestId("compare-panel");
    await expect(comparePanel).toBeVisible();
    await expect(comparePanel).toContainText(/monatlich/i);
    await expect(comparePanel).toContainText(/25[,.]98/);
  });

  test("Detaildialog zeigt Kostenaufschlüsselung", async ({ page }) => {
    const firstCard = page.locator("[data-testid=\"game-card\"]").first();
    await firstCard.locator("button", { hasText: "Einstell." }).click();
    await page.getByTestId("add-cost-button").click();
    await page.getByTestId("cost-amount-0").fill("12.99");
    await page.getByTestId("cost-type-monthly-0").check();

    const saveButton = page.getByTestId("save-settings-button");
    await saveButton.click();

    await expect(page.getByRole("dialog")).not.toBeVisible();

    // Detail ueber den dedizierten Button oeffnen
    await firstCard.getByTestId("details-button").click();

    // Kostenaufschlüsselung sollte sichtbar sein
    await expect(page.getByText(/Kostenaufschlüsselung|Basispreis/)).toBeVisible();
  });

  test("LocalStorage persistiert monatliche Kosten nach Reload", async ({ page }) => {
    const firstCard = page.locator("[data-testid=\"game-card\"]").first();
    await firstCard.locator("button", { hasText: "Einstell." }).click();
    await page.getByTestId("add-cost-button").click();
    await page.getByTestId("cost-label-0").fill("Premium-Abo");
    await page.getByTestId("cost-amount-0").fill("12.99");
    await page.getByTestId("cost-type-monthly-0").check();

    const saveButton = page.getByTestId("save-settings-button");
    await saveButton.click();

    await expect(page.getByRole("dialog")).not.toBeVisible();

    // Reload
    await page.reload();
    await page.waitForSelector("[data-testid=\"game-card\"]", { timeout: 10000 });

    // Karte neu lokalisieren nach Reload
    const firstCardAfterReload = page.locator("[data-testid=\"game-card\"]").first();

    // Einstellungen oeffnen und pruefen
    await firstCardAfterReload.locator("button", { hasText: "Einstell." }).click();
    await expect(page.getByTestId("cost-label-0")).toHaveValue("Premium-Abo");
    await expect(page.getByTestId("cost-type-monthly-0")).toBeChecked();
  });

  test("Monatliche Kosten mobil mit kleinem Viewport", async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 667 });

    const firstCard = page.locator("[data-testid=\"game-card\"]").first();
    await firstCard.locator("button", { hasText: "Einstell." }).click();

    await page.getByTestId("add-cost-button").click();
    await page.getByTestId("cost-amount-0").fill("12.99");
    await page.getByTestId("cost-type-monthly-0").check();

    // Alle Felder sollten auf Mobile sichtbar/erreichbar sein
    await expect(page.getByTestId("hours-per-playday")).toBeVisible();
    await expect(page.getByTestId("playdays-per-week")).toBeVisible();
    await expect(page.getByTestId("billing-full-months")).toBeVisible();

    // Speichern mit Scroll fuer Mobile
    const saveButton = page.getByTestId("save-settings-button");
    await saveButton.scrollIntoViewIfNeeded();
    await saveButton.click();
    await expect(page.getByRole("dialog")).not.toBeVisible();
  });
});
