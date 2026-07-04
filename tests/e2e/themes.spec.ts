import { test, expect } from "@playwright/test";

const STORAGE_KEY = "svf_theme";

test.describe("Theme-Umschaltung", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/");
    await page.evaluate((key) => localStorage.removeItem(key), STORAGE_KEY);
  });

  test("Startwert ist classic", async ({ page }) => {
    await page.reload();
    const theme = await page.evaluate(() =>
      document.documentElement.getAttribute("data-theme")
    );
    expect(theme).toBe("classic");
  });

  test("Nach Klick auf Afterfall ist data-theme afterfall", async ({ page }) => {
    await page.click('button[role="radio"]:has-text("Afterfall")');
    const theme = await page.evaluate(() =>
      document.documentElement.getAttribute("data-theme")
    );
    expect(theme).toBe("afterfall");
  });

  test("Nach Klick auf Crystal Journey ist data-theme crystal", async ({ page }) => {
    await page.click('button[role="radio"]:has-text("Crystal Journey")');
    const theme = await page.evaluate(() =>
      document.documentElement.getAttribute("data-theme")
    );
    expect(theme).toBe("crystal");
  });

  test("Nach Klick auf Verdant Survival ist data-theme verdant", async ({ page }) => {
    await page.click('button[role="radio"]:has-text("Verdant Survival")');
    const theme = await page.evaluate(() =>
      document.documentElement.getAttribute("data-theme")
    );
    expect(theme).toBe("verdant");
  });

  test("Theme bleibt nach Reload erhalten", async ({ page }) => {
    await page.click('button[role="radio"]:has-text("Afterfall")');
    await page.reload();
    const theme = await page.evaluate(() =>
      document.documentElement.getAttribute("data-theme")
    );
    expect(theme).toBe("afterfall");
  });

  test("Theme bleibt beim Seitenwechsel erhalten", async ({ page }) => {
    await page.click('button[role="radio"]:has-text("Crystal Journey")');
    await page.goto("/analyze?demo=true");
    const theme = await page.evaluate(() =>
      document.documentElement.getAttribute("data-theme")
    );
    expect(theme).toBe("crystal");
  });

  test("Classic-Button ist im Standardzustand nicht klickbar (bereits aktiv)", async ({ page }) => {
    const classicButton = page.locator('button[role="radio"][aria-checked="true"]:has-text("Classic")');
    await expect(classicButton).toBeVisible();
  });

  test("Mobil: Icon-Button oeffnet Dropdown-Menue", async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 800 });
    await page.reload();

    const mobileButton = page.locator('button[aria-haspopup="menu"]');
    await expect(mobileButton).toBeVisible();

    await mobileButton.click();
    const menu = page.locator('[role="menu"]');
    await expect(menu).toBeVisible();
    await expect(menu.locator('[role="menuitemradio"]')).toHaveCount(4);
  });

  test("Escape schliesst mobiles Dropdown-Menue und gibt Fokus zurueck", async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 800 });
    await page.reload();

    const trigger = page.locator('button[aria-haspopup="menu"]');
    await trigger.click();
    await page.keyboard.press("Escape");
    await expect(page.locator('[role="menu"]')).toBeHidden();
    // Focus returns to trigger button
    await expect(trigger).toBeFocused();
  });

  test("Demo bleibt unter allen Themes funktionsfaehig", async ({ page }) => {
    await page.click('button[role="radio"]:has-text("Crystal Journey")');
    await page.goto("/analyze?demo=true");

    const cards = page.locator("article");
    await expect(cards.first()).toBeVisible();
  });

  test("kein horizontaler Overflow bei 360px", async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 800 });
    await page.reload();

    const bodyWidth = await page.evaluate(() => document.body.scrollWidth);
    const viewportWidth = await page.evaluate(() => window.innerWidth);
    expect(bodyWidth).toBeLessThanOrEqual(viewportWidth);
  });

  test("Thema wird in localStorage gespeichert", async ({ page }) => {
    await page.click('button[role="radio"]:has-text("Afterfall")');
    const stored = await page.evaluate(
      (key) => localStorage.getItem(key),
      STORAGE_KEY
    );
    expect(stored).toBe("afterfall");
  });

  test("Alle Einstellungen loeschen setzt Theme auf classic und entfernt localStorage", async ({ page }) => {
    // Set non-classic theme first
    await page.click('button[role="radio"]:has-text("Verdant Survival")');
    await page.goto("/analyze?demo=true");

    // Click "Alle Einstellungen loeschen"
    await page.click('button:has-text("Alle Einstellungen loeschen")');

    // Theme should reset to classic
    const theme = await page.evaluate(() =>
      document.documentElement.getAttribute("data-theme")
    );
    expect(theme).toBe("classic");

    // svf_theme should be removed from localStorage
    const stored = await page.evaluate(
      (key) => localStorage.getItem(key),
      STORAGE_KEY
    );
    expect(stored).toBeNull();
  });

  test("Landingpage hat Hero-Hintergrund, Analyzer hat Analyzer-Hintergrund", async ({ page }) => {
    // Test with Afterfall theme (has both hero and analyzer images)
    await page.click('button[role="radio"]:has-text("Afterfall")');

    // Landing page should have hero-bg element
    await page.goto("/");
    const heroBg = page.locator('[data-page="landing"] .hero-bg');
    await expect(heroBg).toBeVisible();

    // Analyzer page should have analyzer-bg element
    await page.goto("/analyze?demo=true");
    const analyzerBg = page.locator('[data-page="analyzer"] .analyzer-bg');
    await expect(analyzerBg).toBeVisible();
  });

  test("Hero- und Analyzer-Hintergrund unterscheiden sich", async ({ page }) => {
    await page.click('button[role="radio"]:has-text("Crystal Journey")');

    // Check hero-image and analyzer-image CSS variables differ
    const vars = await page.evaluate(() => {
      const style = getComputedStyle(document.documentElement);
      return {
        hero: style.getPropertyValue("--hero-image").trim(),
        analyzer: style.getPropertyValue("--analyzer-image").trim(),
      };
    });

    // Both should be defined for non-classic themes
    expect(vars.hero).not.toBe("none");
    expect(vars.analyzer).not.toBe("none");
    // They should be different values
    expect(vars.hero).not.toBe(vars.analyzer);
  });

  test("Landingpage: genau ein zentrierter ThemeSwitcher, kein Floating", async ({ page }) => {
    await page.goto("/");
    // Exakt 4 Theme-Radio-Buttons im Landing-Bereich
    const buttons = page.locator('button[role="radio"]');
    await expect(buttons).toHaveCount(4);
    // Kein Floating-Switcher (fixed position unten rechts)
    const floating = page.locator('.fixed.bottom-4.right-4');
    await expect(floating).toHaveCount(0);
    // Erklaerungstext sichtbar
    await expect(page.getByText("Waehle das Design")).toBeVisible();
    await expect(page.getByText("Weitere Designs geplant")).toBeVisible();
  });

  test("Analyzer: Floating-ThemeSwitcher unten rechts", async ({ page }) => {
    await page.goto("/analyze?demo=true");
    // 4 Radio-Buttons auf Desktop
    const buttons = page.locator('button[role="radio"]');
    await expect(buttons).toHaveCount(4);
    // Floating-Container vorhanden
    const floating = page.locator('.fixed.bottom-4.right-4');
    await expect(floating).toBeVisible();
  });

  test("Analyzer: Floating-ThemeSwitcher bleibt nach Scrollen sichtbar", async ({ page }) => {
    await page.goto("/analyze?demo=true");
    // Scroll runter
    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
    await page.waitForTimeout(200);
    // Floating-Switcher noch sichtbar
    const floating = page.locator('.fixed.bottom-4.right-4');
    await expect(floating).toBeVisible();
  });

  test("Demo funktioniert unter allen vier Themes", async ({ page }) => {
    const themeNames = ["Classic", "Afterfall", "Crystal Journey", "Verdant Survival"];
    for (const name of themeNames) {
      await page.goto("/");
      await page.click(`button[role="radio"]:has-text("${name}")`);
      await page.goto("/analyze?demo=true");
      const cards = page.locator("article");
      await expect(cards.first(), `Demo sollte unter ${name} funktionieren`).toBeVisible();
    }
  });

  test("keine React-Console-Fehler bei Theme-Wechsel", async ({ page }) => {
    const errors: string[] = [];
    page.on("pageerror", (err) => errors.push(err.message));
    page.on("console", (msg) => {
      if (msg.type() === "error") errors.push(msg.text());
    });

    await page.click('button[role="radio"]:has-text("Afterfall")');
    await page.click('button[role="radio"]:has-text("Crystal Journey")');
    await page.click('button[role="radio"]:has-text("Verdant Survival")');
    await page.click('button[role="radio"]:has-text("Classic")');

    // Filter out non-React/non-hydration errors
    const reactErrors = errors.filter(e =>
      e.includes("hydrat") || e.includes("React") || e.includes("Minified React")
    );
    expect(reactErrors).toHaveLength(0);
  });
});
