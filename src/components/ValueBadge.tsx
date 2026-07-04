"use client";

import type { ValueClass } from "@/types/steam";

type Props = {
  valueClass: ValueClass;
  label: string;
};

const CLASS_MAP: Record<ValueClass, string> = {
  godlike: "godlike-badge",
  good: "good-badge",
  below_target: "below-badge",
  free: "free-badge",
  unknown: "unknown-badge",
};

export default function ValueBadge({ valueClass, label }: Props) {
  return (
    <span
      className={`inline-flex items-center rounded-full px-3 py-1 text-xs font-bold ${CLASS_MAP[valueClass]}`}
      role="status"
      aria-label={`Wertklasse: ${label}`}
    >
      {label}
    </span>
  );
}
