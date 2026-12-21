import { useState } from 'react'
import { type Panel, type Scenario, read, time, fmt } from './atlas'
export function Plot({
  p,
  f,
  t,
  set,
  z = -1,
}: {
  p: Panel
  f: Scenario
  t: number
  set: (i: number) => void
  z?: number
}) {
  const [show, toggle] = useState([true, true, false, true])
  const start = t - (t % 96)
  const data = Array.from({ length: 96 }, (_, i) => read(p, i + start, f, z))
  const max = Math.max(1, ...data.map((d) => Math.max(d.hi, d.actual, d.mean, d.previous)))
  const x = (i: number) => i * 9 + 8,
    y = (v: number) => 180 - (168 * v) / max
  const line = (k: keyof (typeof data)[0]) => data.map((d, i) => x(i) + ',' + y(d[k]))
  const keys = ['actual', 'value', 'previous', 'mean'] as const
  const colors = ['#b7bbb9', '#ff4d2d', '#4b89dc', '#e5a93b']
  return (
    <div className="plot">
      <div className="controls">
        {keys.map((k, i) => (
          <button
            key={k}
            style={{ color: colors[i] }}
            aria-pressed={show[i]}
            onClick={() => toggle(show.map((s, j) => (i === j ? !s : s)))}
          >
            {['Actual', 'Forecast', 'Previous', 'Mean'][i]} {fmt(data[t % 96][k])}
          </button>
        ))}
      </div>
      <svg
        viewBox="0 0 872 204"
        onClick={(e) => {
          const r = e.currentTarget.getBoundingClientRect()
          set(
            start +
              Math.max(0, Math.min(95, Math.round((((e.clientX - r.left) * 872) / r.width - 8) / 9))),
          )
        }}
      >
        {[0, 6, 12, 18, 23].map((h) => (
          <g key={h}>
            <path d={'M' + x(h * 4) + ' 8v173'} stroke="#555" />
            <text y="201" x={x(h * 4) - 6}>
              {h}h
            </text>
          </g>
        ))}
        {f.model === 0 && (
          <polygon points={[...line('lo'), ...line('hi').reverse()].join(' ')} fill="#ff4d2d36" />
        )}
        {keys.map(
          (k, i) =>
            show[i] && (
              <polyline
                key={k}
                points={line(k).join(' ')}
                stroke={colors[i]}
                strokeWidth={i === 1 ? 3 : 1.4}
                fill="none"
              />
            ),
        )}
        <path d={'M' + x(t % 96) + ' 0v182'} stroke="white" />
        {data.map((d, i) => (
          <rect x={x(i) - 4} width="9" height="180" fill="transparent" key={i}>
            <title>
              {time(i)} · {fmt(d.value)} rides
            </title>
          </rect>
        ))}
      </svg>
      {f.model === 0 && (
        <small>
          P10–P90 reference · {fmt(data[t % 96].lo)} – {fmt(data[t % 96].hi)} rides. Coverage applies to
          historical weather only, without surge scaling.
        </small>
      )}
    </div>
  )
}
