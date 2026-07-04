"use client";

import type { ConfidenceLevel } from "@/types/steam";

type Props = {
  level: ConfidenceLevel;
};

const LABELS: Record<ConfidenceLevel, string> = {
  high: "Hohe Sicherheit",
  medium: "Mittlere Sicherheit",
  low: "Niedrige Sicherheit",
};

const STYLES: Record<ConfidenceLevel, string> = {
  high: "bg-emerald-900 text-emerald-300 border-[var(--success)]",
  medium: "bg-amber-900 text-amber-300 border-[var(--warning)]",
  low: "bg-[var(--danger-bg)] text-[var(--danger)] border-[var(--danger)]",
};

export default function ConfidenceBadge({ level }: Props) {
  return (
    <span
      className={`inline-flex items-center rounded border px-2 py-0.5 text-xs ${STYLES[level]}`}
      role="status"
      aria-label={LABELS[level]}
    >
      {LABELS[level]}
    </span>
  );
}
