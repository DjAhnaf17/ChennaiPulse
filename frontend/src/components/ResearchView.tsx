import type {ModelMetric} from '../types/pilot'
import {ENGINEERING_CHECKS} from '../utils/content'
import {ModelErrorChart} from './Charts'
import {ArrowRight, ArrowUpRight, CheckIcon, ShieldIcon} from './Icons'

export function ResearchView({metrics, winner}: {metrics: ModelMetric[]; winner: string}) {
  const sorted = [...metrics].sort((a, b) => a.mae - b.mae)
  const baseline = sorted.find(m => m.model === 'Historical mean')
  const gain = baseline ? (1 - sorted[0].mae / baseline.mae) * 100 : 0

  return (
    <div className="research">
      <div className="research-head">
        <span className="section-kicker">METHODS · SYNTHETIC EXPERIMENT</span>
        <h1>Model performance</h1>
        <p className="section-sub">
          Chronological evaluation across 12 synthetic weeks (241,920 zone × vehicle × 15-minute
          intervals) with strict lag separation and zero future-event leakage.
        </p>
      </div>

      <div className="stats">
        <article className="glass-card stat-card">
          <small>Training weeks</small>
          <b>7</b>
          <span className="stat-sub">Weeks 2–8 after lag warm-up</span>
        </article>
        <article className="glass-card stat-card">
          <small>Validation weeks</small>
          <b>2</b>
          <span className="stat-sub">Selects {winner}</span>
        </article>
        <article className="glass-card stat-card">
          <small>Test observations</small>
          <b>{sorted[0].samples.toLocaleString('en-US')}</b>
          <span className="stat-sub">Untouched weeks 11–12</span>
        </article>
        <article className="glass-card stat-card is-primary">
          <small>MAE reduction vs mean</small>
          <b>{gain.toFixed(1)}%</b>
          <span className="stat-sub">Lower average miss / interval</span>
        </article>
      </div>

      {/* Study split timeline */}
      <article className="glass-card split-card">
        <div className="card-head tight">
          <strong>Chronological 12-week split (Asia/Kolkata)</strong>
          <small>Start: 28 Sep 2026</small>
        </div>
        <div className="split-bar" role="img" aria-label="Week 1 warm-up, Weeks 2 to 8 training, Weeks 9 to 10 validation, Weeks 11 to 12 test">
          <div className="split-seg warmup"><span>Wk 1</span><small>Lag warm-up</small></div>
          <div className="split-seg train"><span>Wks 2–8</span><small>Train models</small></div>
          <div className="split-seg valid"><span>Wks 9–10</span><small>Validate</small></div>
          <div className="split-seg test"><span>Wks 11–12</span><small>Untouched test</small></div>
        </div>
      </article>

      <div className="two-col">
        <article className="glass-card">
          <div className="card-head tight">
            <strong>Prediction error · lower is better</strong>
            <small>15-min interval units</small>
          </div>
          <ModelErrorChart metrics={sorted} />
        </article>

        <article className="glass-card table-card">
          <div className="card-head tight">
            <strong>Benchmark table</strong>
            <small>n = {sorted[0].samples.toLocaleString('en-US')}</small>
          </div>
          <table className="data-table compact">
            <thead>
              <tr>
                <th>Model</th>
                <th className="num">MAE</th>
                <th className="num">RMSE</th>
                <th className="num">vs Mean</th>
              </tr>
            </thead>
            <tbody>
              {sorted.map((m, idx) => {
                const diff = baseline ? ((1 - m.mae / baseline.mae) * 100) : 0
                return (
                  <tr key={m.model} className={idx === 0 ? 'row-best' : ''}>
                    <td className="td-strong">{m.model}</td>
                    <td className="num mono">{m.mae.toFixed(3)}</td>
                    <td className="num mono">{m.rmse.toFixed(3)}</td>
                    <td className="num mono">
                      {m.model === 'Historical mean'
                        ? 'Baseline'
                        : `${diff > 0 ? '−' : '+'}${Math.abs(diff).toFixed(1)}%`}
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
          <p className="panel-note">
            <strong>MAE</strong> measures average absolute miss per zone, vehicle, and 15-minute
            slot. <strong>RMSE</strong> penalizes large surge misses more heavily.
          </p>
        </article>
      </div>

      <article className="glass-card">
        <div className="card-head tight">
          <strong><ShieldIcon size={17} /> Engineering checks &amp; acceptance criteria</strong>
        </div>
        <div className="checks-grid">
          {ENGINEERING_CHECKS.map(chk => (
            <div key={chk.name} className="check-item">
              <div className="check-top">
                <span className="td-strong">
                  {chk.status.includes('Verified') && <CheckIcon size={14} className="accent-teal" />} {chk.name}
                </span>
                <span className={`state-badge ${chk.status.includes('Verified') ? 'pilot' : 'planned'}`}>
                  {chk.status}
                </span>
              </div>
              <small>{chk.rule}</small>
            </div>
          ))}
        </div>
      </article>

      <article className="glass-card story-card">
        <h2>How the replay works</h2>
        <p>
          We simulated 12 weeks of 15-minute request counts at 15 Chennai locations, each mapped to
          one H3 resolution-8 cell. Week 1 supplies lag history. Weeks 2–8 fit Random Forest and
          Gradient-Boosted Tree regressors, weeks 9–10 select {winner} by validation MAE, and weeks
          11–12 measure untouched test error. The Historical Mean baseline averages weeks 1–8 by
          weekday, slot, zone, and vehicle type.
        </p>
        <p>
          The dashboard replays one synthetic evening (14 December 2026, 17:00–19:00 IST). Toggling
          between Dry and Rain is a counterfactual sensitivity test holding observed history fixed;
          it cannot establish real-world monsoon uplift or passenger wait-time improvements.
        </p>
        <div className="card-cta-row">
          <a className="btn-primary" href="#forecast">
            Open live forecast <ArrowRight size={16} />
          </a>
          <a
            className="btn-secondary"
            href="https://github.com/DjAhnaf17/ChennaiPulse"
            target="_blank"
            rel="noreferrer"
          >
            Review on GitHub <ArrowUpRight size={15} />
          </a>
        </div>
      </article>
    </div>
  )
}
