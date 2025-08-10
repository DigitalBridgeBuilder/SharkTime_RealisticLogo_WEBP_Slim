
export default function Status(){
  const d = new Date();
  const begin = new Date(d.getTime()-24*3600*1000).toISOString().slice(0,10).replace(/-/g,"");
  const end = new Date(d.getTime()+24*3600*1000).toISOString().slice(0,10).replace(/-/g,"");
  return <div className="card">
    <h3>Diagnostics</h3>
    <p><a className="btn" href={`/api/noaa?station=8721147&begin=${begin}&end=${end}`} target="_blank" rel="noreferrer">Test NOAA</a></p>
    <p><a className="btn" href={`/api/weather?lat=29.474&lon=-81.126`} target="_blank" rel="noreferrer">Test Weather</a></p>
  </div>
}
