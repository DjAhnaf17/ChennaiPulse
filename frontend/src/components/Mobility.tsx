import {useEffect,useState} from 'react'
import {pin} from './MapPanel'
import type {ZoneRow,VehicleFilter} from '../types/pilot'
import './mobility.css'

type Reading={time:string,temperature_2m:number,relative_humidity_2m:number,precipitation:number,wind_speed_10m:number}
export function Weather({setRain}:{setRain:(wet:boolean)=>void}){
  const [reading,show]=useState<Reading>()
  const [failed,fail]=useState(false)
  const [attempt,retry]=useState(0)
  useEffect(()=>{
    let active=true
    async function update(){
      try{
        const r=await fetch('https://api.open-meteo.com/v1/forecast?latitude=13.054&longitude=80.2494&current=temperature_2m,precipitation,relative_humidity_2m,wind_speed_10m&timezone=Asia%2FKolkata',{signal:AbortSignal.timeout(9000)})
        if(!r.ok)throw Error()
        const {current:w}=await r.json()
        if(!w?.time||![w.temperature_2m,w.precipitation,w.wind_speed_10m,w.relative_humidity_2m].every(Number.isFinite))throw Error()
        if(active){show(w);fail(false)}
      }catch{if(active)fail(true)}
    }
    const first=setTimeout(update,50)
    const timer=setInterval(update,900000)
    return ()=>{active=false;clearTimeout(first);clearInterval(timer)}
  },[attempt])
  return <aside className="weather-card glass-card">
    <div><strong>Chennai weather</strong> · <a href="https://open-meteo.com/" target="_blank" rel="noreferrer">Open-Meteo ↗</a></div>
    {failed?<button onClick={()=>{fail(false);retry(attempt+1)}}>Weather unavailable · Retry</button>:reading?<>
      <b>{reading.temperature_2m}°C</b>
      <span>{reading.relative_humidity_2m}% humidity</span>
      <span>{reading.wind_speed_10m} km/h wind</span>
      <span>{reading.precipitation} mm / 15 min</span>
      <small>{reading.time.replace('T',' ')} IST</small>
      <button onClick={()=>setRain(reading.precipitation>0)}>Apply {reading.precipitation>0?'rain':'dry'} to replay</button>
    </>:<span>Checking conditions…</span>}
  </aside>
}

function distance([x,y]:number[],[a,b]:number[]){
  const rad=Math.PI/180
  const h=Math.sin((y-b)*rad/2)**2+Math.cos(y*rad)*Math.cos(b*rad)*Math.sin((x-a)*rad/2)**2
  return 12742*Math.asin(Math.sqrt(h))
}
export function Drivers({rows,pick,vehicle,label,rain}:{rows:ZoneRow[],pick:(n:string)=>void,vehicle:VehicleFilter,label:string,rain:boolean}){
  const [origin,choose]=useState('')
  const start=rows.find(r=>r.name===origin)?.point.coordinates??pin
  const ranked=rows.map(r=>{
    const km=distance(start,r.point.coordinates)
    return {...r,km,score:r.value/(1+km/5)}
  }).sort((a,b)=>b.score-a.score).slice(0,3)
  return <article className="drivers glass-card">
    <div className="card-head"><div><strong>Driver recommendations</strong>
    <small>{vehicle==='All'?'Both vehicle types':vehicle} · {rain?'Rain':'Dry'} · {label} IST · Synthetic</small></div>
    <label>Start near <select value={origin} onChange={e=>choose(e.target.value)}>
      <option value="">Map pin · 13.054, 80.2494</option>
      {rows.map(r=>r.name).sort().map(n=><option key={n}>{n}</option>)}
    </select></label></div>
    <div className="suggestions">{ranked.map((r,i)=><button key={r.name} onClick={()=>{pick(r.name);document.querySelector('.map-card')?.scrollIntoView({block:'center'})}}>
      <strong>{i+1}. {r.name} ↗</strong><span>{r.value} predicted requests · {r.km.toFixed(1)} km</span>
    </button>)}</div>
    <small>Ranked by requests ÷ (1 + straight-line km / 5). Staying in your zone is an option. Traffic and available drivers are unknown.</small>
  </article>
}
