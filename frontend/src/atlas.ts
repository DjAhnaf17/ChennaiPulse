export type Zone = { name: string; cell: string; role: string; point: { coordinates: [number, number] } }
export type Scores = {
  MAE: number
  ME: number
  RMSE: number
  WAPE: number
  MASE: number
  Deviance: number
  n: number
}
export type Result = Scores & { model: string; ci: number[]; cv: number[] | null }
export type Study = {
  seed: number
  seeds: number[]
  count: number
  generated: string
  version: string
  baseCommit: string
  zones: Zone[]
  leader: Result[]
  selected: string
  paired: Record<string, number[]>
  coverage: number
  pinball: number[]
  variance: number
  ablate: Record<string, number[]>
  heat: number[][]
  slices: Record<string, Scores>
  sparse: number[][]
  worst: [string, number, number, number, number, number, string][]
  acf: number[]
  qq: number[][]
  hist: number[][]
  scatter: [number[][], number[], number[]]
  skew: number
  audit: number[]
  bands: number[][][]
  scores: Record<string, Scores>
}
export type Scenario = { mode: number; model: number; rain: number; event: number }
export type Panel = { study: Study; week: number[][] }
export const modes = ['All', 'Auto', 'Cab'],
  models = ['Poisson GBT', 'Random forest', 'Historical mean']
export const initial: Scenario = { mode: 0, model: 0, rain: 0, event: 1 }
export const fmt = (n: number) => n.toFixed(2)
export const time = (s: number) =>
  String(Math.floor(s / 4) % 24).padStart(2, '0') + ':' + String((s % 4) * 15).padStart(2, '0')
export const stamp = (s: number) => 14 + Math.floor(s / 96) + ' Dec · ' + time(s)
export function read({ week, study }: Panel, t: number, f: Scenario, z = -1) {
  let value = 0,
    actual = 0,
    previous = 0,
    mean = 0
  const levels = [0, 1, 3, 6]
  const start = z < 0 ? 0 : z * 2,
    end = z < 0 ? 30 : start + 2
  for (let i = start; i < end; i++) {
    if (f.mode && i % 2 !== f.mode - 1) continue
    const r = week[30 * t + i],
      mm = f.rain < 0 ? r[3] : f.rain
    const k = levels.findIndex((v, j) => j > 0 && mm <= v)
    const j = 4 + 2 * (k - 1) + f.model
    value +=
      (f.model === 2
        ? r[2]
        : r[j] + ((r[j + 2] - r[j]) * (mm - levels[k - 1])) / (levels[k] - levels[k - 1])) * f.event
    actual += r[0]
    previous += r[1]
    mean += r[2]
  }
  const q = study.bands[z < 0 ? 1 : 0][f.mode]
  return { value, actual, previous, mean, lo: Math.max(0, value + q[0]), hi: value + q[2] }
}
export type Row = Zone &
  ReturnType<typeof read> & {
    idx: number
    delta: number
    rainDelta: number
    residual: number
    supply: number
  }
export function rowsOf(p: Panel, t: number, f: Scenario, g: Scenario, supply: number): Row[] {
  return p.study.zones.map((zone, idx) => {
    const get = (rain: number) => read(p, t, { ...f, rain }, idx).value
    const here = read(p, t, f, idx),
      last = read(p, Math.max(0, t - 1), f, idx)
    return {
      ...zone,
      idx,
      ...here,
      delta: here.value - read(p, t, g, idx).value,
      rainDelta: get(3) - get(0),
      residual: last.actual - last.value,
      supply: here.previous * supply,
    }
  })
}
export function transfer(rows: Row[]) {
  const sorted = [...rows].sort((a, b) => a.supply - a.value - (b.supply - b.value))
  const to = sorted[0],
    from = sorted[sorted.length - 1]
  const amount = Math.floor(Math.min(from.supply - from.value, to.value - to.supply))
  return amount > 0 ? { from, to, amount } : null
}
export function save(name: string, body: string) {
  const a = document.createElement('a')
  a.href = URL.createObjectURL(
    new Blob([body], { type: name.endsWith('csv') ? 'text/csv' : 'application/json' }),
  )
  a.download = name
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 2000)
}
