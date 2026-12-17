import Head from 'next/head';
import {useEffect,useRef,useState} from 'react';
import {connect,THEME,type Link} from '../domain-link';
import {Emblem} from '../launcher/emblem';
import {Landscape} from './landscape';

export type Section='journal'|'docs';
type Brief={file:string;slug:string;kind:Section;date:string;topic:string;title:string;summary:string;minutes:number;href:string;source:string;sha256:string};
type Revision={sha:string;date:string;subject:string};
export type Chapter=Brief&{html:string;headings:{id:string;title:string;level:number}[];revisions:Revision[]};
export type Book={kind:Section;entries:Brief[];searchFile:string;commit:string|null;complete:boolean};
const repo='https://github.com/hslcrb/sha1-edu-renew-kiosk';
const titleOf=(kind:Section)=>kind==='journal'?'작업일지':'문서 자료실';
const displayDate=(date:string)=>date.replaceAll('-','. ');
const icons={
  right:'M4 12h16m-7-7 7 7-7 7',left:'M20 12H4m7-7-7 7 7 7',up:'M12 20V4m-7 7 7-7 7 7',
  find:'M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0Zm-2 5 6 6',
  download:'M12 3v12m-5-5 5 5 5-5M4 16v4h16v-4',link:'M9 15l6-6m-6 0 4-4a4.3 4.3 0 0 1 6 6l-3 3M15 15l-4 4a4.3 4.3 0 0 1-6-6l3-3',
  theme:'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0Zm-9-9v18a9 9 0 0 0 0-18Z',
  close:'M5 5l14 14M19 5 5 19',out:'M5 19 19 5M5 5h14v14',
};
function Icon({name}:{name:keyof typeof icons}){
  return <svg width="19" height="19" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.65" viewBox="0 0 24 24" aria-hidden="true"><path d={icons[name]} fill={name==='theme'?'currentColor':'none'} fillRule="evenodd"/></svg>
}
function Header({kind,title,summary,cover=false}:{kind:Section;title:string;summary:string;cover?:boolean}){
  const store=useRef<Link|null>(null);
  const [open,setOpen]=useState(false);
  const [theme,setTheme]=useState('christmas');
  const choose=(value:string)=>{
    document.documentElement.dataset.theme=value;
    setTheme(value);
  };
  useEffect(()=>{
    const restore=()=>{try{const value=localStorage.getItem(THEME);if(['system','christmas','light','dark'].includes(value))choose(value)}catch{}};
    restore();
    store.current=connect(THEME,choose,()=>{});
    window.addEventListener('pageshow',restore);
    return ()=>{store.current?.close();window.removeEventListener('pageshow',restore)};
  },[]);
  return <>
    <Head>
      <title>{title+' | 한봄 디지털 발표회'}</title>
      <meta name="description" content={summary}/><meta name="color-scheme" content="light dark"/>
      <link rel="stylesheet" href="/assets/documents.css?v=20261217-crest"/>
    </Head>
    <a className="skip-doc" href="#content">본문으로</a>
    <header className={'doc-nav wrap'+(cover?' on-sky':'')} id="top">
      <a href="/" className="home"><Emblem/><span>한봄 디지털 발표회</span></a>
      <nav aria-label="문서 탐색">
        <a href="/journal/" aria-current={kind==='journal'?'page':undefined}>작업일지</a>
        <a href="/docs/" aria-current={kind==='docs'?'page':undefined}>문서 자료실</a>
        <div className="switch" onKeyDown={e=>{if(e.key==='Escape'){setOpen(false);e.currentTarget.querySelector('button')?.focus()}}} onBlur={e=>{if(!e.currentTarget.contains(e.relatedTarget as Node))setOpen(false)}}>
          <button type="button" aria-label="화면 테마" title="화면 테마" aria-expanded={open} onClick={()=>setOpen(!open)}><Icon name="theme"/></button>
          {open&&<div role="group" aria-label="테마 선택">{Object.entries({system:'시스템',light:'라이트',dark:'다크',christmas:'크리스마스'}).map(([id,label])=>
            <button key={id} type="button" aria-pressed={id===theme} onClick={()=>{choose(id);store.current?.save(id);setOpen(false)}}>{label}</button>)}</div>}
        </div>
      </nav>
    </header>
  </>
}

function Footer({commit}:{commit:string|null}){
  return <footer className="doc-end wrap">
    <a href="/">한봄 디지털 발표회</a>
    <a href={commit?repo+'/tree/'+commit:repo} title="이 판본의 GitHub 저장소">GitHub {commit?.slice(0,7)} <Icon name="out"/></a>
    <a href="#top" aria-label="맨 위로"><Icon name="up"/></a>
  </footer>
}
const normalize=(s:string)=>s.normalize('NFC').toLowerCase().replace(/\s+/g,'');
export function DocumentIndex({kind,entries,searchFile,commit}:Book){
  const journal=kind==='journal';
  const name=titleOf(kind);
  const intro=journal?'교실에서 시작한 두 앱이 겨울 전시회가 되기까지.':'처음 세운 계획부터 화면 설계와 검증에 쓰인 자료까지.';
  const topics=['전체',...Array.from(new Set(entries.map(e=>e.topic)))];
  const [topic,filter]=useState('전체');
  const [q,query]=useState('');
  const [ascending,sort]=useState(false);
  const [ready,start]=useState(false);
  const [search,index]=useState<Record<string,string>>(null);
  const [error,failed]=useState(false);
  const field=useRef<HTMLInputElement>(null);
  useEffect(()=>{
    const initial=new URLSearchParams(location.search),tag=initial.get('topic');
    filter(topics.includes(tag)?tag:'전체');query(initial.get('q')||'');sort(initial.get('order')==='asc');start(true);
    const control=new AbortController();
    fetch('/'+kind+'/'+searchFile,{signal:control.signal}).then(r=>{
      if(!r.ok)throw Error('Search unavailable');
      return r.json()
    }).then(pairs=>index(Object.fromEntries(pairs.map(([slug,body])=>[slug,normalize(body)])))).catch(()=>{if(!control.signal.aborted)failed(true)});
    function shortcut(e:KeyboardEvent){
      if(e.key==='/'&&!e.metaKey&&!e.ctrlKey&&!e.altKey&&document.activeElement!==field.current){
        e.preventDefault();field.current?.focus()
      }
    }
    window.addEventListener('keydown',shortcut);
    return ()=>{control.abort();window.removeEventListener('keydown',shortcut)};
  },[kind,searchFile]);
  useEffect(()=>{
    if(!ready)return;
    const url=new URL(location.href);
    for(const [key,value] of Object.entries({q,topic:topic==='전체'?'':topic,order:ascending?'asc':''})){
      if(value)url.searchParams.set(key,value);else url.searchParams.delete(key)
    }
    history.replaceState(history.state,'',url);
  },[q,topic,ascending,ready]);
  const needle=normalize(q);
  const matches=entries.filter(e=>(topic==='전체'||topic===e.topic)&&
    (!needle||normalize([e.title,e.date,e.topic,e.summary,e.file].join(' ')).includes(needle)||search?.[e.slug]?.includes(needle)));
  if(ascending)matches.reverse();
  const dates=entries.map(e=>e.date).filter(Boolean).sort();
  const period=dates.length?displayDate(dates[0])+'  ~  '+displayDate(dates.at(-1)):'';
  return <>
    <div className="cover">
      <Landscape/>
      <Header kind={kind} title={name} summary={intro} cover/>
      <div className="cover-copy wrap">
        <h1>{name}</h1>
        <p>{intro}</p>
        {journal?<a className="download" href="/journal/hanbom-journal.pdf" download><Icon name="download"/>개발기 합본 PDF</a>:
          <a className="download" href="/journal/">작업일지 읽기 <Icon name="right"/></a>}
      </div>
    </div>
    <main id="content" className="wrap listing">
      <div className="tools">
        <div className="topics" role="group" aria-label="주제 선택">{topics.map(x=>
          <button type="button" key={x} aria-pressed={x===topic} onClick={()=>filter(x)}>{x}</button>)}</div>
        <div className="search"><Icon name="find"/>
          <input ref={field} aria-label="제목과 본문 검색" placeholder="제목과 본문 검색" type="search" value={q} onChange={e=>query(e.target.value)}/>
          {q?<button type="button" aria-label="검색 지우기" onClick={()=>{query('');field.current?.focus()}}><Icon name="close"/></button>:<kbd>/</kbd>}
        </div>
      </div>
      <div className="results">
        <span role="status">{needle&&!search?(error?'본문 검색 연결 실패 · 제목과 소개만 검색 중':'본문 검색 준비 중'): (journal?'개발기 ':'문서 ')+matches.length+'편'}{journal&&!needle&&topic==='전체'&&<small>{period}</small>}</span>
        {journal&&<button type="button" onClick={()=>sort(!ascending)}>{ascending?'오래된 순':'최신순'} <span aria-hidden="true">{ascending?'↑':'↓'}</span></button>}
      </div>
      {matches.length===0&&<div className="empty"><p>조건에 맞는 글이 없어요.</p>
        <button type="button" onClick={()=>{filter('전체');query('');field.current?.focus()}}>전체 글 보기</button></div>}
      <ol className="entries">{matches.map(e=>
        <li key={e.slug}>
          <a href={e.href}>
            <div className="stamp">{journal?<time dateTime={e.date}>{displayDate(e.date)}</time>:<strong>{e.topic}</strong>}
              <span>{journal?e.topic+'  ·  ':''}{e.minutes}분</span></div>
            <div className="blurb"><h2>{e.title}</h2><p>{e.summary}</p></div><Icon name="right"/>
          </a>
        </li>)}</ol>
    </main>
    <Footer commit={commit}/>
  </>
}

export function Article({entry:e,complete,commit,before,after}:{entry:Chapter;complete:boolean;commit:string|null;before:Brief|null;after:Brief|null}){
  const [copied,copy]=useState('');
  const [current,setCurrent]=useState('');
  const [size,scale]=useState(0);
  const bar=useRef<HTMLDivElement>(null);
  const content=useRef<HTMLDivElement>(null);
  const journal=e.kind==='journal';
  useEffect(()=>{
    const headings=Array.from(content.current.querySelectorAll<HTMLElement>('h2[id],h3[id]'));
    function update(){
      const max=document.documentElement.scrollHeight-innerHeight;
      bar.current.style.transform='scaleX('+Math.min(1,Math.max(0,max?scrollY/max:1))+')';
      setCurrent(headings.filter(h=>h.getBoundingClientRect().top<=116).at(-1)?.id||'');
    }
    const observer=new ResizeObserver(update);observer.observe(content.current);
    window.addEventListener('scroll',update,{passive:true});update();
    return ()=>{window.removeEventListener('scroll',update);observer.disconnect()};
  },[e.slug]);
  async function share(){
    try{await navigator.clipboard.writeText(location.href);copy('복사했어요')}
    catch{window.prompt('이 글의 주소를 복사하세요',location.href);return}
    setTimeout(()=>copy(''),1800);
  }
  const toc=<nav aria-label="글 목차">{e.headings.map(h=>
    <a key={h.id} href={'#'+h.id} data-level={h.level} aria-current={current===h.id?'location':undefined}>{h.title}</a>)}</nav>;
  return <>
    <Header kind={e.kind} title={e.title} summary={e.summary}/>
    <div className="progress" ref={bar}/>
    <main className="wrap reading" id="content">
      <div className="path"><a href={'/'+e.kind+'/'}><Icon name="left"/>{titleOf(e.kind)}</a>
        <div className="actions">
          <button onClick={()=>scale(size===2?0:size+1)} aria-label="본문 글자 크기 변경" title="본문 글자 크기 변경">가<span>가</span></button>
          <button onClick={share} aria-live="polite"><Icon name="link"/>{copied||'링크 복사'}</button>
          <button onClick={()=>window.print()}>인쇄</button>
        </div>
      </div>
      <article>
        <header className="story-head">
          <p><span>{e.topic}</span>{e.date&&<time dateTime={e.date}>{displayDate(e.date)}</time>}{e.minutes}분</p>
          <h1>{e.title}</h1>
        </header>
        {e.headings.length>0&&<details className="compact-toc"><summary>이 글의 목차</summary>{toc}</details>}
        <div ref={content} className="prose" data-size={size} dangerouslySetInnerHTML={{__html:e.html}}/>
        <details className="history">
          <summary>문서 정보와 변경 이력</summary>
          <p><a href={e.source}>{e.file} <Icon name="out"/></a></p>
          <p>원문 SHA-256 <code>{e.sha256}</code></p>
          {!complete&&<p>이번 빌드에서 확인한 이력만 표시해요.</p>}
          {e.revisions.map(r=><a key={r.sha} href={repo+'/blob/'+r.sha+'/'+e.file} className="revision">
            <span>{displayDate(new Date(Date.parse(r.date)+32400000).toISOString().slice(0,10))} · {r.sha.slice(0,7)}</span>{r.subject}</a>)}
          <a className="older" href={repo+'/commits/'+(commit||'main')+'/'+e.file}>GitHub에서 전체 이력 보기 <Icon name="out"/></a>
        </details>
        <nav className="adjacent" aria-label="이어 읽기">
          {before?<a href={before.href}><small>← {journal?'다음 기록':'이전 문서'}</small>{before.title}</a>:<span/>}
          {after&&<a href={after.href}><small>{journal?'앞선 기록':'다음 문서'} →</small>{after.title}</a>}
        </nav>
      </article>
      <aside>
        {e.headings.length>0&&<><b>이 글의 목차</b>{toc}</>}
        <a href={e.source}>GitHub 원문 <Icon name="out"/></a>
        {journal&&<a href="/journal/hanbom-journal.pdf" download>개발기 합본 PDF <Icon name="download"/></a>}
        <a href="#top">맨 위로 <Icon name="up"/></a>
      </aside>
    </main>
    <Footer commit={commit}/>
  </>
}
