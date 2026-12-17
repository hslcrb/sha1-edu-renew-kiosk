import {useEffect,useRef,useState,type FormEvent} from 'react';
import {MEALS,mergeDays,parseDays,type Days,type Entry} from './records';
import {connect,type Link,type Status} from '../domain-link';
import {Field,Icon,Stamp} from './experience-art';

type Kind=Entry['kind'];
type Screen='home'|'history'|'food'|Kind;
type Props={version:2|3;offline?:boolean};
type Draft={meal:string;name:string;minutes:string;weight:string;edit?:Entry};
type Change={day:string;added?:Entry;removed?:Entry};
const names={meal:'식단',exercise:'운동',weight:'체중'};
const tabs={home:'홈',...names,history:'기록'};
const kinds=Object.keys(names) as Kind[];
const menu=Object.keys(tabs) as Screen[];
const foodList=['현미밥','샐러드','달걀','바나나','요거트','두부'];
const moveList=[['걷기',20],['러닝',15],['스트레칭',10]] as const;
const prompts={meal:'어떤 식사를 했나요?',food:'음식 이름을 적어 주세요',exercise:'어떻게 움직였나요?',weight:'오늘의 체중을 남겨요'};
const labels={meal:'끼니와 음식을 고른 뒤 저장해요.',food:'목록에 없는 음식도 기록해요.',exercise:'운동과 시간을 조절한 뒤 저장해요.',weight:'원하는 날에만 기록해도 괜찮아요.'};
const uid=(original?:Entry)=>(original?.id.split('-')[0]||Date.now().toString(36))+'-'+Math.random().toString(36).slice(2,10);
const today=()=>new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Seoul'}).format(new Date());
const shift=(key:string,n:number)=>new Date(Date.parse(key)+86400000*n).toISOString().slice(0,10);
const short=(day:string)=>Number(day.slice(5,7))+'월 '+Number(day.slice(-2))+'일';
const weekday=(day:string)=>'일월화수목금토'[new Date(day).getUTCDay()];
const number=(v:number)=>v.toFixed(1);
const title=(entry:Entry)=>entry.kind==='weight'?number(entry.value)+' kg':entry.name;
const detail=(entry:Entry)=>entry.kind==='meal'?entry.meal:entry.kind==='exercise'?entry.minutes+'분':'체중';
const blank=(kind:Kind,meal:string):Draft=>({meal,name:'',minutes:kind==='exercise'?'20':'',weight:''});
const demoDays=(date:string):Days=>{
  const sample:Days={};
  for(let i=0;i<7;i++){
    const day=shift(date,-i);
    const options:Entry[]=[
      {kind:'weight',id:'100-seed',value:64.3+i*.1},
      {kind:'meal',id:'101-seed',name:'그릭 요거트',meal:'아침'},
      {kind:'meal',id:'102-seed',name:'닭가슴살 샐러드',meal:'점심'},
      {kind:'exercise',id:'103-seed',name:'산책',minutes:25},
      {kind:'exercise',id:'104-seed',name:'스트레칭',minutes:10}
    ];
    sample[day]={entries:options.slice(0,[4,2,5,0,3,1,3][i])};
  }
  return sample;
};

export default function Experience({version,offline=false}:Props){
  const final=version===3;
  const stage=final?'stage-4':'stage-3';
  const key=final?'harugyeol-stage-4':'harugyeol-stage-3';
  const [ready,setReady]=useState(false);
  const [demo,setDemo]=useState(false);
  const [days,setDays]=useState<Days>({});
  const [view,setView]=useState<Screen>('home');
  const [day,setDay]=useState(today);
  const [current,setCurrent]=useState(today);
  const [large,zoom]=useState(false);
  const [filter,show]=useState<Kind|'all'>('all');
  const [drafts,setDrafts]=useState<Record<string,Draft>>({});
  const [error,setError]=useState('');
  const [status,setStatus]=useState<Status>('local');
  const [retry,reconnect]=useState(0);
  const [action,setAction]=useState<Change|null>(null);
  const [message,setMessage]=useState('');
  const titleRef=useRef<HTMLHeadingElement>(null);
  const link=useRef<Link|null>(null);
  const navigate=useRef(false);
  const kind:Kind=view==='exercise'||view==='weight'?view:'meal';
  const draftKey=day+kind;
  const hour=Number(new Intl.DateTimeFormat('en-GB',{timeZone:'Asia/Seoul',hour:'2-digit'}).format(new Date()));
  const meal=hour<11?'아침':hour<16?'점심':'저녁';
  const draft=drafts[draftKey]||blank(kind,meal);
  const edit=draft.edit;
  const currentDay=day===current;
  const list=days[day]?.entries||[];
  const selected=list.filter(e=>e.kind===kind);
  const visible=filter==='all'?list:list.filter(e=>e.kind===filter);
  const lastDays=Object.keys(days).filter(date=>date<=day).sort().reverse().flatMap(date=>days[date].entries.slice().reverse());
  const lastWeight=lastDays.find(e=>e.kind==='weight');
  const recentFood=Array.from(new Set([...lastDays.filter(e=>e.kind==='meal').map(e=>e.name),...foodList])).slice(0,6);
  const recentMoves=new Map<string,number>();
  for(const entry of lastDays)if(entry.kind==='exercise'&&!recentMoves.has(entry.name))recentMoves.set(entry.name,entry.minutes);
  for(const [name,mins] of moveList)if(!recentMoves.has(name))recentMoves.set(name,mins);
  const counts={meal:list.filter(e=>e.kind==='meal').length,exercise:list.reduce((sum,e)=>e.kind==='exercise'?sum+e.minutes:sum,0),weight:list.some(e=>e.kind==='weight')?number(lastWeight.value):'미기록'};
  const units={meal:'건',exercise:'분',weight:counts.weight==='미기록'?'':'kg'};
  const weekEnd=shift(day,Math.floor((Date.parse(current)-Date.parse(day))/86400000)%7);
  const week=Array.from({length:7},(_,i)=>shift(weekEnd,i-6));
  const size=(date:string)=>days[date]?.entries.length||0;
  const max=Math.max(1,...week.map(size));

  useEffect(()=>{
    const params=new URLSearchParams(offline?location.hash.split('?')[1]:location.search);
    const screen=params.get('screen') as Screen;
    const preview=params.get('demo')==='1',date=today();
    setCurrent(date);setDay(date);setDemo(preview);
    if(menu.includes(screen)||screen==='food')setView(screen);
    if(preview){
      setDays(demoDays(date));
      // A direct link to a demonstration opens a realistic, unsaved example.
      if(screen==='food'||screen==='meal')setDrafts({[date+'meal']:{...blank('meal','점심'),name:screen==='meal'?'현미밥':'버섯 두부 덮밥'}});
      if(screen==='exercise')setDrafts({[date+'exercise']:{...blank('exercise',''),name:'걷기'}});
      if(screen==='weight')setDrafts({[date+'weight']:{...blank('weight',''),weight:'64.3'}});
    }else{
      try{setDays(parseDays(localStorage.getItem(key)??'{}'))}catch{setStatus('error')}
    }
    setReady(true);
    const refresh=()=>setCurrent(today());
    const timer=window.setInterval(refresh,60000);
    window.addEventListener('focus',refresh);
    return ()=>{clearInterval(timer);window.removeEventListener('focus',refresh)};
  },[key,offline]);

  useEffect(()=>{
    if(!ready||demo)return;
    const apply=(raw:string)=>{
      const incoming=parseDays(raw);
      setDays(old=>mergeDays(old,incoming));
    };
    if(offline){
      const sync=(event:StorageEvent)=>{
        if(event.key!==key||!event.newValue)return;
        try{apply(event.newValue)}catch{setStatus('error')}
      };
      window.addEventListener('storage',sync);
      return ()=>window.removeEventListener('storage',sync);
    }
    const peer=connect(key,apply,state=>setStatus(old=>old==='error'?'error':state));
    link.current=peer;
    return ()=>{peer.close();link.current=null};
  },[ready,demo,offline,key,retry]);

  useEffect(()=>{
    if(!ready||!navigate.current)return;
    navigate.current=false;
    try{
      const url=new URL(location.href);
      if(offline)url.hash=stage+'?screen='+view+(demo?'&demo=1':'');
      else url.searchParams.set('screen',view);
      history.replaceState(history.state,'',url);
    }catch{}
    titleRef.current?.focus({preventScroll:true});
    window.scrollTo({top:0,behavior:'instant'});
  },[view,ready,day]);

  function update(values:Partial<Draft>){
    setError('');
    setDrafts(old=>({...old,[draftKey]:{...draft,...values}}));
  }
  function clearDraft(){
    setDrafts(old=>{const copy={...old};delete copy[draftKey];return copy});
    setError('');
  }
  function go(next:Screen){
    setError('');
    if(next==='history')show('all');
    if(next!==view){navigate.current=true;setView(next)}
    else window.scrollTo(0,0);
  }
  function choose(date:string){
    if(date>current||date===day)return;
    setError('');setDay(date);
  }
  function commit(change:Change,undo=false){
    const {added,removed,day:date}=change;
    let latest=days;
    if(!demo&&status!=='error'){
      try{latest=mergeDays(days,parseDays(localStorage.getItem(key)??'{}'))}
      catch{setStatus('error');return}
    }
    // Never replace a whole date. An edit removes a single ID and adds a
    // fresh one, preserving its time prefix and any concurrent additions.
    if(removed&&!latest[date]?.entries.some(e=>e.id===removed.id)){
      setDays(latest);setMessage('다른 화면에서 이미 바뀐 기록이에요.');setAction(null);
      return false;
    }
    const next=mergeDays(latest,{[date]:{entries:added?[added]:[],removed:removed?[removed.id]:[]}});
    if(!demo&&status!=='error'){
      try{
        if(offline)localStorage.setItem(key,JSON.stringify(next));
        else link.current?.save(JSON.stringify(next));
      }catch{setStatus('error');return false}
    }
    setDays(next);
    setMessage(short(date)+' · '+(undo?'되돌렸어요':names[(added||removed).kind]+(added&&removed?' 수정 완료':added?' 기록 완료':' 삭제 완료')));
    setAction(undo?null:change);
    return true;
  }
  function undo(){
    if(!action)return;
    const {added,removed,day:date}=action;
    if(commit({day:date,added:removed?{...removed,id:uid(removed)}:undefined,removed:added},true)){
      choose(date);show('all');
    }
  }
  function startEdit(e:Entry){
    const id=day+e.kind;
    const existing=drafts[id];
    if(existing&&existing.edit?.id!==e.id){
      if(!window.confirm('작성 중인 '+names[e.kind]+' 입력을 비우고 이 기록을 수정할까요?'))return;
    }
    const next={...blank(e.kind,meal),edit:e};
    if(e.kind==='weight')next.weight=number(e.value);
    else {next.name=e.name;if(e.kind==='meal')next.meal=e.meal;else next.minutes=String(e.minutes)}
    setDrafts(old=>({...old,[id]:next}));
    go(e.kind==='meal'?'food':e.kind);
  }
  function validateInput(field:string,text:string){
    setError(text);
    requestAnimationFrame(()=>document.getElementById(field)?.focus());
  }
  function save(e:FormEvent){
    e.preventDefault();
    const id=uid(edit);
    const {meal,name:raw}=draft;
    const name=raw.trim(),minutes=Number(draft.minutes),value=Number(draft.weight);
    let added:Entry;
    if(kind==='meal'){
      if(!name)return validateInput(view==='food'?'food-name':'quick-meal','음식을 고르거나 직접 입력해 주세요.');
      added={kind,id,meal,name};
    }else if(kind==='exercise'){
      if(!name)return validateInput('exercise-name','운동 이름을 입력하거나 위에서 골라 주세요.');
      if(!Number.isInteger(minutes)||minutes<1||minutes>1440)return validateInput('minutes','운동 시간은 1~1,440분 사이의 정수로 입력해 주세요.');
      added={kind,id,name,minutes};
    }else{
      if(!Number.isFinite(value)||value<1||value>700||Math.round(value*10)!==value*10)
        return validateInput('weight','체중은 1~700 kg 사이에서 소수 첫째 자리까지 입력해 주세요.');
      added={kind,id,value};
    }
    if(commit({day,added,removed:edit})){
      clearDraft();go('history');
    }
  }
  function formScreen(){
    const help=error?<p role="alert" className="hr-error" id="field-error">{error}</p>:null;
    const described=error?'field-error':undefined;
    const chosen=kind==='weight'?(draft.weight?draft.weight+' kg':''):draft.name.trim();
    return <form noValidate onSubmit={save} className={'hr-form '+kind}>
      <div className="hr-intro">
        <div><h2>{edit?names[kind]+' 수정':view==='weight'&&!currentDay?'체중을 남겨요':prompts[view]}</h2>
          <p>{edit?'바꿀 내용을 확인한 뒤 저장해요.':labels[view]}</p></div>
        <Stamp view={view}/>
      </div>
      <div className="hr-panel">
        {kind==='meal'&&<>
          <h3 id="meal-heading">끼니</h3>
          <div className="hr-picks hr-meals" role="group" aria-labelledby="meal-heading">
            {MEALS.map(m=><button type="button" key={m} aria-pressed={draft.meal===m} onClick={()=>update({meal:m})}><Icon name={m}/>{m}</button>)}
          </div>
          <div className="hr-method">
            <button type="button" aria-pressed={view==='meal'} onClick={()=>go('meal')}>빠른 선택</button>
            <button type="button" aria-pressed={view==='food'} onClick={()=>go('food')}>직접 입력</button>
          </div>
          {view==='meal'?<>
            <h3 id="foods">최근 음식과 추천</h3>
            <div className="hr-picks hr-foods" role="group" aria-labelledby="foods" aria-describedby={described}>
              {recentFood.map((food,i)=><button type="button" key={food} id={i===0?'quick-meal':undefined}
                aria-pressed={draft.name===food} onClick={()=>update({name:food})}>{draft.name===food&&<Icon name="check" size={15}/>}{food}</button>)}
            </div>
          </>:<>
            <label htmlFor="food-name">음식 이름</label>
            <input id="food-name" autoComplete="off" value={draft.name} onChange={e=>update({name:e.target.value})}
              maxLength={60} placeholder="예) 버섯 두부 덮밥" aria-invalid={!!error} aria-describedby={described}/>
            <small className="hr-guide">음식을 한 가지씩 적어 주세요.</small>
          </>}
          {help}
        </>}
        {kind==='exercise'&&<>
          <h3 id="moves">최근 운동과 추천</h3>
          <div className="hr-picks hr-moves" role="group" aria-labelledby="moves">
            {[...recentMoves].slice(0,3).map(([name,minutes])=><button key={name} type="button" aria-pressed={draft.name===name}
              onClick={()=>update({name,minutes:String(minutes)})}>{name}<small>{minutes}분</small></button>)}
          </div>
          <label htmlFor="exercise-name">운동 이름</label>
          <input id="exercise-name" value={draft.name} onChange={e=>update({name:e.target.value})} autoComplete="off" aria-invalid={!!error&&!draft.name.trim()}
            aria-describedby={described} placeholder="예) 자전거 타기" maxLength={60}/>
          {!draft.name.trim()&&help}
          <label htmlFor="minutes">운동 시간 <small>분</small></label>
          <div className="hr-stepper">
            <button type="button" onClick={()=>update({minutes:String(Math.max(1,Number(draft.minutes)-5))})} disabled={Number(draft.minutes)<=1} aria-label="5분 줄이기">−5</button>
            <input id="minutes" aria-label="운동 시간(분)" value={draft.minutes} onChange={e=>update({minutes:e.target.value})} min="1" max="1440" step="1"
              type="number" inputMode="numeric" aria-describedby={described} aria-invalid={!!error&&!!draft.name.trim()}/>
            <button type="button" onClick={()=>update({minutes:String(Math.min(1440,Number(draft.minutes)+5))})} disabled={Number(draft.minutes)>=1440} aria-label="5분 늘리기">+5</button>
          </div>
          {!!draft.name.trim()&&help}
        </>}
        {kind==='weight'&&<>
          <label htmlFor="weight">체중 <small>kg</small></label>
          <div className="hr-stepper">
            <button type="button" aria-label="0.1 kg 줄이기" disabled={Number(draft.weight)<=1} onClick={()=>update({weight:number(Math.max(1,Number(draft.weight)-.1))})}><Icon name="minus"/></button>
            <input type="number" inputMode="decimal" id="weight" aria-label="체중 kg" placeholder="0.0" min="1" max="700" step=".1"
              value={draft.weight} onChange={e=>update({weight:e.target.value})} aria-invalid={!!error} aria-describedby={described}/>
            <button type="button" aria-label="0.1 kg 늘리기" disabled={!draft.weight||Number(draft.weight)>=700} onClick={()=>update({weight:number(Math.min(700,Number(draft.weight)+.1))})}><Icon name="plus"/></button>
          </div>
          {help}
          <small className="hr-guide">숫자를 입력하거나 0.1 kg씩 조절하세요.</small>
          {lastWeight&&<button type="button" className="hr-load" onClick={()=>update({weight:number(lastWeight.value)})}>최근 체중 {number(lastWeight.value)} kg 불러오기</button>}
          {final&&<p className="hr-tip"><Icon name="leaf"/>체중은 선택 사항이에요. 식단과 운동만 기록해도 돼요.</p>}
        </>}
      </div>
      <div className="hr-review">
        <small>{short(day)} · {kind==='meal'?draft.meal:names[kind]}</small>
        <strong>{chosen?chosen+(kind==='exercise'?' '+draft.minutes+'분':''):'입력 전'}</strong>
      </div>
      <button className="hr-primary" type="submit"><Icon name="check"/>{edit?'수정 내용 저장':names[kind]+' 저장'}</button>
      {edit?<button className="hr-secondary" type="button" onClick={()=>{clearDraft();go('history')}}>수정 취소</button>:
        <button className="hr-secondary" type="button" onClick={()=>go('history')}>{names[kind]} 기록 보기 · {selected.length}건 <Icon name="right" size={16}/></button>}
    </form>;
  }
  function entryRow(e:Entry,canChange:boolean){
    return <li key={e.id} className={'entry '+e.kind}>
      <span className="hr-mark"><Icon name={e.kind} size={18}/></span>
      <div><strong>{title(e)}</strong><small>{detail(e)}</small></div>
      {canChange&&<>
        {final&&<button type="button" aria-label={title(e)+' 수정'} onClick={()=>startEdit(e)}>수정</button>}
        <button className="hr-delete" type="button" aria-label={title(e)+' 삭제'} onClick={()=>commit({day,removed:e})}>삭제</button>
      </>}
    </li>;
  }
  function empty(){
    return <div className="hr-empty">
      <p>{filter==='all'||view==='home'?'아직 기록이 없어요.':names[filter]+' 기록이 없어요.'}</p>
      <button onClick={()=>go(view==='home'||filter==='all'?'meal':filter)}><Icon name="plus" size={16}/>{view==='home'||filter==='all'?'첫 식단':names[filter]} 기록하기</button>
    </div>;
  }
  function homeScreen(){
    return <div className="hr-home">
      <section className="hr-summary">
        <div className="hr-landscape">
          <Field count={list.length} final={final}/>
          <div className="hr-counter"><h2>{currentDay?'오늘':'이날'}의 기록</h2><b>{list.length}</b> 건</div>
        </div>
        {final&&<div className="hr-totals">{kinds.map(k=><div key={k} className={k}><small>{names[k]}</small><strong>{counts[k]}<span>{units[k]}</span></strong></div>)}</div>}
      </section>
      <div className="hr-log">
        <h2>기록 추가</h2>
        <div className="hr-new">{kinds.map(k=><button key={k} onClick={()=>go(k)} className={k} aria-label={names[k]+' 기록 추가'}>
          <span className="hr-mark"><Icon name={k}/></span>
          <strong>{names[k]}</strong>
          {!final&&<span>{counts[k]}{units[k]}</span>}
          <Icon name="plus" size={18}/>
        </button>)}</div>
      </div>
      <section className="hr-latest">
        <div className="hr-row"><h2>최근 기록</h2><button onClick={()=>go('history')}>전체 보기 <Icon name="right" size={16}/></button></div>
        {list.length?<ul className="hr-list">{list.slice(-3).reverse().map(e=>entryRow(e,false))}</ul>:empty()}
      </section>
    </div>;
  }
  function historyScreen(){
    return <div className="hr-history">
      <section className="hr-panel">
        <div className="hr-row"><h2>일주일의 기록</h2><small>{week.filter(d=>size(d)).length}일 기록</small></div>
        <div className="hr-week">
          {week.map(date=><button key={date} aria-pressed={day===date} onClick={()=>choose(date)} aria-label={short(date)+' 기록 '+size(date)+'건'}>
            <b>{size(date)}</b>
            <span><i style={{height:(size(date)/max*100)+'%'}}/></span>
            {current===date?'오늘':Number(date.slice(-2))+'일'}
          </button>)}
        </div>
      </section>
      <section className="hr-detail">
        <div className="hr-row"><h2>{currentDay?'오늘':short(day)}의 기록</h2><small>{visible.length}건</small></div>
        {final&&<div className="hr-filters" role="group" aria-label="종류별 보기">
          {(['all',...kinds] as const).map(k=><button type="button" key={k} aria-pressed={filter===k} onClick={()=>show(k)}>{k==='all'?'전체':names[k]}</button>)}
        </div>}
        {visible.length?<ul className="hr-list">{visible.slice().reverse().map(e=>entryRow(e,true))}</ul>:empty()}
      </section>
    </div>;
  }
  function exitDemo(){
    const url=new URL(location.href);
    if(offline)url.hash=stage;
    else url.search='';
    location.replace(url.href);
    if(offline)location.reload();
  }
  return <main className={'shell hr-app '+(final?'hr-complete':'hr-easy')} data-ready={ready} data-screen={view} data-demo={demo} data-large={large}>
    <header>
      <h1><button onClick={()=>go('home')}><Icon name="leaf" size={26}/>하루결</button></h1>
      {demo&&<button className="hr-demo" onClick={exitDemo}>예시 종료</button>}
      {final&&<button aria-label="큰 글자" aria-pressed={large} className="hr-zoom" onClick={()=>zoom(!large)}>큰 글자</button>}
      {!final&&<span>편의 개선</span>}
    </header>
    <nav aria-label="기록 화면">{menu.map(s=>
      <button type="button" key={s} aria-current={s===view||s==='meal'&&view==='food'?'page':undefined} onClick={()=>go(s)}>
        <Icon name={s}/>{tabs[s]}
      </button>)}</nav>
    <div className="hr-date">
      <button onClick={()=>choose(shift(day,-1))} aria-label="이전 날짜"><Icon name="left"/></button>
      <h2 ref={titleRef} tabIndex={-1} aria-live="polite">{day.slice(0,4)!==current.slice(0,4)&&day.slice(0,4)+'년 '}{short(day)} ({weekday(day)})</h2>
      <button disabled={currentDay} onClick={()=>choose(shift(day,1))} aria-label="다음 날짜"><Icon name="right"/></button>
      {!currentDay&&<button onClick={()=>choose(current)} className="hr-today">오늘</button>}
    </div>
    {status==='error'&&<p role="alert" className="hr-error">기기 저장을 사용할 수 없어요. 새 기록은 이 화면에서만 유지돼요.</p>}
    {message&&<div className="hr-feedback" role="status">
      <span>{message}</span>
      {action&&<button onClick={undo}>실행 취소</button>}
      <button aria-label="알림 닫기" onClick={()=>{setMessage('');setAction(null)}}><Icon name="close" size={17}/></button>
    </div>}
    {ready&&(view==='home'?homeScreen():view==='history'?historyScreen():formScreen())}
    <footer>
      {demo?'시연용 예시 · 기기에 저장되지 않아요':offline?'이 브라우저에만 저장 · 건강 평가 없음':
        <span data-connection={status}>
          {status==='linked'?'한글·영문 주소 연결됨':status==='blocked'?'현재 주소에만 저장 중':status==='error'?'기기 저장 불가':'이 브라우저에 저장'}
          {status==='blocked'&&<button onClick={()=>reconnect(n=>n+1)}>다시 연결</button>}
        </span>}
      {!offline&&<a href="/harugyeol/">버전 선택</a>}
    </footer>
  </main>;
}
