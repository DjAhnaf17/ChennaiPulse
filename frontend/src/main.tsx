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
      m=new maplibre.Map({container:div.current!,center:[80.208,13.005],zoom:div.current!.clientWidth<500?9.8:10.45,pitch:42,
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
  const [playing,play]=useState(false)
  const [view,navigate]=useState(location.hash)
  useEffect(()=>{
    const change=()=>{navigate(location.hash);play(false);window.scrollTo(0,0)}
    window.addEventListener('hashchange',change)
    return ()=>window.removeEventListener('hashchange',change)
  },[])
  useEffect(()=>{
    if(!playing)return
    const timer=setInterval(()=>setSlot(i=>(i+1)%8),1800)
    return ()=>clearInterval(timer)
  },[playing])
  useEffect(()=>{
    async function load(){
      boundaries=await get('/cells.json')
      const sample:Data=await get('/pilot.json')
      setData(sample)
      try{
        try{
          const result:Data=await get('/api/pilot')
          if(result.forecasts.length===480 && result.locations.length===15 &&
            result.locations.every(z=>boundaries[z.cell]) && result.model_metrics.length===5){
            setData(result)
            setSource('Supabase via FastAPI')
            return
          }
        }catch{/* Vite without the Python runtime can still read public data. */}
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
  function at(i:number,wet=rain){
    return data!.forecasts.filter(f=>f.rain===wet&&(vehicle==='All'||vehicle===f.vehicle)&&
      Date.parse(f.target)===Date.parse('2026-12-14T'+time(i)+':00+05:30'))
  }
  const sum=(items:Data['forecasts'],key:'previous'|'forecast')=>items.reduce((a,r)=>a+r[key],0)
  const rows=data.locations.map(z=>{
    const f=at(slot).filter(r=>r.zone===z.name)
    return {...z,value:sum(f,'forecast'),previous:sum(f,'previous')}
  }).sort((a,b)=>b.value-a.value)
  const current=rows.find(r=>r.name===selected)!
  const series=Array.from({length:8},(_,i)=>sum(at(i),'forecast'))
  const dashboard=view==='#forecast'
  const research=view==='#research'
  const impact=sum(at(slot,true),'forecast')-sum(at(slot,false),'forecast')
  const label=time(slot)+' – '+time(slot+1)
  const map=<MapPanel rows={rows} selected={selected} pick={pick}/>
  const metrics=[...data.model_metrics].sort((a,b)=>a.mae-b.mae)
  const gain=(1-metrics[0].mae/metrics.find(m=>m.model==='Historical mean')!.mae)*100
  function download(){
    const csv=['zone,start_ist,vehicle,weather,previous,forecast,synthetic',...rows.map(r=>
      [r.name,'2026-12-14 '+time(slot),vehicle,rain?'Rain':'Dry',r.previous,r.value,true].join(','))].join('\n')
    const a=document.createElement('a')
    a.href=URL.createObjectURL(new Blob([csv],{type:'text/csv'}))
    a.download='ChennaiPulse-'+time(slot).replace(':','')+'.csv'
    a.click()
    setTimeout(()=>URL.revokeObjectURL(a.href),1000)
  }
  return <main>
    <header><a className="brand" href="#home"><svg width="38" height="32" viewBox="0 0 38 32" aria-hidden="true"><path d="M1 17H9L14 5L21 28L26 11L30 17H37" stroke="currentColor" strokeWidth="3" strokeLinejoin="round" fill="none"/></svg>Chennai<span>Pulse</span></a>
      <nav>{[['home','Overview'],['forecast','Forecast'],['research','Research']].map(([key,title])=>
        <a key={key} href={'#'+key} aria-current={(key==='home'?!dashboard&&!research:view==='#'+key)?'page':undefined}>{title}</a>)}</nav>
      <small className="status">Synthetic pilot · {source}</small></header>
    {!dashboard&&!research?<div className="hero">
      <div className="intro"><small>CHENNAI　 /　 URBAN MOBILITY</small>
        <h1>Where will <br/>Chennai <em>ride <br/>next?</em></h1>
        <p>Explore the evening rush across 15 neighbourhoods. Compare auto and cab demand, then see how rain changes the next 15 minutes.</p>
        <a className="cta" href="#forecast">Explore forecast　↗</a>
        <a className="link" href="#research">How it works →</a>
      </div>
      <article className="atlas">{map}
        <div className="float"><small>14 DEC · {label} IST</small><b>{series[slot]} <small>predicted rides</small></b>
        <span>{vehicle} · {rain?'Rain':'Dry'} · 15 zones</span></div>
        <div className="legend">◆　Select a column to inspect a zone</div>
      </article>
    </div>:dashboard?<>
      <section><div><small>14 DEC 2026　/　CHENNAI · IST</small><h1>Ride forecast</h1></div>
      <div className="filters">{['All','Auto','Cab'].map(v=><button key={v} aria-pressed={vehicle===v} onClick={()=>setVehicle(v)}>{v}</button>)}
      <button aria-label="Rain scenario" aria-pressed={rain} onClick={()=>setRain(!rain)}>{rain?'☂ Rain':'☀ Dry'}</button></div></section>
      <div className="stats">{[['Forecast · '+label,series[slot]],['Previous 15 min',sum(at(slot),'previous')],['Busiest zone',rows[0].name],[selected,current.value+' rides']].map(([k,v],i)=><article key={i}><small>{k}</small><b>{v}</b></article>)}</div>
      <div className="grid"><article>{map}
        <section><strong>Evening replay</strong><button onClick={()=>play(!playing)}>{playing?'Pause':'Play replay'}</button></section>
        <div className="bars">{series.map((v,i)=><button key={i} title={v+' rides'} onClick={()=>{play(false);setSlot(i)}} aria-pressed={i===slot} style={{height:24+v/Math.max(...series)*40}}>{time(i)}</button>)}</div>
      </article><article><section><strong>Zone ranking</strong><small>Rides ↓</small></section>
        {rows.map(r=><button className="row" key={r.name} onClick={()=>pick(r.name)} aria-pressed={r.name===selected}><span>{r.name}</span><i style={{width:32*r.value/rows[0].value+'%'}}/>{r.value}</button>)}
      </article></div>
      <article><section><strong>Rain scenario · {impact>=0?'+':''}{impact} rides</strong><button onClick={download}>Export CSV ↓</button></section>
      <p>Rain vs dry for {label} IST, holding previous demand fixed. Column height represents predicted requests. Orange marks {selected}.</p></article>
    </>:<div className="research">
      <small>METHODS　/　SYNTHETIC EXPERIMENT</small><h1>Model performance</h1>
      <div className="stats">{[['Training weeks','7'],['Validation weeks','2'],['Test observations',metrics[0].samples.toLocaleString('en-US')],['MAE reduction vs mean',gain.toFixed(1)+'%']].map(([k,v])=><article key={k}><small>{k}</small><b>{v}</b></article>)}</div>
      <article><strong>Prediction error · lower is better</strong>
      <table><thead><tr><th>Model</th><th>MAE</th><th>RMSE</th></tr></thead><tbody>{metrics.map(m=><tr key={m.model}><td>{m.model}</td><td>{m.mae.toFixed(3)}</td><td>{m.rmse.toFixed(3)}</td></tr>)}</tbody></table>
      <p>Mean absolute error (MAE) gives the average miss in requests per zone, vehicle and interval. Root mean squared error (RMSE) gives more weight to large misses.</p></article>
      <h2>How the replay works</h2><p>We simulated 12 weeks of 15-minute counts at 15 Chennai locations. Each point represents one H3 cell. The first week supplies lag history. Weeks 2–8 train two tree models, weeks 9–10 select Random Forest by validation MAE, and the last two weeks measure performance.</p>
      <p>The map replays one synthetic evening. Changing the weather input is a sensitivity test. It cannot establish the actual impact of rainfall or changes in passenger waiting time.</p>
      <a className="link" href="https://github.com/DjAhnaf17/ChennaiPulse">Review the experiment on GitHub ↗</a>
    </div>}
    <footer>ChennaiPulse　 /　 Synthetic ride demand research · All times IST</footer>
  </main>
}
createRoot(document.getElementById('root')!).render(<App/>)
