"use client";

import { createContext, useContext, useState, useCallback, useEffect } from "react";
import type { ThemeId } from "@/lib/themes";
import { storeTheme, clearStoredTheme, DEFAULT_THEME } from "@/lib/themes";

type ThemeContextValue = {
  theme: ThemeId;
  setTheme: (theme: ThemeId) => void;
  resetTheme: () => void;
};

const ThemeContext = createContext<ThemeContextValue>({
  theme: DEFAULT_THEME,
  setTheme: () => {},
  resetTheme: () => {},
});

export function useTheme(): ThemeContextValue {
  return useContext(ThemeContext);
}

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [theme, setThemeState] = useState<ThemeId>(() => {
    if (typeof document !== "undefined") {
      const attr = document.documentElement.getAttribute("data-theme");
      if (attr === "afterfall" || attr === "crystal" || attr === "verdant") {
        return attr;
      }
    }
    return DEFAULT_THEME;
  });

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
  }, [theme]);

  const setTheme = useCallback((newTheme: ThemeId) => {
    setThemeState(newTheme);
    storeTheme(newTheme);
  }, []);

  const resetTheme = useCallback(() => {
    clearStoredTheme();
    setThemeState(DEFAULT_THEME);
    document.documentElement.setAttribute("data-theme", DEFAULT_THEME);
  }, []);

  return (
    <ThemeContext.Provider value={{ theme, setTheme, resetTheme }}>
      {children}
    </ThemeContext.Provider>
  );
}
