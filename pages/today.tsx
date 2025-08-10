
import { useEffect, useState } from "react";
import { SPOTS } from "../lib/spots";
import { speciesForMonth } from "../lib/species";
import { fmtTime } from "../lib/utils";
import { degToCompass } from "../lib/wind";

type Wx = { wind:number; temp:number; precip:number; wdir?:number; pprob?:number };
export default function Today(){
  const [spotId,setSpotId]=useState<string>("");
  const [wx,setWx]=useState<Wx|null>(null);
  const [primeLines,setPrimeLines]=useState<string[]>(["Choose a spot"]);
  const [go,setGo]=useState<"Go"|"No-Go"|"">("");
  const [rainGate,setRainGate]=useState<boolean>(true);
  const active = SPOTS.find(s=>s.id===spotId) || SPOTS[0];

  const cacheSet = (k:string,v:any)=>localStorage.setItem(k, JSON.stringify({t:Date.now(), v}));
  const cacheGet = (k:string)=>{ try{ const o=JSON.parse(localStorage.getItem(k)||""); if(!o) return null; return o.v; }catch{return null;} };

  const loadTides = async () => {
    if(!active.noaaStation) return;
    const today = new Date();
    const begin = new Date(today.getFullYear(), today.getMonth(), today.getDate());
    const end = new Date(begin.getTime()+2*86400000);
    const b = begin.toISOString().slice(0,10).replace(/-/g,"");
    const e = end.toISOString().slice(0,10).replace(/-/g,"");
    try{
      const r = await fetch(`/api/noaa?station=${active.noaaStation}&begin=${b}&end=${e}`);
      const txt = await r.text();
      const data = JSON.parse(txt);
      cacheSet(`tides-${active.noaaStation}`, data);
      const highs = (data.predictions||[])
        .filter((p:any)=>p.type==="H")
        .map((p:any)=>new Date(p.t))
        .filter((d:Date)=> d.getTime() >= Date.now() && d.getTime() <= Date.now()+24*3600*1000);
      const lines = highs.slice(0,2).map((ht:Date)=>{
        const st = new Date(ht.getTime()-3*3600*1000);
        const en = new Date(ht.getTime()+1*3600*1000);
        return `High ${fmtTime(ht)}. Best ${fmtTime(st)} to ${fmtTime(en)}.`;
      });
      setPrimeLines(lines.length ? lines : ["No tide data"]);
    }catch{
      const cached = cacheGet(`tides-${active.noaaStation}`);
      if(cached){
        const highs = (cached.predictions||[])
          .filter((p:any)=>p.type==="H")
          .map((p:any)=>new Date(p.t))
          .filter((d:Date)=> d.getTime() >= Date.now() && d.getTime() <= Date.now()+24*3600*1000);
        const lines = highs.slice(0,2).map((ht:Date)=>{
          const st = new Date(ht.getTime()-3*3600*1000);
          const en = new Date(ht.getTime()+1*3600*1000);
          return `High ${fmtTime(ht)}. Best ${fmtTime(st)} to ${fmtTime(en)}.`;
        });
        setPrimeLines(lines.length ? lines : ["No tide data (cached)"]);
      }
    }
  };

  const loadWx = async () => {
    if(!active.lat) return;
    try{
      const r = await fetch(`/api/weather?lat=${active.lat}&lon=${active.lon}`);
      const txt = await r.text();
      const data = JSON.parse(txt);
      cacheSet(`wx-${active.id}`, data);
      if(data && data.hourly){
        const h = data.hourly;
        const i = 0;
        const wind = Math.round(h.wind_speed_10m[i]); const wdir = Number(h.wind_direction_10m?.[i]); const pprob = Number(h.precipitation_probability?.[i]);
        const temp = Math.round(h.temperature_2m[i]);
        const precip = Number(h.precipitation[i]||0); const pprob = Number(h.precipitation_probability?.[i]||NaN);
        setWx({wind,temp,precip,pprob});
        const rainBlock = rainGate && precip>0.05;
        const ok = (!rainBlock) && wind<=15 && temp>=55;
        setGo(ok ? "Go" : "No-Go");
      }
    }catch{
      const cached = cacheGet(`wx-${active.id}`);
      if(cached && cached.hourly){
        const h = cached.hourly;
        const i = 0;
        const wind = Math.round(h.wind_speed_10m[i]); const wdir = Number(h.wind_direction_10m?.[i]); const pprob = Number(h.precipitation_probability?.[i]);
        const temp = Math.round(h.temperature_2m[i]);
        const precip = Number(h.precipitation[i]||0); const pprob = Number(h.precipitation_probability?.[i]||NaN);
        setWx({wind,temp,precip,pprob});
        const rainBlock = rainGate && precip>0.05;
        const ok = (!rainBlock) && wind<=15 && temp>=55;
        setGo(ok ? "Go" : "No-Go");
      }
    }
  };

  const refresh = async ()=>{ await Promise.all([loadTides(), loadWx()]); };

  useEffect(()=>{
    if(!spotId && typeof navigator!=="undefined" && navigator.geolocation){
      navigator.geolocation.getCurrentPosition(pos=>{
        const s = SPOTS.find(s=>Math.abs(s.lat-pos.coords.latitude)<0.5 && Math.abs(s.lon-pos.coords.longitude)<0.5);
        if(s) setSpotId(s.id);
      }, ()=>{}, {timeout:3000});
    }
  },[spotId]);

  useEffect(()=>{ if(spotId){ refresh(); } },[spotId, rainGate]);

  const species = speciesForMonth(new Date().getMonth()+1);

  return <>
    <div className="card">
      <div className="row">
        <div className="col">
          <div className="small">Spot</div>
          <select value={spotId} onChange={e=>setSpotId(e.target.value)}>
            {SPOTS.map(s=><option key={s.id} value={s.id}>{s.name}</option>)}
          </select>
        </div>
        <div className="col">
          <label className="small">Rain gate</label><br/>
          <input className="toggle" type="checkbox" checked={rainGate} onChange={e=>setRainGate(e.target.checked)} />
        </div>
        <div className="col"><a className="btn refresh" onClick={refresh}>Refresh</a></div>
      </div>
    </div>

    <div className="card">
      <h3>Prime Window</h3>
      <div className="small">
        {primeLines.map((ln,i)=><div key={i}>{ln}</div>)}
      </div>
    </div>

    <div className="card">
      <h3>Conditions</h3>
      <div className="small">
        {wx ? <>Wind {wx.wind} mph {degToCompass(wx.wdir)}. Temp {wx.temp}°F. Rain {wx.precip.toFixed(2)} in. Chance {Number.isFinite(wx.pprob as number) ? `${wx.pprob}%` : "—"}</> : "Choose a spot"}
      </div>
      <div className="small">{go ? (go==="Go" ? <span className="badge go">Go</span> : <span className="badge nogo">No-Go</span>) : null}</div>
    </div>

    <div className="card">
      <h3>Active This Month</h3>
      <div className="small">{species.map(s=>`${s.name} · ${s.tip}`).join(" | ")}</div>
    </div>
  </>;
}
