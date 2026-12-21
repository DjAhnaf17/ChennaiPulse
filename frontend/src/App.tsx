import {useEffect, useMemo, useState} from 'react'
import {ForecastDashboard} from './components/ForecastDashboard'
import {Footer, Header} from './components/HeaderFooter'
import {LandingPage} from './components/LandingPage'
import {ResearchView} from './components/ResearchView'
import type {AppView, BoundariesMap, PilotData, VehicleFilter} from './types/pilot'
import {buildZoneRows, filterForecasts, isValidPilotData, SLOT_COUNT, slotLabel, sumField} from './utils/format'

async function fetchJson<T>(url: string, key?: string): Promise<T> {
  const response = await fetch(url, {
    headers: key ? {apikey: key} : undefined,
    signal: AbortSignal.timeout(7000),
  })
  if (!response.ok) throw new Error(`HTTP ${response.status} for ${url}`)
  return response.json() as Promise<T>
}

function resolveView(hash: string): AppView {
  if (hash === '#forecast') return 'forecast'
  if (hash === '#research') return 'research'
  return 'home'
}

export function App() {
  const [data, setData] = useState<PilotData | null>(null)
  const [boundaries, setBoundaries] = useState<BoundariesMap>({})
  const [source, setSource] = useState('Loading…')
  const [vehicle, setVehicle] = useState<VehicleFilter>('All')
  const [rain, setRain] = useState(false)
  const [slot, setSlot] = useState(4)
  const [selected, setSelected] = useState('Central')
  const [playing, setPlaying] = useState(false)
  const [hash, setHash] = useState(location.hash)

  const view = resolveView(hash)

  useEffect(() => {
    const onHash = () => {
      const next = location.hash
      setHash(next)
      setPlaying(false)
      if (!next || next === '#home' || next === '#forecast' || next === '#research') {
        window.scrollTo({top: 0, behavior: 'auto'})
      } else {
        window.requestAnimationFrame(() => {
          document.getElementById(next.slice(1))?.scrollIntoView({behavior: 'smooth'})
        })
      }
    }
    window.addEventListener('hashchange', onHash)
    return () => window.removeEventListener('hashchange', onHash)
  }, [])

  useEffect(() => {
    if (!playing) return
    const timer = window.setInterval(() => setSlot(i => (i + 1) % SLOT_COUNT), 1800)
    return () => window.clearInterval(timer)
  }, [playing])

  useEffect(() => {
    let active = true

    async function load() {
      const cells = await fetchJson<BoundariesMap>('/cells.json')
      if (!active) return
      setBoundaries(cells)

      const sample = await fetchJson<PilotData>('/pilot.json')
      if (!active) return
      setData(sample)

      try {
        try {
          const apiResult = await fetchJson<PilotData>('/api/pilot')
          if (active && isValidPilotData(apiResult, cells)) {
            setData(apiResult)
            setSource(apiResult.source || 'Supabase via FastAPI')
            return
          }
        } catch {
          // Standalone Vite preview without FastAPI falls through to direct read-only Supabase.
        }

        const cloud = await fetchJson<{url: string; key: string}>('/cloud.json')
        const [locations, forecasts, model_metrics] = await Promise.all(
          ['locations', 'forecasts', 'model_metrics'].map(table =>
            fetchJson(`${cloud.url.replace(/\/$/, '')}/rest/v1/${table}`, cloud.key),
          ),
        )
        const remote = {locations, forecasts, model_metrics}
        if (!isValidPilotData(remote, cells)) throw new Error('Invalid remote payload')
        if (active) {
          setData({...remote, winner: sample.winner})
          setSource('Supabase')
        }
      } catch {
        if (active) setSource('Saved sample')
      }
    }

    load().catch(() => {
      if (active) setSource('Could not load pilot')
    })

    return () => {
      active = false
    }
  }, [])

  const computed = useMemo(() => {
    if (!data) return null
    const rows = buildZoneRows(data, slot, vehicle, rain)
    const series = Array.from({length: SLOT_COUNT}, (_, i) =>
      sumField(filterForecasts(data.forecasts, i, vehicle, rain), 'forecast'),
    )
    const altSeries = Array.from({length: SLOT_COUNT}, (_, i) =>
      sumField(filterForecasts(data.forecasts, i, vehicle, !rain), 'forecast'),
    )
    const previousSeries = Array.from({length: SLOT_COUNT}, (_, i) =>
      sumField(filterForecasts(data.forecasts, i, vehicle, rain), 'previous'),
    )
    const rainImpact =
      sumField(filterForecasts(data.forecasts, slot, vehicle, true), 'forecast') -
      sumField(filterForecasts(data.forecasts, slot, vehicle, false), 'forecast')
    const winner =
      data.winner ||
      [...data.model_metrics].sort((a, b) => a.mae - b.mae)[0]?.model ||
      'Random forest'
    return {rows, series, altSeries, previousSeries, rainImpact, winner}
  }, [data, slot, vehicle, rain])

  function navigate(nextHash: string) {
    setHash(nextHash)
    setPlaying(false)
  }

  if (!data || !computed) {
    return (
      <main className="loading-screen">
        <div className="loading-card glass-card">
          <div className="spinner" aria-hidden="true" />
          <strong>ChennaiPulse</strong>
          <small>{source}</small>
        </div>
      </main>
    )
  }

  return (
    <div className="shell">
      <div className="ambient ambient-teal" aria-hidden="true" />
      <div className="ambient ambient-blue" aria-hidden="true" />
      <div className="ambient ambient-amber" aria-hidden="true" />

      <div className="container">
        <Header view={view} source={source} onNavigate={navigate} />

        <main>
          {view === 'home' && (
            <LandingPage
              rows={computed.rows}
              boundaries={boundaries}
              selected={selected}
              pick={setSelected}
              vehicle={vehicle}
              setVehicle={setVehicle}
              rain={rain}
              setRain={setRain}
              predictedTotal={computed.series[slot]}
              rainImpact={computed.rainImpact}
              label={slotLabel(slot)}
              metrics={data.model_metrics}
              winner={computed.winner}
            />
          )}

          {view === 'forecast' && (
            <ForecastDashboard
              rows={computed.rows}
              boundaries={boundaries}
              selected={selected}
              pick={setSelected}
              vehicle={vehicle}
              setVehicle={setVehicle}
              rain={rain}
              setRain={setRain}
              slot={slot}
              setSlot={setSlot}
              playing={playing}
              setPlaying={setPlaying}
              series={computed.series}
              altSeries={computed.altSeries}
              previousSeries={computed.previousSeries}
              rainImpact={computed.rainImpact}
              winner={computed.winner}
            />
          )}

          {view === 'research' && (
            <ResearchView metrics={data.model_metrics} winner={computed.winner} />
          )}
        </main>

        <Footer />
      </div>
    </div>
  )
}
