export type Entry =
  | {id:string;kind:'meal';name:string;meal:string}
  | {id:string;kind:'exercise';name:string;minutes:number}
  | {id:string;kind:'weight';value:number};
export type Days = Record<string,{entries:Entry[];removed?:string[]}>;
export const MEALS=['아침','점심','저녁','간식'];

function validEntry(e:Entry){
  if(!e||typeof e.id!=='string'||!e.id)return false;
  if(e.kind==='weight')return Number.isFinite(e.value);
  if(typeof e.name!=='string')return false;
  return e.kind==='meal'?MEALS.includes(e.meal):e.kind==='exercise'&&Number.isFinite(e.minutes);
}

// Accept the old {entries} format. Never treat unreadable data as an empty day.
export function parseDays(raw:string):Days {
  const days: Days=JSON.parse(raw);
  if(!days||typeof days!=='object'||Array.isArray(days))throw Error('Invalid journal');
  for(const [date,day] of Object.entries(days)){
    if(!/^\d{4}-\d{2}-\d{2}$/.test(date)||!Array.isArray(day?.entries)||!day.entries.every(validEntry)
      || (day.removed!==undefined && (!Array.isArray(day.removed)||!day.removed.every(id=>typeof id==='string'&&id)))){
      throw Error('Invalid journal date or entry');
    }
  }
  return days;
}

// Entries are immutable. Retaining only removed IDs prevents a disconnected
// tab from bringing back a deleted meal, exercise or weight when it reconnects.
export function mergeDays(a:Days,b:Days):Days {
  const merged:Days={};
  for(const date of Array.from(new Set([...Object.keys(a),...Object.keys(b)])).sort()){
    const removed=new Set([...(a[date]?.removed||[]),...(b[date]?.removed||[])]);
    const byId=new Map<string,Entry>();
    for(const item of [...(a[date]?.entries||[]),...(b[date]?.entries||[])]){
      if(removed.has(item.id))continue;
      const previous=byId.get(item.id);
      if(previous&&JSON.stringify(previous)!==JSON.stringify(item))throw Error('Conflicting entry ID');
      byId.set(item.id,item);
    }
    // IDs start with a base-36 millisecond timestamp. Both peers use the
    // same order so a repeated exchange is a no-op, including for weights.
    const ids=Array.from(byId.keys()).sort((x,y)=>{
      const a=x.split('-')[0],b=y.split('-')[0];
      return a.length-b.length || (x<y?-1:x>y?1:0);
    });
    merged[date]={entries:ids.map(id=>byId.get(id))};
    if(removed.size)merged[date].removed=Array.from(removed).sort();
  }
  return merged;
}
