import { useEffect, useState } from 'react'
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import type { Panel } from './atlas'
gsap.registerPlugin(ScrollTrigger)
const stages = [
  'Synthetic requests',
  'Kafka / KRaft replay',
  'HDFS + Parquet',
  'H3 spatial indexing',
  'Spark batch + streaming',
  'Count regression',
  'PostGIS + API',
]
const notes = [
  'Generate quarter-hour counts with neighbourhood effects and shocks. The target generator emits individual request IDs.',
  'Partition requests by pickup cell. Keep event time separate from arrival time.',
  'Archive immutable events by date. Rebuild training windows on the batch branch.',
  'Assign latitude and longitude to a resolution-eight cell before aggregation.',
  'Track a proposed five-minute lateness allowance. Drop duplicate IDs before updating a window.',
  'Score the next interval using only counts available at issue time.',
  'Publish keyed aggregates and expose read-only results. This animation illustrates the design.',
]
export function Pipeline() {
  const [step, set] = useState(0)
  useEffect(() => {
    const triggers = stages.map((_, i) =>
      ScrollTrigger.create({
        trigger: '#phase' + i,
        start: 'top 65%',
        onEnter: () => set(i),
        onEnterBack: () => set(i),
      }),
    )
    return () => triggers.forEach((t) => t.kill())
  }, [])
  return (
    <section className="pipeline">
      <div className="rail">
        <small>TARGET BIG-DATA STACK / SCHEMATIC</small>
        <h2>Follow a request.</h2>
        <svg viewBox="0 0 560 230">
          {['M20 112H90L170 54H386L465 112H535', 'M20 112H90L170 170H386L465 112H535'].map((path, i) => (
            <g key={path}>
              <path d={path} stroke={i ? '#4b89dc' : '#e5a93b'} fill="none" />
              {[0, 1, 2].map((k) => (
                <circle key={k} r="5" fill={i ? '#4b89dc' : '#e5a93b'}>
                  <animateMotion path={path} dur="4s" begin={-k * 1.3 + 's'} repeatCount="indefinite" />
                </circle>
              ))}
            </g>
          ))}
          <text x="175" y="34">
            BATCH / OFFLINE
          </text>
          <text x="138" y="209">
            STREAM / EVENT TIME
          </text>
          <path d="M345 140v48" stroke="white" strokeDasharray="4 2" />
          <text x="310" y="134">
            −5 MIN
          </text>
          <circle r="5" fill="#ff4d2d">
            <animateMotion path="M170 184H345" dur="2s" repeatCount="indefinite" />
            <animate attributeName="opacity" values="1;1;0" dur="2s" repeatCount="indefinite" />
          </circle>
          <text x="179" y="114">
            DROP REPEATED ID
          </text>
          <circle cx={20 + step * 85} cy="112" r="9" fill="none" stroke="#ff4d2d" />
        </svg>
        <strong>
          0{step + 1} / {stages[step]}
        </strong>
      </div>
      <div>
        {stages.map((s, i) => (
          <article className={i === step ? 'active' : ''} key={s} id={'phase' + i}>
            <small>
              0{i + 1} · {[0, 3, 5, 6].includes(i) ? 'PILOT LIVE' : 'TARGET'}
            </small>
            <h3>{s}</h3>
            <p>{notes[i]}</p>
          </article>
        ))}
      </div>
    </section>
  )
}

export function Ops({ p }: { p: Panel }) {
  const [os, set] = useState(0),
    [status, report] = useState('Checking…'),
    [copied, copy] = useState('')
  async function inspect() {
    const start = performance.now()
    for (const [name, fn] of [
      [
        'FastAPI',
        async () => {
          const r = await fetch('/api/pilot', { cache: 'no-store', signal: AbortSignal.timeout(5000) })
          return r.json()
        },
      ],
      [
        'Direct Supabase',
        async () => {
          const { url, key } = await (await fetch('/cloud.json')).json()
          return Object.fromEntries(
            await Promise.all(
              ['locations', 'forecasts', 'model_metrics'].map(async (t) => [
                t,
                await (
                  await fetch(url + '/rest/v1/' + t, {
                    headers: { apikey: key },
                    signal: AbortSignal.timeout(4000),
                  })
                ).json(),
              ]),
            ),
          )
        },
      ],
      ['Bundled offline', async () => (await fetch('/pilot.json')).json()],
    ] as const) {
      try {
        const d = await fn()
        if (!Array.isArray(d.forecasts)) continue
        report(
          [
            d.source || name,
            Math.round(performance.now() - start) + ' ms elapsed',
            d.locations.length + ' zones',
            d.forecasts.length + ' forecasts',
            d.model_metrics.length + ' models',
          ].join(' · '),
        )
        return
      } catch {
        continue
      }
    }
    report('Unavailable')
  }
  useEffect(() => {
    void inspect()
  }, [])
  const py = os ? 'py -3.11' : 'python3'
  const cmds = [
    os === 1
      ? 'npm.cmd --prefix frontend ci; npm.cmd --prefix frontend run dev'
      : 'npm --prefix frontend ci && npm --prefix frontend run dev',
    py + ' -m uvicorn backend.app.main:app',
    py + ' src/chennaipulse/training/pilot.py',
    'psql ' + (os ? '$env:DATABASE_URL' : '"$DATABASE_URL"') + ' -f sql/001_pilot.sql',
  ]
  return (
    <section id="ops">
      <small>OPERATIONS / PILOT LIVE</small>
      <h2>Reproduce the study.</h2>
      <p>
        Install backend/requirements.txt in a Python virtual environment before training or starting the
        API. The legacy API is inspected independently. The lab reads version {p.study.version} from
        bundled JSON. It never mixes the two runs.
      </p>
      <button onClick={inspect}>Probe API ↻</button> <output>{status}</output>
      <div className="controls">
        {['macOS / Linux', 'Windows PowerShell', 'Docker · future'].map((s, i) => (
          <button key={s} aria-pressed={os === i} onClick={() => set(i)}>
            {s}
          </button>
        ))}
      </div>
      {os === 2 ? (
        <p>Planned containers for Kafka, Spark and HDFS. No Compose deployment yet.</p>
      ) : (
        cmds.map((cmd, i) => (
          <div className="command" key={cmd}>
            <small>{['React', 'FastAPI', 'Training', 'Empty database'][i]}</small>
            <code>{cmd}</code>
            <button
              onClick={async () => {
                try {
                  await navigator.clipboard.writeText(cmd)
                  copy(cmd)
                } catch {
                  copy('')
                }
              }}
            >
              {copied === cmd ? 'Copied' : 'Copy'}
            </button>
          </div>
        ))
      )}
      <p>14-week plan · milestones by phase, not calendar progress</p>
      <div className="weeks">
        {[
          'Scope',
          'Profiles',
          'Spatial',
          'Pilot',
          'React',
          'Intervals',
          'Audit',
          'Kafka',
          'HDFS',
          'Spark',
          'MLlib',
          'Airflow',
          'Superset',
          'Review',
        ].map((s, i) => (
          <span key={s} className={i < 7 ? 'active' : ''}>
            {i + 1} / {s}
            <br />
            {i < 7 ? 'Delivered' : 'Planned'}
          </span>
        ))}
      </div>
    </section>
  )
}
