"use client";

import { useState, useEffect, useMemo, useRef, useCallback, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import type {
  SteamGame,
  ScoredGame,
  GameUserSettings,
  PlaytimeProfile,
  SortOption,
  ActiveFilters,
  ShortlistEntry,
} from "@/types/steam";
import { scoreGames } from "@/lib/scoring";
import { sortGames } from "@/lib/sort";
import { filterGames, getTopCandidate, filterGamesExcludingGenre } from "@/lib/filter";
import { getAvailableGenreFacets } from "@/lib/genres";
import type { GenreFacet } from "@/lib/genres";
import { loadSettings, updateGameSettings } from "@/lib/userSettings";
import { exportToCSV, exportToJSON, downloadBlob } from "@/lib/export";
import { DEMO_GAMES } from "@/lib/demoData";
import { getItem, setItem, clearAll, exportSettings, importSettings } from "@/lib/storage";
import { useTheme } from "@/components/theme/ThemeProvider";
import { ThemeSwitcher } from "@/components/theme/ThemeSwitcher";
import GameCard from "@/components/GameCard";
import FilterPanel from "@/components/FilterPanel";
import DetailDialog from "@/components/DetailDialog";
import SettingsDialog from "@/components/SettingsDialog";
import ComparePanel from "@/components/ComparePanel";
import Shortlist from "@/components/Shortlist";
import ValueBadge from "@/components/ValueBadge";

type LoadingState =
  | { type: "idle" }
  | { type: "loading_wishlist" }
  | { type: "loading_apps"; loaded: number; total: number }
  | { type: "loading_reviews"; loaded: number; total: number }
  | { type: "done" }
  | { type: "error"; message: string };

type FetchError = {
  appid: number;
  stage: string;
  code: string;
  message: string;
};

const DEFAULT_FILTERS: ActiveFilters = {
  priceRange: null,
  genres: [],
  modes: [],
  status: [],
  minRating: null,
  minReviewCount: null,
  showDiscountedOnly: false,
  showFreeGames: true,
  showUnknownPrice: true,
  showDLC: false,
  showDemos: false,
  showHidden: false,
};

export default function AnalyzePage() {
  return (
    <Suspense fallback={<AnalyzeLoading />}>
      <AnalyzeContent />
    </Suspense>
  );
}

function AnalyzeLoading() {
  return (
    <main className="min-h-screen">
      <header className="border-b border-[var(--panel-border)] bg-[var(--panel-bg)] px-4 py-4">
        <div className="mx-auto max-w-7xl">
          <h1 className="text-xl font-bold text-[var(--text-primary)]">Steam Value Finder</h1>
        </div>
      </header>
      <div className="flex flex-1 items-center justify-center px-4 py-20">
        <p className="text-lg text-[var(--text-secondary)]">Seite wird geladen...</p>
      </div>
    </main>
  );
}

function AnalyzeContent() {
  const searchParams = useSearchParams();
  const initialSteamId = searchParams.get("steamid") || "";
  const isDemo = searchParams.get("demo") === "true";
  const analysisRunIdRef = useRef<number>(0);
  const abortRef = useRef<AbortController | null>(null);
  const demoLoadedRef = useRef(false);

  // Hydration-sichere Initialisierung: LocalStorage nur client-seitig im Lazy-Initializer
  const [steamId, setSteamId] = useState(() => {
    if (typeof window !== "undefined") {
      return initialSteamId || getItem("steam_id", "");
    }
    return initialSteamId;
  });
  const [loading, setLoading] = useState<LoadingState>({ type: "idle" });
  const [rawGames, setRawGames] = useState<SteamGame[]>([]);
  const [settings, setSettings] = useState<Record<number, GameUserSettings>>(() => loadSettings());
  const [profile, setProfile] = useState<PlaytimeProfile>(() => getItem("profile", "normal"));
  const [filters, setFilters] = useState<ActiveFilters>(() => getItem("filters", DEFAULT_FILTERS));
  const [sort, setSort] = useState<SortOption>(() => getItem("sort", "best_value"));
  const [hiddenGames, setHiddenGames] = useState<number[]>(() => getItem("hidden_games", []));
  const [shortlist, setShortlist] = useState<ShortlistEntry[]>(() => getItem("shortlist", []));
  const [compareIds, setCompareIds] = useState<number[]>([]);
  const [detailGame, setDetailGame] = useState<ScoredGame | null>(null);
  const [settingsGameId, setSettingsGameId] = useState<number | null>(null);
  const [failedAppDetails, setFailedAppDetails] = useState<FetchError[]>([]);
  const [failedReviews, setFailedReviews] = useState<FetchError[]>([]);
  const [importError, setImportError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { resetTheme } = useTheme();

  // SteamID in localStorage speichern bei jeder Eingabeaenderung
  useEffect(() => {
    if (steamId) {
      setItem("steam_id", steamId);
    }
  }, [steamId]);

  // Demo automatisch laden wenn ?demo=true
  useEffect(() => {
    if (isDemo && !demoLoadedRef.current) {
      demoLoadedRef.current = true;
      setRawGames(DEMO_GAMES);
      setLoading({ type: "done" });
      // Genre-Auswahl zuruecksetzen damit Demo-Modus alle Spiele zeigt
      setFilters((prev) => ({ ...prev, genres: [] }));
    }
  }, [isDemo]);

  // Scored games derived from raw + settings + profile (computed during render, not in effect)
  const scoredGames = useMemo(() => {
    if (rawGames.length === 0) return [];
    return scoreGames(rawGames, settings, profile);
  }, [rawGames, settings, profile]);

  // Aktuelles Spiel fuer SettingsDialog aus scoredGames ableiten (nicht stale)
  const currentSettingsGame = useMemo(() => {
    if (settingsGameId === null) return null;
    return scoredGames.find((game) => game.appid === settingsGameId) ?? null;
  }, [settingsGameId, scoredGames]);

  // Persist state
  useEffect(() => { setItem("filters", filters); }, [filters]);
  useEffect(() => { setItem("sort", sort); }, [sort]);
  useEffect(() => { setItem("profile", profile); }, [profile]);
  useEffect(() => { setItem("hidden_games", hiddenGames); }, [hiddenGames]);
  useEffect(() => { setItem("shortlist", shortlist); }, [shortlist]);

  const startAnalysis = useCallback(async () => {
    if (!/^\d{17}$/.test(steamId)) {
      setLoading({ type: "error", message: "Eine Steam64-ID besteht aus genau 17 Ziffern." });
      return;
    }

    // Cancel previous analysis
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;
    const runId = ++analysisRunIdRef.current;

    setLoading({ type: "loading_wishlist" });
    setRawGames([]);
    setFailedAppDetails([]);
    setFailedReviews([]);
    // Nur Genre-Auswahl bei neuer Analyse zurücksetzen, andere Filter behalten
    setFilters((prev) => ({ ...prev, genres: [] }));

    try {
      // Step 1: Load wishlist
      const wishlistRes = await fetch(`/api/steam/wishlist?steamid=${steamId}`, { signal: controller.signal });
      if (runId !== analysisRunIdRef.current) return;

      if (!wishlistRes.ok) {
        const err = await wishlistRes.json().catch(() => ({ error: "Unbekannter Fehler" }));
        setLoading({ type: "error", message: err.error || `Fehler ${wishlistRes.status}` });
        return;
      }

      const wishlistData = await wishlistRes.json();
      const items = wishlistData.items || [];

      if (items.length === 0) {
        setLoading({ type: "error", message: "Diese oeffentliche Wunschliste enthaelt keine Spiele." });
        return;
      }

      // Step 2: Load app details in batches
      const appids = items.map((i: { appid: number }) => i.appid);
      const batchSize = 50;
      const games: Partial<SteamGame>[] = [];
      const allAppErrors: FetchError[] = [];

      for (let i = 0; i < appids.length; i += batchSize) {
        if (controller.signal.aborted || runId !== analysisRunIdRef.current) return;

        const batch = appids.slice(i, i + batchSize);
        setLoading({ type: "loading_apps", loaded: Math.min(i + batchSize, appids.length), total: appids.length });

        const appsRes = await fetch("/api/steam/apps", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ appids: batch }),
          signal: controller.signal,
        });

        if (appsRes.ok) {
          const appsData = await appsRes.json();
          games.push(...(appsData.games || []));
          if (appsData.errors) {
            allAppErrors.push(...appsData.errors);
          }
        }
      }

      setFailedAppDetails(allAppErrors);

      if (controller.signal.aborted || runId !== analysisRunIdRef.current) return;

      // Step 3: Merge app details immediately for partial display
      const mergedSoFar: SteamGame[] = items.map((item: { appid: number; priority: number; dateAdded: string | null }, idx: number) => {
        const details = games[idx] || {};
        return {
          ...details,
          appid: item.appid,
          wishlistPriority: item.priority,
          dateAdded: item.dateAdded,
          reviewPercent: null,
          reviewCount: null,
          reviewLabel: null,
          fetchStatus: (details as SteamGame).fetchStatus || "ok",
          fetchedAt: (details as SteamGame).fetchedAt || new Date().toISOString(),
        } as SteamGame;
      });

      setRawGames(mergedSoFar);

      // Step 4: Load reviews in batches of 15
      setLoading({ type: "loading_reviews", loaded: 0, total: appids.length });

      const reviewBatchSize = 15;
      const allReviewErrors: FetchError[] = [];
      const reviewMap = new Map<number, { reviewPercent: number | null; reviewCount: number | null; reviewLabel: string | null }>();

      for (let i = 0; i < appids.length; i += reviewBatchSize) {
        if (controller.signal.aborted || runId !== analysisRunIdRef.current) return;

        const batch = appids.slice(i, i + reviewBatchSize);
        const loadedCount = Math.min(i + reviewBatchSize, appids.length);

        const reviewsRes = await fetch("/api/steam/reviews", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ appids: batch }),
          signal: controller.signal,
        });

        if (reviewsRes.ok) {
          const reviewsData = await reviewsRes.json();
          for (const r of reviewsData.reviews || []) {
            reviewMap.set(r.appid, {
              reviewPercent: r.reviewPercent,
              reviewCount: r.reviewCount,
              reviewLabel: r.reviewLabel,
            });
          }
          if (reviewsData.errors) {
            allReviewErrors.push(...reviewsData.errors);
          }
        }

        // Incremental update after each batch
        setLoading({ type: "loading_reviews", loaded: loadedCount, total: appids.length });

        // Update games incrementally with review data
        setRawGames((prev) =>
          prev.map((game) => {
            const review = reviewMap.get(game.appid);
            if (!review) return game;
            return {
              ...game,
              reviewPercent: review.reviewPercent ?? game.reviewPercent,
              reviewCount: review.reviewCount ?? game.reviewCount,
              reviewLabel: review.reviewLabel ?? game.reviewLabel,
            };
          })
        );
      }

      setFailedReviews(allReviewErrors);

      if (controller.signal.aborted || runId !== analysisRunIdRef.current) return;

      setLoading({ type: "done" });
    } catch (error) {
      if ((error as Error).name === "AbortError") return;
      setLoading({ type: "error", message: "Die Steam-Daten konnten momentan nicht geladen werden." });
    }
  }, [steamId]);

  // Derived state
  const filteredGames = useMemo(() => {
    let result = filterGames(scoredGames, filters);
    if (!filters.showHidden) {
      result = result.filter((g) => !hiddenGames.includes(g.appid));
    }
    return sortGames(result, sort);
  }, [scoredGames, filters, sort, hiddenGames]);

  const topCandidate = useMemo(() => getTopCandidate(filteredGames), [filteredGames]);

  // Genre-Facetten aus der durch Nicht-Genre-Filter verbleibenden Grundmenge
  // Ausgeblendete Spiele werden ausgeschlossen wenn showHidden === false
  const genreFacets = useMemo<GenreFacet[]>(() => {
    let gamesAfterOtherFilters = filterGamesExcludingGenre(scoredGames, filters);
    if (!filters.showHidden) {
      gamesAfterOtherFilters = gamesAfterOtherFilters.filter(
        (g) => !hiddenGames.includes(g.appid)
      );
    }
    return getAvailableGenreFacets(gamesAfterOtherFilters, filters.genres);
  }, [scoredGames, filters, hiddenGames]);

  const activeFilterCount = useMemo(() => {
    let count = 0;
    if (filters.priceRange) count++;
    count += filters.genres.length;
    count += filters.modes.length;
    count += filters.status.length;
    if (filters.minRating !== null) count++;
    if (filters.minReviewCount !== null) count++;
    if (filters.showDiscountedOnly) count++;
    if (!filters.showFreeGames) count++;
    if (!filters.showUnknownPrice) count++;
    if (filters.showDLC) count++;
    if (filters.showDemos) count++;
    return count;
  }, [filters]);

  const totalFailedCount = failedAppDetails.length + failedReviews.length;
  const uniqueFailedAppIds = useMemo(() => {
    const ids = new Set<number>();
    failedAppDetails.forEach((e) => ids.add(e.appid));
    failedReviews.forEach((e) => ids.add(e.appid));
    return ids.size;
  }, [failedAppDetails, failedReviews]);

  // Event handlers
  const handleHide = (appid: number) => setHiddenGames((prev) => [...prev, appid]);
  const handleCompare = (appid: number) => {
    setCompareIds((prev) => {
      if (prev.includes(appid)) return prev.filter((id) => id !== appid);
      if (prev.length >= 3) return [...prev.slice(1), appid];
      return [...prev, appid];
    });
  };
  const handleShortlist = (appid: number) => {
    setShortlist((prev) => {
      if (prev.some((e) => e.appid === appid)) return prev.filter((e) => e.appid !== appid);
      // Notiz aus Spieleinstellungen übernehmen wenn vorhanden
      const gameNote = settings[appid]?.note || "";
      return [...prev, { appid, note: gameNote, addedAt: new Date().toISOString() }];
    });
  };
  const handleShortlistNoteUpdate = (appid: number, note: string) => {
    setShortlist((prev) =>
      prev.map((e) => (e.appid === appid ? { ...e, note } : e))
    );
  };
  const handleSettingsSave = (appid: number, update: Partial<GameUserSettings>) => {
    const updated = updateGameSettings(settings, appid, update);
    setSettings(updated);
  };
  const handleResetHours = (appid: number) => {
    const current = settings[appid];
    if (current) {
      const updated = updateGameSettings(settings, appid, { manualHours: null });
      setSettings(updated);
    }
  };
  const handleResetCosts = (appid: number) => {
    const updated = updateGameSettings(settings, appid, { additionalCostItems: [], additionalCosts: 0, monthlyCostSettings: null });
    setSettings(updated);
  };
  const handleResetAssumedPrice = (appid: number) => {
    const updated = updateGameSettings(settings, appid, { assumedPrice: null });
    setSettings(updated);
  };
  const handleClearSettings = () => {
    clearAll();
    setSettings({});
    setFilters(DEFAULT_FILTERS);
    setSort("best_value");
    setProfile("normal");
    setHiddenGames([]);
    setShortlist([]);
    setSteamId("");
    setFailedAppDetails([]);
    setFailedReviews([]);
    resetTheme();
  };
  const handleExportCSV = () => {
    const blob = exportToCSV(scoredGames);
    downloadBlob(blob, "steam-value-finder-export.csv");
  };
  const handleExportJSON = () => {
    const blob = exportToJSON(scoredGames);
    downloadBlob(blob, "steam-value-finder-export.json");
  };

  // LocalStorage Import/Export
  const handleExportSettings = () => {
    const json = exportSettings();
    const blob = new Blob([json], { type: "application/json" });
    downloadBlob(blob, "steam-value-finder-settings.json");
  };

  const handleImportSettingsClick = () => {
    setImportError(null);
    fileInputRef.current?.click();
  };

  const handleImportSettingsFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setImportError(null);

    try {
      const text = await file.text();
      const success = importSettings(text);
      if (success) {
        window.location.reload();
      } else {
        setImportError("Die Datei enthielt keine gueltigen Einstellungen.");
      }
    } catch {
      setImportError("Die Datei konnte nicht gelesen werden.");
    }

    // Reset file input
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  // Active filter chips
  const filterChips = useMemo(() => {
    const chips: { label: string; onRemove: () => void }[] = [];

    if (filters.priceRange) {
      const maxLabel = filters.priceRange.max >= 120 ? "120+" : String(filters.priceRange.max);
      chips.push({
        label: `${filters.priceRange.min} - ${maxLabel} EUR`,
        onRemove: () => setFilters((f) => ({ ...f, priceRange: null })),
      });
    }

    filters.genres.forEach((genre) => {
      chips.push({
        label: genre,
        onRemove: () => setFilters((f) => ({ ...f, genres: f.genres.filter((g) => g !== genre) })),
      });
    });

    const modeLabels: Record<string, string> = {
      singleplayer: "Singleplayer",
      online_multiplayer: "Online-Multiplayer",
      online_coop: "Online-Koop",
      local_coop: "Lokaler Koop",
      pvp: "PvP",
      mmo: "MMO",
    };
    filters.modes.forEach((mode) => {
      chips.push({
        label: modeLabels[mode] || mode,
        onRemove: () => setFilters((f) => ({ ...f, modes: f.modes.filter((m) => m !== mode) })),
      });
    });

    const statusLabels: Record<string, string> = {
      released: "Veroeffentlicht",
      early_access: "Early Access",
      unreleased: "Unveroeffentlicht",
    };
    filters.status.forEach((status) => {
      chips.push({
        label: statusLabels[status] || status,
        onRemove: () => setFilters((f) => ({ ...f, status: f.status.filter((s) => s !== status) })),
      });
    });

    if (filters.minRating !== null) {
      chips.push({
        label: `Mind. ${filters.minRating}%`,
        onRemove: () => setFilters((f) => ({ ...f, minRating: null })),
      });
    }

    if (filters.minReviewCount !== null) {
      chips.push({
        label: `Mind. ${filters.minReviewCount.toLocaleString("de-DE")} Reviews`,
        onRemove: () => setFilters((f) => ({ ...f, minReviewCount: null })),
      });
    }

    if (filters.showDiscountedOnly) {
      chips.push({
        label: "Nur reduziert",
        onRemove: () => setFilters((f) => ({ ...f, showDiscountedOnly: false })),
      });
    }

    if (!filters.showFreeGames) {
      chips.push({
        label: "Keine F2P",
        onRemove: () => setFilters((f) => ({ ...f, showFreeGames: true })),
      });
    }

    if (!filters.showUnknownPrice) {
      chips.push({
        label: "Keine unbek. Preise",
        onRemove: () => setFilters((f) => ({ ...f, showUnknownPrice: true })),
      });
    }

    if (filters.showDLC) {
      chips.push({
        label: "DLCs",
        onRemove: () => setFilters((f) => ({ ...f, showDLC: false })),
      });
    }

    if (filters.showDemos) {
      chips.push({
        label: "Demos",
        onRemove: () => setFilters((f) => ({ ...f, showDemos: false })),
      });
    }

    return chips;
  }, [filters]);

  return (
    <main data-page="analyzer" className="relative min-h-screen">
      {/* Analyzer background layer */}
      <div
        className="analyzer-bg pointer-events-none fixed inset-0 -z-10"
        aria-hidden="true"
      />
      {/* Header */}
      <header className="border-b border-[var(--panel-border)] bg-[var(--panel-bg)] px-4 py-4">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4">
          <Link href="/" className="text-xl font-bold text-[var(--text-primary)] hover:text-[var(--accent)]">
            Steam Value Finder
          </Link>
          <div className="flex flex-wrap items-center gap-2">
            {isDemo && (
              <span className="rounded bg-[var(--warning)] px-3 py-1 text-xs font-bold text-[var(--text-primary)]">
                Demo-Modus
              </span>
            )}
            <input
              type="text"
              inputMode="numeric"
              pattern="\d{17}"
              placeholder="Steam64-ID"
              value={steamId}
              onChange={(e) => setSteamId(e.target.value)}
              className="w-44 rounded border border-[var(--input-border)] bg-[var(--input-bg)] px-3 py-2 text-sm text-[var(--text-primary)] placeholder-[var(--text-secondary)] focus:border-[var(--accent)] focus:ring-2 focus:ring-[var(--accent)]"
              aria-label="Steam64-ID"
            />
            <button
              onClick={startAnalysis}
              disabled={loading.type.startsWith("loading")}
              className="rounded bg-[var(--accent)] px-4 py-2 text-sm font-semibold text-[var(--text-primary)] shadow-sm hover:bg-[var(--accent-hover)] focus:outline-none focus:ring-2 focus:ring-[var(--accent)] disabled:opacity-50"
            >
              {loading.type.startsWith("loading") ? "Laedt..." : "Analysieren"}
            </button>
            <button
              onClick={() => {
                setLoading({ type: "done" });
                setRawGames(DEMO_GAMES);
              }}
              className="rounded border border-[var(--input-border)] bg-[var(--input-bg)] px-3 py-2 text-sm text-[var(--text-primary)] hover:bg-[var(--input-border)] focus:outline-none focus:ring-2 focus:ring-[var(--accent)]"
            >
              Demo
            </button>
            {loading.type === "done" && (
              <button
                onClick={startAnalysis}
                className="rounded border border-[var(--input-border)] bg-[var(--input-bg)] px-3 py-2 text-sm text-[var(--text-primary)] hover:bg-[var(--input-border)] focus:outline-none focus:ring-2 focus:ring-[var(--accent)]"
              >
                Neu laden
              </button>
            )}
            <button
              onClick={() => { abortRef.current?.abort(); setLoading({ type: "idle" }); }}
              disabled={!loading.type.startsWith("loading")}
              className="rounded bg-[var(--danger-bg)] px-3 py-2 text-sm text-[var(--danger)] hover:bg-red-800 focus:outline-none focus:ring-2 focus:ring-[var(--danger)] disabled:opacity-30"
            >
              Abbrechen
            </button>
          </div>
        </div>
      </header>

      {/* Loading Progress */}
      {loading.type.startsWith("loading") && (
        <div className="border-b border-[var(--panel-border)] bg-[var(--panel-bg)] px-4 py-3" role="status" aria-live="polite">
          <div className="mx-auto max-w-7xl">
            <div className="mb-2 h-2 w-full overflow-hidden rounded-full bg-[var(--input-bg)]">
              <div
                className="h-full rounded-full bg-[var(--accent)] transition-all duration-300"
                style={{
                  width: loading.type === "loading_wishlist"
                    ? "10%"
                    : loading.type === "loading_apps"
                    ? `${Math.round(((loading as { loaded: number; total: number }).loaded / (loading as { loaded: number; total: number }).total) * 80) + 10}%`
                    : loading.type === "loading_reviews"
                    ? `${Math.round(((loading as { loaded: number; total: number }).loaded / (loading as { loaded: number; total: number }).total * 5)) + 85}%`
                    : "0%",
                }}
              />
            </div>
            <p className="text-center text-sm text-[var(--text-secondary)]">
              {loading.type === "loading_wishlist" && "Wunschliste wird geladen..."}
              {loading.type === "loading_apps" && `Spieldaten ${(loading as { loaded: number; total: number }).loaded} von ${(loading as { loaded: number; total: number }).total}`}
              {loading.type === "loading_reviews" && `Bewertungen ${(loading as { loaded: number; total: number }).loaded} von ${(loading as { loaded: number; total: number }).total}`}
            </p>
            {/* Partial results hint */}
            {(loading.type === "loading_apps" || loading.type === "loading_reviews") && rawGames.length > 0 && (
              <p className="mt-1 text-center text-xs text-[var(--text-secondary)]">
                {rawGames.length} Spiele bereits sichtbar - Bewertungen werden nachgeladen
              </p>
            )}
          </div>
        </div>
      )}

      {/* Error */}
      {loading.type === "error" && (
        <div className="border-b border-red-900 bg-[var(--danger-bg)]/20 px-4 py-3" role="alert">
          <div className="mx-auto max-w-7xl text-center">
            <p className="text-[var(--danger)]">{(loading as { message: string }).message}</p>
            <button
              onClick={() => setLoading({ type: "idle" })}
              className="mt-2 text-sm text-[var(--accent)] hover:text-[var(--accent)]"
            >
              Schliessen
            </button>
          </div>
        </div>
      )}

      {/* Results – renders whenever data exists (partial or complete) */}
      {scoredGames.length > 0 && loading.type !== "error" && (
        <div className="mx-auto max-w-7xl px-4 py-6">
          {/* Stats Bar */}
          <div className="mb-6 flex flex-wrap items-center justify-between gap-4 rounded-xl border border-[var(--panel-border)] bg-[var(--panel-bg)] p-4">
            <div className="flex flex-wrap gap-4 text-sm">
              <span className="text-[var(--text-secondary)]">
                <span className="font-bold text-[var(--text-primary)]">{scoredGames.length}</span> Spiele
              </span>
              <span className="text-[var(--text-secondary)]">
                <span className="font-bold text-[var(--warning)]">{scoredGames.filter((g) => g.valueClass === "godlike").length}</span> Godlike
              </span>
              <span className="text-[var(--text-secondary)]">
                <span className="font-bold text-[var(--success)]">{scoredGames.filter((g) => g.valueClass === "good").length}</span> Gute Kaeufe
              </span>
              <span className="text-[var(--text-secondary)]">
                <span className="font-bold text-[var(--text-primary)]">{filteredGames.length}</span> Gefiltert
              </span>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                onClick={handleExportCSV}
                className="rounded bg-[var(--input-bg)] px-3 py-1.5 text-xs text-[var(--text-primary)] hover:bg-[var(--input-border)] focus:outline-none focus:ring-2 focus:ring-[var(--accent)]"
              >
                CSV Export
              </button>
              <button
                onClick={handleExportJSON}
                className="rounded bg-[var(--input-bg)] px-3 py-1.5 text-xs text-[var(--text-primary)] hover:bg-[var(--input-border)] focus:outline-none focus:ring-2 focus:ring-[var(--accent)]"
              >
                JSON Export
              </button>
              <button
                onClick={handleExportSettings}
                className="rounded bg-[var(--input-bg)] px-3 py-1.5 text-xs text-[var(--text-primary)] hover:bg-[var(--input-border)] focus:outline-none focus:ring-2 focus:ring-[var(--accent)]"
              >
                Einst. exportieren
              </button>
              <button
                onClick={handleImportSettingsClick}
                className="rounded bg-[var(--input-bg)] px-3 py-1.5 text-xs text-[var(--text-primary)] hover:bg-[var(--input-border)] focus:outline-none focus:ring-2 focus:ring-[var(--accent)]"
              >
                Einst. importieren
              </button>
              <button
                onClick={handleClearSettings}
                className="rounded bg-[var(--input-bg)] px-3 py-1.5 text-xs text-[var(--danger)] hover:bg-[var(--input-border)] focus:outline-none focus:ring-2 focus:ring-[var(--danger)]"
              >
                Alle Einstellungen loeschen
              </button>
            </div>
          </div>

          {/* Import Error */}
          {importError && (
            <div className="mb-4 rounded border border-[var(--danger)] bg-[var(--danger-bg)]/20 p-3 text-sm text-[var(--danger)]">
              {importError}
            </div>
          )}

          {/* Hidden file input for import */}
          <input
            ref={fileInputRef}
            type="file"
            accept=".json"
            onChange={handleImportSettingsFile}
            className="hidden"
            aria-label="Einstellungen importieren"
          />

          {/* Partial errors display */}
          {totalFailedCount > 0 && (
            <div className="mb-4 rounded border border-[var(--warning)] bg-amber-900/20 p-3 text-sm text-[var(--warning)]">
              {scoredGames.length - uniqueFailedAppIds} von {scoredGames.length} Spielen vollstaendig geladen.{" "}
              {uniqueFailedAppIds} Spiel{uniqueFailedAppIds > 1 ? "e" : ""} konnten nicht vollstaendig verarbeitet werden.
            </div>
          )}

          {/* Hidden Games Restore */}
          {hiddenGames.length > 0 && (
            <div className="mb-4 flex items-center gap-2">
              <span className="text-sm text-[var(--text-secondary)]">{hiddenGames.length} ausgeblendet</span>
              <button
                onClick={() => setHiddenGames([])}
                className="text-sm text-[var(--accent)] hover:text-[var(--accent)] focus:outline-none focus:ring-2 focus:ring-[var(--accent)]"
              >
                Alle wiederherstellen
              </button>
            </div>
          )}

          {/* Top Candidate */}
          {topCandidate && (
            <div className="mb-6 rounded-xl border border-[var(--accent)]/30 bg-blue-900/20 p-4">
              <h2 className="mb-2 text-sm font-semibold text-[var(--accent)]">Top-Kandidat</h2>
              <div className="flex flex-wrap items-center gap-3">
                {topCandidate.imageUrl && (
                  <img
                    src={topCandidate.imageUrl}
                    alt={topCandidate.name}
                    className="h-16 w-auto rounded"
                    loading="lazy"
                  />
                )}
                <div>
                  <p className="font-bold text-[var(--text-primary)]">{topCandidate.name}</p>
                  <div className="mt-1 flex items-center gap-2">
                    <ValueBadge valueClass={topCandidate.valueClass} label={topCandidate.valueLabel} />
                    <span className="text-sm text-[var(--text-secondary)]">
                      {topCandidate.costPerHour !== null && `${topCandidate.costPerHour.toFixed(2)} EUR/h`}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Active Filter Chips */}
          {filterChips.length > 0 && (
            <div className="mb-4 flex flex-wrap items-center gap-2">
              {filterChips.map((chip, idx) => (
                <span
                  key={`${chip.label}-${idx}`}
                  className="inline-flex items-center gap-1 rounded-full bg-[var(--accent)]/20 px-3 py-1 text-xs text-[var(--accent)]"
                >
                  {chip.label}
                  <button
                    onClick={chip.onRemove}
                    className="ml-1 text-[var(--accent)] hover:text-[var(--text-primary)] focus:outline-none"
                    aria-label={`Filter entfernen: ${chip.label}`}
                  >
                    &#x2715;
                  </button>
                </span>
              ))}
              <button
                onClick={() => setFilters(DEFAULT_FILTERS)}
                className="rounded-full border border-[var(--input-border)] px-3 py-1 text-xs text-[var(--text-secondary)] hover:bg-[var(--input-bg)] hover:text-[var(--text-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--accent)]"
              >
                Alle Filter zuruecksetzen
              </button>
            </div>
          )}

          {/* Main Content */}
          <div className="flex flex-col gap-6 lg:flex-row">
            {/* Filters - Desktop */}
            <div className="hidden lg:block lg:w-64 lg:flex-shrink-0">
              <div className="sticky top-4">
                <FilterPanel
                  filters={filters}
                  sort={sort}
                  onFiltersChange={setFilters}
                  onSortChange={setSort}
                  onReset={() => setFilters(DEFAULT_FILTERS)}
                  genreFacets={genreFacets}
                  activeFilterCount={activeFilterCount}
                />
              </div>
            </div>

            {/* Mobile Filter Toggle */}
            <div className="lg:hidden">
              <details className="rounded-xl border border-[var(--panel-border)] bg-[var(--panel-bg)]">
                <summary className="cursor-pointer p-4 text-sm font-semibold text-[var(--text-primary)]">
                  Filter & Sortierung {activeFilterCount > 0 && `(${activeFilterCount})`}
                </summary>
                <div className="border-t border-[var(--panel-border)] p-4">
                  <FilterPanel
                    filters={filters}
                    sort={sort}
                    onFiltersChange={setFilters}
                    onSortChange={setSort}
                    onReset={() => setFilters(DEFAULT_FILTERS)}
                    genreFacets={genreFacets}
                    activeFilterCount={activeFilterCount}
                  />
                </div>
              </details>
            </div>

            {/* Game Grid */}
            <div className="flex-1">
              {/* Loading reviews hint on cards */}
              {loading.type === "loading_reviews" && (
                <p className="mb-3 text-center text-xs text-[var(--text-secondary)]">
                  Bewertungen werden nach und nach geladen...
                </p>
              )}
              {filteredGames.length === 0 ? (
                <p className="text-center text-[var(--text-secondary)]">Keine Spiele entsprechen den aktiven Filtern.</p>
              ) : (
                <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                  {filteredGames.map((game) => (
                    <GameCard
                      key={game.appid}
                      game={game}
                      isHidden={hiddenGames.includes(game.appid)}
                      isInShortlist={shortlist.some((e) => e.appid === game.appid)}
                      isInCompare={compareIds.includes(game.appid)}
                      onHide={handleHide}
                      onCompare={handleCompare}
                      onShortlist={handleShortlist}
                      onDetail={setDetailGame}
                      onSettings={(g) => setSettingsGameId(g.appid)}
                    />
                  ))}
                </div>
              )}
            </div>

            {/* Sidebar: Compare + Shortlist */}
            <div className="hidden lg:block lg:w-64 lg:flex-shrink-0">
              <div className="sticky top-4 space-y-4">
                <ComparePanel
                  games={scoredGames}
                  compareIds={compareIds}
                  onRemove={(id) => setCompareIds((prev) => prev.filter((i) => i !== id))}
                  onClear={() => setCompareIds([])}
                />
                <Shortlist
                  entries={shortlist}
                  games={scoredGames}
                  onRemove={(id) => setShortlist((prev) => prev.filter((e) => e.appid !== id))}
                  onClear={() => setShortlist([])}
                  onUpdateNote={handleShortlistNoteUpdate}
                />
              </div>
            </div>
          </div>

          {/* Mobile: Compare + Shortlist at bottom */}
          <div className="mt-6 space-y-4 lg:hidden">
            <ComparePanel
              games={scoredGames}
              compareIds={compareIds}
              onRemove={(id) => setCompareIds((prev) => prev.filter((i) => i !== id))}
              onClear={() => setCompareIds([])}
            />
            <Shortlist
              entries={shortlist}
              games={scoredGames}
              onRemove={(id) => setShortlist((prev) => prev.filter((e) => e.appid !== id))}
              onClear={() => setShortlist([])}
              onUpdateNote={handleShortlistNoteUpdate}
            />
          </div>
        </div>
      )}

      {/* Empty State */}
      {loading.type === "idle" && rawGames.length === 0 && (
        <div className="flex flex-1 items-center justify-center px-4 py-20">
          <div className="text-center">
            <p className="mb-4 text-lg text-[var(--text-secondary)]">
              Gib eine Steam64-ID ein oder starte die Demo, um deine Wunschliste zu analysieren.
            </p>
            <p className="text-sm text-[var(--text-secondary)]">
              Deine Steam64-ID findest du auf <a href="https://steamid.io" target="_blank" rel="noopener noreferrer" className="text-[var(--accent)] hover:underline">steamid.io</a>
            </p>
          </div>
        </div>
      )}

      {/* Dialogs */}
      <DetailDialog
        game={detailGame}
        onClose={() => setDetailGame(null)}
        onSettings={(g) => { setDetailGame(null); setSettingsGameId(g.appid); }}
      />
      <SettingsDialog
        game={currentSettingsGame}
        settings={currentSettingsGame ? (settings[currentSettingsGame.appid] || { manualHours: null, additionalCosts: 0, additionalCostItems: [], monthlyCostSettings: null, assumedPrice: null, note: "" }) : { manualHours: null, additionalCosts: 0, additionalCostItems: [], monthlyCostSettings: null, assumedPrice: null, note: "" }}
        currentProfile={profile}
        onSave={handleSettingsSave}
        onResetHours={handleResetHours}
        onResetCosts={handleResetCosts}
        onResetAssumedPrice={handleResetAssumedPrice}
        onClose={() => setSettingsGameId(null)}
        onProfileChange={setProfile}
      />

      {/* Floating Theme Switcher – nur auf Analyzer-Seite */}
      <ThemeSwitcher variant="floating" />
    </main>
  );
}
