
export const fmtTime = (d:Date) => d.toLocaleTimeString([], {hour:"numeric", minute:"2-digit"});
export const fmtDate = (d:Date) => d.toLocaleDateString();
export const groupByDate = (preds: {t:string; type:"H"|"L"}[]) => {
  const by: Record<string,{H:string[];L:string[]}> = {};
  preds.forEach(p=>{
    const d = new Date(p.t);
    const key = d.toISOString().slice(0,10);
    if(!by[key]) by[key]={H:[],L:[]};
    by[key][p.type].push(fmtTime(d));
  });
  return by;
};
