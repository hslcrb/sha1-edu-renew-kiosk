import Head from 'next/head';
import {useCallback,useEffect,useRef,useState,type CSSProperties} from 'react';
import {catalogFromPaths,catalogFromTree,foregroundFor,encodePath} from '../src/catalog';
import {ChristmasVillage} from '../src/launcher/christmas-village';

type Stage={path:string;label:string};
type Project={key:string;id:string;title:string;description:string;accent:string;sourcePath:string;isFolder:boolean;stages:Stage[];landingPath?:string};
type Theme='system'|'light'|'dark'|'christmas';
const REPO='https://github.com/hslcrb/sha1-edu-renew-kiosk';
const API='https://api.github.com/repos/hslcrb/sha1-edu-renew-kiosk/git/trees/main?recursive=1';
const CACHE='ax-hanbom:tsx-project-tree:v3';
const THEME_KEY='ax-hanbom:launcher-theme:v1';
const THEMES:{id:Theme;label:string}[]=[{id:'system',label:'시스템'},{id:'light',label:'라이트'},{id:'dark',label:'다크'},{id:'christmas',label:'크리스마스'}];
const fallback:Project[]=catalogFromPaths(['site/kiosk-01.html','site/harugyeol/index.html','site/harugyeol/stage-1.html','site/harugyeol/stage-2.html']);
const publicPath=(path:string)=>'/'+encodePath(path.replace(/index\\.html$/,'').replace(/\\.html$/,''));
const safeTheme=(x:string|null):Theme=>THEMES.some(t=>t.id===x)?x as Theme:'system';
function Mark(){return <svg className="github-mark" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true" focusable="false"><path d="M6.766 11.328c-2.063-.25-3.516-1.734-3.516-3.656 0-.781.281-1.625.75-2.188-.203-.515-.172-1.609.063-2.062.625-.078 1.468.25 1.968.703.594-.187 1.219-.281 1.969-.281.765 0 1.406.094 1.968.281.563-.453 1.343-.781 1.968-.703.235.453.266 1.547.063 2.062.469.563.75 1.407.75 2.188 0 1.922-1.453 3.406-3.516 3.656.344.297.5.672.5 1.188v2.047A8 8 0 1 0 6.266 14.563v-1.25c-.219.094-.5.156-.75.156-1.031 0-1.64-.562-2.078-1.609-.172-.422-.36-.672-.719-.719-.187-.015-.25-.093-.25-.187 0-.188.313-.328.625-.328.453 0 .844.281 1.25.86.313.452.64.655 1.031.655s.641-.14 1-.5c.266-.265.47-.5.657-.656"/></svg>}
function StageLink({href,label,external=false}:{href:string;label:string;external?:boolean}){return <a className={'stage-pill'+(external?' source-pill':'')} href={href} target={external?'_blank':undefined} rel={external?'noopener noreferrer':undefined}><Mark/><span className="pill-label">{label}</span><span className="pill-arrow" aria-hidden="true">{external?'↗':'→'}</span></a>}

export default function Launcher(){
 const [projects,setProjects]=useState<Project[]>(fallback);
 const [status,setStatus]=useState('프로젝트 목록을 준비하고 있습니다.');
 const [theme,setTheme]=useState<Theme>('system');
 const [current,setCurrent]=useState(0);
 const [view,setView]=useState<'carousel'|'list'>('carousel');
 const track=useRef<HTMLDivElement>(null);
 const active=Math.max(0,Math.min(current,projects.length-1));
 const chooseTheme=useCallback((next:Theme)=>{
  setTheme(next);
  if(next==='system')document.documentElement.removeAttribute('data-theme');
  else document.documentElement.dataset.theme=next;
  try{if(next==='system')localStorage.removeItem(THEME_KEY);else localStorage.setItem(THEME_KEY,next);}catch{}
 },[]);
 useEffect(()=>{
  const restore=()=>{let value:Theme='system';try{value=safeTheme(localStorage.getItem(THEME_KEY));}catch{}setTheme(value);if(value==='system')document.documentElement.removeAttribute('data-theme');else document.documentElement.dataset.theme=value;};
  const sync=(event:StorageEvent)=>{if(event.key===THEME_KEY||event.key===null)restore();};
  restore();window.addEventListener('storage',sync);return()=>window.removeEventListener('storage',sync);
 },[]);
 useEffect(()=>{let live=true;const controller=new AbortController();const timer=setTimeout(()=>controller.abort(),5500);
  (async()=>{let cached:Project[]|null=null;
   try{const raw=JSON.parse(sessionStorage.getItem(CACHE)||'null');if(raw){cached=catalogFromTree(raw.tree);if(live)setProjects(cached);if(Date.now()-raw.time<60000){if(live)setStatus(cached.length+'개 프로젝트 · GitHub 목록');return;}}}catch{}
   try{const response=await fetch(API,{headers:{Accept:'application/vnd.github+json'},signal:controller.signal,cache:'no-cache'});if(!response.ok)throw Error('GitHub '+response.status);const tree=await response.json();const next:Project[]=catalogFromTree(tree);if(live){setProjects(next);setStatus(next.length+'개 프로젝트 · GitHub 목록');}try{sessionStorage.setItem(CACHE,JSON.stringify({time:Date.now(),tree}));}catch{}}
   catch{if(live)setStatus((cached??fallback).length+'개 프로젝트 · 저장된 목록 (GitHub 연결 불가)');}
   finally{clearTimeout(timer);}
  })();return()=>{live=false;clearTimeout(timer);controller.abort();};
 },[]);
 const go=useCallback((index:number)=>{
  if(!projects.length)return;
  const target=Math.max(0,Math.min(index,projects.length-1));setCurrent(target);
  const node=track.current?.children[target] as HTMLElement|undefined;
  node?.scrollIntoView({behavior:window.matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth',block:'nearest',inline:'center'});
 },[projects.length]);
 useEffect(()=>{if(view!=='carousel')return;const node=track.current;if(!node)return;
  const observer=new IntersectionObserver(entries=>{const hits=entries.filter(e=>e.isIntersecting).sort((a,b)=>b.intersectionRatio-a.intersectionRatio);if(hits.length){const index=Number((hits[0].target as HTMLElement).dataset.index);if(Number.isInteger(index))setCurrent(index);}}, {root:node,threshold:[0.5,0.75,0.95]});
  [...node.children].forEach(child=>observer.observe(child));return()=>observer.disconnect();
 },[projects,view]);
 return <><Head><title>AX 한봄 | 프로젝트</title><meta name="description" content="AX 한봄 AI UI 제작·개선 프로젝트를 선택합니다."/><meta name="color-scheme" content="light dark"/><link rel="stylesheet" href="/assets/kiosk.css?v=20261209-tsx"/><link rel="stylesheet" href="/assets/project-launcher.css?v=20261210-iris"/><link rel="stylesheet" href="/assets/christmas-village.css?v=20261210-iris"/><link rel="stylesheet" href="https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.8/dist/web/variable/pretendardvariable-gov-dynamic-subset.css"/></Head>
 <div className="launcher-shell"><a className="launcher-skip" href="#projects">프로젝트 바로가기</a>
 <header className="launcher-topbar"><span className="launcher-brand">AX 한봄 <span>AI UI LAB</span></span><div className="launcher-theme" role="group" aria-label="화면 테마">{THEMES.map(t=><button key={t.id} type="button" aria-pressed={theme===t.id} onClick={()=>chooseTheme(t.id)}>{t.label}</button>)}</div></header>
 <main className="launcher" id="projects"><p className="launcher-context">DESIGN FOR EVERYONE</p><h1>프로젝트</h1><p className="launcher-description">AI와 함께 만든 화면들. 살펴볼 프로젝트를 선택해 주세요.</p><a className="repository-pill" href={REPO} target="_blank" rel="noopener noreferrer" aria-label="GitHub 저장소 (새 탭)"><Mark/><span>GitHub</span><span aria-hidden="true">↗</span></a>
 <div className="launcher-section-header"><div><h2>프로젝트 둘러보기</h2><p className="catalog-status" role="status" aria-live="polite">{status}</p></div><div className="launcher-view" role="group" aria-label="프로젝트 보기"><button type="button" aria-pressed={view==='carousel'} onClick={()=>setView('carousel')}>캐러셀</button><button type="button" aria-pressed={view==='list'} onClick={()=>setView('list')}>목록</button></div></div>
 <div className="carousel-controls" hidden={view==='list'||projects.length<2}><button type="button" onClick={()=>go(active-1)} disabled={active===0} aria-label="이전 프로젝트">←</button><span aria-live="polite">{projects.length?active+1:0} / {projects.length}</span><button type="button" onClick={()=>go(active+1)} disabled={active===projects.length-1} aria-label="다음 프로젝트">→</button></div>
 <nav ref={track} className={'proposal-list '+(view==='carousel'?'proposal-carousel':'proposal-grid')} aria-label="프로젝트 선택">{projects.map((project,index)=><article key={project.key} className="project-group" data-index={index} style={{'--project-accent':project.accent,'--project-foreground':foregroundFor(project.accent)} as CSSProperties}><div className="project-visual" aria-hidden="true"><span className="project-glyph">{project.id==='kiosk'?'K':project.id==='harugyeol'?'H':project.title.slice(0,1)}</span><span className="project-visual-number">{String(index+1).padStart(2,'0')} / {String(projects.length).padStart(2,'0')}</span></div><div className="project-body"><div className="project-heading"><h3>{project.title}</h3><span className="project-arrow" aria-hidden="true">↗</span></div><p className="project-subtitle">{project.description||'AI UI 프로젝트'}</p><div className="project-stages">{project.landingPath&&<StageLink href={publicPath(project.landingPath)} label="프로젝트 열기"/>}{project.stages.map(stage=><StageLink key={stage.path} href={publicPath(stage.path)} label={stage.label}/>)}<StageLink external label="GitHub 소스 보기" href={project.isFolder?REPO+'/tree/main/pages/'+encodePath(project.id):REPO+'/blob/main/pages/'+encodePath(project.stages[0]?.path.replace(/\\.html$/,'.tsx')||project.id+'.tsx')}/></div></div></article>)}{!projects.length&&<p className="catalog-empty">현재 공개된 프로젝트가 없습니다.</p>}</nav>
 <p className="launcher-footer">AX 한봄 · AI를 활용한 UI 제작·개선 과제</p></main>{theme==='christmas'&&<ChristmasVillage snowing={true}/>}</div></>;
}
