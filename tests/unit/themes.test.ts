import { readFileSync } from "fs";
import { resolve } from "path";
import { describe, it, expect, beforeEach, afterEach } from "vitest";
import {
  THEMES,
  DEFAULT_THEME,
  isValidTheme,
  getStoredTheme,
  storeTheme,
  clearStoredTheme,
  STORAGE_KEY,
} from "@/lib/themes";

function parseCssVariables(): Map<string, Map<string, string>> {
  const cssPath = resolve(__dirname, "../../src/styles/themes.css");
  const cssContent = readFileSync(cssPath, "utf-8");
  const themes = new Map<string, Map<string, string>>();
  
  // Parse each theme block
  const themeBlocks = cssContent.match(/html\[data-theme="([^"]+)"\]\s*\{([^}]*)\}/g) || [];
  for (const block of themeBlocks) {
    const themeMatch = block.match(/data-theme="([^"]+)"/);
    if (!themeMatch) continue;
    const themeId = themeMatch[1];
    const vars = new Map<string, string>();
    const varMatches = block.match(/--[\w-]+\s*:\s*[^;]+/g) || [];
    for (const v of varMatches) {
      const [name, ...rest] = v.split(":");
      vars.set(name.trim(), rest.join(":").trim().replace(/;\s*$/, ""));
    }
    themes.set(themeId, vars);
  }
  
  // Parse :root block (classic)
  const rootMatch = cssContent.match(/:root\s*,\s*html\[data-theme="classic"\]\s*\{([^}]*)\}/);
  if (rootMatch) {
    const vars = new Map<string, string>();
    const varMatches = rootMatch[1].match(/--[\w-]+\s*:\s*[^;]+/g) || [];
    for (const v of varMatches) {
      const [name, ...rest] = v.split(":");
      vars.set(name.trim(), rest.join(":").trim().replace(/;\s*$/, ""));
    }
    themes.set("classic", vars);
  }
  
  return themes;
}

describe("Theme-System Logik", () => {
  beforeEach(() => {
    clearStoredTheme();
  });

  afterEach(() => {
    clearStoredTheme();
  });

  it("THEMES enthaelt alle 4 Themes in korrekter Reihenfolge", () => {
    expect(THEMES).toHaveLength(4);
    expect(THEMES[0]).toEqual({ id: "classic", displayName: "Classic" });
    expect(THEMES[1]).toEqual({ id: "afterfall", displayName: "Afterfall" });
    expect(THEMES[2]).toEqual({ id: "crystal", displayName: "Crystal Journey" });
    expect(THEMES[3]).toEqual({ id: "verdant", displayName: "Verdant Survival" });
  });

  it("DEFAULT_THEME ist classic", () => {
    expect(DEFAULT_THEME).toBe("classic");
  });

  it("isValidTheme akzeptiert alle gueltigen Werte", () => {
    expect(isValidTheme("classic")).toBe(true);
    expect(isValidTheme("afterfall")).toBe(true);
    expect(isValidTheme("crystal")).toBe(true);
    expect(isValidTheme("verdant")).toBe(true);
  });

  it("isValidTheme lehnt ungueltige Werte ab", () => {
    expect(isValidTheme("invalid")).toBe(false);
    expect(isValidTheme("")).toBe(false);
    expect(isValidTheme(null)).toBe(false);
    expect(isValidTheme(undefined)).toBe(false);
    expect(isValidTheme(42)).toBe(false);
    expect(isValidTheme("7dtd")).toBe(false);
  });

  it("getStoredTheme gibt classic zurueck wenn nichts gespeichert", () => {
    expect(getStoredTheme()).toBe("classic");
  });

  it("getStoredTheme gibt gespeichertes Theme zurueck", () => {
    storeTheme("afterfall");
    expect(getStoredTheme()).toBe("afterfall");
  });

  it("getStoredTheme faellt auf classic bei ungueltigem Wert", () => {
    localStorage.setItem(STORAGE_KEY, "invalid-theme");
    expect(getStoredTheme()).toBe("classic");
  });

  it("getStoredTheme faellt auf classic bei leerem Wert", () => {
    localStorage.setItem(STORAGE_KEY, "");
    expect(getStoredTheme()).toBe("classic");
  });

  it("storeTheme speichert korrekt", () => {
    storeTheme("crystal");
    expect(localStorage.getItem(STORAGE_KEY)).toBe("crystal");
  });

  it("clearStoredTheme entfernt den Key", () => {
    storeTheme("verdant");
    clearStoredTheme();
    expect(localStorage.getItem(STORAGE_KEY)).toBeNull();
    expect(getStoredTheme()).toBe("classic");
  });

  it("Theme-Wechsel speichert und laedt korrekt", () => {
    for (const theme of THEMES) {
      storeTheme(theme.id);
      expect(getStoredTheme()).toBe(theme.id);
    }
  });

  it("THEMES-Objekte haben id und displayName Properties", () => {
    for (const theme of THEMES) {
      expect(theme).toHaveProperty("id");
      expect(theme).toHaveProperty("displayName");
      expect(typeof theme.id).toBe("string");
      expect(typeof theme.displayName).toBe("string");
      expect(theme.id.length).toBeGreaterThan(0);
      expect(theme.displayName.length).toBeGreaterThan(0);
    }
  });

  it("Theme-IDs sind eindeutig", () => {
    const ids = THEMES.map((t) => t.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("STORAGE_KEY ist svf_theme", () => {
    expect(STORAGE_KEY).toBe("svf_theme");
  });

  it("clearStoredTheme ist idempotent", () => {
    clearStoredTheme();
    clearStoredTheme();
    expect(getStoredTheme()).toBe("classic");
  });
});

describe("Theme-CSS Variablen", () => {
  const themeVars = parseCssVariables();
  const requiredVars = [
    "--page-bg",
    "--panel-bg",
    "--panel-border",
    "--input-bg",
    "--input-border",
    "--text-primary",
    "--text-secondary",
    "--accent",
    "--accent-hover",
    "--success",
    "--warning",
    "--danger",
    "--danger-bg",
    "--shadow",
    "--hero-image",
    "--analyzer-image",
  ];

  it("alle 4 Themes definieren alle erforderlichen CSS-Variablen", () => {
    for (const themeId of ["classic", "afterfall", "crystal", "verdant"]) {
      const vars = themeVars.get(themeId);
      expect(vars, `Theme ${themeId} nicht im CSS gefunden`).toBeDefined();
      for (const variable of requiredVars) {
        expect(
          vars!.has(variable),
          `Variable ${variable} fehlt in Theme ${themeId}`
        ).toBe(true);
      }
    }
  });

  it("Classic-Theme definiert exakt die Original-Farben", () => {
    const vars = themeVars.get("classic");
    expect(vars).toBeDefined();
    expect(vars!.get("--page-bg")).toBe("#111827");
    expect(vars!.get("--panel-bg")).toBe("#1f2937");
    expect(vars!.get("--panel-border")).toBe("#374151");
    expect(vars!.get("--input-bg")).toBe("#374151");
    expect(vars!.get("--input-border")).toBe("#4b5563");
    expect(vars!.get("--text-primary")).toBe("#ffffff");
    expect(vars!.get("--text-secondary")).toBe("#9ca3af");
    expect(vars!.get("--accent")).toBe("#3b82f6");
    expect(vars!.get("--accent-hover")).toBe("#2563eb");
    expect(vars!.get("--success")).toBe("#10b981");
    expect(vars!.get("--warning")).toBe("#f59e0b");
    expect(vars!.get("--danger")).toBe("#ef4444");
    expect(vars!.get("--hero-image")).toBe("none");
    expect(vars!.get("--analyzer-image")).toBe("none");
  });

  it("nicht-Classic-Themen haben Hintergrundbild-Variablen definiert", () => {
    for (const themeId of ["afterfall", "crystal", "verdant"]) {
      const vars = themeVars.get(themeId);
      expect(vars).toBeDefined();
      const hero = vars!.get("--hero-image") || "";
      expect(hero).not.toBe("none");
      expect(hero).not.toBe("");
      const analyzer = vars!.get("--analyzer-image") || "";
      expect(analyzer).not.toBe("none");
      expect(analyzer).not.toBe("");
    }
  });

  it("Classic hat hero-image und analyzer-image auf none", () => {
    const vars = themeVars.get("classic");
    expect(vars!.get("--hero-image")).toBe("none");
    expect(vars!.get("--analyzer-image")).toBe("none");
  });
});
