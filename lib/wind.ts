
export const degToCompass = (deg:number|undefined) => {
  if(deg===undefined || isNaN(Number(deg))) return "";
  const dirs = ["N","NNE","NE","ENE","E","ESE","SE","SSE","S","SSW","SW","WSW","W","WNW","NW","NNW"];
  const ix = Math.round(((Number(deg) % 360) / 22.5)) % 16;
  return dirs[ix];
};
