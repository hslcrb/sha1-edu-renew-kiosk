import React, { useState, useEffect, useRef } from 'react';

import {MEALS,mergeDays,parseDays,type Entry,type Days} from './records';
import {connect,type Link,type Status} from '../domain-link';
type Props = {stage:1|2; otherHref?:string};
const h = React.createElement;

const FOODS=['현미밥','샐러드','달걀','요거트','바나나'];
const ACTIVITIES=['걷기 20분','스트레칭 10분','러닝 15분'];
const uid=()=>Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,8);
function dateKey(offset=0){
  const d=new Date();
  d.setDate(d.getDate()+offset);
  return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');
}
function dateLabel(key:string){
  const [y,m,d]=key.split('-').map(Number);
  return new Intl.DateTimeFormat('ko-KR',{month:'long',day:'numeric',weekday:'long',year:y===new Date().getFullYear()?undefined:'numeric'}).format(new Date(y,m-1,d));
}
const paths={
  leaf:'M20 4c-8 0-14 3-14 10a6 6 0 0 0 6 6c7 0 10-8 8-16ZM5 21c3-5 6-8 11-11',
  home:'M3 10 12 3l9 7v9a2 2 0 0 1-2 2h-5v-7h-4v7H5a2 2 0 0 1-2-2z',
  history:'M5 5h14a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2Zm3-2v4m8-4v4M3 10h18M8 15h.1m4 0h.1m4 0h.1',
  meal:'M4 3v6a4 4 0 0 0 8 0V3M8 3v18M20 3c-3 3-5 6-5 11h5v7M20 3v11',
  exercise:'M2 12h5l3-8 4 16 3-8h5',
  weight:'M5 4h14a3 3 0 0 1 3 3v11a3 3 0 0 1-3 3H5a3 3 0 0 1-3-3V7a3 3 0 0 1 3-3Zm3 6a5 5 0 0 1 8 0M12 13l2-3',
  plus:'M12 5v14M5 12h14', close:'M6 6l12 12M6 18 18 6',left:'m15 18-6-6 6-6',right:'m9 18 6-6-6-6',
  아침:'M3 17h18M6 20h12M7 14a5 5 0 0 1 10 0M4 7l2 2M12 3v3M20 7l-2 2M2 13h1M21 13h1',
  점심:'M12 7a5 5 0 1 1 0 10 5 5 0 0 1 0-10M12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.5 1.5M17.5 17.5 19 19M19 5l-1.5 1.5M6.5 17.5 5 19',
  저녁:'M20 15A9 9 0 0 1 9 4 9 9 0 1 0 20 15M17 3v6M14 6h6',
  간식:'M21 13a9 9 0 1 1-10-10q-1 6 5 5 0 5 5 5ZM8 10h.1M9 16h.1M14 14h.1',
};
function Icon({name,size=20}:{name:string;size?:number}){
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={paths[name]}/></svg>;
}

function Ring({value,total,label,icon}:{value:number;total:number;label:string;icon:string}){
  return <span className={'ring '+icon} title={label}>
    <svg viewBox="0 0 40 40" aria-hidden="true" fill="none" strokeWidth="3">
      <circle cx="20" cy="20" r="18" stroke="currentColor" opacity=".12"/>
      <circle cx="20" cy="20" r="18" stroke="var(--series)" pathLength="100" strokeDasharray="100" strokeDashoffset={100*(1-Math.min(1,value/total))} transform="rotate(-90 20 20)"/>
    </svg>
    <Icon name={icon} size={17}/>
  </span>;
}

// The meadow grows a flower for each of the first eight entries on a day.
export function Meadow({count=8}:{count?:number}){
  const flowers=[[206,138],[333,125],[181,155],[302,149],[234,168],[348,154],[152,143],[316,174]];
  function follow(event:React.PointerEvent<SVGSVGElement>){
    const svg=event.currentTarget;
    if(window.matchMedia('(prefers-reduced-motion: reduce)').matches)return;
    const transform=svg.getScreenCTM();
    if(!transform)return;
    const point=new DOMPoint(event.clientX,event.clientY).matrixTransform(transform.inverse());
    const angle=Math.atan2(point.y-98,point.x-262);
    svg.style.setProperty('--gaze-x',Math.cos(angle)*2.6+'px');
    svg.style.setProperty('--gaze-y',Math.sin(angle)*2.2+'px');
  }
  return <svg onPointerMove={follow} onPointerLeave={e=>{
    e.currentTarget.style.removeProperty('--gaze-x');
    e.currentTarget.style.removeProperty('--gaze-y');
  }} className="meadow" viewBox="0 0 360 180" aria-hidden="true" preserveAspectRatio="xMaxYMax meet">
    <defs>
      <linearGradient id="hills" x2="0" y2="1"><stop stopColor="#c3e66b"/><stop offset="1" stopColor="#74cb78"/></linearGradient>
      <linearGradient id="sprout" x2=".4" y2="1"><stop stopColor="#fff"/><stop offset=".75" stopColor="#fffbea"/><stop offset="1" stopColor="#f0e3a3"/></linearGradient>
      <path id="tuft" d="M0 0q-5 -12 1 -16 3 -1 3 12 6 -12 10 -7 1 4 -8 12Z"/>
    </defs>
    <circle cx="321" cy="36" r="24" fill="#ffcd61"/>
    <g fill="white" opacity=".87" className="cloud">
      <path d="M136 54q1-11 13-10a14 14 0 0 1 27 1q12 -3 14 9Z"/>
      <path d="M290 53q2-6 10-6 8-16 19 0 8-1 10 6Z"/>
    </g>
    <path fill="#a6dba7" d="M32 180Q123 42 235 100Q319 70 360 78V180Z"/>
    <path fill="#62b88c" d="M0 180Q200 140 360 61V180Z"/>
    {[[330,94,18],[352,98,29],[169,113,16],[142,118,24]].map(([x,y,s])=>
      <g transform={'translate('+x+' '+y+')'} key={x}><ellipse cy={-s} rx={s*.43} ry={s} fill="#23875f"/><path d={'M0 4v-'+s+'l-3 -3m3 8 4 -4'} stroke="#135447" strokeWidth="2" fill="none"/></g>)}
    <path fill="url(#hills)" d="M0 124Q84 163 175 119Q287 80 360 115V180H0Z"/>
    <path d="M-120 147Q42 83 181 152L296 180H-120Z" fill="#49b779"/>
    <path d="M-120 159Q12 112 168 180H-120Z" fill="#148059"/>
    <g fill="#218055" opacity=".75">
      {[[178,127],[313,114],[117,142],[228,153],[158,168],[333,161],[84,154]].map(([x,y])=><use key={x} href="#tuft" transform={'translate('+x+' '+y+') scale(.52)'}/>)}
    </g>
    <ellipse cx="264" cy="140" rx="40" ry="6" fill="#155a3e" opacity=".2"/>
    <g className="seed" key={count}>
      <g className="sway">
        <path d="M263 78q3 -27 -4 -35" fill="none" stroke="#137348" strokeWidth="5"/>
        <path d="M261 52Q227 59 225 28Q248 19 261 52" fill="#1aa25c"/>
        <path d="M262 53Q256 20 294 17Q297 44 262 53" fill="#5fc936"/>
        <path d="M236 36Q253 41 262 52Q270 34 282 29" stroke="#167b44" strokeWidth="2" fill="none"/>
      </g>
      <ellipse cx="244" cy="135" rx="10" ry="6.5" fill="#194738"/>
      <ellipse cx="282" cy="135" rx="10" ry="6.5" fill="#194738"/>
      <path fill="url(#sprout)" d="M264 58C247 58 219 82 219 109C219 127 235 134 265 134Q307 134 307 107C307 85 279 58 264 58"/>
      <path d="M222 119Q207 121 211 107M304 113Q320 108 314 94" fill="none" stroke="#fffbed" strokeLinecap="round" strokeWidth="9"/>
      <g className="gaze"><g fill="#173d33" className="eyes"><ellipse cx="247" cy="98" rx="3.3" ry="5"/><ellipse cx="277" cy="98" rx="3.3" ry="5"/></g></g>
      <g fill="#ffa17e"><ellipse cx="237" cy="106" rx="6" ry="3.5"/><ellipse cx="286" cy="106" rx="6" ry="3.5"/></g>
      <path d="M256 104q6 8 12 0" fill="none" stroke="#173d33" strokeLinecap="round" strokeWidth="2.7"/>
    </g>
    {flowers.slice(0,count).map(([x,y],i)=><g key={x} transform={'translate('+x+' '+y+') scale('+(i%2?.95:.78)+')'}>
      <g className="bloom"><path d="M0 0v10l5 -5" stroke="#167749" strokeWidth="2" fill="none"/>
        {[0,72,144,216,288].map(a=><ellipse key={a} transform={'rotate('+a+')'} cy="-4" rx="3.3" ry="4.2" fill={i%3?'#fffdf2':'#ff9a6f'}/>)}
        <circle r="3.3" fill="#ffc62d"/>
      </g>
    </g>)}
  </svg>;
}

function samples():Days{
  return {
    [dateKey()]:{entries:[{id:'sample1',kind:'meal',name:'요거트',meal:'아침'},{id:'sample2',kind:'meal',name:'현미밥',meal:'점심'},{id:'sample3',kind:'exercise',name:'걷기',minutes:20},{id:'sample4',kind:'weight',value:65.2}]},
    [dateKey(-1)]:{entries:[{id:'sample5',kind:'meal',name:'달걀',meal:'아침'},{id:'sample6',kind:'exercise',name:'스트레칭',minutes:10},{id:'sample7',kind:'weight',value:65.3}]}
  };
}
function entriesAt(days:Days,date:string):Entry[]{
  return Array.isArray(days[date]?.entries)?days[date].entries:[];
}
function weightOnOrBefore(days:Days,date:string){
  for(const key of Object.keys(days).filter(k=>k<=date).sort().reverse()){
    const last=entriesAt(days,key).filter(x=>x.kind==='weight').at(-1);
    if(last)return last.value;
  }
}
export default function HarugyeolApp({stage=2,otherHref}: Props){
  const modern=stage===2,key=`harugyeol-stage-${stage}` as const;
  const [view,setView]=useState(modern?'home':'meal'),[demo,setDemo]=useState(false);
  const [days,setDays]=useState<Days>({}),[offset,setOffset]=useState(0);
  const [ready,setReady]=useState(false),[panel,setPanel]=useState('');
  const [meal,setMeal]=useState('아침'),[name,setName]=useState('');
  const [exercise,setExercise]=useState(''),[mins,setMins]=useState('20'),[weight,setWeight]=useState('');
  const [message,setMessage]=useState(''),[undo,setUndo]=useState<{date:string;added:string[];removed:Entry[]}|null>(null);
  const [saveError,setSaveError]=useState(false);
  const [connection,setConnection]=useState<Status>('local');
  const [retry,reconnect]=useState(0);
  const link=useRef<Link|null>(null);
  useEffect(()=>{
    const q=new URLSearchParams(window.location.search);
    const screen=q.get('screen'),preview=q.get('demo')==='1';
    const allowed=modern?['home','meal','food','exercise','weight','history']:['meal','exercise','weight','history'];
    if(allowed.includes(screen)){
      setView(screen);
      if(modern&&['meal','exercise','weight'].includes(screen))setPanel(screen);
    }
    setDemo(preview);
    if(preview){
      setDays(samples());
      if(screen==='weight')setWeight('65.2');
      if(screen==='meal'||screen==='food')setMeal('점심');
    }else{
      try{
        const parsed=parseDays(localStorage.getItem(key)??'{}');
        setDays(parsed);
        if(screen==='weight'&&modern)setWeight(String(weightOnOrBefore(parsed,dateKey())??''));
      }catch{setSaveError(true)}
    }
    setReady(true);
  },[key,modern]);
  useEffect(()=>{
    if(!ready||demo||saveError)return;
    if(!otherHref?.startsWith('/'))return;
    const store=connect(key,raw=>{
      const received=parseDays(raw);
      setDays(current=>{
        const merged=mergeDays(current,received);
        return JSON.stringify(current)===JSON.stringify(merged)?current:merged;
      });
    },state=>{
      if(state==='error')setSaveError(true);
      setConnection(state);
    });
    link.current=store;
    return ()=>{store.close();link.current=null};
  },[ready,demo,saveError,key,otherHref,retry]);
  useEffect(()=>{
    if(!ready||demo||saveError)return;
    const value=JSON.stringify(days);
    if(link.current)link.current.save(value);
    else try{localStorage.setItem(key,value)}catch{setSaveError(true)}
  },[days,ready,key,demo,saveError]);

  const date=dateKey(offset),entries=entriesAt(days,date);
  const meals=entries.filter(x=>x.kind==='meal'),moves=entries.filter(x=>x.kind==='exercise'),weights=entries.filter(x=>x.kind==='weight');
  const latest=weights.at(-1)?.value, minutes=moves.reduce((a,x)=>a+x.minutes,0);
  const ordered=Object.keys(days).sort().reverse();
  const prior=weightOnOrBefore(days,dateKey(offset-1));
  const lastWeight=latest??prior;
  function recent(kind:'meal'|'exercise'){
    const labels=ordered.flatMap(k=>entriesAt(days,k).slice().reverse().filter((x):x is Exclude<Entry,{kind:'weight'}>=>x.kind===kind)
      .map(x=>x.kind==='exercise'?x.name+' '+x.minutes+'분':x.name));
    return [...new Set(labels)].slice(0,3);
  }
  function commit(next:Entry[],msg:string){
    if(!ready)return;
    const added=next.filter(e=>!entries.some(x=>x.id===e.id));
    const removed=entries.filter(e=>!next.some(x=>x.id===e.id));
    setUndo({date,added:added.map(e=>e.id),removed});
    setDays(old=>mergeDays(old,{[date]:{entries:added,removed:removed.map(e=>e.id)}}));
    setMessage(msg);
  }
  function addMeal(n:string){
    if(!n.trim())return;
    commit([...entries,{id:uid(),kind:'meal',name:n.trim(),meal}],'식단을 기록했어요');
    setName('');setPanel('');
    if(view==='food')go('meal',true);
  }
  function addMove(n:string,m:number){
    if(!n.trim()||!Number.isInteger(m)||m<1||m>1440)return;
    commit([...entries,{id:uid(),kind:'exercise',name:n.trim(),minutes:m}],'운동을 기록했어요');
    setExercise('');setPanel('');
  }
  function addWeight(){
    const v=Number(weight);
    if(!Number.isFinite(v)||v<1||v>700)return;
    commit([...entries,{id:uid(),kind:'weight',value:Math.round(v*10)/10}],'체중을 기록했어요');
    setPanel('');
  }
  function dismiss(){setMessage('');setUndo(null)}
  function open(p:string,m?:string){
    setPanel(panel===p&&(!m||m===meal)?'':p);
    if(m)setMeal(m);
    setName('');setExercise('');
    if(p==='weight')setWeight(String(lastWeight??''));
  }
  function changeDay(n:number){
    const next=Math.min(0,n);
    if(next===offset)return;
    setOffset(next);setName('');setExercise('');setWeight('');dismiss();
    setPanel(modern&&['meal','exercise','weight'].includes(view)?view:'');
    if(modern&&view==='weight'){
      const previous=weightOnOrBefore(days,dateKey(next));
      setWeight(String(previous??''));
    }
  }
  function revert(){
    if(!undo)return;
    // Invert only this operation, preserving later entries from the other address.
    const restored=undo.removed.map(e=>({...e,id:uid()}));
    setDays(old=>mergeDays(old,{[undo.date]:{entries:restored,removed:undo.added}}));
    setUndo(null);setMessage('기록을 되돌렸어요');
  }
  function go(v:string,keepUndo=false){
    setView(v);setPanel(modern&&['meal','exercise','weight'].includes(v)?v:'');
    setName('');setExercise('');
    if(v==='weight')setWeight(String(lastWeight??''));
    if(!keepUndo)dismiss();
    if(!demo&&typeof window!=='undefined'){
      const u=new URL(window.location.href);u.searchParams.set('screen',v);window.history.replaceState(null,'',u)
    }
    window.scrollTo({top:0,behavior:'instant'});
  }
  function entry(x:Entry){
    const title=x.kind==='weight'?x.value.toFixed(1)+' kg':x.name;
    return <div className="entry" key={x.id}>
      <span className={'tile '+x.kind}><Icon name={x.kind}/></span>
      <div><strong>{title}</strong><small>{x.kind==='meal'?x.meal:x.kind==='exercise'?x.minutes+'분':'체중'}</small></div>
      <button type="button" className="del" onClick={()=>commit(entries.filter(y=>y.id!==x.id),'기록을 삭제했어요')} aria-label={(x.kind==='weight'?'체중':x.name)+' 삭제'}>삭제</button>
    </div>;
  }
  const menu=modern?[['home','오늘'],['meal','식단'],['exercise','운동'],['weight','체중'],['history','기록']]:[['meal','식단'],['exercise','운동'],['weight','체중'],['history','기록']];
  const nav=<nav className="screen-nav" aria-label="기록 화면">{menu.map(([id,label])=>
    <button key={id} disabled={!ready} onClick={()=>go(id)} aria-current={view===id||view==='food'&&id==='meal'?'page':undefined}><Icon name={id} size={19}/>{label}</button>)}</nav>;
  const dateNav=<div className="day">
    <button aria-label="이전 날짜" onClick={()=>changeDay(offset-1)}><Icon name="left"/></button>
    <h2>{dateLabel(date)}</h2>
    <button disabled={offset===0} aria-label="다음 날짜" onClick={()=>changeDay(offset+1)}><Icon name="right"/></button>
    {offset<0&&<button className="today" onClick={()=>changeDay(0)}>오늘</button>}
  </div>;
  const mealSelect=<select value={meal} onChange={e=>setMeal(e.target.value)} aria-label="끼니">{MEALS.map(m=><option key={m}>{m}</option>)}</select>;
  const mealForm=<form className="formline" onSubmit={e=>{e.preventDefault();addMeal(name)}}>
    <input value={name} onChange={e=>setName(e.target.value)} placeholder="음식 이름" aria-label="음식 이름" maxLength={80} required/>
    <button className="primary" disabled={!ready||!name.trim()}>저장</button>
  </form>;
  const exerciseForm=<form className="subform" onSubmit={e=>{e.preventDefault();addMove(exercise,Number(mins))}}>
    <input value={exercise} onChange={e=>setExercise(e.target.value)} placeholder="운동 이름" aria-label="운동 이름" required maxLength={80}/>
    <div className="formline"><label>시간<input type="number" value={mins} onChange={e=>setMins(e.target.value)} aria-label="운동 시간(분)" min={1} max={1440} required/>분</label>
    <button className="primary" disabled={!ready||!exercise.trim()}>저장</button></div>
  </form>;
  const weightForm=<form className="subform" onSubmit={e=>{e.preventDefault();addWeight()}}>
    <div className="weight-steps">
      {modern&&<button type="button" onClick={()=>setWeight(Math.max(1,Number(weight)-.1).toFixed(1))} aria-label="0.1 kg 줄이기" disabled={!weight||Number(weight)<=1}>−</button>}
      <input value={weight} onChange={e=>setWeight(e.target.value)} placeholder="kg" aria-label="체중 kg" type="number" inputMode="decimal" min={1} max={700} step={.1} required/>
      {modern&&<button type="button" onClick={()=>setWeight(Math.min(700,Number(weight)+.1).toFixed(1))} aria-label="0.1 kg 늘리기" disabled={!weight||Number(weight)>=700}>+</button>}
    </div><button className="primary" disabled={!ready||!weight}>체중 저장</button>
  </form>;
  const summary=<section className="overview" aria-label="하루 요약">
    <div className="landscape">
      <Meadow count={entries.length}/>
      <div className="counter"><h2>{offset===0?'오늘의 기록':'이날의 기록'}</h2>
        <strong key={entries.length}>{entries.length}</strong> 건
      </div>
    </div>
    <div className="quick">
      {[
        ['meal','식단',meals.length+'','건'],
        ['exercise','운동',minutes+'','분'],
        ['weight',latest==null&&prior!=null?'최근 체중':'체중',lastWeight?.toFixed(1)??'미기록',lastWeight==null?'':'kg']
      ].map(([id,label,value,unit])=><button key={id} onClick={()=>jump(id)} aria-label={label+' 기록 추가'} aria-description={value+unit}>
        <span>
          {id==='meal'?<Ring icon={id} label="기록한 끼니 종류 · 4가지 기준" value={new Set(meals.map(x=>x.meal)).size} total={4}/>:
            id==='exercise'?<Ring icon={id} label="운동 시간 · 30분 기준" value={minutes} total={30}/>:
            <Ring icon={id} label="선택한 날짜의 체중 기록 여부" value={weights.length} total={1}/>}
          {label}<Icon name="plus" size={15}/>
        </span>
        <b>{value}<small>{unit}</small></b>
      </button>)}
    </div>
  </section>;
  function jump(p:string){
    const hour=new Date().getHours(),m=p==='meal'?MEALS[hour<11?0:hour<16?1:2]:undefined;
    if(panel!==p||m&&meal!==m)open(p,m);
    requestAnimationFrame(()=>document.getElementById(p+'-editor')?.scrollIntoView({block:'nearest'}));
  }
  function presetMoves(){
    return [...new Set([...recent('exercise'),...ACTIVITIES])].map(a=>
      <button key={a} className="chip" disabled={!ready} onClick={()=>{
        const match=a.match(/^(.*) (\d+)분$/);
        if(match)addMove(match[1],Number(match[2]));
      }}>{a}</button>);
  }
  const mealCard=<section className="panel" id="meals">
    <div className="section-title"><h2>식단</h2><small>{meals.length}건 기록</small></div>
    {MEALS.map(m=>{
      const items=meals.filter(x=>x.meal===m),expanded=panel==='meal'&&meal===m;
      return <div key={m} className="meal-group">
        <button className="mealrow" onClick={()=>open('meal',m)} aria-expanded={expanded} aria-label={m+' 기록 '+(expanded?'닫기':'추가')} aria-description={items.map(x=>x.name).join(', ')||'아직 기록 없음'}>
          <span className={'tile '+m}><Icon name={m}/></span>
          <span className="meal-name"><strong>{m}</strong><small>{items.length?items.map(x=>x.name).join(', '):'아직 기록 없음'}</small></span>
          <span className="add"><Icon name={expanded?'close':'plus'}/></span>
        </button>
        {expanded&&<div id="meal-editor" className="editor">
          <div className="chips">{[...new Set([...recent('meal'),...FOODS])].map(n=>
            <button key={n} className="chip" disabled={!ready} onClick={()=>addMeal(n)}>{n}</button>)}
            <button className="chip direct" onClick={()=>go('food')}>직접 입력</button>
          </div>
          {mealForm}{items.map(entry)}
        </div>}
      </div>;
    })}
  </section>;
  const moveCard=<section className="metric" id="exercise">
    <div className="rowtop"><span className="tile exercise"><Icon name="exercise"/></span>
      <div><h3>운동</h3><small>{moves.length}회 기록</small></div><b>{minutes}<small> 분</small></b></div>
    <button className="ghost" onClick={()=>open('exercise')} aria-expanded={panel==='exercise'}>{panel==='exercise'?'닫기':'운동 기록 + '}</button>
    {panel==='exercise'&&<div id="exercise-editor" className="editor"><div className="chips">{presetMoves()}</div>{exerciseForm}{moves.map(entry)}</div>}
  </section>;
  const weightCard=<section className="metric" id="weight">
    <div className="rowtop"><span className="tile weight"><Icon name="weight"/></span>
      <div><h3>체중</h3><small>{latest!=null?'마지막 기록':prior==null?'선택 사항':'이전 기록'}</small></div>
      <b>{lastWeight?.toFixed(1)??'미기록'}{lastWeight!=null&&<small> kg</small>}</b></div>
    <button className="ghost" onClick={()=>open('weight')} aria-expanded={panel==='weight'}>{panel==='weight'?'닫기':'체중 기록 + '}</button>
    {panel==='weight'&&<div id="weight-editor" className="editor">
      {prior!=null&&<button className="chip" onClick={()=>setWeight(prior.toFixed(1))}>이전 체중 {prior.toFixed(1)} kg 불러오기</button>}
      {weightForm}{weights.map(entry)}
    </div>}
  </section>;
  const intro=(title:string,desc:string)=><div className="screen-intro"><h2>{title}</h2><p>{desc}</p></div>;
  const home=<>{summary}<div className="dashboard">{mealCard}<div className="mini-grid">{moveCard}{weightCard}</div></div>
    <button className="focus-link" onClick={()=>go('history')}>기록 모아보기 <Icon name="right" size={17}/></button></>;
  const empty=<p className="empty">아직 기록이 없어요.</p>;
  // Keep the selected day visible in the same seven-day block when reading the chart.
  const weekEnd=Math.ceil(offset/7)*7;
  const week=Array.from({length:7},(_,i)=>{
    const n=weekEnd-6+i,k=dateKey(n),list=entriesAt(days,k);
    return {n,k,list};
  });
  const maximum=Math.max(1,...week.map(d=>d.list.length));
  const history=<>{modern&&<section className="panel chart">
      <div className="section-title"><h2>일주일의 기록</h2><small>{week.filter(d=>d.list.length).length}일 기록</small></div>
      <div className="columns">{week.map(({n,k,list})=><button key={k} aria-pressed={date===k} aria-label={dateLabel(k)+' 기록 '+list.length+'건'} onClick={()=>changeDay(n)}>
        <span>{list.length}</span>
        <span className="plot">{(['meal','exercise','weight'] as const).map(kind=><i key={kind} className={kind} style={{height:(100*list.filter(x=>x.kind===kind).length/maximum)+'%'}}/>)}</span>
        <span>{n===0?'오늘':Number(k.slice(-2))+'일'}</span>
      </button>)}</div>
      <div className="legend"><b>{Number(date.slice(-2))}일</b><span className="meal">식단 {meals.length}건</span><span className="exercise">운동 {moves.length}건</span><span className="weight">체중 {weights.length}건</span></div>
    </section>}
    <section className="panel"><div className="section-title"><h2>{offset===0?'오늘의 기록':dateLabel(date)}</h2><small>{entries.length}건</small></div>{entries.length?entries.map(entry):empty}</section></>;
  const basicList=(title:string,items:Entry[])=><div className="panel"><h2>{title}</h2>{items.length?items.map(entry):empty}</div>;
  // Static build checks use this exact declaration to verify per-screen cache invalidation.
  const basicMeal=<>{h('section',{className:'panel'},h('h2',null,'식단 기록'),h('div',{className:'form'},<label>끼니{mealSelect}</label>,mealForm))}{basicList('식단 내역',meals)}</>;
  const basicMove=<><section className="panel"><h2>운동 기록</h2>{exerciseForm}</section>{basicList('운동 내역',moves)}</>;
  const basicWeight=<><section className="panel"><h2>체중 기록</h2>{weightForm}</section>{basicList('체중 내역',weights)}</>;
  const contents=view==='history'?history:!modern?
    (view==='exercise'?basicMove:view==='weight'?basicWeight:basicMeal):
    view==='home'?home:view==='meal'?<>
      {intro('어떤 식사를 했나요?','끼니를 열고 음식을 누르면 바로 기록돼요.')}
      {mealCard}<button className="focus-link" onClick={()=>go('food')}>새 음식 직접 입력 <Icon name="right" size={17}/></button>
    </>:view==='food'?<>
      {intro('음식 직접 입력','끼니를 고르고 먹은 음식의 이름을 적어 주세요.')}
      <section className="panel"><label>끼니 선택{mealSelect}</label><h2>음식 이름</h2>{mealForm}</section>
      <button className="focus-link" onClick={()=>go('meal')}><Icon name="left" size={17}/> 빠른 식단 기록으로 돌아가기</button>
    </>:view==='exercise'?<>
      {intro('어떻게 움직였나요?','운동을 누르거나 이름과 시간을 직접 입력하세요.')}{moveCard}
    </>:<>
      {intro('나의 체중 기록','원할 때만 기록하세요. 0.1 kg씩 조절할 수 있어요.')}{weightCard}
    </>;
  // The offline adapter also rewrites these two destinations for file:// submissions.
  const foot=h('footer',{className:'foot'},h('span',null,'교육용 프로토타입 · 기기 내 저장 · 건강 평가 없음'),h('a',{href:otherHref|| (modern?'stage-1.html':'stage-2.html')},modern?'1단계 초기안 보기':'2단계 개선안 보기'));
  const landingHref=otherHref?.startsWith('#')?'#home':'/harugyeol/';
  return <main className={'shell '+(modern?'modern':'simple')+(view==='home'?'':' focus')} data-screen={view} data-ready={ready} data-demo={demo}>
    <header className="header">
      <h1><a href={landingHref} aria-label="하루결 처음으로"><span><Icon name="leaf" size={22}/></span>하루결</a></h1>
      <span className="version">{modern?'2단계 개선안':'1단계 초기안'}</span>
    </header>
    {demo&&<p className="demo-note">시연용 예시 기록 · {h('a',{href:otherHref?('?screen='+view):('stage-'+stage+'.html?screen='+view)},'내 기록으로 전환')}</p>}
    {nav}{dateNav}
    {saveError&&<p role="alert">기기 저장을 사용할 수 없어요. 새로고침하면 새 기록이 사라져요.</p>}
    <div className="contents" key={view}>{contents}</div>{foot}
    {!demo&&!saveError&&connection!=='local'&&<p className="domain-state" role="status" data-connection={connection}>
      {connection==='linked'?'이 브라우저에서 한글·영문 주소의 기록이 연결됐어요.':
       connection==='pending'?'이 브라우저의 다른 한봄 주소와 연결 중이에요.':
       <>현재 주소에만 저장 중이에요. <button type="button" onClick={()=>reconnect(n=>n+1)}>다시 연결</button></>}
    </p>}
    <div className={message?'status':'sr'} role="status" aria-live="polite">{message}
      {undo&&<button onClick={revert}>실행 취소</button>}
      {message&&<button onClick={dismiss} aria-label="알림 닫기"><Icon name="close" size={18}/></button>}
    </div>
  </main>;
}
