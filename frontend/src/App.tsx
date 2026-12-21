import { useEffect, useState, useRef, lazy, Suspense, useMemo } from 'react'
import { motion, AnimatePresence, MotionConfig } from 'framer-motion'
import Lenis from 'lenis'
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import {
  type Panel,
  type Scenario,
  type Row,
  transfer,
  rowsOf,
  read,
  initial,
  modes,
  models,
  fmt,
  time,
  stamp,
  save,
} from './atlas'
import { Pipeline, Ops } from './Story'
import { Weather } from './Weather'
import { Plot } from './Plot'
import { Research } from './Research'
const Vehicles = lazy(() => import('./Vehicles'))
const City = lazy(() => import('./City'))
const clock = () => new Date().toLocaleTimeString('en-GB', { timeZone: 'Asia/Kolkata' })
function Clock() {
  const [now, set] = useState(clock)
  useEffect(() => {
    const id = setInterval(() => set(clock()), 1000)
    return () => clearInterval(id)
  }, [])
  return <time>{now} IST</time>
}
function Settings({ f, set }: { f: Scenario; set: (v: Scenario) => void }) {
  return (
    <div className="settings">
      <select aria-label="Model" value={f.model} onChange={(e) => set({ ...f, model: +e.target.value })}>
        {models.map((m, i) => (
          <option key={m} value={i}>
            {m}
          </option>
        ))}
      </select>
      <div className="controls">
        {modes.map((m, i) => (
          <button key={i} aria-pressed={f.mode === i} onClick={() => set({ ...f, mode: i })}>
            {m}
          </button>
        ))}
      </div>
      <label>
        Rain · {f.rain < 0 ? 'history' : f.rain + ' mm / 15m'}
        <input
          type="range"
          min="-1"
          max="6"
          value={f.rain}
          onChange={(e) => set({ ...f, rain: +e.target.value })}
        />
      </label>
      <label>
        Event · ×{f.event}
        <input
          type="range"
          min="1"
          max="3"
          step=".1"
          value={f.event}
          onChange={(e) => set({ ...f, event: +e.target.value })}
        />
      </label>
    </div>
  )
}

function Atlas({ p }: { p: Panel }) {
  const [hash, route] = useState(location.hash)
  const [f, set] = useState(initial),
    [g, compare] = useState({ ...initial, rain: 3 })
  const [supply, balance] = useState(1),
    [diff, split] = useState(false)
  const [t, tick] = useState(72),
    [speed, rate] = useState(1),
    [playing, play] = useState(false)
  const [sel, pick] = useState(-1),
    [over, hover] = useState(-1)
  const [fleet, garage] = useState(false)
  const [flat, flatten] = useState(
    () => new URLSearchParams(location.search).has('flat') || navigator.hardwareConcurrency <= 2,
  )
  const prog = useRef(0)
  const lab = hash === '#forecast',
    research = hash === '#research',
    home = !lab && !research
  const rows = useMemo(() => rowsOf(p, t, f, g, supply), [p, t, f, g, supply])
  const total = read(p, t, f),
    selected = rows[sel],
    hit = rows[over],
    move = transfer(rows)
  const toggleRain = () => set((v) => ({ ...v, rain: v.rain > 0 ? 0 : 3 }))
  useEffect(() => {
    function nav() {
      garage(false)
      route(location.hash)
      pick(-1)
      hover(-1)
      play(false)
      prog.current = 0
      window.scrollTo(0, 0)
    }
    function key(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        pick(-1)
        hover(-1)
        return
      }
      if (
        e.altKey ||
        e.metaKey ||
        e.ctrlKey ||
        location.hash === '#research' ||
        (e.target as HTMLElement)?.matches('input,select,textarea')
      )
        return
      if (e.key === ' ') {
        if ((e.target as HTMLElement).matches('button:focus-visible')) return
        e.preventDefault()
        play((v) => !v)
      }
      if (e.key.toLowerCase() === 'r') toggleRain()
      if (['1', '2', '3'].includes(e.key)) set((v) => ({ ...v, mode: +e.key - 1 }))
      if (e.key.startsWith('Arrow') && ['Right', 'Left'].includes(e.key.slice(5))) {
        e.preventDefault()
        tick((v) => (672 + v + (e.key === 'ArrowRight' ? 1 : -1)) % 672)
      }
    }
    window.addEventListener('keydown', key)
    window.addEventListener('hashchange', nav)
    return () => {
      window.removeEventListener('keydown', key)
      window.removeEventListener('hashchange', nav)
    }
  }, [])
  useEffect(() => {
    if (!playing) return
    const id = setInterval(() => tick((v) => (v + 1) % 672), 1200 / speed)
    return () => clearInterval(id)
  }, [playing, speed])
  useEffect(() => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const lenis = new Lenis({
      autoRaf: true,
      anchors: true,
      prevent: (el) => !!el.closest('aside,.scroll'),
    })
    lenis.on('scroll', ScrollTrigger.update)
    const ctx = gsap.context(() => {
      if (home) {
        gsap.from('.headline span', { y: 45, opacity: 0, stagger: 0.09, duration: 0.65 })
        ScrollTrigger.create({
          trigger: '.journey',
          start: 'top top',
          end: 'bottom bottom',
          scrub: true,
          onUpdate: (self) => {
            prog.current = self.progress
          },
        })
      }
    })
    return () => {
      ctx.revert()
      lenis.destroy()
    }
  }, [hash, home])
  function download(csv: boolean) {
    const manifest = {
      version: p.study.version,
      generated: p.study.generated,
      baseCommit: p.study.baseCommit,
      seed: p.study.seed,
      slot: t,
      ist: stamp(t),
      f,
      g,
      diff,
      supply,
      speed,
      selected: sel,
      models,
      modes,
    }
    const entries = rows.map((r) => [
      r.name,
      r.cell,
      stamp(t),
      modes[f.mode],
      models[f.model],
      f.rain,
      f.event,
      r.value,
      r.actual,
      r.supply,
      r.delta,
    ])
    const lines = [
      [
        'zone',
        'cell',
        'IST',
        'mode',
        'model',
        'rain_mm_negative_for_history',
        'event',
        'forecast',
        'actual',
        'supply',
        'A_minus_B',
      ],
      ...entries,
    ]
    save(
      csv ? 'forecast.csv' : 'run.json',
      csv
        ? lines
            .map((line) => line.map((v) => '"' + String(v).replaceAll('"', '""') + '"').join(','))
            .join('\r\n')
        : JSON.stringify(manifest, null, 2),
    )
  }
  const driver = rows
    .map((r) => {
      const [x, y] = r.point.coordinates
      const km = Math.hypot(108.4 * (x - 80.2494), 111.2 * (y - 13.054))
      return { ...r, km, priority: r.value / (1 + km / 5) }
    })
    .sort((a, b) => b.priority - a.priority)
    .slice(0, 3)
  const controls = (
    <div className="controls">
      {modes.map((m, i) => (
        <button key={m} aria-pressed={f.mode === i} onClick={() => set({ ...f, mode: i })}>
          {m}
        </button>
      ))}
      <button aria-pressed={f.rain > 0} onClick={toggleRain}>
        {f.rain > 0 ? 'Rain' : 'Dry'} / R
      </button>
    </div>
  )
  const map = (
    <div className="stage">
      {flat ? (
        <svg className="flat" viewBox="0 0 320 290">
          <path fill="#273748" d="M230 0L200 95L205 155L173 290H320V0Z" />
          {rows.map((r, i) => {
            const x = 158 + (r.point.coordinates[0] - 80.21) * 990,
              y = 149 + (13 - r.point.coordinates[1]) * 1140
            return (
              <g
                key={i}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') pick(i)
                }}
                onClick={() => pick(i)}
                transform={'translate(' + x + ' ' + y + ')'}
              >
                <circle
                  r={4 + Math.min(9, Math.sqrt(r.value) * 0.7)}
                  stroke="#111"
                  fill={lab && diff && r.delta < 0 ? '#4b89dc' : '#ff4d2d'}
                />
                <text y="3" fontSize="8" textAnchor="middle">
                  {i + 1}
                </text>
                <title>{r.name}</title>
              </g>
            )
          })}
        </svg>
      ) : (
        <Suspense fallback={<div className="loading">＋　Plotting 15 stations　＋</div>}>
          {fleet ? (
            <Vehicles
              mode={f.mode}
              fail={() => {
                garage(false)
                flatten(true)
              }}
            />
          ) : (
            <City
              rows={rows}
              selected={sel}
              wet={f.rain < 0 ? p.week[t * 30][3] > 0 : f.rain > 0}
              diff={lab && diff}
              progress={() => prog.current}
              pick={pick}
              hover={hover}
              fail={() => flatten(true)}
            />
          )}
        </Suspense>
      )}
      {!flat && home && (
        <button
          className="fleetToggle"
          onClick={() => {
            hover(-1)
            garage(!fleet)
          }}
        >
          {fleet ? 'Atlas' : 'Vehicles'}
        </button>
      )}
      <button
        className="flatToggle"
        onClick={() => {
          hover(-1)
          garage(false)
          flatten(!flat)
        }}
      >
        {flat ? 'Try 3D' : '2D map'}
      </button>
      {hit && (
        <div className="tooltip" data-id={over}>
          <strong>
            {hit.name} / {hit.role}
          </strong>
          <br />
          {hit.cell}
          <br />
          {fmt(hit.value)} rides · rain Δ {fmt(hit.rainDelta)}
          <br />
          {f.model === 0 ? 'P10–90 ' + fmt(hit.lo) + '–' + fmt(hit.hi) : models[f.model]} · last residual{' '}
          {t ? fmt(hit.residual) : '—'}
        </div>
      )}
    </div>
  )
  const nav = [
    ['home', 'Atlas'],
    ['forecast', 'Forecast lab'],
    ['research', 'Research'],
  ]
  return (
    <MotionConfig reducedMotion="user">
      <header>
        <a className="brand" href="#home">
          <i />
          ChennaiPulse
        </a>
        <nav>
          {nav.map(([k, name], i) => (
            <a href={'#' + k} key={k}>
              {name}
              {[home, lab, research][i] && <motion.b layoutId="nav" />}
            </a>
          ))}
        </nav>
        <Clock />
      </header>
      <main>
        {home && (
          <>
            <div className="journey">
              <div className="sticky">
                {map}
                <div className="readout">
                  <small>INDIA / TN　 ·　 SYNTHETIC PILOT</small>
                  <strong>{Math.round(total.value)} rides</strong>
                  <output>{stamp(t)} IST　 /　15 MIN</output>
                  {controls}
                </div>
              </div>
              <div className="copy">
                <article>
                  <small>01　 /　 MOBILITY ATLAS</small>
                  <h1 className="headline">
                    <span>Chennai,</span>
                    <span>
                      in motion<span className="dot">.</span>
                    </span>
                  </h1>
                  <p>
                    Where might the next ride start? Explore a simulated week of auto and cab requests
                    across fifteen neighbourhoods.
                  </p>
                  <a className="action" href="#forecast">
                    Open forecast lab　↗
                  </a>
                </article>
                <article>
                  <small>02　 /　 RHYTHM</small>
                  <h2>
                    Shops close.
                    <br />
                    Trains arrive.
                  </h2>
                  <p>
                    T. Nagar’s retail surge and Central’s commuter waves create different peaks. Switch
                    vehicle or weather to see how the forecast responds.
                  </p>
                </article>
                <article>
                  <small>03　 /　 GEOGRAPHY</small>
                  <h2>One cell at a time.</h2>
                  <p>
                    Each raised marker represents a resolution-eight H3 cell at a real coordinate.
                    Heights encode requests. The coastline, streets and moving particles are schematic.
                  </p>
                </article>
                <article>
                  <small>04　 /　 EVIDENCE</small>
                  <h2>Test the forecast.</h2>
                  <p>
                    Three synthetic histories. Seven estimators including the hidden-rate oracle. The
                    same held-out intervals for every model.
                  </p>
                  <a href="#research">Read the evidence ↗</a>
                </article>
              </div>
            </div>
            <Weather setRain={(wet) => set({ ...f, rain: wet ? 3 : 0 })} />
            <Pipeline />
            <Ops p={p} />
          </>
        )}
        {research && <Research p={p} />}
        {lab && (
          <div className="lab">
            <small>02 / FORECAST LAB　 ·　 SEED {p.study.seed}　 /　 SYNTHETIC</small>
            <div className="rule">
              <h1>{stamp(t)} IST</h1>
              <strong className="total">{fmt(total.value)} rides</strong>
            </div>
            <div className="controls">
              <button onClick={() => play(!playing)}>{playing ? 'Pause' : 'Play'}</button>
              {[1, 2, 4].map((n) => (
                <button key={n} aria-pressed={speed === n} onClick={() => rate(n)}>
                  {n}×
                </button>
              ))}
              <input
                aria-label="Week interval"
                type="range"
                min="0"
                max="671"
                value={t}
                onChange={(e) => tick(+e.target.value)}
              />
              <button onClick={() => download(true)}>CSV ↓</button>
              <button onClick={() => download(false)}>Run JSON ↓</button>
            </div>
            <div className="labGrid">
              {map}
              <div className="scenario">
                <div className="rule">
                  <strong>A / Forecast</strong>
                  <button aria-pressed={diff} onClick={() => split(!diff)}>
                    Compare A − B
                  </button>
                </div>
                <Settings f={f} set={set} />
                {diff && (
                  <>
                    <strong>B / Reference · {fmt(read(p, t, g).value)}</strong>
                    <Settings f={g} set={compare} />
                    <small>Red = higher in A · blue = lower. Arrow shows proposed transfer.</small>
                  </>
                )}
                <label>
                  Fleet supply ×{supply} of prior requests
                  <input
                    aria-label="Fleet supply"
                    type="range"
                    min=".1"
                    max="2"
                    step=".1"
                    value={supply}
                    onChange={(e) => balance(+e.target.value)}
                  />
                </label>
                <p>
                  {move
                    ? 'Move up to ' +
                      move.amount +
                      ' vehicles from ' +
                      move.from.name +
                      ' → ' +
                      move.to.name
                    : 'No matched surplus and deficit.'}
                </p>
                <small>
                  Linear interpolation of weather scenarios. Surge and fleet ratios are assumptions. One
                  vehicle per request, no travel-time constraint. Historical mean ignores rain.
                </small>
              </div>
            </div>
            <Weather setRain={(wet) => set({ ...f, rain: wet ? 3 : 0 })} />
            <h2>Day profile</h2>
            <Plot p={p} f={f} t={t} set={tick} />
            <h3>Driver shortlist</h3>
            <p>
              From 13.054° N, 80.2494° E. Ranked by expected requests divided by 1 + approximate
              straight-line km / 5. No travel time or traffic data.
            </p>
            {driver.map((r) => (
              <div key={r.idx} className="rule">
                <button onClick={() => pick(r.idx)}>{r.name} ↗</button>
                <output>
                  {fmt(r.km)} km / {fmt(r.value)} requests
                </output>
              </div>
            ))}
            <h2>Zone ledger</h2>
            <div className="scroll">
              <table>
                <thead>
                  <tr>
                    <th>Location</th>
                    <th>Forecast</th>
                    <th>Δ A − B</th>
                    <th>Supply gap</th>
                    <th>Previous</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((r, i) => (
                    <tr key={i}>
                      <td>
                        <button onClick={() => pick(i)}>
                          {i + 1}　{r.name} ↗
                        </button>
                      </td>
                      <td>{fmt(r.value)}</td>
                      <td>{fmt(r.delta)}</td>
                      <td className={r.value > r.supply ? 'hot' : ''}>{fmt(r.value - r.supply)}</td>
                      <td>{r.previous}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
        <footer>
          Space　Play / pause　 ·　 R　Rain　 ·　 1–3　Vehicle　 ·　 ← →　Time　 ·　 Esc　Close
        </footer>
      </main>
      <AnimatePresence>
        {selected && (
          <motion.aside
            aria-label="Zone dossier"
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', damping: 32, stiffness: 280 }}
          >
            <button autoFocus onClick={() => pick(-1)}>
              Close ×
            </button>
            <h2>{selected.name}</h2>
            <code>
              {selected.cell} / {selected.role}
              <br />
              {selected.point.coordinates.slice().reverse().join('° N　')}° E
            </code>
            <h3>
              {fmt(selected.value)} rides / {stamp(t)}
            </h3>
            <Plot p={p} f={f} t={t} set={tick} z={sel} />
            <p>
              Dry → 3 mm · {fmt(selected.rainDelta)} requests ·{' '}
              {fmt(
                (100 * selected.rainDelta) / Math.max(0.01, read(p, t, { ...f, rain: 0 }, sel).value),
              )}
              % change
            </p>
            <p>
              Test MAE {fmt(p.study.slices[selected.name].MAE)} · WAPE{' '}
              {fmt(p.study.slices[selected.name].WAPE)}% · largest miss {fmt(p.study.sparse[sel][4])}{' '}
              rides. Seed 24 Poisson model, both vehicles evaluated separately.
            </p>
          </motion.aside>
        )}
      </AnimatePresence>
    </MotionConfig>
  )
}

export function App() {
  const [p, ready] = useState<Panel>(),
    [error, fail] = useState(false)
  useEffect(() => {
    Promise.all(
      ['pilot_eval', 'week'].map(async (k) => {
        const r = await fetch('/' + k + '.json')
        return r.json()
      }),
    )
      .then(([study, week]) => ready({ study, week }))
      .catch(() => fail(true))
  }, [])
  return p ? (
    <Atlas p={p} />
  ) : (
    <div className="loading">
      {error
        ? 'Study unavailable · reload the bundled data'
        : '＋  Chennai / plotting the survey grid  ＋'}
    </div>
  )
}
