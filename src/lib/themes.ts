export type ThemeId = "classic" | "afterfall" | "crystal" | "verdant";

export type ThemeConfig = {
  id: ThemeId;
  displayName: string;
};

export const THEMES: ThemeConfig[] = [
  { id: "classic", displayName: "Classic" },
  { id: "afterfall", displayName: "Afterfall" },
  { id: "crystal", displayName: "Crystal Journey" },
  { id: "verdant", displayName: "Verdant Survival" },
];

export const DEFAULT_THEME: ThemeId = "classic";

export const STORAGE_KEY = "svf_theme";

export function isValidTheme(value: unknown): value is ThemeId {
  return typeof value === "string" && THEMES.some((t) => t.id === value);
}

export function getStoredTheme(): ThemeId {
  if (typeof window === "undefined") return DEFAULT_THEME;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return isValidTheme(raw) ? raw : DEFAULT_THEME;
  } catch {
    return DEFAULT_THEME;
  }
}

export function storeTheme(theme: ThemeId): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(STORAGE_KEY, theme);
  } catch {
    // ignore
  }
}

export function clearStoredTheme(): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {
    // ignore
  }
}
