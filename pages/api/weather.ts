
import type { NextApiRequest, NextApiResponse } from "next";
export default async function handler(req:NextApiRequest, res:NextApiResponse){
  try{
    const lat = String(req.query.lat ?? "");
    const lon = String(req.query.lon ?? "");
    const api = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}` +
      `&hourly=temperature_2m,precipitation,precipitation_probability,wind_speed_10m,wind_direction_10m` +
      `&forecast_days=1&timezone=auto&temperature_unit=fahrenheit&wind_speed_unit=mph&precipitation_unit=inch`;
    const r = await fetch(api);
    const text = await r.text();
    res.setHeader("Access-Control-Allow-Origin","*");
    res.setHeader("Content-Type","application/json");
    res.status(200).send(text);
  }catch(e:any){
    res.setHeader("Access-Control-Allow-Origin","*");
    res.status(200).json({error:"Weather fetch failed", detail:String(e)});
  }
}
