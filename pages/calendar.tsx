
import { useEffect, useState } from "react";
import { SPOTS } from "../lib/spots";

type Day = { date:string; highs:string[]; lows:string[]; windows:string[]; wind?:number; wdir?:number; tmax?:number; tmin?:number; rain?:number; pprob?:number };
export default function Calendar(){
  const [spotId,setSpotId]=useState<string>("");
  const active = SPOTS.find(s=>s.id===spotId) || SPOTS[0];
  const [rows,setRows]=useState<Day[]>([]);

  const cacheSet = (k:string,v:any)=>localStorage.setItem(k, JSON.stringify({t:Date.now(), v}));
  const cacheGet = (k:string)=>{ try{ const o=JSON.parse(localStorage.getItem(k)||""); if(!o) return null; return o.v; }catch{return null;} };

  const load = async ()=>{
    if(!active.noaaStation) { setRows([]); return; }
    const start = new Date();
    const end = new Date(start.getTime()+29*86400000);
    const b = start.toISOString().slice(0,10).replace(/-/g,"");
    const e = end.toISOString().slice(0,10).replace(/-/g,"");

    try{
      const [tideRes, wxRes] = await Promise.all([
        fetch(`/api/noaa?station=${active.noaaStation}&begin=${b}&end=${e}`),
        fetch(`/api/weatherRange?lat=${active.lat}&lon=${active.lon}`)
      ]);

      const tideTxt = await tideRes.text();
      const wxTxt = await wxRes.text();
      const tideData = JSON.parse(tideTxt);
      const wxData = JSON.parse(wxTxt);

      const preds = (tideData.predictions||[]) as {t:string; type:"H"|"L"}[];
      const by: Record<string,{H:string[];L:string[]}> = {};
      preds.forEach(p=>{
        const d=new Date(p.t);
        const key=d.toISOString().slice(0,10);
        const localTime = d.toLocaleTimeString([], {hour:"numeric",minute:"2-digit"});
        if(!by[key]) by[key]={H:[],L:[]};
        by[key][p.type].push(localTime);
      });

      const wxBy: Record<string,{wind:number;wdir?:number;tmax:number;tmin:number;rain:number;pprob?:number}> = {};
      if(wxData && wxData.daily && wxData.daily.time){
        const t=wxData.daily.time as string[];
        const w=wxData.daily.wind_speed_10m_max as number[]; const wd=wxData.daily.wind_direction_10m_dominant as number[]; const pp=wxData.daily.precipitation_probability_max as number[];
        const tx=wxData.daily.temperature_2m_max as number[];
        const tn=wxData.daily.temperature_2m_min as number[];
        const pr=wxData.daily.precipitation_sum as number[];
        for(let i=0;i<t.length;i++){
          wxBy[t[i]] = {
            wind: Math.round(w?.[i]||0), wdir: Number(wd?.[i]), pprob: Number(pp?.[i]),
            tmax: Math.round(tx?.[i]||0),
            tmin: Math.round(tn?.[i]||0),
            rain: Number(pr?.[i]||0)
          };
        }
      }

      const dates = Array.from(new Set([...Object.keys(by), ...Object.keys(wxBy)])).sort();
      const list: Day[] = dates.map(k=>{
        const tide = by[k] || {H:[],L:[]};
        const wx = wxBy[k];
        return {
          date: new Date(k).toLocaleDateString(),
          highs: tide.H,
          lows: tide.L,
          windows: windowsBy[k] || [],
          wind: wx?.wind,
          wdir: wx?.wdir,
          tmax: wx?.tmax,
          tmin: wx?.tmin,
          rain: wx?.rain,
          pprob: wx?.pprob
        };
      });

      cacheSet(`cal-${active.noaaStation}`, list);
      setRows(list);
    }catch{
      const cached = cacheGet(`cal-${active.noaaStation}`);
      if(cached) setRows(cached);
    }
  };
  useEffect(()=>{ if(spotId) load(); },[spotId]);

  return <>
    <div className="card">
      <div className="small">Spot</div>
      <select value={spotId} onChange={e=>setSpotId(e.target.value)}>
        {SPOTS.map(s=><option key={s.id} value={s.id}>{s.name}</option>)}
      </select>
    </div>
    <div className="card">
      <h3>High and Low Tides</h3>
      <table className="table">
        <thead><tr><th>Date</th><th>Highs</th><th>Lows</th><th>Windows</th><th>Conditions</th></tr></thead>
        <tbody>
        {rows.length===0 ? <tr><td colSpan={4}>Choose a spot</td></tr> :
          rows.map((d,i)=><tr key={i}>
            <td>{d.date}</td>
            <td>{d.highs.join(", ")||"—"}</td>
            <td>{d.lows.join(", ")||"—"}</td>
            <td>{(d.windows||[]).join(" | ")||"—"}</td>
            <td>{d.wind!==undefined ? `Wind ${d.wind} mph ${(d.wdir!==undefined? "(" + d.wdir + "°)": "")}. Temp ${d.tmax}°/${d.tmin}°. Rain ${Number(d.rain||0).toFixed(2)} in. Chance ${d.pprob ?? "—"}%` : "—"}</td>
          </tr>)
        }
        </tbody>
      </table>
    </div>
  </>;
}
