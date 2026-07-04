"use client";

import { useState, useCallback } from "react";
import type { ScoredGame, ShortlistEntry } from "@/types/steam";
import { exportShortlistToCSV, exportShortlistToJSON, downloadBlob } from "@/lib/export";

type Props = {
  entries: ShortlistEntry[];
  games: ScoredGame[];
  onRemove: (appid: number) => void;
  onClear: () => void;
  onUpdateNote: (appid: number, note: string) => void;
};

export default function Shortlist({ entries, games, onRemove, onClear, onUpdateNote }: Props) {
  const gamesMap = new Map(games.map((g) => [g.appid, g]));
  const [editingNoteId, setEditingNoteId] = useState<number | null>(null);
  const [noteDraft, setNoteDraft] = useState("");

  const handleExportCSV = () => {
    const blob = exportShortlistToCSV(entries, gamesMap);
    downloadBlob(blob, "steam-value-finder-shortlist.csv");
  };

  const handleExportJSON = () => {
    const blob = exportShortlistToJSON(entries, gamesMap);
    downloadBlob(blob, "steam-value-finder-shortlist.json");
  };

  const startEditingNote = useCallback((entry: ShortlistEntry) => {
    setEditingNoteId(entry.appid);
    setNoteDraft(entry.note || "");
  }, []);

  const saveNote = useCallback((appid: number) => {
    onUpdateNote(appid, noteDraft);
    setEditingNoteId(null);
    setNoteDraft("");
  }, [noteDraft, onUpdateNote]);

  const cancelEditNote = useCallback(() => {
    setEditingNoteId(null);
    setNoteDraft("");
  }, []);

  if (entries.length === 0) return null;

  return (
    <section className="rounded-xl border border-[var(--panel-border)] bg-[var(--panel-bg)] p-4" aria-label="Shortlist">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-lg font-bold text-[var(--text-primary)]">Shortlist ({entries.length})</h2>
        <div className="flex gap-2">
          <button
            onClick={handleExportCSV}
            className="rounded bg-[var(--success)] px-3 py-1.5 text-xs text-[var(--text-primary)] hover:bg-[var(--success)] focus:outline-none focus:ring-2 focus:ring-[var(--success)]"
          >
            CSV Export
          </button>
          <button
            onClick={handleExportJSON}
            className="rounded bg-[var(--success)] px-3 py-1.5 text-xs text-[var(--text-primary)] hover:bg-[var(--success)] focus:outline-none focus:ring-2 focus:ring-[var(--success)]"
          >
            JSON Export
          </button>
          <button
            onClick={onClear}
            className="text-sm text-[var(--danger)] hover:text-[var(--danger)] focus:outline-none focus:ring-2 focus:ring-[var(--danger)]"
          >
            Leeren
          </button>
        </div>
      </div>

      <ul className="space-y-2">
        {entries.map((entry) => {
          const game = gamesMap.get(entry.appid);
          const isEditingNote = editingNoteId === entry.appid;
          return (
            <li
              key={entry.appid}
              className="flex items-start justify-between rounded-lg bg-[var(--page-bg)] p-3"
            >
              <div className="flex-1 min-w-0">
                <a
                  href={game?.storeUrl || `https://store.steampowered.com/app/${entry.appid}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="block truncate font-semibold text-[var(--text-primary)] hover:text-[var(--accent)]"
                >
                  {game?.name || `App ${entry.appid}`}
                </a>
                {/* Note - display or edit */}
                <div className="mt-1">
                  {isEditingNote ? (
                    <div className="flex flex-col gap-1">
                      <textarea
                        value={noteDraft}
                        onChange={(e) => setNoteDraft(e.target.value)}
                        rows={2}
                        className="w-full rounded border border-[var(--input-border)] bg-[var(--input-bg)] px-2 py-1 text-xs text-[var(--text-primary)] placeholder-[var(--text-secondary)] focus:border-[var(--accent)] focus:ring-1 focus:ring-[var(--accent)]"
                        placeholder="Notiz eingeben..."
                        autoFocus
                      />
                      <div className="flex gap-1">
                        <button
                          onClick={() => saveNote(entry.appid)}
                          className="rounded bg-[var(--accent)] px-2 py-0.5 text-xs text-[var(--text-primary)] hover:bg-[var(--accent-hover)]"
                        >
                          Speichern
                        </button>
                        <button
                          onClick={cancelEditNote}
                          className="rounded bg-[var(--input-bg)] px-2 py-0.5 text-xs text-[var(--text-secondary)] hover:bg-[var(--input-border)]"
                        >
                          Abbrechen
                        </button>
                      </div>
                    </div>
                  ) : (
                    <button
                      onClick={() => startEditingNote(entry)}
                      className="text-left text-xs text-[var(--text-secondary)] italic hover:text-[var(--accent)] focus:outline-none"
                      title="Notiz bearbeiten"
                    >
                      {entry.note || "+ Notiz hinzufuegen"}
                    </button>
                  )}
                </div>
                {game && (
                  <div className="mt-1 flex flex-wrap gap-2 text-xs text-[var(--text-secondary)]">
                    <span>{(game.effectivePriceCents / 100).toFixed(2)} EUR</span>
                    <span>{game.estimatedHours} h</span>
                    <span>{game.valueLabel}</span>
                  </div>
                )}
              </div>
              <button
                onClick={() => onRemove(entry.appid)}
                className="ml-2 rounded p-1 text-[var(--danger)] hover:bg-[var(--panel-bg)] hover:text-[var(--danger)] focus:outline-none focus:ring-2 focus:ring-[var(--danger)]"
                aria-label={`Entfernen: ${game?.name || entry.appid}`}
                title="Entfernen"
              >
                &#x2715;
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
