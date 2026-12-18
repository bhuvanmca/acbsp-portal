'use client';

import { useState } from 'react';

// Single-series horizontal bar chart (0..max). One hue (the accent), values in text ink,
// hover/focus tooltip per bar. Pair it with a table so the numbers are also readable as text.
export function BarChart({ items, max = 100, unit = '%', ariaLabel, seriesLabel = 'Score' }) {
  const [hover, setHover] = useState(null);
  return (
    <figure aria-label={ariaLabel} className="space-y-2.5">
      {items.map((it, i) => {
        const v = it.value;
        const w = v === null || v === undefined ? 0 : Math.max(0, Math.min(100, (v / max) * 100));
        return (
          <div
            key={it.label}
            className="relative grid grid-cols-[minmax(7rem,14rem)_1fr_3.5rem] items-center gap-3"
            onMouseEnter={() => setHover(i)}
            onMouseLeave={() => setHover(null)}
            onFocus={() => setHover(i)}
            onBlur={() => setHover(null)}
            tabIndex={0}
          >
            <span className="truncate text-sm text-ink" title={it.label}>{it.label}</span>
            <span className="relative h-5 rounded-r bg-track">
              <span
                className={`absolute inset-y-0 left-0 rounded-r-[4px] bg-accent transition-opacity ${hover !== null && hover !== i ? 'opacity-50' : ''}`}
                style={{ width: `${w}%` }}
              />
              {hover === i && (
                <span role="tooltip" className="absolute -top-9 left-0 z-10 whitespace-nowrap rounded-md bg-navy-900 px-2.5 py-1 text-xs text-white shadow-lg" style={{ left: `${Math.min(w, 70)}%` }}>
                  <strong>{it.label}</strong> · {seriesLabel}: {v === null || v === undefined ? 'no score yet' : `${v}${unit}`}{it.note ? ` · ${it.note}` : ''}
                </span>
              )}
            </span>
            <span className="text-right text-sm font-semibold tabular-nums text-ink">{v === null || v === undefined ? '—' : `${v}${unit}`}</span>
          </div>
        );
      })}
    </figure>
  );
}
