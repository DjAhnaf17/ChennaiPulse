import {useEffect,useRef,useState} from 'react'
import {createRoot} from 'react-dom/client'
import * as maplibre from 'maplibre-gl'
import 'maplibre-gl/dist/maplibre-gl.css'
import './style.css'
import workerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url'
maplibre.setWorkerUrl(workerUrl)

type Zone = {name:string,cell:string,point:{coordinates:[number,number]}}
type Row = Zone & {value:number,previous:number}
type Data = {locations:Zone[],forecasts:{zone:string,target:string,vehicle:string,rain:boolean,previous:number,forecast:number}[],
  model_metrics:{model:string,mae:number,rmse:number,samples:number}[]}

async function get(path:string,key?:string){
  const r=await fetch(path,{headers:key?{apikey:key}:{},signal:AbortSignal.timeout(7000)})
  if(!r.ok) throw Error(path)
  return r.json()
}

function MapPanel({rows,selected,pick}:{rows:Row[],selected:string,pick:(s:string)=>void}){
  const div=useRef<HTMLDivElement>(null)
  const [map,setMap]=useState<maplibre.Map>()
  const [error,setError]=useState(false)
  useEffect(()=>{
    let m:maplibre.Map
    try{
      m=new maplibre.Map({container:div.current!,center:[80.208,13.005],zoom:10.3,pitch:42,
        style:{version:8,sources:{base:{type:'raster',tiles:['https://basemaps.cartocdn.com/dark_all/{z}/{x}/{y}.png'],
        tileSize:256,attribution:'© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> © <a href="https://carto.com/attributions">CARTO</a>'}},
        layers:[{id:'base',source:'base',type:'raster'}]}})
      m.addControl(new maplibre.NavigationControl())
      m.on('error',()=>setError(true))
      m.on('load',()=>{
        m.addSource('zones',{type:'geojson',data:{type:'FeatureCollection',features:[]}})
        m.addLayer({id:'columns',source:'zones',type:'fill-extrusion',paint:{
          'fill-extrusion-color':['get','color'],'fill-extrusion-height':['*',23,['get','value']],
          'fill-extrusion-opacity':0.92}})
        m.on('click','columns',e=>pick(e.features![0].properties.name))
        setMap(m)
      })
    }catch{setError(true)}
    return ()=>m?.remove()
  },[])
  useEffect(()=>{
    if(!map)return
    const src=map.getSource('zones') as maplibre.GeoJSONSource
    src.setData({type:'FeatureCollection',features:rows.map(r=>{
      const ring=boundaries[r.cell]
      return {type:'Feature',properties:{name:r.name,value:r.value,color:r.name===selected?'#ffb866':'#32e6c0'},
        geometry:{type:'Polygon',coordinates:[ring]}}
    })})
    const current=rows.find(r=>r.name===selected)!
    const label=new maplibre.Popup({closeButton:false,closeOnClick:false,offset:10})
      .setLngLat(current.point.coordinates).setText(selected+' · '+current.value).addTo(map)
    return ()=>{label.remove()}
  },[map,rows,selected])
  return <div className="surface"><div ref={div} className="map"/>{error&&<small>Map tiles unavailable or incomplete. Use the zone rankings.</small>}</div>
}

let boundaries:Record<string,number[][]>={}
const time=(i:number)=>String(17+Math.floor(i/4))+':'+String(i%4*15).padStart(2,'0')
function App(){
  const [data,setData]=useState<Data>()
  const [source,setSource]=useState('Loading forecasts…')
  const [vehicle,setVehicle]=useState('All')
  const [rain,setRain]=useState(false)
  const [slot,setSlot]=useState(4)
  const [selected,pick]=useState('Central')
  useEffect(()=>{
    async function load(){
      boundaries=await get('/cells.json')
      const sample:Data=await get('/pilot.json')
      setData(sample)
      try{
        const {url,key}=await get('/cloud.json')
        const [locations,forecasts,model_metrics]=await Promise.all(['locations','forecasts','model_metrics'].map(t=>get(url+'/rest/v1/'+t,key)))
        if(locations.length!==15||forecasts.length!==480||model_metrics.length!==5||locations.some((z:Zone)=>!boundaries[z.cell]))throw Error()
        setData({locations,forecasts,model_metrics})
        setSource('Supabase')
      }catch{setSource('Saved sample')}
    }
    load().catch(()=>setSource('Could not load pilot. Reload to retry.'))
  },[])
  if(!data)return <main>{source}</main>
  function at(i:number){
    return data!.forecasts.filter(f=>f.rain===rain&&(vehicle==='All'||vehicle===f.vehicle)&&
      Date.parse(f.target)===Date.parse('2026-12-14T'+time(i)+':00+05:30'))
  }
  const sum=(items:Data['forecasts'],key:'previous'|'forecast')=>items.reduce((a,r)=>a+r[key],0)
  const rows=data.locations.map(z=>{
    const f=at(slot).filter(r=>r.zone===z.name)
    return {...z,value:sum(f,'forecast'),previous:sum(f,'previous')}
  }).sort((a,b)=>b.value-a.value)
  const current=rows.find(r=>r.name===selected)!
  const series=Array.from({length:8},(_,i)=>sum(at(i),'forecast'))
  return <main>
    <header><strong>∿ Chennai<span>Pulse</span></strong><small>Synthetic pilot · {source}</small></header>
    <section><div><small>14 DEC 2026　/　CHENNAI · IST</small><h1>Ride forecast</h1></div>
      <div className="filters">{['All','Auto','Cab'].map(v=><button key={v} aria-pressed={vehicle===v} onClick={()=>setVehicle(v)}>{v}</button>)}
      <button aria-pressed={rain} onClick={()=>setRain(!rain)}>{rain?'☂ Rain':'☀ Dry'}</button></div></section>
    <div className="stats">{[['Forecast · '+time(slot)+' – '+time(slot+1),series[slot]],['Previous 15 min',sum(at(slot),'previous')],['Busiest zone',rows[0].name],[selected,current.value+' rides']].map(([k,v],i)=><article key={i}><small>{k}</small><b>{v}</b></article>)}</div>
    <div className="grid"><article><MapPanel rows={rows} selected={selected} pick={pick}/>
      <section><strong>Evening replay</strong><small>15 min intervals</small></section>
      <div className="bars">{series.map((v,i)=><button key={i} onClick={()=>setSlot(i)} aria-pressed={i===slot} style={{height:24+v/Math.max(...series)*40}}>{time(i)}</button>)}</div>
    </article><article><section><strong>Zone ranking</strong><small>Rides ↓</small></section>
      {rows.map(r=><button className="row" key={r.name} onClick={()=>pick(r.name)} aria-pressed={r.name===selected}><span>{r.name}</span><i style={{width:32*r.value/rows[0].value+'%'}}/>{r.value}</button>)}
    </article></div>
    <p>Column height shows predicted requests per H3 cell. Orange marks your selection. Rain changes the forecast input while keeping prior demand fixed.</p>
    <article><section><strong>Model comparison</strong><small>40,320 test observations</small></section>
      <table><thead><tr><th>Model</th><th>MAE</th><th>RMSE</th></tr></thead><tbody>{[...data.model_metrics].sort((a,b)=>a.mae-b.mae).map(m=><tr key={m.model}><td>{m.model}</td><td>{m.mae.toFixed(3)}</td><td>{m.rmse.toFixed(3)}</td></tr>)}</tbody></table>
      <p>Random forest selected on validation MAE. Errors are measured in rides per cell, vehicle and interval across two synthetic test weeks. This replay does not measure actual Chennai traffic.</p></article>
  </main>
}
createRoot(document.getElementById('root')!).render(<App/>)
