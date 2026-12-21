import {useEffect, useMemo, useRef, useState} from 'react'
import * as maplibre from 'maplibre-gl'
import 'maplibre-gl/dist/maplibre-gl.css'
import workerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url'
import {fleet} from './Fleet'
import type {BoundariesMap, VehicleFilter, ZoneRow} from '../types/pilot'

maplibre.setWorkerUrl(workerUrl)

type MapPanelProps = {
  rows: ZoneRow[]
  boundaries: BoundariesMap
  selected: string
  pick: (zoneName: string) => void
  className?: string
  vehicle?: VehicleFilter
  compact?: boolean
  rain?: boolean
}

const CORRIDORS: [string, string][] = [
  ['Central', 'Egmore'],
  ['Egmore', 'Nungambakkam'],
  ['Nungambakkam', 'T. Nagar'],
  ['T. Nagar', 'Guindy'],
  ['Guindy', 'Velachery'],
  ['Guindy', 'Airport'],
  ['Airport', 'Tambaram'],
  ['Velachery', 'Sholinganallur'],
  ['Velachery', 'Thiruvanmiyur'],
  ['Thiruvanmiyur', 'Adyar'],
  ['Adyar', 'Marina'],
  ['Marina', 'Central'],
  ['Koyambedu', 'Anna Nagar'],
  ['Anna Nagar', 'Central'],
  ['Koyambedu', 'Porur'],
  ['Porur', 'Guindy'],
]

// Approximate Bay of Bengal shoreline hint for the offline vector fallback
const COASTLINE: [number, number][] = [
  [80.295, 13.115],
  [80.29, 13.075],
  [80.285, 13.045],
  [80.278, 13.015],
  [80.268, 12.985],
  [80.26, 12.945],
  [80.252, 12.885],
]

const LABEL_OFFSETS: Record<string, [number, number, 'start' | 'middle' | 'end']> = {
  Central: [18, 4, 'start'],
  Egmore: [-16, -2, 'end'],
  'Anna Nagar': [-8, -16, 'middle'],
  Koyambedu: [-16, 12, 'end'],
  Nungambakkam: [-14, 16, 'end'],
  'T. Nagar': [-18, 4, 'end'],
  Marina: [18, 4, 'start'],
  Adyar: [18, 2, 'start'],
  Thiruvanmiyur: [18, 13, 'start'],
  Guindy: [-18, 6, 'end'],
  Velachery: [0, 20, 'middle'],
}

function project([lon, lat]: [number, number], w: number, h: number): [number, number] {
  const minLon = 80.088
  const maxLon = 80.328
  const minLat = 12.882
  const maxLat = 13.128
  const padX = w * 0.08
  const padY = h * 0.1
  const x = padX + ((lon - minLon) / (maxLon - minLon)) * (w - padX * 2)
  const y = padY + ((maxLat - lat) / (maxLat - minLat)) * (h - padY * 2)
  return [x, y]
}

function FallbackHexMap({vehicle,
  rows,
  boundaries,
  selected,
  pick,
  rain,
}: {
  vehicle?: VehicleFilter
  rows: ZoneRow[]
  boundaries: BoundariesMap
  selected: string
  pick: (zoneName: string) => void
  rain?: boolean
}) {
  const w = 680
  const h = 480
  const maxVal = Math.max(1, ...rows.map(r => r.value))

  const posMap = useMemo(() => {
    const out: Record<string, [number, number]> = {}
    for (const r of rows) out[r.name] = project(r.point.coordinates, w, h)
    return out
  }, [rows])

  const coastPath = useMemo(() => {
    const pts = COASTLINE.map(c => project(c, w, h))
    const d = pts.map(([x, y], i) => `${i === 0 ? 'M' : 'L'}${x.toFixed(1)},${y.toFixed(1)}`).join(' ')
    return `${d} L${w},${h} L${w},0 Z`
  }, [])

  const coastLine = useMemo(() => {
    const pts = COASTLINE.map(c => project(c, w, h))
    return pts.map(([x, y], i) => `${i === 0 ? 'M' : 'L'}${x.toFixed(1)},${y.toFixed(1)}`).join(' ')
  }, [])

  const current = rows.find(r => r.name === selected) ?? rows[0]
  const currentPos = current ? posMap[current.name] : null

  return (
    <div className="fallback-map" role="img" aria-label="Interactive Chennai H3 zone demand map">
      <svg viewBox={`0 0 ${w} ${h}`} preserveAspectRatio="xMidYMid meet">
        <defs>
          <pattern id="cp-grid" width="34" height="34" patternUnits="userSpaceOnUse">
            <path d="M 34 0 L 0 0 0 34" fill="none" stroke="rgba(148, 198, 214, 0.06)" strokeWidth="1" />
          </pattern>
          <linearGradient id="cp-sea" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="rgba(19, 78, 111, 0.25)" />
            <stop offset="100%" stopColor="rgba(9, 32, 52, 0.55)" />
          </linearGradient>
          <radialGradient id="cp-glow" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor={rain ? 'rgba(96, 165, 250, 0.28)' : 'rgba(62, 230, 194, 0.22)'} />
            <stop offset="100%" stopColor="transparent" />
          </radialGradient>
        </defs>

        <rect width={w} height={h} fill="#081521" />
        <rect width={w} height={h} fill="url(#cp-grid)" />
        <path d={coastPath} fill="url(#cp-sea)" />
        <path d={coastLine} fill="none" stroke="rgba(62, 230, 194, 0.28)" strokeWidth="1.5" strokeDasharray="4 4" />
        <text x={w - 58} y={h * 0.52} fill="rgba(148, 198, 214, 0.35)" fontSize="11" fontFamily="JetBrains Mono, monospace" transform={`rotate(90 ${w - 58} ${h * 0.52})`}>
          BAY OF BENGAL
        </text>

        {CORRIDORS.map(([a, b]) => {
          const p1 = posMap[a]
          const p2 = posMap[b]
          if (!p1 || !p2) return null
          return (
            <line
              key={`${a}-${b}`}
              x1={p1[0]}
              y1={p1[1]}
              x2={p2[0]}
              y2={p2[1]}
              stroke="rgba(148, 198, 214, 0.16)"
              strokeWidth="1.2"
            />
          )
        })}

        {rows
          .slice()
          .sort((a, b) => a.point.coordinates[1] - b.point.coordinates[1])
          .map(r => {
            const [cx, cy] = posMap[r.name]
            const ratio = r.value / maxVal
            const isSel = r.name === selected
            const fill = isSel ? '#ffb866' : rain ? '#59b7ff' : '#3ee6c2'
            const ring = boundaries[r.cell]
            const pts = ring
              ? ring.slice(0, -1).map(([lon, lat]) => project([lon, lat], w, h))
              : []
            const scale = 1.75
            const hexPts = pts.length
              ? pts.map(([px, py]) => [cx + (px - cx) * scale, cy + (py - cy) * scale * 0.72])
              : []
            const basePoly = hexPts.map(([px, py]) => `${px.toFixed(1)},${py.toFixed(1)}`).join(' ')

            return (
              <g
                key={r.name}
                className="fallback-zone"
                role="button"
                tabIndex={0}
                aria-label={`${r.name}: ${r.value} predicted rides`}
                onClick={() => pick(r.name)}
                onKeyDown={e => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault()
                    pick(r.name)
                  }
                }}
              >
                <circle cx={cx} cy={cy} r={16 + ratio * 22} fill="url(#cp-glow)" opacity={isSel ? 0.95 : 0.45} />
                {hexPts.length > 0 && (
                  <>
                    <polygon points={basePoly} fill={fill} fillOpacity={0.28} stroke={fill} strokeOpacity={0.5} strokeWidth="0.9" />
                    <text x={cx} y={cy} textAnchor="middle" fontSize="16">{vehicle==='Cab'?'🚕':vehicle==='Auto'?'🛺':'🛺🚕'}</text>
                  </>
                )}
                {(() => {
                  const [ox, oy, anchor] = LABEL_OFFSETS[r.name] ?? [0, 19, 'middle']
                  return (
                    <text
                      x={cx + ox}
                      y={cy + oy}
                      textAnchor={anchor}
                      fill={isSel ? '#ffd29d' : '#d8e6f0'}
                      fontSize={isSel ? '11.5' : '10.2'}
                      fontWeight={isSel ? '700' : '500'}
                      fontFamily="Plus Jakarta Sans, system-ui, sans-serif"
                      style={{paintOrder: 'stroke', stroke: '#071420', strokeWidth: 3.5, strokeLinejoin: 'round'}}
                    >
                      {r.name}
                    </text>
                  )
                })()}
              </g>
            )
          })}

        {current && currentPos && (
          <g transform={`translate(${Math.min(Math.max(currentPos[0] - 64, 14), w - 144)}, ${Math.max(currentPos[1] - 88, 14)})`}>
            <rect width="128" height="30" rx="8" fill="#ffb866" />
            <text x="64" y="19" textAnchor="middle" fill="#0d1720" fontSize="11.5" fontWeight="700" fontFamily="Plus Jakarta Sans, system-ui, sans-serif">
              {current.name} · {current.value}
            </text>
          </g>
        )}
      </svg>
    </div>
  )
}

export const pin:[number,number]=[80.2494,13.054]
export function MapPanel({rows,boundaries,selected,pick,className,compact,rain,vehicle='All'}:MapPanelProps){
  const host=useRef<HTMLDivElement>(null)
  const canvas=useRef<HTMLCanvasElement>(null)
  const [map,setMap]=useState<maplibre.Map>()
  const [models,setModels]=useState<ReturnType<typeof fleet>>()
  const [street,setStreet]=useState(Boolean(compact))
  const [angle,turn]=useState(34)
  const [fallback,offline]=useState(false)
  const [notice,warn]=useState(false)
  useEffect(()=>{
    if(fallback)return
    let m:maplibre.Map|undefined
    let assets:ReturnType<typeof fleet>|undefined
    try{
      assets=fleet(canvas.current!)
      setModels(assets)
      m=new maplibre.Map({container:host.current!,center:compact?pin:[80.208,13.005],
        zoom:compact?17:10,pitch:compact?57:38,bearing:-13,
        style:'https://tiles.openfreemap.org/styles/dark',attributionControl:{compact:true}})
      m.addControl(new maplibre.NavigationControl({showCompass:false}))
      m.on('error',()=>warn(true))
      m.on('load',()=>warn(false))
      setMap(m)
    }catch{offline(true)}
    return ()=>{m?.remove();assets?.dispose();setModels(undefined);setMap(undefined)}
  },[compact,fallback])

  useEffect(()=>{
    if(!map)return
    if(street)map.jumpTo({center:pin,zoom:17,pitch:57,bearing:-13})
    else map.fitBounds([[80.11,12.92],[80.29,13.09]],{padding:48,duration:0,pitch:30})
  },[map,street])

  useEffect(()=>{
    if(!models||!street||!canvas.current)return
    const el=canvas.current
    function render(){
      if(el.clientWidth)models!.draw(vehicle,angle,el.clientWidth*2,el.clientHeight*2)
    }
    const ro=new ResizeObserver(render)
    ro.observe(el)
    render()
    return ()=>ro.disconnect()
  },[street,vehicle,angle,models])

  useEffect(()=>{
    if(!map||!models||street)return
    const markers=rows.map(r=>{
      const el=document.createElement('button')
      el.className='ride-pin'
      el.title=r.name+' · '+r.value+' predicted rides'
      el.setAttribute('aria-label',el.title)
      el.setAttribute('aria-pressed',String(r.name===selected))
      const icon=document.createElement('img')
      icon.src=models.icons[vehicle]
      icon.alt=''
      el.append(icon,String(r.value))
      el.onclick=()=>pick(r.name)
      return new maplibre.Marker({element:el}).setLngLat(r.point.coordinates).addTo(map)
    })
    return ()=>markers.forEach(m=>m.remove())
  },[map,models,rows,street,vehicle,selected,pick])

  return <div className={'map-surface '+(className??'')}>
    {fallback?<><FallbackHexMap {...{rows,boundaries,selected,pick,rain,vehicle}}/>
      <button className="map-mode-btn" onClick={()=>offline(false)}>Retry 3D</button></>:<>
      <div ref={host} className="map-canvas"/>
      <button className="scene-toggle" onClick={()=>setStreet(!street)}>{street?'View 15 zones':'3D vehicles'}</button>
      <div className="fleet-stage" hidden={!street}>
        <canvas ref={canvas} aria-label="Auto-rickshaw and cab model viewer"/>
        <label>Rotate <input aria-label="Rotate vehicles" type="range" min="-180" max="180" value={angle} onChange={e=>turn(+e.target.value)}/></label>
        <a href="https://www.openstreetmap.org/#map=17/13.054000/80.249400" target="_blank" rel="noreferrer">Model preview · 13.0540° N, 80.2494° E ↗</a>
      </div>
      {notice&&<button className="map-notice" onClick={()=>offline(true)}>Tiles unavailable · Offline view</button>}
    </>}
  </div>
}
