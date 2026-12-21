import {Weather, Drivers} from './Mobility'
import type {BoundariesMap, VehicleFilter, ZoneRow} from '../types/pilot'
import {escapeCsvCell, formatSigned, PILOT_DATE, slotLabel, slotTime} from '../utils/format'
import {DemandTimelineChart, RainSensitivityChart} from './Charts'
import {DownloadIcon, PauseIcon, PlayIcon, RainIcon, SunIcon} from './Icons'
import {MapPanel} from './MapPanel'

type ForecastDashboardProps = {
  rows: ZoneRow[]
  boundaries: BoundariesMap
  selected: string
  pick: (zone: string) => void
  vehicle: VehicleFilter
  setVehicle: (v: VehicleFilter) => void
  rain: boolean
  setRain: (r: boolean) => void
  slot: number
  setSlot: (i: number) => void
  playing: boolean
  setPlaying: (p: boolean) => void
  series: number[]
  altSeries: number[]
  previousSeries: number[]
  rainImpact: number
  winner: string
}

export function ForecastDashboard({
  rows,
  boundaries,
  selected,
  pick,
  vehicle,
  setVehicle,
  rain,
  setRain,
  slot,
  setSlot,
  playing,
  setPlaying,
  series,
  altSeries,
  previousSeries,
  rainImpact,
  winner,
}: ForecastDashboardProps) {
  const current = rows.find(r => r.name === selected) ?? rows[0]
  const label = slotLabel(slot)
  const predictedNow = series[slot]
  const prevNow = previousSeries[slot]
  const deltaFromPrev = predictedNow - prevNow
  const maxZoneVal = Math.max(1, rows[0]?.value ?? 1)

  function exportCsv() {
    const header = ['zone', 'h3_cell', 'start_ist', 'vehicle', 'weather', 'previous', 'forecast', 'dry_forecast', 'rain_forecast', 'model', 'synthetic']
    const lines = [
      header.join(','),
      ...rows.map(r =>
        [
          r.name,
          r.cell,
          `${PILOT_DATE} ${slotTime(slot)}`,
          vehicle,
          rain ? 'Rain' : 'Dry',
          r.previous,
          r.value,
          r.dryValue,
          r.rainValue,
          winner,
          true,
        ]
          .map(escapeCsvCell)
          .join(','),
      ),
    ]
    const blob = new Blob([lines.join('\n')], {type: 'text/csv;charset=utf-8'})
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `ChennaiPulse-${slotTime(slot).replace(':', '')}-${vehicle.toLowerCase()}-${rain ? 'rain' : 'dry'}.csv`
    a.click()
    window.setTimeout(() => URL.revokeObjectURL(url), 1000)
  }

  return (
    <div className="dashboard">
      <section className="dash-head">
        <div>
          <span className="section-kicker">14 DEC 2026 · CHENNAI · IST · {winner.toUpperCase()}</span>
          <h1>Ride forecast</h1>
        </div>

        <div className="filters">
          <div className="seg-group" role="group" aria-label="Vehicle type filter">
            {(['All', 'Auto', 'Cab'] as VehicleFilter[]).map(v => (
              <button
                key={v}
                type="button"
                aria-pressed={vehicle === v}
                onClick={() => setVehicle(v)}
              >
                {v}
              </button>
            ))}
          </div>
          <button
            type="button"
            className={`weather-toggle ${rain ? 'is-rain' : ''}`}
            aria-label="Rain scenario"
            aria-pressed={rain}
            onClick={() => setRain(!rain)}
          >
            {rain ? <RainIcon size={15} /> : <SunIcon size={15} />}
            <span>{rain ? 'Rain' : 'Dry'}</span>
          </button>
          <button type="button" className="btn-secondary btn-sm" onClick={exportCsv}>
            <DownloadIcon size={15} />
            <span>Export CSV</span>
          </button>
        </div>
      </section>

      <Weather setRain={setRain}/>
      <Drivers {...{rows,pick,vehicle,label,rain}}/>
      <div className="stats">
        <article className="glass-card stat-card is-primary">
          <small>Forecast · {label}</small>
          <b>{predictedNow}</b>
          <span className="stat-sub">{formatSigned(deltaFromPrev)} vs previous interval</span>
        </article>
        <article className="glass-card stat-card">
          <small>Previous 15 min</small>
          <b>{prevNow}</b>
          <span className="stat-sub">Observed lag input</span>
        </article>
        <article className="glass-card stat-card">
          <small>Busiest zone</small>
          <b>{rows[0].name}</b>
          <span className="stat-sub">{rows[0].value} predicted rides</span>
        </article>
        <article className="glass-card stat-card is-selected-stat">
          <small>{current.name}</small>
          <b>{current.value} rides</b>
          <span className="stat-sub">
            Dry {current.dryValue} → Rain {current.rainValue} ({formatSigned(current.rainValue - current.dryValue)})
          </span>
        </article>
      </div>

      <div className="dash-grid">
        <article className="glass-card map-card">
          <div className="card-head">
            <div>
              <strong>Vehicle demand by zone</strong>
              <small>Select a vehicle marker to inspect predicted requests</small>
            </div>
            <button
              type="button"
              className="btn-secondary btn-sm"
              onClick={() => setPlaying(!playing)}
            >
              {playing ? <PauseIcon size={14} /> : <PlayIcon size={14} />}
              <span>{playing ? 'Pause' : 'Play replay'}</span>
            </button>
          </div>

          <MapPanel vehicle={vehicle}
            rows={rows}
            boundaries={boundaries}
            selected={selected}
            pick={pick}
            rain={rain}
          />

          <div className="replay-wrap">
            <div className="card-head tight">
              <strong>Evening replay (17:00 – 19:00 IST)</strong>
              <small>Select any 15-minute slot</small>
            </div>
            <DemandTimelineChart
              series={series}
              comparisonSeries={altSeries}
              previousSeries={previousSeries}
              slot={slot}
              rain={rain}
              onSelect={idx => {
                setPlaying(false)
                setSlot(idx)
              }}
            />
          </div>
        </article>

        <article className="glass-card ranking-card">
          <div className="card-head tight">
            <strong>Zone ranking</strong>
            <small>Rides ↓</small>
          </div>
          <div className="ranking-list">
            {rows.map((r, idx) => (
              <button
                type="button"
                className="row"
                key={r.name}
                onClick={() => pick(r.name)}
                aria-pressed={r.name === selected}
              >
                <span className="rank-num">{idx + 1}</span>
                <span className="rank-name">{r.name}</span>
                <span className="rank-bar">
                  <i style={{width: `${Math.max(6, (r.value / maxZoneVal) * 100)}%`}} />
                </span>
                <span className="rank-val">{r.value}</span>
              </button>
            ))}
          </div>
        </article>
      </div>

      <div className="two-col">
        <article className="glass-card">
          <div className="card-head tight">
            <strong>Rain scenario · {formatSigned(rainImpact)} rides</strong>
            <span className={`state-badge ${rainImpact > 0 ? 'next' : 'pilot'}`}>
              {rain ? 'Viewing Rain' : 'Viewing Dry'}
            </span>
          </div>
          <p className="panel-note">
            Sensitivity comparison for {label} IST holding previous observed demand fixed. Orange
            highlights <strong>{selected}</strong>. Because this pilot uses synthetic counts and
            simulated rainfall, treat rain uplift as a scenario test rather than real monsoon impact.
          </p>
        </article>

        <article className="glass-card">
          <div className="card-head tight">
            <strong>Top rain-sensitive zones</strong>
            <small>Rain vs dry uplift</small>
          </div>
          <RainSensitivityChart rows={rows} selected={selected} onSelect={pick} />
        </article>
      </div>
    </div>
  )
}
