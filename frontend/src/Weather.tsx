import { useState, useEffect } from 'react'
type Reading = {
  time: string
  temperature_2m: number
  relative_humidity_2m: number
  precipitation: number
  wind_speed_10m: number
}
export function Weather({ setRain }: { setRain: (wet: boolean) => void }) {
  const [reading, show] = useState<Reading>()
  const [failed, fail] = useState(false)
  const [attempt, retry] = useState(0)
  useEffect(() => {
    let active = true
    async function update() {
      try {
        const r = await fetch(
          'https://api.open-meteo.com/v1/forecast?latitude=13.054&longitude=80.2494&current=temperature_2m,precipitation,relative_humidity_2m,wind_speed_10m&timezone=Asia%2FKolkata',
          { signal: AbortSignal.timeout(9000) },
        )
        if (!r.ok) throw Error()
        const { current: w } = await r.json()
        if (
          !w?.time ||
          ![w.temperature_2m, w.precipitation, w.wind_speed_10m, w.relative_humidity_2m].every(
            Number.isFinite,
          )
        )
          throw Error()
        if (active) {
          show(w)
          fail(false)
        }
      } catch {
        if (active) fail(true)
      }
    }
    const first = setTimeout(update, 50)
    const timer = setInterval(update, 900000)
    return () => {
      active = false
      clearTimeout(first)
      clearInterval(timer)
    }
  }, [attempt])
  return (
    <aside className="weather-card ">
      <div>
        <strong>Chennai weather</strong> ·{' '}
        <a href="https://open-meteo.com/" target="_blank" rel="noreferrer">
          Open-Meteo ↗
        </a>
      </div>
      {failed ? (
        <button
          onClick={() => {
            fail(false)
            retry(attempt + 1)
          }}
        >
          Weather unavailable · Retry
        </button>
      ) : reading ? (
        <>
          <b>{reading.temperature_2m}°C</b>
          <span>{reading.relative_humidity_2m}% humidity</span>
          <span>{reading.wind_speed_10m} km/h wind</span>
          <span>{reading.precipitation} mm / 15 min</span>
          <small>{reading.time.replace('T', ' ')} IST</small>
          <button onClick={() => setRain(reading.precipitation > 0)}>
            Apply {reading.precipitation > 0 ? 'rain' : 'dry'} to replay
          </button>
        </>
      ) : (
        <span>Checking conditions…</span>
      )}
    </aside>
  )
}
