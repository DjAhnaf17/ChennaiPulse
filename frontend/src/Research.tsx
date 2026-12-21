import { useState } from 'react'
import { fmt, time, save, type Panel, type Scores } from './atlas'
function bars(values: number[], names: string[], base = 0) {
  const peak = Math.max(...values.map(Math.abs), 0.00001)
  return (
    <svg viewBox="0 0 500 150">
      {values.map((v, i) => (
        <rect
          key={i}
          x={(i * 500) / values.length}
          y={base ? 72 - (Math.max(0, v) * 68) / peak : 145 - (v * 140) / peak}
          height={(Math.abs(v) * (base ? 68 : 140)) / peak}
          width={480 / values.length}
          fill={v < 0 ? '#4b89dc' : '#ff4d2d'}
        >
          <title>
            {names[i] ?? i + 1} · {v.toFixed(4)}
          </title>
        </rect>
      ))}
    </svg>
  )
}
export function Research({ p }: { p: Panel }) {
  const d = p.study
  const [metric, set] = useState<keyof Scores>('MAE'),
    [reverse, sort] = useState(false),
    [abl, change] = useState(0)
  const [cell, focus] = useState([0, 0]),
    [slice, view] = useState('Auto'),
    [audit, mutate] = useState(false)
  const [bin, inspect] = useState('Hover or tap a populated bin')
  const leader = [...d.leader].sort((a, b) => (a[metric] - b[metric]) * (reverse ? -1 : 1))
  const max = Math.max(...leader.map((r) => Math.abs(r[metric])))
  const oracle = d.leader.find((r) => r.model === 'Oracle')!
  const mse = d.scores['Poisson GBT'].RMSE ** 2
  const [density, edges] = d.scatter
  const peak = Math.max(...d.heat.flat())
  const keys = Object.keys(d.ablate)
  const ref = d.scores['Poisson GBT']
  const subset = d.slices[slice]
  const values = p.week.map((r) => r[0])
  const cut = 30 * 300
  const changed = values.map((y, i) => (audit && i >= cut ? y + 1000 : y))
  const inputs = (y: number[]) => [1, 2, 3, 4, 96].map((k) => y[cut - 30 * k])
  return (
    <div className="paper">
      <small>03 / EVALUATION　·　SYNTHETIC</small>
      <h1>
        How far from
        <br />
        the noise floor?
      </h1>
      <p>
        {d.count.toLocaleString()} observations per seed. Expanding folds train from week 2 through weeks
        5, 6 and 7. Validation selects {d.selected}. Refit through week 8, calibrate weeks 9–10 and score
        the last two weeks once.
      </p>
      <div className="controls">
        {(['MAE', 'RMSE', 'WAPE', 'MASE', 'Deviance', 'ME'] as const).map((k) => (
          <button key={k} aria-pressed={metric === k} onClick={() => set(k)}>
            {k}
          </button>
        ))}
        <button onClick={() => sort(!reverse)}>Sort {reverse ? '↑' : '↓'}</button>
      </div>
      <div className="scroll">
        <table>
          <thead>
            <tr>
              <th>Estimator</th>
              <th>{metric}</th>
              <th>95% CI · MAE</th>
              <th>Fold MAE ± SD</th>
            </tr>
          </thead>
          <tbody>
            {leader.map((r) => (
              <tr key={r.model}>
                <td>{r.model}</td>
                <td className="meter">
                  <div style={{ width: (100 * Math.abs(r[metric])) / max + '%' }} />
                  <i style={{ left: (100 * Math.abs(oracle[metric])) / max + '%' }} />
                  {r[metric].toFixed(3)}
                </td>
                <td>{r.ci.map((v) => v.toFixed(3)).join(' – ')}</td>
                <td>{r.cv?.map(fmt).join(' ± ') ?? 'Latent rate'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p>
        Test averages across seeds {d.seeds.join(', ')} · {ref.n.toLocaleString()} matched rows each.
        Fold SD spans nine validation runs. WAPE in %, MASE scaled by training weekly differences. ME =
        forecast − actual. Zero predictions floored at 10⁻⁸ for log scoring.
      </p>
      <h3>Paired differences · {d.selected} minus reference</h3>
      {['Historical mean', 'Squared GBT', 'Random forest'].map((k) => (
        <div className="rule" key={k}>
          {k}
          <code>{d.paired[k].map((x) => x.toFixed(4)).join(' to ')}</code>
        </div>
      ))}
      <p>
        95% paired bootstrap intervals from 2,000 resamples of whole days within each seed. Negative
        favours the selected model. Adjacent days may remain dependent.
      </p>
      <h2>Inside the error.</h2>
      <small>POISSON GBT / SEED {d.seed} THROUGHOUT DIAGNOSTICS</small>
      <div className="variance">
        <span style={{ width: Math.min(100, (d.variance / mse) * 100) + '%' }} />
      </div>
      <p>
        Expected count variance {fmt(d.variance)} (ochre) + estimated excess {fmt(mse - d.variance)} =
        test MSE {fmt(mse)}. The latent mean minimizes expected squared loss. Its MAE is a reference, not
        a mathematical lower bound for absolute error. Excess includes hidden shocks and sample noise.
      </p>
      <h3>Feature removal · change in error</h3>
      <div className="controls">
        {['MAE', 'WAPE points'].map((k, i) => (
          <button key={k} aria-pressed={i === abl} onClick={() => change(i)}>
            {k}
          </button>
        ))}
      </div>
      {keys.map((k) => (
        <div className="waterfall" key={k}>
          <span>{k}</span>
          <div>
            <i
              style={{
                background: d.ablate[k][abl] < 0 ? '#4b89dc' : '#ff4d2d',
                left: d.ablate[k][abl] < 0 ? 'auto' : '50%',
                right: d.ablate[k][abl] < 0 ? '50%' : 'auto',
                width:
                  (Math.abs(d.ablate[k][abl]) /
                    Math.max(...Object.values(d.ablate).map((v) => Math.abs(v[abl])))) *
                    50 +
                  '%',
              }}
            />
          </div>
          <code>{d.ablate[k][abl].toFixed(4)}</code>
        </div>
      ))}
      <p>
        Each bar starts at the full model. Left means removal improved the score. Independent refits
        across three seeds measure overlapping effects, so adding these differences would mislead.
      </p>
      <h2>Where errors cluster.</h2>
      <output>
        {d.zones[cell[0]].name} · {cell[1]}h IST · MAE {fmt(d.heat[cell[0]][cell[1]])}
      </output>
      <div className="scroll">
        {d.heat.map((row, i) => (
          <div className="heat" key={i}>
            <small>{d.zones[i].name}</small>
            {row.map((v, h) => (
              <button
                key={h}
                aria-label={d.zones[i].name + ' ' + h + 'h'}
                onMouseEnter={() => focus([i, h])}
                onClick={() => {
                  focus([i, h])
                  view(d.zones[i].name)
                }}
                style={{ background: 'rgba(255,77,45,' + v / peak + ')' }}
              />
            ))}
          </div>
        ))}
      </div>
      <small>00 → 23 IST / brighter indicates larger MAE</small>
      <div className="rule">
        <select aria-label="Slice" value={slice} onChange={(e) => view(e.target.value)}>
          {Object.keys(d.slices).map((k) => (
            <option key={k}>{k}</option>
          ))}
        </select>
        <code>
          n {subset.n} / MAE {fmt(subset.MAE)} / RMSE {fmt(subset.RMSE)} / WAPE {fmt(subset.WAPE)}% / ME{' '}
          {fmt(subset.ME)}
        </code>
      </div>
      <p>
        {d.zones[cell[0]].name} · zero share, mean, median, P95 and largest miss respectively:{' '}
        {d.sparse[cell[0]].map(fmt).join(' / ')}
      </p>
      <h3>Five largest misses</h3>
      {d.worst.map(([zone, day, t, v, y, pred, reason], i) => (
        <div className="rule" key={i}>
          {zone} · {day + 7} Dec {time(t)} · {v ? 'Cab' : 'Auto'}
          <code>
            {fmt(pred)} predicted / {y} observed
          </code>
          {reason}
        </div>
      ))}
      <p>Context labels come from the generator and do not establish causation.</p>
      <h2>Residual checks.</h2>
      <div className="charts">
        <article>
          <h3>Observed ↑ / predicted →</h3>
          <svg viewBox="0 0 420 420">
            {density.map((col, i) =>
              col.map(
                (v, j) =>
                  v > 0 && (
                    <rect
                      key={i + '-' + j}
                      x={10 * i}
                      y={410 - 10 * j}
                      height={10}
                      width={10}
                      fill="#e5a93b"
                      opacity={0.2 + Math.log1p(v) / 11}
                      onPointerEnter={() =>
                        inspect(
                          fmt(edges[i]) +
                            ' predicted / ' +
                            fmt(edges[j]) +
                            ' actual · ' +
                            v +
                            ' rows (bin starts)',
                        )
                      }
                    />
                  ),
              ),
            )}
            <path d="M0 420L420 0" stroke="white" pointerEvents="none" />
          </svg>
          <small>{bin}</small>
        </article>
        <article>
          <h3>Observed − forecast</h3>
          {bars(d.hist[0], d.hist[1].map(fmt))}
          <small>Residual bins · skew {fmt(d.skew)}</small>
          <h3>Within-series ACF · lags 1–96</h3>
          {bars(d.acf, [], 1)}
          <h3>Normal Q–Q</h3>
          <svg viewBox="0 0 420 180">
            <path d="M120 180L300 0" stroke="#888" />
            {d.qq.map(([x, y]) => (
              <circle key={x} cx={210 + x * 30} cy={90 - y * 30} r="2" fill="#4b89dc" />
            ))}
          </svg>
        </article>
      </div>
      <h3>{fmt(d.coverage)}% observed / 80% nominal</h3>
      <meter min="0" max="100" value={d.coverage} />{' '}
      <p>
        Signed residual calibration on held-out weeks. Pinball losses P10 / P50 / P90 ·{' '}
        {d.pinball.map(fmt).join(' / ')}. Time dependence limits coverage guarantees.
      </p>
      <h2>Leakage audit.</h2>
      <button onClick={() => mutate(!audit)} aria-pressed={audit}>
        Add 1,000 to future counts
      </button>
      <p>
        Replay target {changed[cut]} · prior counts {inputs(changed).join(' / ')} ·{' '}
        {inputs(changed).every((x, i) => x === inputs(values)[i]) ? 'Invariant' : 'Changed'}. Browser
        recomputes lag inputs only.
      </p>
      <p>
        Training-time mutation audit · {d.audit[0]} rows, {d.audit[1]} changed features, {d.audit[2]}{' '}
        changed predictions through issue time.
      </p>
      <button onClick={() => save('pilot_eval.json', JSON.stringify(d))}>Download diagnostics ↓</button>
      <h3>Data and model card</h3>
      <p>
        Illustrative hub coordinates, synthetic hourly rain known at issue, calendar effects, hidden
        shocks and negative-binomial counts. Every previous interval is assumed available at close. No
        actual passenger data, travel times or fleet outcomes. The public API preserves the 15-zone,
        480-row, five-metric contract. The distributed target is sized provisionally at 6–8 cores, 24–32
        GB RAM and 60 GB disk. No cluster benchmark has run.
      </p>
    </div>
  )
}
