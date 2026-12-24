import { useState } from 'react'
import { formatMoney, formatShort } from './format'

export interface Slice {
  key: string | number
  label: string
  value: number
  color: string
}

/** Donut chart drawn with stroke-dasharray circles. */
export function Donut({ slices, centerLabel, centerValue }: { slices: Slice[]; centerLabel: string; centerValue: string }) {
  const r = 70
  const C = 2 * Math.PI * r
  const total = slices.reduce((s, x) => s + x.value, 0)
  const gap = slices.length > 1 ? 2 : 0
  let offset = 0
  return (
    <div className="donut">
      <svg viewBox="0 0 180 180" role="img" aria-label={`${centerLabel} ${centerValue}`}>
        <circle cx="90" cy="90" r={r} fill="none" stroke="var(--border)" strokeWidth="22" />
        <g transform="rotate(-90 90 90)">
          {total > 0 &&
            slices.map((s) => {
              const len = (s.value / total) * C
              const el = (
                <circle
                  key={s.key}
                  cx="90"
                  cy="90"
                  r={r}
                  fill="none"
                  stroke={s.color}
                  strokeWidth="22"
                  strokeDasharray={`${Math.max(0, len - gap)} ${C}`}
                  strokeDashoffset={-offset}
                />
              )
              offset += len
              return el
            })}
        </g>
      </svg>
      <div className="donut-center">
        <span className="muted">{centerLabel}</span>
        <strong>{centerValue}</strong>
      </div>
    </div>
  )
}

export interface BarSeries {
  color: string
  label: string
  values: number[]
}

/** Grouped vertical bars. Tap a column to see its values. */
export function Bars({ labels, series, height = 160, labelEvery = 1 }: { labels: string[]; series: BarSeries[]; height?: number; labelEvery?: number }) {
  const [sel, setSel] = useState<number | null>(null)
  const n = labels.length
  const max = Math.max(1, ...series.flatMap((s) => s.values))
  const colW = 100 / n
  const innerW = colW * 0.72
  const barW = innerW / series.length
  const chartH = 100
  return (
    <div className="bars">
      <div className="bars-tip" aria-live="polite">
        {sel != null ? (
          <>
            <strong>{labels[sel]}</strong>
            {series.map((s) => (
              <span key={s.label} style={{ color: s.color }}>
                {s.label}: {formatMoney(s.values[sel])}
              </span>
            ))}
          </>
        ) : (
          <span className="muted">Cao nhất {formatShort(max)} · chạm cột để xem</span>
        )}
      </div>
      <svg viewBox={`0 0 100 ${chartH}`} preserveAspectRatio="none" style={{ height }} role="img" aria-label="Biểu đồ cột">
        {[0.25, 0.5, 0.75].map((g) => (
          <line key={g} x1="0" x2="100" y1={chartH * g} y2={chartH * g} stroke="var(--border)" strokeWidth="0.3" vectorEffect="non-scaling-stroke" />
        ))}
        {labels.map((_, i) => (
          <g key={i} onClick={() => setSel(sel === i ? null : i)} style={{ cursor: 'pointer' }}>
            <rect x={i * colW} y="0" width={colW} height={chartH} fill={sel === i ? 'var(--border)' : 'transparent'} opacity="0.5" />
            {series.map((s, si) => {
              const h = (s.values[i] / max) * (chartH - 4)
              return (
                <rect
                  key={si}
                  x={i * colW + (colW - innerW) / 2 + si * barW}
                  y={chartH - h}
                  width={Math.max(barW - 0.4, 0.4)}
                  height={h}
                  rx={Math.min(1.2, barW / 3)}
                  fill={s.color}
                />
              )
            })}
          </g>
        ))}
      </svg>
      <div className="bars-labels">
        {labels.map((l, i) => (
          <span key={i} style={{ width: colW + '%' }}>
            {i % labelEvery === 0 || i === n - 1 ? l : ''}
          </span>
        ))}
      </div>
    </div>
  )
}
