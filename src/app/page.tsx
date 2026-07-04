"use client";

import { useState } from "react";
import Link from "next/link";
import { getItem, setItem } from "@/lib/storage";
import { ThemeSwitcher } from "@/components/theme/ThemeSwitcher";

export default function HomePage() {
  const [steamId, setSteamId] = useState(() => getItem("steam_id", ""));

  const handleSteamIdChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    setSteamId(val);
    setItem("steam_id", val);
  };

  const isValid = /^\d{17}$/.test(steamId);

  return (
    <main data-page="landing" className="relative flex-1">
      {/* Hero background layer - landing page only */}
      <div
        className="hero-bg pointer-events-none absolute inset-0 -z-10"
        aria-hidden="true"
        style={{ backgroundImage: "var(--hero-image)", backgroundSize: "cover", backgroundPosition: "center top" }}
      />
      {/* Hero Section */}
      <section className="relative overflow-hidden px-4 py-16 sm:px-6 sm:py-24 lg:px-8" aria-label="Einleitung">
        <div className="mx-auto max-w-4xl text-center">
          <h1 className="text-4xl font-bold tracking-tight text-[var(--text-primary)] sm:text-6xl">
            Finde das naechste Spiel, das seinen Preis wirklich wert ist.
          </h1>
          <p className="mt-6 text-lg leading-8 text-[var(--text-secondary)]">
            Der Steam Value Finder analysiert eine oeffentliche Steam-Wunschliste und sortiert Spiele
            nach Preis, erwarteter Spielzeit, Bewertungen, Genres, Multiplayer-Funktionen und
            persoenlichem Kaufwert.
          </p>

          {/* Steam ID Input */}
          <div className="mt-10 flex flex-col items-center gap-4 sm:flex-row sm:justify-center">
            <label htmlFor="steam-id" className="sr-only">
              Steam64-ID
            </label>
            <input
              id="steam-id"
              type="text"
              inputMode="numeric"
              pattern="\d{17}"
              placeholder="Steam64-ID (17 Ziffern)"
              value={steamId}
              onChange={handleSteamIdChange}
              className="w-full rounded-lg border border-[var(--input-border)] bg-[var(--input-bg)] px-4 py-3 text-[var(--text-primary)] placeholder-[var(--text-secondary)] focus:border-[var(--accent)] focus:ring-2 focus:ring-[var(--accent)] sm:w-80"
              aria-describedby="steam-id-help"
            />
            <Link
              href={isValid ? `/analyze?steamid=${steamId}` : "/analyze"}
              className="inline-flex w-full items-center justify-center rounded-lg bg-[var(--accent)] px-6 py-3 text-base font-semibold text-white shadow-sm hover:bg-[var(--accent-hover)] focus:outline-none focus:ring-2 focus:ring-[var(--accent)] focus:ring-offset-2 focus:ring-offset-[var(--page-bg)] disabled:opacity-50 sm:w-auto"
              aria-disabled={!isValid}
            >
              Wunschliste analysieren
            </Link>
          </div>
          <p id="steam-id-help" className="mt-2 text-sm text-[var(--text-secondary)]">
            Deine Steam64-ID findest du auf deinem Steam-Profil oder auf steamid.io
          </p>

          <div className="mt-6">
            <Link
              href="/analyze?demo=true"
              className="inline-flex items-center rounded-lg border border-[var(--input-border)] bg-[var(--input-bg)] px-6 py-3 text-base font-semibold text-[var(--text-primary)] hover:bg-[var(--panel-bg)] focus:outline-none focus:ring-2 focus:ring-[var(--accent)]"
            >
              Demo ansehen
            </Link>
          </div>
        </div>
      </section>

      {/* Formula Cards */}
      <section className="px-4 py-12 sm:px-6 lg:px-8" aria-label="Bewertungsformeln">
        <div className="mx-auto max-w-4xl">
          <h2 className="mb-8 text-center text-2xl font-bold text-[var(--text-primary)]">So funktioniert die Bewertung</h2>
          <div className="grid gap-6 md:grid-cols-2">
            {/* Good Buy Card */}
            <div className="rounded-xl border border-[var(--panel-border)] bg-[var(--panel-bg)] p-6">
              <div className="mb-4 flex items-center gap-2">
                <span className="rounded-full bg-[var(--success)] px-3 py-1 text-sm font-bold text-white">
                  Guter Kauf
                </span>
              </div>
              <p className="mb-3 text-lg font-semibold text-[var(--text-primary)]">
                Mindestens 1 Spielstunde pro ausgegebenem Euro
              </p>
              <p className="rounded-lg bg-[var(--page-bg)] p-3 font-mono text-sm text-[var(--text-secondary)]">
                30 EUR Kaufpreis &rarr; mindestens 30 Stunden
              </p>
            </div>

            {/* Godlike Card */}
            <div className="rounded-xl border border-[var(--panel-border)] bg-[var(--panel-bg)] p-6">
              <div className="mb-4 flex items-center gap-2">
                <span className="rounded-full bg-[var(--warning)] px-3 py-1 text-sm font-bold text-white">
                  Godlike
                </span>
              </div>
              <p className="mb-3 text-lg font-semibold text-[var(--text-primary)]">
                Mindestens 2 Spielstunden pro ausgegebenem Euro
              </p>
              <p className="rounded-lg bg-[var(--page-bg)] p-3 font-mono text-sm text-[var(--text-secondary)]">
                30 EUR Kaufpreis &rarr; mindestens 60 Stunden
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section className="px-4 py-12 sm:px-6 lg:px-8" aria-label="So funktioniert es">
        <div className="mx-auto max-w-4xl">
          <h2 className="mb-8 text-center text-2xl font-bold text-[var(--text-primary)]">So funktioniert es</h2>
          <ol className="grid gap-6 sm:grid-cols-3">
            <li className="rounded-xl border border-[var(--panel-border)] bg-[var(--panel-bg)] p-6">
              <span className="mb-3 flex h-10 w-10 items-center justify-center rounded-full bg-[var(--accent)] text-lg font-bold text-white">
                1
              </span>
              <h3 className="mb-2 font-semibold text-[var(--text-primary)]">Steam64-ID eingeben</h3>
              <p className="text-sm text-[var(--text-secondary)]">
                Gib deine oeffentliche Steam64-ID ein. Kein Login oder Passwort erforderlich.
              </p>
            </li>
            <li className="rounded-xl border border-[var(--panel-border)] bg-[var(--panel-bg)] p-6">
              <span className="mb-3 flex h-10 w-10 items-center justify-center rounded-full bg-[var(--accent)] text-lg font-bold text-white">
                2
              </span>
              <h3 className="mb-2 font-semibold text-[var(--text-primary)]">Wunschliste laden</h3>
              <p className="text-sm text-[var(--text-secondary)]">
                Die App laedt alle Spiele deiner oeffentlichen Wunschliste samt Preisen und Bewertungen.
              </p>
            </li>
            <li className="rounded-xl border border-[var(--panel-border)] bg-[var(--panel-bg)] p-6">
              <span className="mb-3 flex h-10 w-10 items-center justify-center rounded-full bg-[var(--accent)] text-lg font-bold text-white">
                3
              </span>
              <h3 className="mb-2 font-semibold text-[var(--text-primary)]">Beste Kauefe finden</h3>
              <p className="text-sm text-[var(--text-secondary)]">
                Sortiere nach Kaufwert, filtere nach Genre, und finde deinen naechsten Game-Kauf.
              </p>
            </li>
          </ol>
        </div>
      </section>

      {/* Theme Selection */}
      <section className="px-4 py-8 sm:px-6 lg:px-8" aria-label="Design-Auswahl">
        <div className="mx-auto max-w-4xl rounded-xl border border-[var(--panel-border)] bg-[var(--panel-bg)] p-6">
          <h2 className="mb-4 text-center text-xl font-bold text-[var(--text-primary)]">
            Design waehlen
          </h2>
          <ThemeSwitcher variant="landing" />
        </div>
      </section>

      {/* Privacy / Disclaimer */}
      <section className="px-4 py-12 sm:px-6 lg:px-8" aria-label="Datenschutz und Hinweise">
        <div className="mx-auto max-w-4xl rounded-xl border border-[var(--panel-border)] bg-[var(--panel-bg)] p-6">
          <h2 className="mb-4 text-xl font-bold text-[var(--text-primary)]">Datenschutz und Hinweise</h2>
          <ul className="space-y-2 text-sm text-[var(--text-secondary)]">
            <li className="flex items-start gap-2">
              <span className="text-[var(--success)]" aria-hidden="true">&#x2713;</span>
              <span>Kein Steam-Login erforderlich</span>
            </li>
            <li className="flex items-start gap-2">
              <span className="text-[var(--success)]" aria-hidden="true">&#x2713;</span>
              <span>Kein Steam-Passwort wird jemals abgefragt</span>
            </li>
            <li className="flex items-start gap-2">
              <span className="text-[var(--success)]" aria-hidden="true">&#x2713;</span>
              <span>Deine Wunschliste muss oeffentlich sichtbar sein</span>
            </li>
            <li className="flex items-start gap-2">
              <span className="text-[var(--success)]" aria-hidden="true">&#x2713;</span>
              <span>Keine Verbindung zu Valve/Steam ausser API-Abfragen</span>
            </li>
            <li className="flex items-start gap-2">
              <span className="text-[var(--success)]" aria-hidden="true">&#x2713;</span>
              <span>Steam64-ID wird nur serverseitig zur Abfrage verwendet</span>
            </li>
            <li className="flex items-start gap-2">
              <span className="text-[var(--success)]" aria-hidden="true">&#x2713;</span>
              <span>Keine dauerhafte Speicherung auf dem Server</span>
            </li>
          </ul>
          <p className="mt-4 text-xs text-[var(--text-secondary)]">
            Steam Value Finder ist ein inoffizielles Tool und steht in keiner Verbindung zu Valve Corporation.
            Alle Daten stammen aus oeffentlichen Steam-APIs.
          </p>
        </div>
      </section>

      {/* Footer */}
      <footer className="mt-auto border-t border-[var(--panel-border)] px-4 py-6 text-center text-sm text-[var(--text-secondary)]">
        <p>Steam Value Finder - Unabhaengiges Tool zur Steam-Wunschlisten-Analyse</p>
      </footer>
    </main>
  );
}
