"use client";

import { useRef, useCallback, useEffect, useState } from "react";

type Props = {
  min: number;
  max: number;
  minValue: number;
  maxValue: number;
  onChange: (min: number, max: number) => void;
  label?: string;
};

export default function DualRangeSlider({ min, max, minValue, maxValue, onChange, label }: Props) {
  const trackRef = useRef<HTMLDivElement>(null);
  const [dragging, setDragging] = useState<"min" | "max" | null>(null);
  const [hoverThumb, setHoverThumb] = useState<"min" | "max" | null>(null);

  const _clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));
  const percent = (v: number) => ((v - min) / (max - min)) * 100;

  const getValueFromPointer = useCallback(
    (clientX: number) => {
      if (!trackRef.current) return min;
      const rect = trackRef.current.getBoundingClientRect();
      const ratio = (clientX - rect.left) / rect.width;
      return _clamp(Math.round(min + ratio * (max - min)), min, max);
    },
    [min, max]
  );

  const handlePointerMove = useCallback(
    (e: PointerEvent) => {
      if (!dragging) return;
      const value = getValueFromPointer(e.clientX);
      if (dragging === "min") {
        onChange(Math.min(value, maxValue), maxValue);
      } else {
        onChange(minValue, Math.max(value, minValue));
      }
    },
    [dragging, getValueFromPointer, minValue, maxValue, onChange]
  );

  const handlePointerUp = useCallback(() => {
    setDragging(null);
  }, []);

  useEffect(() => {
    if (dragging) {
      window.addEventListener("pointermove", handlePointerMove);
      window.addEventListener("pointerup", handlePointerUp);
      return () => {
        window.removeEventListener("pointermove", handlePointerMove);
        window.removeEventListener("pointerup", handlePointerUp);
      };
    }
  }, [dragging, handlePointerMove, handlePointerUp]);

  const handleTrackClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (e.target === e.currentTarget) {
      const value = getValueFromPointer(e.clientX);
      const distToMin = Math.abs(value - minValue);
      const distToMax = Math.abs(value - maxValue);
      if (distToMin <= distToMax) {
        onChange(Math.min(value, maxValue), maxValue);
      } else {
        onChange(minValue, Math.max(value, minValue));
      }
    }
  };

  const handleKeyDown = (thumb: "min" | "max", e: React.KeyboardEvent) => {
    const step = e.shiftKey ? 10 : 1;
    if (thumb === "min") {
      if (e.key === "ArrowLeft" || e.key === "ArrowDown") {
        e.preventDefault();
        onChange(Math.min(Math.max(minValue - step, min), maxValue), maxValue);
      } else if (e.key === "ArrowRight" || e.key === "ArrowUp") {
        e.preventDefault();
        onChange(Math.min(minValue + step, maxValue), maxValue);
      }
    } else {
      if (e.key === "ArrowLeft" || e.key === "ArrowDown") {
        e.preventDefault();
        onChange(minValue, Math.max(maxValue - step, minValue));
      } else if (e.key === "ArrowRight" || e.key === "ArrowUp") {
        e.preventDefault();
        onChange(minValue, Math.min(maxValue + step, max));
      }
    }
  };

  const minPercent = percent(minValue);
  const maxPercent = percent(maxValue);

  return (
    <div className="w-full">
      {label && <div className="mb-1 text-sm font-semibold text-[var(--text-primary)]">{label}</div>}
      <div
        ref={trackRef}
        className="relative h-8 cursor-pointer select-none"
        onClick={handleTrackClick}
        role="group"
        aria-label={`Preisbereich ${minValue} bis ${maxValue} Euro`}
      >
        {/* Track Background */}
        <div className="absolute top-1/2 h-2 w-full -translate-y-1/2 rounded-full bg-[var(--input-bg)]" />
        {/* Active Range */}
        <div
          className="absolute top-1/2 h-2 -translate-y-1/2 rounded-full bg-[var(--accent)]"
          style={{
            left: `${minPercent}%`,
            width: `${maxPercent - minPercent}%`,
          }}
        />
        {/* Min Thumb */}
        <div
          className="absolute top-1/2 h-5 w-5 -translate-x-1/2 -translate-y-1/2 cursor-grab rounded-full border-2 border-[var(--accent)] bg-white shadow-md active:cursor-grabbing focus:outline-none focus:ring-2 focus:ring-blue-400"
          style={{ left: `${minPercent}%` }}
          onPointerDown={(e) => { e.preventDefault(); setDragging("min"); }}
          onMouseEnter={() => setHoverThumb("min")}
          onMouseLeave={() => setHoverThumb(null)}
          onKeyDown={(e) => handleKeyDown("min", e)}
          role="slider"
          tabIndex={0}
          aria-label="Mindestpreis"
          aria-valuemin={min}
          aria-valuemax={max}
          aria-valuenow={minValue}
          title={`Min: ${minValue} EUR`}
        />
        {/* Max Thumb */}
        <div
          className="absolute top-1/2 h-5 w-5 -translate-x-1/2 -translate-y-1/2 cursor-grab rounded-full border-2 border-[var(--accent)] bg-white shadow-md active:cursor-grabbing focus:outline-none focus:ring-2 focus:ring-blue-400"
          style={{ left: `${maxPercent}%` }}
          onPointerDown={(e) => { e.preventDefault(); setDragging("max"); }}
          onMouseEnter={() => setHoverThumb("max")}
          onMouseLeave={() => setHoverThumb(null)}
          onKeyDown={(e) => handleKeyDown("max", e)}
          role="slider"
          tabIndex={0}
          aria-label="Hoechstpreis"
          aria-valuemin={min}
          aria-valuemax={max}
          aria-valuenow={maxValue}
          title={`Max: ${maxValue >= 120 ? "120+" : maxValue} EUR`}
        />
        {/* Hover Labels */}
        {hoverThumb === "min" && (
          <div
            className="absolute -top-6 -translate-x-1/2 rounded bg-[var(--page-bg)] px-1.5 py-0.5 text-xs text-[var(--text-primary)]"
            style={{ left: `${minPercent}%` }}
          >
            {minValue} EUR
          </div>
        )}
        {hoverThumb === "max" && (
          <div
            className="absolute -top-6 -translate-x-1/2 rounded bg-[var(--page-bg)] px-1.5 py-0.5 text-xs text-[var(--text-primary)]"
            style={{ left: `${maxPercent}%` }}
          >
            {maxValue >= 120 ? "120+" : `${maxValue} EUR`}
          </div>
        )}
      </div>
      {/* Min/Max Labels */}
      <div className="flex justify-between text-xs text-[var(--text-secondary)]">
        <span>{min} EUR</span>
        <span>120 EUR+</span>
      </div>
    </div>
  );
}
