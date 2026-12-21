import {Weather} from './Mobility'
import {useEffect, useState} from 'react'
import type {BoundariesMap, ModelMetric, VehicleFilter, ZoneRow} from '../types/pilot'
import {
  DATA_SOURCES,
  OBJECTIVES,
  PIPELINE_STEPS,
  PREREQUISITES,
  QUICKSTART_TABS,
  ROADMAP_PHASES,
  TECH_STACK,
} from '../utils/content'
import {formatSigned} from '../utils/format'
import {ModelErrorChart} from './Charts'
import {
  ActivityIcon,
  AlertIcon,
  ArrowDown,
  ArrowRight,
  ArrowUpRight,
  CheckIcon,
  CopyIcon,
  CpuIcon,
  LayersIcon,
  MapPinIcon,
  PauseIcon,
  PlayIcon,
  RainIcon,
  RotateIcon,
  SunIcon,
  TerminalIcon,
  TrendingIcon,
} from './Icons'
import {MapPanel} from './MapPanel'

const OBJECTIVE_ICONS = [LayersIcon, ActivityIcon, RainIcon, TrendingIcon, MapPinIcon]

type LandingPageProps = {
  rows: ZoneRow[]
  boundaries: BoundariesMap
  selected: string
  pick: (zone: string) => void
  vehicle: VehicleFilter
  setVehicle: (v: VehicleFilter) => void
  rain: boolean
  setRain: (r: boolean) => void
  predictedTotal: number
  rainImpact: number
  label: string
  metrics: ModelMetric[]
  winner: string
}

export function LandingPage({
  rows,
  boundaries,
  selected,
  pick,
  vehicle,
  setVehicle,
  rain,
  setRain,
  predictedTotal,
  rainImpact,
  label,
  metrics,
  winner,
}: LandingPageProps) {
  const [activeStep, setActiveStep] = useState(0)
  const [flowPlaying, setFlowPlaying] = useState(false)
  const [tabId, setTabId] = useState(QUICKSTART_TABS[0].id)
  const [copiedId, setCopiedId] = useState<string | null>(null)

  useEffect(() => {
    if (!flowPlaying) return
    const timer = window.setInterval(() => {
      setActiveStep(prev => (prev + 1) % PIPELINE_STEPS.length)
    }, 2400)
    return () => window.clearInterval(timer)
  }, [flowPlaying])

  const sortedMetrics = [...metrics].sort((a, b) => a.mae - b.mae)
  const best = sortedMetrics[0]
  const meanBaseline = sortedMetrics.find(m => m.model === 'Historical mean')
  const gainPct = meanBaseline ? (1 - best.mae / meanBaseline.mae) * 100 : 0
  const currentStep = PIPELINE_STEPS[activeStep]
  const activeTab = QUICKSTART_TABS.find(t => t.id === tabId) ?? QUICKSTART_TABS[0]
  const selectedRow = rows.find(r => r.name === selected) ?? rows[0]

  async function copyCommand(id: string, text: string) {
    try {
      await navigator.clipboard.writeText(text)
      setCopiedId(id)
      window.setTimeout(() => setCopiedId(prev => (prev === id ? null : prev)), 1800)
    } catch {
      setCopiedId(null)
    }
  }

  return (
    <div className="landing">
      {/* 1. HERO */}
      <section className="hero">
        <div className="hero-copy">
          <div className="eyebrow">
            <span className="eyebrow-dot" />
            <span>CHENNAI · URBAN MOBILITY · H3 FORECASTING</span>
          </div>
          <h1>
            Where will <br />
            Chennai <em>ride next?</em>
          </h1>
          <p className="hero-lead">
            Explore evening auto and cab demand across 15 Chennai neighbourhoods indexed on H3
            resolution-8 hexagons. Toggle monsoon rain, inspect 15-minute forecasts, and trace the
            full big-data pipeline from generator to dashboard.
          </p>

          <div className="hero-actions">
            <a className="btn-primary" href="#forecast">
              Explore forecast <ArrowUpRight size={17} />
            </a>
            <a
              className="btn-ghost"
              href="#pipeline"
              onClick={e => {
                e.preventDefault()
                document.getElementById('pipeline')?.scrollIntoView({behavior: 'smooth'})
              }}
            >
              See architecture <ArrowDown size={16} />
            </a>
            <a className="btn-text" href="#research">
              How it works <ArrowRight size={15} />
            </a>
          </div>

          <div className="hero-trust">
            <span><CheckIcon size={14} /> Reproducible seed 24</span>
            <span><CheckIcon size={14} /> Keyless vector maps</span>
            <span><CheckIcon size={14} /> Read-only PostGIS API</span>
          </div>
        </div>

        <article className="hero-atlas glass-card">
          <div className="atlas-header-bar">
            <div className="atlas-kpi">
              <small>14 DEC · {label} IST</small>
              <div className="atlas-kpi-val">
                <strong>{predictedTotal}</strong>
                <span>predicted rides</span>
              </div>
              <div className="atlas-kpi-sub">
                {selectedRow?.name}: {selectedRow?.value} · Rain delta{' '}
                <em className={rainImpact >= 0 ? 'accent-amber' : ''}>{formatSigned(rainImpact)}</em>
              </div>
            </div>

            <div className="atlas-controls" role="group" aria-label="Quick preview controls">
              <div className="seg-group">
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
                aria-pressed={rain}
                onClick={() => setRain(!rain)}
              >
                {rain ? <RainIcon size={14} /> : <SunIcon size={14} />}
                <span>{rain ? 'Rain' : 'Dry'}</span>
              </button>
            </div>
          </div>

          <MapPanel vehicle={vehicle}
            rows={rows}
            boundaries={boundaries}
            selected={selected}
            pick={pick}
            compact
            rain={rain}
          />

          <div className="atlas-legend">
            <span className="legend-item"><span className="legend-swatch teal" /> Active zone</span>
            <span className="legend-item"><span className="legend-swatch amber" /> Selected ({selected})</span>
            <span className="legend-hint">Rotate models or switch to zone view</span>
          </div>
        </article>
      </section>

      <Weather setRain={setRain}/>
      {/* 2. KPI STRIP */}
      <section className="kpi-strip" aria-label="Pilot key metrics">
        <article className="kpi-card glass-card">
          <small>STUDY ZONES</small>
          <strong>15</strong>
          <span>H3 resolution-8 cells (~0.74 km²)</span>
        </article>
        <article className="kpi-card glass-card">
          <small>SYNTHETIC INTERVALS</small>
          <strong>241,920</strong>
          <span>12 weeks · 15-min bins · Auto &amp; Cab</span>
        </article>
        <article className="kpi-card glass-card">
          <small>WINNING MODEL ({winner.toUpperCase()})</small>
          <strong className="accent-teal">{best.mae.toFixed(3)}</strong>
          <span>Test MAE · RMSE {best.rmse.toFixed(3)}</span>
        </article>
        <article className="kpi-card glass-card">
          <small>VS HISTORICAL MEAN</small>
          <strong className="accent-amber">−{gainPct.toFixed(1)}%</strong>
          <span>Lower error on {best.samples.toLocaleString('en-US')} test rows</span>
        </article>
      </section>

      {/* 3. PROBLEM & RESEARCH QUESTION */}
      <section className="section-block" id="about">
        <div className="two-col">
          <div className="glass-card story-card">
            <span className="section-kicker">PROBLEM STATEMENT</span>
            <h2>Why Chennai ride demand is hard to balance</h2>
            <p>
              Auto-rickshaw and cab requests across T. Nagar, Central, Koyambedu, Velachery,
              Airport, Tambaram, and the OMR IT corridor swing sharply with office hours, northeast
              monsoon showers, and festivals such as Pongal and Deepavali. Passengers wait in surge
              pockets while idle vehicles linger in neighbouring wards.
            </p>
            <div className="research-quote">
              <small>CENTRAL RESEARCH QUESTION</small>
              <p>
                How accurately can recent interval counts, weather signals, and calendar features
                predict next 15-minute ride requests by H3 cell and vehicle type compared with a
                weekly repeat and historical-mean baseline?
              </p>
            </div>
          </div>

          <div className="glass-card honesty-card">
            <div className="honesty-header">
              <AlertIcon size={20} />
              <strong>Methodological Honesty Notice</strong>
            </div>
            <p>
              No public trip-level dataset exists for Chennai. This project therefore uses a
              <strong> reproducible synthetic demand generator</strong> anchored to real city
              coordinates and H3 hexagons.
            </p>
            <ul className="check-list">
              <li>Demonstrates pipeline engineering, spatial indexing, and baseline evaluation.</li>
              <li>Clearly separates <strong>implemented pilot components</strong> from the proposed Spark/Kafka/HDFS stack.</li>
              <li>Never claims measured passenger wait-time drops or live city dispatch accuracy.</li>
            </ul>
            <a className="btn-text" href="#research">
              Read full evaluation methodology <ArrowRight size={15} />
            </a>
          </div>
        </div>
      </section>

      {/* 4. INTERACTIVE PIPELINE FLOW */}
      <section className="section-block" id="pipeline">
        <div className="section-head">
          <div>
            <span className="section-kicker">END-TO-END ARCHITECTURE</span>
            <h2>Interactive data &amp; forecasting pipeline</h2>
            <p className="section-sub">
              Click any stage or play the flow to inspect how requests move from generation to
              dashboard. Badges mark what already runs in the pilot versus the target big-data stack.
            </p>
          </div>
          <div className="flow-actions">
            <button
              type="button"
              className="btn-secondary"
              onClick={() => setFlowPlaying(p => !p)}
            >
              {flowPlaying ? <PauseIcon size={15} /> : <PlayIcon size={15} />}
              <span>{flowPlaying ? 'Pause flow' : 'Play flow'}</span>
            </button>
            <button
              type="button"
              className="btn-icon-label"
              onClick={() => {
                setFlowPlaying(false)
                setActiveStep(0)
              }}
            >
              <RotateIcon size={15} />
              <span>Reset</span>
            </button>
          </div>
        </div>

        <div className="pipeline-grid">
          <ol className="pipeline-steps">
            {PIPELINE_STEPS.map((st, idx) => (
              <li key={st.id}>
                <button
                  type="button"
                  className={`pipeline-node ${idx === activeStep ? 'is-active' : idx < activeStep ? 'is-done' : ''}`}
                  onClick={() => {
                    setFlowPlaying(false)
                    setActiveStep(idx)
                  }}
                >
                  <span className="node-index">{String(st.step).padStart(2, '0')}</span>
                  <div className="node-body">
                    <div className="node-title-row">
                      <strong>{st.title}</strong>
                      <span className={`state-badge ${st.status}`}>
                        {st.status === 'pilot' ? 'Pilot Live' : 'Target Stack'}
                      </span>
                    </div>
                    <small>{st.summary}</small>
                  </div>
                </button>
              </li>
            ))}
          </ol>

          <aside className="pipeline-detail glass-card" aria-live="polite">
            <div className="detail-top">
              <span className={`state-badge ${currentStep.status}`}>
                {currentStep.status === 'pilot' ? 'Implemented in Pilot' : 'Proposed Full Stack'}
              </span>
              <span className="mono">STEP {currentStep.step} / {PIPELINE_STEPS.length}</span>
            </div>
            <h3>{currentStep.title}</h3>
            <div className="detail-layer">
              <CpuIcon size={15} />
              <span>{currentStep.layer} · {currentStep.tech}</span>
            </div>
            <p>{currentStep.detail}</p>
            <div className="flow-strip">
              <span>Batch: History → H3 → Train</span>
              <span>Stream: Replay → Score → Upsert</span>
            </div>
          </aside>
        </div>
      </section>

      {/* 5. OBJECTIVES */}
      <section className="section-block" id="objectives">
        <div className="section-head">
          <div>
            <span className="section-kicker">PROJECT OBJECTIVES</span>
            <h2>Five connected research goals</h2>
          </div>
        </div>
        <div className="objectives-grid">
          {OBJECTIVES.map((obj, idx) => {
            const Icon = OBJECTIVE_ICONS[idx % OBJECTIVE_ICONS.length]
            return (
              <article key={obj.key} className="glass-card objective-card">
                <div className="obj-icon">
                  <Icon size={20} />
                </div>
                <h3>{obj.title}</h3>
                <p>{obj.description}</p>
              </article>
            )
          })}
        </div>
      </section>

      {/* 6. MODEL PERFORMANCE SNAPSHOT */}
      <section className="section-block" id="benchmarks">
        <div className="two-col">
          <div className="glass-card benchmark-card">
            <span className="section-kicker">EMPIRICAL PILOT RESULTS</span>
            <h2>Tree models vs simple baselines</h2>
            <p>
              Evaluated on untouched weeks 11–12 ({best.samples.toLocaleString('en-US')} zone ×
              vehicle × 15-minute observations). Lower error is better.
            </p>
            <ModelErrorChart metrics={metrics} />
            <div className="card-cta-row">
              <a className="btn-secondary" href="#research">
                Full research breakdown <ArrowRight size={15} />
              </a>
              <a className="btn-text" href="#forecast">
                Inspect live map <ArrowUpRight size={15} />
              </a>
            </div>
          </div>

          <div className="glass-card stack-card" id="tech-stack">
            <span className="section-kicker">TECHNOLOGY STACK</span>
            <h2>Pilot runtime &amp; big-data target</h2>
            <div className="stack-groups">
              {TECH_STACK.map(group => (
                <div key={group.layer} className="stack-group">
                  <div className="stack-group-head">
                    <strong>{group.layer}</strong>
                    <span className={`state-badge ${group.state === 'Active' ? 'pilot' : 'planned'}`}>
                      {group.state}
                    </span>
                  </div>
                  <div className="chip-row">
                    {group.items.map(item => (
                      <span key={item} className="tech-chip">{item}</span>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 7. DATA SOURCES */}
      <section className="section-block" id="data-sources">
        <div className="section-head">
          <div>
            <span className="section-kicker">DATA &amp; ATTRIBUTION</span>
            <h2>Study sources and scope register</h2>
            <p className="section-sub">
              Every dataset distinguishes synthetic inputs from public contextual sources.
            </p>
          </div>
        </div>
        <div className="glass-card table-card">
          <div className="table-scroll">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Dataset</th>
                  <th>Source</th>
                  <th>Status</th>
                  <th>Role in ChennaiPulse</th>
                </tr>
              </thead>
              <tbody>
                {DATA_SOURCES.map(src => (
                  <tr key={src.dataset}>
                    <td className="td-strong">{src.dataset}</td>
                    <td>
                      {src.url ? (
                        <a href={src.url} target="_blank" rel="noreferrer" className="inline-link">
                          {src.source} <ArrowUpRight size={12} />
                        </a>
                      ) : (
                        src.source
                      )}
                    </td>
                    <td>
                      <span
                        className={`state-badge ${
                          src.status.includes('Active') ? 'pilot' : 'planned'
                        }`}
                      >
                        {src.status}
                      </span>
                    </td>
                    <td className="td-muted">{src.role}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* 8. PREREQUISITES & QUICKSTART */}
      <section className="section-block" id="setup">
        <div className="section-head">
          <div>
            <span className="section-kicker">PREREQUISITES &amp; SETUP</span>
            <h2>Run ChennaiPulse locally</h2>
            <p className="section-sub">
              No paid API keys or secrets are required. The pilot works with Node.js and Python 3.11
              and falls back gracefully when offline.
            </p>
          </div>
        </div>

        <div className="prereq-grid">
          {PREREQUISITES.map(req => (
            <article key={req.label} className="glass-card prereq-card">
              <small>{req.label}</small>
              <strong>{req.value}</strong>
              <span>{req.detail}</span>
            </article>
          ))}
        </div>

        <div className="glass-card quickstart-card">
          <div className="qs-tabs" role="tablist" aria-label="Quickstart commands">
            {QUICKSTART_TABS.map(tab => (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={tab.id === tabId}
                onClick={() => setTabId(tab.id)}
              >
                <TerminalIcon size={14} />
                <span>{tab.label}</span>
              </button>
            ))}
          </div>

          <div className="qs-body" role="tabpanel">
            <div className="qs-note">
              <p>{activeTab.note}</p>
              <button
                type="button"
                className="btn-secondary btn-sm"
                onClick={() => copyCommand(activeTab.id, activeTab.code)}
              >
                {copiedId === activeTab.id ? <CheckIcon size={14} /> : <CopyIcon size={14} />}
                <span>{copiedId === activeTab.id ? 'Copied' : 'Copy'}</span>
              </button>
            </div>
            <pre className="code-block"><code>{activeTab.code}</code></pre>
          </div>
        </div>
      </section>

      {/* 9. ROADMAP */}
      <section className="section-block" id="roadmap">
        <div className="section-head">
          <div>
            <span className="section-kicker">MILESTONES &amp; ROADMAP</span>
            <h2>From working pilot to full big-data cluster</h2>
          </div>
        </div>
        <div className="roadmap-grid">
          {ROADMAP_PHASES.map(phase => (
            <article key={phase.weeks} className={`glass-card roadmap-card is-${phase.status}`}>
              <div className="roadmap-top">
                <span className="mono">{phase.weeks}</span>
                <span className={`state-badge ${phase.status === 'done' ? 'pilot' : phase.status === 'next' ? 'next' : 'planned'}`}>
                  {phase.status === 'done' ? 'Completed' : phase.status === 'next' ? 'Up Next' : 'Planned'}
                </span>
              </div>
              <h3>{phase.title}</h3>
              <p>{phase.detail}</p>
            </article>
          ))}
        </div>
      </section>

      {/* 10. FINAL CTA */}
      <section className="section-block">
        <div className="glass-card final-cta">
          <div>
            <span className="section-kicker">READY TO EXPLORE</span>
            <h2>Inspect the evening rush across Chennai</h2>
            <p>
              Replay 15-minute intervals from 17:00 to 19:00 IST, compare dry vs monsoon forecasts,
              and export clean CSV snapshots.
            </p>
          </div>
          <div className="hero-actions">
            <a className="btn-primary" href="#forecast">
              Launch forecast dashboard <ArrowUpRight size={17} />
            </a>
            <a className="btn-secondary" href="#research">
              View research report
            </a>
          </div>
        </div>
      </section>
    </div>
  )
}
