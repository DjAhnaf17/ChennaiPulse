import type {BoundariesMap, ForecastRecord, PilotData, ZoneRow} from '../types/pilot'

export const PILOT_DATE = '2026-12-14'
export const SLOT_COUNT = 8

export function slotTime(index: number): string {
  const hour = 17 + Math.floor(index / 4)
  const minute = (index % 4) * 15
  return `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`
}

export function slotLabel(index: number): string {
  return `${slotTime(index)} – ${slotTime(index + 1)}`
}

export function filterForecasts(
  forecasts: ForecastRecord[],
  slot: number,
  vehicle: string,
  rain: boolean,
): ForecastRecord[] {
  const targetMs = Date.parse(`${PILOT_DATE}T${slotTime(slot)}:00+05:30`)
  return forecasts.filter(
    f =>
      f.rain === rain &&
      (vehicle === 'All' || f.vehicle === vehicle) &&
      Date.parse(f.target) === targetMs,
  )
}

export function sumField(items: ForecastRecord[], field: 'previous' | 'forecast'): number {
  let total = 0
  for (const item of items) total += item[field]
  return total
}

export function buildZoneRows(
  data: PilotData,
  slot: number,
  vehicle: string,
  rain: boolean,
): ZoneRow[] {
  const active = filterForecasts(data.forecasts, slot, vehicle, rain)
  const dryItems = filterForecasts(data.forecasts, slot, vehicle, false)
  const rainItems = filterForecasts(data.forecasts, slot, vehicle, true)

  return data.locations
    .map(loc => {
      const f = active.filter(r => r.zone === loc.name)
      const d = dryItems.filter(r => r.zone === loc.name)
      const w = rainItems.filter(r => r.zone === loc.name)
      return {
        ...loc,
        value: sumField(f, 'forecast'),
        previous: sumField(f, 'previous'),
        dryValue: sumField(d, 'forecast'),
        rainValue: sumField(w, 'forecast'),
      }
    })
    .sort((a, b) => b.value - a.value)
}

export function escapeCsvCell(value: string | number | boolean): string {
  const text = String(value)
  if (/[",\n\r]/.test(text)) {
    return `"${text.replaceAll('"', '""')}"`
  }
  return text
}

export function isValidPilotData(data: unknown, boundaries: BoundariesMap): data is PilotData {
  if (!data || typeof data !== 'object') return false
  const candidate = data as Partial<PilotData>
  return (
    Array.isArray(candidate.locations) &&
    candidate.locations.length === 15 &&
    candidate.locations.every(
      loc => typeof loc?.name === 'string' && typeof loc?.cell === 'string' && Array.isArray(boundaries[loc.cell]),
    ) &&
    Array.isArray(candidate.forecasts) &&
    candidate.forecasts.length === 480 &&
    Array.isArray(candidate.model_metrics) &&
    candidate.model_metrics.length === 5
  )
}

export function formatSigned(value: number): string {
  return value > 0 ? `+${value}` : String(value)
}
