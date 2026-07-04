"use client";

import { useEffect, useRef, useState, useMemo } from "react";
import type { ScoredGame, GameUserSettings, PlaytimeProfile, AdditionalCost, AdditionalCostType, MonthlyCostSettings } from "@/types/steam";
import { hasMonthlyCosts, getOneTimeCostsSum, getMonthlyCostsSum } from "@/lib/userSettings";
import { calculateMonthlyCosts } from "@/lib/monthlyCost";

type Props = {
  game: ScoredGame | null;
  settings: GameUserSettings;
  currentProfile: PlaytimeProfile;
  onSave: (appid: number, settings: Partial<GameUserSettings>) => void;
  onResetHours: (appid: number) => void;
  onResetCosts: (appid: number) => void;
  onResetAssumedPrice: (appid: number) => void;
  onClose: () => void;
  onProfileChange: (profile: PlaytimeProfile) => void;
};

function generateId(): string {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

function formatCents(cents: number): string {
  return (cents / 100).toFixed(2).replace(".", ",");
}

/**
 * Parst eine lokalisierte Zahl (deutsches Komma -> Punkt).
 */
function parseLocalizedNumber(value: string): number {
  return Number(value.trim().replace(",", "."));
}

/**
 * Validiert eine nicht-negative Zahl aus Benutzereingabe.
 * Unterstuetzt deutsches Dezimalkomma und leere Eingabe.
 */
function isValidNonNegativeNumber(value: string): { valid: boolean; num: number | null; error?: string } {
  if (value.trim() === "") return { valid: true, num: null };
  const num = parseLocalizedNumber(value);
  if (!Number.isFinite(num) || Number.isNaN(num)) return { valid: false, num: null, error: "Ungueltige Zahl." };
  if (num < 0) return { valid: false, num: null, error: "Negative Werte sind nicht erlaubt." };
  return { valid: true, num };
}

export default function SettingsDialog({
  game,
  settings,
  currentProfile,
  onSave,
  onResetHours,
  onResetCosts,
  onResetAssumedPrice,
  onClose,
  onProfileChange,
}: Props) {
  const dialogRef = useRef<HTMLDivElement>(null);
  const memoKey = useMemo(() => {
    return game ? `${game.appid}-${settings.manualHours}-${settings.additionalCostItems.length}-${settings.assumedPrice}-${settings.note}` : "closed";
  }, [game, settings]);

  const [localHours, setLocalHours] = useState<string>("");
  const [localCostItems, setLocalCostItems] = useState<AdditionalCost[]>([]);
  const [localMonthlySettings, setLocalMonthlySettings] = useState<MonthlyCostSettings | null>(null);
  const [localAssumedPrice, setLocalAssumedPrice] = useState<string>("");
  const [localNote, setLocalNote] = useState<string>("");
  const [validationError, setValidationError] = useState<string | null>(null);

  const prevKeyRef = useRef(memoKey);
  useEffect(() => {
    if (memoKey !== prevKeyRef.current) {
      prevKeyRef.current = memoKey;
      setLocalHours(settings.manualHours !== null ? String(settings.manualHours) : "");
      setLocalCostItems(settings.additionalCostItems?.length ? [...settings.additionalCostItems] : []);
      setLocalMonthlySettings(settings.monthlyCostSettings ? { ...settings.monthlyCostSettings } : null);
      setLocalAssumedPrice(settings.assumedPrice !== null ? String(settings.assumedPrice / 100) : "");
      setLocalNote(settings.note || "");
      setValidationError(null);
    }
  }, [memoKey, settings]);

  useEffect(() => {
    function handleKey(e: KeyboardEvent) {
      if (e.key === "Escape" && game) {
        e.stopPropagation();
        onClose();
      }
    }
    document.addEventListener("keydown", handleKey);
    return () => document.removeEventListener("keydown", handleKey);
  }, [game, onClose]);

  const hasMonthly = hasMonthlyCosts(localCostItems);

  // Berechnungsvorschau – verwendet die aktuell im Dialog eingegebene Spielzeit
  const preview = useMemo(() => {
    if (!hasMonthly || !localMonthlySettings || !game) return null;
    const hoursPerDay = localMonthlySettings.hoursPerPlayDay;
    const daysPerWeek = localMonthlySettings.playDaysPerWeek;
    if (hoursPerDay <= 0 || daysPerWeek <= 0 || daysPerWeek > 7) return null;

    // Aktuell im Dialog eingegebene Spielzeit verwenden (Korrektur #4)
    const hoursFromLocal = localHours ? parseLocalizedNumber(localHours) : null;
    if (hoursFromLocal !== null && (!Number.isFinite(hoursFromLocal) || hoursFromLocal < 0)) {
      return null; // Ungueltig → keine Vorschau
    }
    const estimatedHours = hoursFromLocal ?? game.estimatedHours;

    if (estimatedHours <= 0) return null;
    try {
      const monthlySum = getMonthlyCostsSum(localCostItems);
      return calculateMonthlyCosts({
        totalPlaytimeHours: estimatedHours,
        hoursPerPlayDay: hoursPerDay,
        playDaysPerWeek: daysPerWeek,
        monthlyCostTotalCents: monthlySum,
        billingMode: localMonthlySettings.billingMode,
      });
    } catch {
      return null;
    }
  }, [hasMonthly, localMonthlySettings, localCostItems, game, localHours]);

  if (!game) return null;

  const handleAddCost = () => {
    const newItem: AdditionalCost = {
      id: generateId(),
      label: "",
      amount: 0,
      type: "one-time",
    };
    setLocalCostItems((prev) => [...prev, newItem]);
  };

  const handleUpdateCost = (id: string, updates: Partial<AdditionalCost>) => {
    setLocalCostItems((prev) =>
      prev.map((item) => (item.id === id ? { ...item, ...updates } : item))
    );
  };

  const handleRemoveCost = (id: string) => {
    setLocalCostItems((prev) => {
      const next = prev.filter((item) => item.id !== id);
      // Wenn letzter monatlicher Eintrag entfernt -> Settings bereinigen
      if (!next.some((item) => item.type === "monthly")) {
        setLocalMonthlySettings(null);
      }
      return next;
    });
  };

  const handleToggleMonthly = (id: string, newType: AdditionalCostType) => {
    setLocalCostItems((prev) => {
      const next = prev.map((item) => (item.id === id ? { ...item, type: newType } : item));
      // Wenn kein monatlicher Eintrag mehr -> Settings bereinigen
      if (newType === "one-time" && !next.some((item) => item.type === "monthly")) {
        setLocalMonthlySettings(null);
      }
      return next;
    });
    if (newType === "monthly" && !localMonthlySettings) {
      setLocalMonthlySettings({
        hoursPerPlayDay: 4,
        playDaysPerWeek: 7,
        billingMode: "full-months",
      });
    }
  };

  /**
   * Speichert die Einstellungen nach robuster Validierung.
   * Gibt true bei Erfolg zurueck, false bei Validierungsfehler.
   * Der Dialog schliesst nur bei true. (Korrektur #3)
   */
  const handleSave = (): boolean => {
    // Manuelle Stunden validieren
    if (localHours.trim() !== "") {
      const hoursCheck = isValidNonNegativeNumber(localHours);
      if (!hoursCheck.valid) {
        setValidationError(hoursCheck.error || "Ungueltige Spielzeit.");
        return false;
      }
    }

    // Zusatzkosten validieren
    for (const item of localCostItems) {
      if (!Number.isFinite(item.amount) || item.amount < 0) {
        setValidationError(`Ungueltiger Betrag bei "${item.label || 'Zusatzkosten'}".`);
        return false;
      }
    }

    // Monatliche Einstellungen validieren
    if (hasMonthly) {
      if (!localMonthlySettings) {
        setValidationError("Spielrhythmus-Einstellungen fehlen.");
        return false;
      }
      if (!Number.isFinite(localMonthlySettings.hoursPerPlayDay) || localMonthlySettings.hoursPerPlayDay <= 0 || localMonthlySettings.hoursPerPlayDay > 24) {
        setValidationError("Stunden pro Spieltag muss zwischen 0,1 und 24 liegen.");
        return false;
      }
      if (!Number.isInteger(localMonthlySettings.playDaysPerWeek) || localMonthlySettings.playDaysPerWeek < 1 || localMonthlySettings.playDaysPerWeek > 7) {
        setValidationError("Spieltage pro Woche muss eine ganze Zahl zwischen 1 und 7 sein.");
        return false;
      }
    }

    // Angenommener Preis validieren
    if (localAssumedPrice.trim() !== "") {
      const priceCheck = isValidNonNegativeNumber(localAssumedPrice);
      if (!priceCheck.valid) {
        setValidationError(priceCheck.error || "Ungueltiger Preis.");
        return false;
      }
    }

    setValidationError(null);

    const oneTimeSum = getOneTimeCostsSum(localCostItems);
    const nextHasMonthly = hasMonthlyCosts(localCostItems);

    onSave(game.appid, {
      manualHours: localHours ? parseLocalizedNumber(localHours) : null,
      additionalCostItems: localCostItems,
      additionalCosts: oneTimeSum,
      monthlyCostSettings: nextHasMonthly ? localMonthlySettings : null,
      assumedPrice: localAssumedPrice ? Math.round(parseLocalizedNumber(localAssumedPrice) * 100) : null,
      note: localNote,
    });
    return true;
  };

  const handleResetAllCosts = () => {
    setLocalCostItems([]);
    setLocalMonthlySettings(null);
    onResetCosts(game.appid);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/70 p-4 pt-20"
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
      role="presentation"
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="settings-title"
        tabIndex={-1}
        className="w-full max-w-lg rounded-xl border border-[var(--panel-border)] bg-[var(--panel-bg)] shadow-2xl"
      >
        <div className="flex items-start justify-between border-b border-[var(--panel-border)] p-4">
          <h2 id="settings-title" className="text-lg font-bold text-[var(--text-primary)]">
            Einstellungen: {game.name}
          </h2>
          <button
            onClick={onClose}
            className="rounded p-1 text-[var(--text-secondary)] hover:bg-[var(--input-bg)] hover:text-[var(--text-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--accent)]"
            aria-label="Schliessen"
          >
            &#x2715;
          </button>
        </div>

        <div className="max-h-[60vh] space-y-4 overflow-y-auto p-4">
          {/* Validierungsfehler */}
          {validationError && (
            <div className="rounded border border-[var(--danger)] bg-[var(--danger-bg)]/20 p-3 text-sm text-[var(--danger)]" role="alert" data-testid="validation-error">
              {validationError}
            </div>
          )}

          {/* Spielzeit-Profil */}
          <fieldset>
            <legend className="mb-2 text-sm font-semibold text-[var(--text-primary)]">Spielzeit-Profil</legend>
            <div className="flex gap-2">
              {(["focused", "normal", "completionist"] as PlaytimeProfile[]).map((p) => (
                <button
                  key={p}
                  onClick={() => onProfileChange(p)}
                  className={`rounded px-3 py-1.5 text-xs focus:outline-none focus:ring-2 focus:ring-[var(--accent)] ${
                    currentProfile === p
                      ? "bg-[var(--accent)] text-[var(--text-primary)]"
                      : "bg-[var(--input-bg)] text-[var(--text-secondary)] hover:bg-[var(--input-border)]"
                  }`}
                >
                  {p === "focused" ? "Fokussiert (0.7x)" : p === "completionist" ? "Completionist (1.6x)" : "Normal (1.0x)"}
                </button>
              ))}
            </div>
          </fieldset>

          {/* Manuelle Stunden */}
          <div>
            <label htmlFor="manual-hours" className="mb-1 block text-sm font-semibold text-[var(--text-primary)]">
              Eigene erwartete Spielzeit (Stunden)
            </label>
            <div className="flex gap-2">
              <input
                id="manual-hours"
                type="text"
                inputMode="decimal"
                value={localHours}
                onChange={(e) => setLocalHours(e.target.value)}
                placeholder="Automatisch"
                className="flex-1 rounded border border-[var(--input-border)] bg-[var(--input-bg)] px-3 py-2 text-sm text-[var(--text-primary)] placeholder-[var(--text-secondary)] focus:border-[var(--accent)] focus:ring-2 focus:ring-[var(--accent)]"
                data-testid="manual-hours-input"
              />
              <button
                onClick={() => { onResetHours(game.appid); setLocalHours(""); }}
                className="rounded bg-[var(--input-bg)] px-3 py-2 text-xs text-[var(--text-secondary)] hover:bg-[var(--input-border)] focus:outline-none focus:ring-2 focus:ring-[var(--accent)]"
              >
                Zuruecksetzen
              </button>
            </div>
          </div>

          {/* Zusatzkosten - Liste */}
          <div>
            <div className="mb-2 flex items-center justify-between">
              <label className="text-sm font-semibold text-[var(--text-primary)]">Zusatzkosten</label>
              <button
                onClick={handleAddCost}
                className="rounded bg-[var(--accent)] px-3 py-1 text-xs font-semibold text-[var(--text-primary)] hover:bg-[var(--accent-hover)] focus:outline-none focus:ring-2 focus:ring-[var(--accent)]"
                data-testid="add-cost-button"
              >
                + Hinzufuegen
              </button>
            </div>

            {localCostItems.length === 0 && (
              <p className="text-xs text-[var(--text-secondary)]">Keine Zusatzkosten eingetragen.</p>
            )}

            <div className="space-y-2">
              {localCostItems.map((item, idx) => (
                <div key={item.id} className="rounded border border-[var(--panel-border)] bg-[var(--page-bg)] p-3">
                  <div className="grid gap-2 sm:grid-cols-2">
                    {/* Bezeichnung */}
                    <div>
                      <label htmlFor={`cost-label-${item.id}`} className="sr-only">Bezeichnung {idx + 1}</label>
                      <input
                        id={`cost-label-${item.id}`}
                        type="text"
                        value={item.label}
                        onChange={(e) => handleUpdateCost(item.id, { label: e.target.value })}
                        placeholder="Bezeichnung"
                        className="w-full rounded border border-[var(--input-border)] bg-[var(--input-bg)] px-2 py-1.5 text-sm text-[var(--text-primary)] placeholder-[var(--text-secondary)] focus:border-[var(--accent)] focus:ring-1 focus:ring-[var(--accent)]"
                        data-testid={`cost-label-${idx}`}
                      />
                    </div>
                    {/* Betrag */}
                    <div className="flex gap-2">
                      <label htmlFor={`cost-amount-${item.id}`} className="sr-only">Betrag {idx + 1}</label>
                      <input
                        id={`cost-amount-${item.id}`}
                        type="text"
                        inputMode="decimal"
                        value={item.amount ? (item.amount / 100).toFixed(2).replace(".", ",") : ""}
                        onChange={(e) => {
                          const val = e.target.value;
                          const num = val ? parseLocalizedNumber(val) : 0;
                          handleUpdateCost(item.id, { amount: Math.round(num * 100) });
                        }}
                        placeholder="0,00"
                        className="flex-1 rounded border border-[var(--input-border)] bg-[var(--input-bg)] px-2 py-1.5 text-sm text-[var(--text-primary)] placeholder-[var(--text-secondary)] focus:border-[var(--accent)] focus:ring-1 focus:ring-[var(--accent)]"
                        data-testid={`cost-amount-${idx}`}
                      />
                      <span className="self-center text-sm text-[var(--text-secondary)]">EUR</span>
                    </div>
                  </div>
                  {/* Kostentyp + Loeschen */}
                  <div className="mt-2 flex items-center justify-between">
                    <div className="flex gap-2">
                      <label className="flex items-center gap-1 text-xs text-[var(--text-secondary)]">
                        <input
                          type="radio"
                          name={`cost-type-${item.id}`}
                          checked={item.type === "one-time"}
                          onChange={() => handleToggleMonthly(item.id, "one-time")}
                          className="accent-[var(--accent)]"
                          data-testid={`cost-type-onetime-${idx}`}
                        />
                        Einmalig
                      </label>
                      <label className="flex items-center gap-1 text-xs text-[var(--text-secondary)]">
                        <input
                          type="radio"
                          name={`cost-type-${item.id}`}
                          checked={item.type === "monthly"}
                          onChange={() => handleToggleMonthly(item.id, "monthly")}
                          className="accent-[var(--accent)]"
                          data-testid={`cost-type-monthly-${idx}`}
                        />
                        Monatlich
                      </label>
                    </div>
                    <button
                      onClick={() => handleRemoveCost(item.id)}
                      className="text-xs text-[var(--danger)] hover:text-red-400 focus:outline-none focus:ring-2 focus:ring-[var(--danger)]"
                      aria-label={`Zusatzkosten ${idx + 1} entfernen`}
                      data-testid={`cost-remove-${idx}`}
                    >
                      Entfernen
                    </button>
                  </div>
                </div>
              ))}
            </div>

            {/* Gesamtsummen */}
            {localCostItems.length > 0 && (
              <div className="mt-2 space-y-1 text-xs">
                {getOneTimeCostsSum(localCostItems) > 0 && (
                  <p className="text-[var(--text-secondary)]">
                    Einmalige Kosten: <span className="font-semibold text-[var(--text-primary)]">{formatCents(getOneTimeCostsSum(localCostItems))} EUR</span>
                  </p>
                )}
                {hasMonthly && (
                  <p className="text-[var(--text-secondary)]">
                    Monatliche Kosten: <span className="font-semibold text-[var(--text-primary)]">{formatCents(getMonthlyCostsSum(localCostItems))} EUR/Monat</span>
                  </p>
                )}
              </div>
            )}
          </div>

          {/* Spielrhythmus - nur bei monatlichen Kosten */}
          {hasMonthly && (
            <fieldset className="rounded border border-[var(--accent)]/30 bg-[var(--accent)]/5 p-3">
              <legend className="px-2 text-sm font-semibold text-[var(--accent)]">Geschaetzter Spielrhythmus</legend>
              
              <div className="space-y-3">
                {/* Stunden pro Spieltag */}
                <div>
                  <label htmlFor="hours-per-day" className="mb-1 block text-sm text-[var(--text-primary)]">
                    Stunden pro Spieltag
                  </label>
                  <input
                    id="hours-per-day"
                    type="text"
                    inputMode="decimal"
                    value={localMonthlySettings?.hoursPerPlayDay ?? 4}
                    onChange={(e) =>
                      setLocalMonthlySettings((prev) => ({
                        ...prev!,
                        hoursPerPlayDay: parseLocalizedNumber(e.target.value),
                      }))
                    }
                    className="w-full rounded border border-[var(--input-border)] bg-[var(--input-bg)] px-3 py-2 text-sm text-[var(--text-primary)] focus:border-[var(--accent)] focus:ring-2 focus:ring-[var(--accent)]"
                    data-testid="hours-per-playday"
                  />
                </div>

                {/* Spieltage pro Woche */}
                <div>
                  <label htmlFor="days-per-week" className="mb-1 block text-sm text-[var(--text-primary)]">
                    Spieltage pro Woche
                  </label>
                  <select
                    id="days-per-week"
                    value={localMonthlySettings?.playDaysPerWeek ?? 7}
                    onChange={(e) =>
                      setLocalMonthlySettings((prev) => ({
                        ...prev!,
                        playDaysPerWeek: Number(e.target.value),
                      }))
                    }
                    className="w-full rounded border border-[var(--input-border)] bg-[var(--input-bg)] px-3 py-2 text-sm text-[var(--text-primary)] focus:border-[var(--accent)] focus:ring-2 focus:ring-[var(--accent)]"
                    data-testid="playdays-per-week"
                  >
                    {[1, 2, 3, 4, 5, 6, 7].map((d) => (
                      <option key={d} value={d}>
                        {d} {d === 1 ? "Tag" : "Tage"}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Abrechnungsart */}
                <div>
                  <span className="mb-1 block text-sm text-[var(--text-primary)]">Abrechnungsart</span>
                  <div className="flex gap-2">
                    <button
                      onClick={() =>
                        setLocalMonthlySettings((prev) => ({
                          ...prev!,
                          billingMode: "full-months",
                        }))
                      }
                      className={`flex-1 rounded px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-[var(--accent)] ${
                        localMonthlySettings?.billingMode === "full-months"
                          ? "bg-[var(--accent)] text-[var(--text-primary)]"
                          : "bg-[var(--input-bg)] text-[var(--text-secondary)] hover:bg-[var(--input-border)]"
                      }`}
                      data-testid="billing-full-months"
                    >
                      Volle Monate
                    </button>
                    <button
                      onClick={() =>
                        setLocalMonthlySettings((prev) => ({
                          ...prev!,
                          billingMode: "prorated",
                        }))
                      }
                      className={`flex-1 rounded px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-[var(--accent)] ${
                        localMonthlySettings?.billingMode === "prorated"
                          ? "bg-[var(--accent)] text-[var(--text-primary)]"
                          : "bg-[var(--input-bg)] text-[var(--text-secondary)] hover:bg-[var(--input-border)]"
                      }`}
                      data-testid="billing-prorated"
                    >
                      Anteilig
                    </button>
                  </div>
                </div>
              </div>
            </fieldset>
          )}

          {/* Berechnungsvorschau */}
          {preview && hasMonthly && (
            <div className="rounded border border-[var(--panel-border)] bg-[var(--page-bg)] p-3">
              <h4 className="mb-2 text-xs font-semibold text-[var(--text-primary)]">Berechnungsvorschau</h4>
              <div className="space-y-1 text-xs text-[var(--text-secondary)]">
                <p>Geschaetzte Nutzungsdauer: {preview.calendarDays.toFixed(0)} Tage / {preview.exactMonths.toFixed(2)} Monate</p>
                <p>
                  {localMonthlySettings?.billingMode === "full-months" ? "Berechnete Abrechnungsmonate" : "Anteilig berechnete Monate"}: {preview.billedMonths.toFixed(localMonthlySettings?.billingMode === "full-months" ? 0 : 2)}
                </p>
                <p>Monatliche Kosten: {formatCents(getMonthlyCostsSum(localCostItems))} EUR</p>
                <p className="font-semibold text-[var(--warning)]">
                  Gesamte monatliche Zusatzkosten: {formatCents(preview.totalMonthlyCostCents)} EUR
                </p>
              </div>
            </div>
          )}

          {/* Angenommener Preis */}
          {!game.hasKnownPrice && (
            <div>
              <label htmlFor="assumed-price" className="mb-1 block text-sm font-semibold text-[var(--text-primary)]">
                Angenommener Preis (EUR)
              </label>
              <div className="flex gap-2">
                <input
                  id="assumed-price"
                  type="text"
                  inputMode="decimal"
                  value={localAssumedPrice}
                  onChange={(e) => setLocalAssumedPrice(e.target.value)}
                  placeholder="Preis annehmen"
                  className="flex-1 rounded border border-[var(--input-border)] bg-[var(--input-bg)] px-3 py-2 text-sm text-[var(--text-primary)] placeholder-[var(--text-secondary)] focus:border-[var(--accent)] focus:ring-2 focus:ring-[var(--accent)]"
                  data-testid="assumed-price-input"
                />
                <button
                  onClick={() => { onResetAssumedPrice(game.appid); setLocalAssumedPrice(""); }}
                  className="rounded bg-[var(--input-bg)] px-3 py-2 text-xs text-[var(--text-secondary)] hover:bg-[var(--input-border)] focus:outline-none focus:ring-2 focus:ring-[var(--accent)]"
                >
                  Zuruecksetzen
                </button>
              </div>
            </div>
          )}

          {/* Notiz */}
          <div>
            <label htmlFor="note" className="mb-1 block text-sm font-semibold text-[var(--text-primary)]">
              Persoenliche Notiz
            </label>
            <textarea
              id="note"
              value={localNote}
              onChange={(e) => setLocalNote(e.target.value)}
              rows={3}
              placeholder="Deine Notiz..."
              className="w-full rounded border border-[var(--input-border)] bg-[var(--input-bg)] px-3 py-2 text-sm text-[var(--text-primary)] placeholder-[var(--text-secondary)] focus:border-[var(--accent)] focus:ring-2 focus:ring-[var(--accent)]"
            />
          </div>
        </div>

        <div className="flex justify-end gap-2 border-t border-[var(--panel-border)] p-4">
          <button
            onClick={handleResetAllCosts}
            className="mr-auto rounded bg-[var(--danger-bg)]/50 px-4 py-2 text-xs text-[var(--danger)] hover:bg-[var(--danger-bg)]/70 focus:outline-none focus:ring-2 focus:ring-[var(--danger)]"
          >
            Alle Kosten loeschen
          </button>
          <button
            onClick={onClose}
            className="rounded bg-[var(--input-bg)] px-4 py-2 text-sm text-[var(--text-primary)] hover:bg-[var(--input-border)] focus:outline-none focus:ring-2 focus:ring-[var(--accent)]"
          >
            Abbrechen
          </button>
          <button
            onClick={() => { if (handleSave()) { onClose(); } }}
            className="rounded bg-[var(--accent)] px-4 py-2 text-sm font-semibold text-[var(--text-primary)] hover:bg-[var(--accent-hover)] focus:outline-none focus:ring-2 focus:ring-[var(--accent)]"
            data-testid="save-settings-button"
          >
            Speichern
          </button>
        </div>
      </div>
    </div>
  );
}
