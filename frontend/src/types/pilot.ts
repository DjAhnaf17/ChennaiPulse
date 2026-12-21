export type Zone = {
  name: string
  cell: string
  point: {
    type?: string
    coordinates: [number, number]
  }
}

export type ForecastRecord = {
  zone: string
  target: string
  vehicle: 'Auto' | 'Cab' | string
  rain: boolean
  previous: number
  forecast: number
}

export type ModelMetric = {
  model: string
  mae: number
  rmse: number
  samples: number
}

export type PilotData = {
  locations: Zone[]
  forecasts: ForecastRecord[]
  model_metrics: ModelMetric[]
  winner?: string
  source?: string
  synthetic?: boolean
}

export type ZoneRow = Zone & {
  value: number
  previous: number
  dryValue: number
  rainValue: number
}

export type VehicleFilter = 'All' | 'Auto' | 'Cab'

export type BoundariesMap = Record<string, number[][]>

export type AppView = 'home' | 'forecast' | 'research'
