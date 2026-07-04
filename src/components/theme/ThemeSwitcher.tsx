"use client";

import { useState, useRef, useEffect, useCallback } from "react";
import { useTheme } from "./ThemeProvider";
import { THEMES } from "@/lib/themes";

type Variant = "floating" | "landing";

type Props = {
  variant?: Variant;
};

export function ThemeSwitcher({ variant = "floating" }: Props) {
  const { theme, setTheme } = useTheme();
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const itemRefs = useRef<(HTMLButtonElement | null)[]>([]);

  const closeMenu = useCallback(() => {
    setOpen(false);
  }, []);

  const focusTrigger = useCallback(() => {
    requestAnimationFrame(() => triggerRef.current?.focus());
  }, []);

  // Keyboard handling
  useEffect(() => {
    if (!open) return;
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") {
        e.preventDefault();
        closeMenu();
        focusTrigger();
        return;
      }
      const items = itemRefs.current.filter(Boolean) as HTMLButtonElement[];
      const idx = items.findIndex((el) => el === document.activeElement);
      if (e.key === "ArrowDown") {
        e.preventDefault();
        const next = idx >= 0 ? (idx + 1) % items.length : 0;
        items[next]?.focus();
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        const prev = idx >= 0 ? (idx - 1 + items.length) % items.length : items.length - 1;
        items[prev]?.focus();
      }
    }
    function onClick(ev: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(ev.target as Node)) {
        closeMenu();
      }
    }
    document.addEventListener("keydown", onKey);
    document.addEventListener("mousedown", onClick);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("mousedown", onClick);
    };
  }, [open, closeMenu, focusTrigger]);

  // Landing-Variante: zentriert mit Erklaerung
  if (variant === "landing") {
    return (
      <div className="mx-auto max-w-2xl text-center">
        <p className="mb-3 text-sm text-[var(--text-secondary)]">
          Waehle das Design, das am besten zu dir passt. Die Auswahl gilt auch fuer die Analyseansicht.
        </p>
        <div
          className="inline-flex flex-wrap items-center justify-center gap-1 rounded-lg border border-[var(--panel-border)] bg-[var(--panel-bg)] p-1.5 shadow-lg"
          role="radiogroup"
          aria-label="Theme"
        >
          {THEMES.map((t) => (
            <button
              key={t.id}
              onClick={() => setTheme(t.id)}
              role="radio"
              aria-checked={theme === t.id}
              className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors focus:outline-none focus:ring-2 focus:ring-[var(--accent)] focus:ring-offset-2 focus:ring-offset-[var(--page-bg)] ${
                theme === t.id
                  ? "bg-[var(--accent)] text-white"
                  : "text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--input-bg)]"
              }`}
            >
              {t.displayName}
            </button>
          ))}
        </div>
        <p className="mt-3 text-xs text-[var(--text-secondary)]">
          Weitere Designs geplant.
        </p>
      </div>
    );
  }

  // Floating-Variante: unten rechts fixed (Analyzer)
  return (
    <div ref={containerRef} className="fixed bottom-4 right-4 z-50">
      {/* Desktop: horizontal segment switcher */}
      <div
        className="hidden items-center gap-0.5 rounded-lg border border-[var(--panel-border)] bg-[var(--panel-bg)] p-1 shadow-lg md:flex"
        role="radiogroup"
        aria-label="Theme"
      >
        {THEMES.map((t) => (
          <button
            key={t.id}
            onClick={() => setTheme(t.id)}
            role="radio"
            aria-checked={theme === t.id}
            className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors focus:outline-none focus:ring-2 focus:ring-[var(--accent)] focus:ring-offset-2 focus:ring-offset-[var(--page-bg)] ${
              theme === t.id
                ? "bg-[var(--accent)] text-white"
                : "text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--input-bg)]"
            }`}
          >
            {t.displayName}
          </button>
        ))}
      </div>

      {/* Mobile: compact icon button + dropdown */}
      <button
        ref={triggerRef}
        className="flex items-center justify-center rounded-full border border-[var(--panel-border)] bg-[var(--panel-bg)] text-[var(--text-secondary)] shadow-lg transition-colors hover:text-[var(--text-primary)] hover:bg-[var(--input-bg)] focus:outline-none focus:ring-2 focus:ring-[var(--accent)] md:hidden"
        onClick={() => setOpen((prev) => !prev)}
        aria-label={`Theme: ${THEMES.find((t) => t.id === theme)?.displayName ?? "Classic"}`}
        aria-expanded={open}
        aria-haspopup="menu"
        style={{ width: 44, height: 44 }}
      >
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <circle cx="12" cy="12" r="5" />
          <path d="M12 1v2M12 21v2M4.22 4.22l1.42 1.42M18.36 18.36l1.42 1.42M1 12h2M21 12h2M4.22 19.78l1.42-1.42M18.36 5.64l1.42-1.42" />
        </svg>
      </button>

      {open && (
        <div
          className="absolute bottom-full right-0 z-50 mb-1 w-48 rounded-lg border border-[var(--panel-border)] bg-[var(--panel-bg)] p-1 shadow-xl md:hidden"
          role="menu"
        >
          {THEMES.map((t, i) => (
            <button
              key={t.id}
              ref={(el) => { itemRefs.current[i] = el; }}
              role="menuitemradio"
              aria-checked={theme === t.id}
              onClick={() => {
                setTheme(t.id);
                setOpen(false);
              }}
              className={`flex w-full items-center gap-2 rounded-md px-3 py-2 text-left text-sm transition-colors focus:outline-none focus:ring-2 focus:ring-[var(--accent)] ${
                theme === t.id
                  ? "bg-[var(--accent)] text-white"
                  : "text-[var(--text-primary)] hover:bg-[var(--input-bg)]"
              }`}
            >
              <span
                className="inline-block h-3 w-3 rounded-full"
                style={{
                  background:
                    t.id === "classic"
                      ? "linear-gradient(135deg, #3b82f6, #1f2937)"
                      : t.id === "afterfall"
                      ? "linear-gradient(135deg, #c2410c, #18181b)"
                      : t.id === "crystal"
                      ? "linear-gradient(135deg, #93c5fd, #fef3c7)"
                      : "linear-gradient(135deg, #166534, #14532d)",
                }}
                aria-hidden="true"
              />
              {t.displayName}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
