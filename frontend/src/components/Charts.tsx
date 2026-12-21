import type {ModelMetric, ZoneRow} from '../types/pilot'
import {slotTime} from '../utils/format'

export function DemandTimelineChart({
  series,
  comparisonSeries,
  previousSeries,
  slot,
  rain,
  onSelect,
}: {
  series: number[]
  comparisonSeries: number[]
  previousSeries: number[]
  slot: number
  rain: boolean
  onSelect: (index: number) => void
}) {
  const maxVal = Math.max(1, ...series, ...comparisonSeries, ...previousSeries)
  return (
    <div className="timeline-chart" role="group" aria-label="Evening demand replay timeline">
      <div className="timeline-bars">
        {series.map((val, i) => {
          const isActive = i === slot
          const hPct = Math.max(12, Math.round((val / maxVal) * 100))
          const prevPct = Math.max(10, Math.round((previousSeries[i] / maxVal) * 100))
          const altPct = Math.max(10, Math.round((comparisonSeries[i] / maxVal) * 100))
          return (
            <button
              key={i}
              type="button"
              className={`timeline-slot ${isActive ? 'is-active' : ''}`}
              aria-pressed={isActive}
              title={`${slotTime(i)} IST · Forecast ${val} · Prev ${previousSeries[i]} · ${rain ? 'Dry' : 'Rain'} ${comparisonSeries[i]}`}
              onClick={() => onSelect(i)}
            >
              <span className="bar-track">
                <span className="bar-ghost" style={{height: `${altPct}%`}} />
                <span className="bar-fill" style={{height: `${hPct}%`}} />
                <span className="bar-prev-mark" style={{bottom: `${prevPct}%`}} />
              </span>
              <span className="bar-val">{val}</span>
              <span className="bar-time">{slotTime(i)}</span>
            </button>
          )
        })}
      </div>
      <div className="timeline-legend">
        <span><i className="dot-primary" />{rain ? 'Rain forecast' : 'Dry forecast'}</span>
        <span><i className="dot-ghost" />{rain ? 'Dry baseline' : 'Rain scenario'}</span>
        <span><i className="dot-prev" />Previous 15 min</span>
      </div>
    </div>
  )
}

export function ModelErrorChart({metrics}: {metrics: ModelMetric[]}) {
  const sorted = [...metrics].sort((a, b) => a.mae - b.mae)
  const maxRmse = Math.max(...sorted.map(m => m.rmse), 1)
  const baseline = sorted.find(m => m.model === 'Historical mean')

  return (
    <div className="error-bars">
      {sorted.map((m, idx) => {
        const isWinner = idx === 0
        const delta = baseline ? ((1 - m.mae / baseline.mae) * 100) : 0
        return (
          <div key={m.model} className={`error-row ${isWinner ? 'is-best' : ''}`}>
            <div className="error-meta">
              <span className="error-name">
                {m.model}
                {isWinner && <em className="pill-teal">Best MAE</em>}
              </span>
              <span className="error-nums">
                <strong>MAE {m.mae.toFixed(3)}</strong>
                <span>RMSE {m.rmse.toFixed(3)}</span>
                {m.model !== 'Historical mean' && (
                  <span className={delta > 0 ? 'delta-good' : 'delta-bad'}>
                    {delta > 0 ? `−${delta.toFixed(1)}%` : `+${Math.abs(delta).toFixed(1)}%`}
                  </span>
                )}
              </span>
            </div>
            <div className="error-track" aria-hidden="true">
              <div className="error-rmse" style={{width: `${(m.rmse / maxRmse) * 100}%`}} />
              <div className="error-mae" style={{width: `${(m.mae / maxRmse) * 100}%`}} />
            </div>
          </div>
        )
      })}
      <div className="timeline-legend">
        <span><i className="dot-primary" />MAE (avg miss / interval)</span>
        <span><i className="dot-rmse" />RMSE (large-miss sensitivity)</span>
      </div>
    </div>
  )
}

export function RainSensitivityChart({
  rows,
  selected,
  onSelect,
}: {
  rows: ZoneRow[]
  selected: string
  onSelect: (zone: string) => void
}) {
  const top = [...rows]
    .sort((a, b) => (b.rainValue - b.dryValue) - (a.rainValue - a.dryValue))
    .slice(0, 6)
  const maxVal = Math.max(1, ...top.map(r => Math.max(r.dryValue, r.rainValue)))

  return (
    <div className="rain-chart">
      {top.map(r => {
        const diff = r.rainValue - r.dryValue
        const pct = r.dryValue > 0 ? Math.round((diff / r.dryValue) * 100) : 0
        return (
          <button
            type="button"
            key={r.name}
            className={`rain-row ${r.name === selected ? 'is-selected' : ''}`}
            onClick={() => onSelect(r.name)}
          >
            <div className="rain-label">
              <span>{r.name}</span>
              <span className="mono">{diff >= 0 ? `+${diff}` : diff} ({pct >= 0 ? `+${pct}%` : `${pct}%`})</span>
            </div>
            <div className="dual-bar">
              <div className="dual-dry" style={{width: `${(r.dryValue / maxVal) * 100}%`}} />
              <div className="dual-wet" style={{width: `${(r.rainValue / maxVal) * 100}%`}} />
            </div>
          </button>
        )
      })}
      <div className="timeline-legend">
        <span><i className="dot-primary" />Dry forecast</span>
        <span><i className="dot-rain" />Rain forecast</span>
      </div>
    </div>
  )
}
