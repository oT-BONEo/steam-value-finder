import { describe, it, expect } from "vitest";
import fs from "node:fs";
import path from "node:path";

const cssPath = path.join(__dirname, "../../src/styles/themes.css");
const css = fs.readFileSync(cssPath, "utf-8");

/**
 * Extrahiert den Body eines CSS-Regelblocks fuer einen gegebenen Selektor.
 */
function extractRuleBody(selectorRe: RegExp): string {
  const match = css.match(selectorRe);
  expect(match).not.toBeNull();
  return match?.[1] ?? "";
}

/**
 * Extrahiert einen Regelblock innerhalb eines @media-Queries.
 */
function extractRuleBodyInMedia(
  mediaCondition: string,
  selectorRe: RegExp
): string {
  // Finde den Media-Query-Block
  const mediaRe = new RegExp(
    "@media\\s*\\(\\s*" + mediaCondition.replace(/[:]/g, "\\$&") + "\\s*\\)\\s*\\{([\\s\\S]*?)\\}\\s*(?:@media|/\\*|$)"
  );
  const mediaMatch = mediaRe.exec(css);
  expect(mediaMatch).not.toBeNull();
  const mediaBlock = mediaMatch?.[1] ?? "";

  // Suche innerhalb des Media-Blocks nach dem Selektor
  const ruleMatch = mediaBlock.match(selectorRe);
  expect(ruleMatch).not.toBeNull();
  return ruleMatch?.[1] ?? "";
}

/**
 * Gemeinsame Assertion fuer einen Jungle-Kontrast-Layer-Regelblock.
 */
function assertJungleLayer(rule: string): void {
  expect(rule).toContain('content: ""');
  expect(rule).toContain("position: absolute");
  expect(rule).toContain("inset: 0");
  expect(rule).toContain("pointer-events: none");
  expect(rule).toContain("z-index: 1");
  expect(rule).toMatch(/linear-gradient\s*\(/);
  expect(rule).toMatch(/rgba\(0,\s*0,\s*0,\s*0\.65\)/);
  expect(rule).toMatch(/rgba\(0,\s*0,\s*0,\s*0\)/);
}

describe("Jungle-Theme (Verdant) Kontrast-Layer", () => {
  describe("Desktop", () => {
    it("Landingpage besitzt den Gradient-Kontrast-Layer", () => {
      const rule = extractRuleBody(
        /html\[data-theme="verdant"\]\s+\[data-page="landing"\]\s+\.hero-bg::after\s*\{([\s\S]*?)\}/
      );
      assertJungleLayer(rule);
    });

    it("Analyzer besitzt den Gradient-Kontrast-Layer", () => {
      const rule = extractRuleBody(
        /html\[data-theme="verdant"\]\s+\[data-page="analyzer"\]\s+\.analyzer-bg::after\s*\{([\s\S]*?)\}/
      );
      assertJungleLayer(rule);
    });

    it("Landingpage: Plateau-Breite passend zu max-w-4xl", () => {
      const rule = extractRuleBody(
        /html\[data-theme="verdant"\]\s+\[data-page="landing"\]\s+\.hero-bg::after\s*\{([\s\S]*?)\}/
      );
      expect(rule).toContain("calc(50% - 480px)");
      expect(rule).toContain("calc(50% + 480px)");
      expect(rule).not.toContain("calc(50% - 640px)");
    });

    it("Analyzer: Plateau-Breite passend zu max-w-7xl (1280px)", () => {
      const rule = extractRuleBody(
        /html\[data-theme="verdant"\]\s+\[data-page="analyzer"\]\s+\.analyzer-bg::after\s*\{([\s\S]*?)\}/
      );
      expect(rule).toContain("calc(50% - 640px)");
      expect(rule).toContain("calc(50% + 640px)");
      expect(rule).not.toContain("calc(50% - 480px)");
    });
  });

  describe("Tablet (max-width: 1024px)", () => {
    it("Landingpage: weiterhin 0.65 mit Verlauf", () => {
      const rule = extractRuleBodyInMedia(
        "max-width: 1024px",
        /html\[data-theme="verdant"\]\s+\[data-page="landing"\]\s+\.hero-bg::after\s*\{([\s\S]*?)\}/
      );
      expect(rule).toMatch(/rgba\(0,\s*0,\s*0,\s*0\.65\)/);
      expect(rule).toMatch(/rgba\(0,\s*0,\s*0,\s*0\)/);
      expect(rule).not.toMatch(/rgba\(0,\s*0,\s*0,\s*0\.5[0-9]\)/);
    });

    it("Analyzer: weiterhin 0.65 mit Verlauf", () => {
      const rule = extractRuleBodyInMedia(
        "max-width: 1024px",
        /html\[data-theme="verdant"\]\s+\[data-page="analyzer"\]\s+\.analyzer-bg::after\s*\{([\s\S]*?)\}/
      );
      expect(rule).toMatch(/rgba\(0,\s*0,\s*0,\s*0\.65\)/);
      expect(rule).toMatch(/rgba\(0,\s*0,\s*0,\s*0\)/);
      expect(rule).not.toMatch(/rgba\(0,\s*0,\s*0,\s*0\.5[0-9]\)/);
    });

    it("Plateau breiter als Desktop (520px)", () => {
      const landingRule = extractRuleBodyInMedia(
        "max-width: 1024px",
        /html\[data-theme="verdant"\]\s+\[data-page="landing"\]\s+\.hero-bg::after\s*\{([\s\S]*?)\}/
      );
      expect(landingRule).toContain("calc(50% - 520px)");
    });
  });

  describe("Smartphone (max-width: 640px)", () => {
    it("verwendet linear-gradient, keine flache Vollflaeche", () => {
      // Gemeinsamer Selektor im Smartphone-Block mit Capture-Gruppe
      const rule = extractRuleBodyInMedia(
        "max-width: 640px",
        /html\[data-theme="verdant"\]\s+\[data-page="landing"\]\s+\.hero-bg::after\s*,\s*html\[data-theme="verdant"\]\s+\[data-page="analyzer"\]\s+\.analyzer-bg::after\s*\{([\s\S]*?)\}/
      );
      expect(rule).toMatch(/linear-gradient\s*\(/);
      expect(rule).toMatch(/rgba\(0,\s*0,\s*0,\s*0\.65\)/);
      expect(rule).toMatch(/rgba\(0,\s*0,\s*0,\s*0\)/);
    });

    it("0% transparent, 4% 0.65, 96% 0.65, 100% transparent", () => {
      const mediaRe = new RegExp(
        "@media\\s*\\(\\s*max-width:\\s*640px\\s*\\)\\s*\\{([\\s\\S]*?)\\}\\s*(?:@media|/\\*|$)"
      );
      const mediaMatch = css.match(mediaRe);
      expect(mediaMatch).not.toBeNull();
      const block = mediaMatch?.[1] ?? "";
      expect(block).toMatch(/rgba\(0,\s*0,\s*0,\s*0\)[\s,)]*0%/);
      expect(block).toMatch(/rgba\(0,\s*0,\s*0,\s*0\.65\)[\s,)]*4%/);
      expect(block).toMatch(/rgba\(0,\s*0,\s*0,\s*0\.65\)[\s,)]*96%/);
      expect(block).toMatch(/rgba\(0,\s*0,\s*0,\s*0\)[\s,)]*100%/);
    });
  });

  describe("Andere Themes haben keinen Jungle-Layer", () => {
    it("Classic: kein ::after auf hero-bg oder analyzer-bg", () => {
      const match = css.match(
        /html\[data-theme="classic"\]\s+\[data-page="[^"]*"\]\s+\.(hero-bg|analyzer-bg)::after\s*\{/
      );
      expect(match).toBeNull();
    });

    it("Afterfall: kein ::after auf hero-bg oder analyzer-bg", () => {
      const match = css.match(
        /html\[data-theme="afterfall"\]\s+\[data-page="[^"]*"\]\s+\.(hero-bg|analyzer-bg)::after\s*\{/
      );
      expect(match).toBeNull();
    });

    it("Crystal: kein ::after auf hero-bg oder analyzer-bg", () => {
      const match = css.match(
        /html\[data-theme="crystal"\]\s+\[data-page="[^"]*"\]\s+\.(hero-bg|analyzer-bg)::after\s*\{/
      );
      expect(match).toBeNull();
    });
  });
});
