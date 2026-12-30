import {HospitalModel} from '../src/clinic/hospital-model';
import {Emblem} from '../src/launcher/emblem';
import {InteractiveDots} from '../src/components/ui/interactive-dots';
import Head from 'next/head';
import {submissionEntries,submissionFor} from '../src/submissions.mjs';
import {useCallback,useEffect,useRef,useState,type CSSProperties} from 'react';
import {catalogFromPaths,catalogFromTree,foregroundFor,encodePath} from '../src/catalog';
import {connect,THEME as THEME_KEY,type Link} from '../src/domain-link';
import {useMusicBox} from '../src/launcher/use-music-box';
import {Rooftop} from '../src/launcher/rooftop';
import {WinterScenes, scenes, SCENE_PLAYER, AUTO_ADVANCE} from '../src/launcher/winter-scenes';

type Stage={path:string;label:string};
type Project={key:string;id:string;title:string;description:string;accent:string;sourcePath:string;isFolder:boolean;stages:Stage[];landingPath?:string};
type Theme='system'|'light'|'dark'|'christmas';
const REPO='https://github.com/hslcrb/sha1-edu-renew-kiosk';
const API='https://api.github.com/repos/hslcrb/sha1-edu-renew-kiosk/git/trees/main?recursive=1';
const CACHE='ax-hanbom:tsx-project-tree:v4';
const DEFAULT_THEME:Theme='christmas';
const CARD_GAP=24;
const CARD_MIN=345;
const MAX_VISIBLE=3;
const THEMES:{id:Theme;label:string}[]=[{id:'system',label:'시스템'},{id:'light',label:'라이트'},{id:'dark',label:'다크'},{id:'christmas',label:'크리스마스'}];
// Always include the releases packaged with this deployment, even with a cached GitHub tree.
const bundled=['site/harugyeol/index.html',...submissionEntries().map(s=>'site/'+s.stagePath)];
const fallback:Project[]=catalogFromPaths(bundled);
const publicPath=(path:string)=>'/'+encodePath(path.replace(/index\.html$/,'').replace(/\.html$/,''));
const safeTheme=(x:string|null):Theme=>THEMES.some(t=>t.id===x)?x as Theme:DEFAULT_THEME;
function Mark(){return <svg className="github-mark" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true" focusable="false"><path d="M6.766 11.328c-2.063-.25-3.516-1.734-3.516-3.656 0-.781.281-1.625.75-2.188-.203-.515-.172-1.609.063-2.062.625-.078 1.468.25 1.968.703.594-.187 1.219-.281 1.969-.281.765 0 1.406.094 1.968.281.563-.453 1.343-.781 1.968-.703.235.453.266 1.547.063 2.062.469.563.75 1.407.75 2.188 0 1.922-1.453 3.406-3.516 3.656.344.297.5.672.5 1.188v2.047A8 8 0 1 0 6.266 14.563v-1.25c-.219.094-.5.156-.75.156-1.031 0-1.64-.562-2.078-1.609-.172-.422-.36-.672-.719-.719-.187-.015-.25-.093-.25-.187 0-.188.313-.328.625-.328.453 0 .844.281 1.25.86.313.452.64.655 1.031.655s.641-.14 1-.5c.266-.265.47-.5.657-.656"/></svg>}
export default function Launcher(){
 const [projects,setProjects]=useState<Project[]>(fallback);
 const [status,setStatus]=useState('프로젝트 목록을 준비하고 있습니다.');
 const [theme,setTheme]=useState<Theme>(DEFAULT_THEME);
 const [pageIndex,setPageIndex]=useState(0);
 const [capacity,setCapacity]=useState(0);
 const [view,setView]=useState<'carousel'|'list'>('carousel');
 const track=useRef<HTMLElement>(null);
 const touch=useRef<{x:number;y:number}|null>(null);
 const perPage=capacity||Math.max(1,projects.length);
 const pageCount=Math.max(1,Math.ceil(projects.length/perPage));
 const active=Math.max(0,Math.min(pageIndex,pageCount-1));
 const carousel=view==='carousel';
 const paged=carousel&&pageCount>1;
 const first=carousel?active*perPage:0;
 const visibleCount=carousel?Math.min(perPage,Math.max(0,projects.length-first)):projects.length;
 const cardWidth=carousel?`calc((100% - ${CARD_GAP*Math.max(0,Math.min(MAX_VISIBLE,visibleCount)-1)}px) / ${Math.max(1,Math.min(MAX_VISIBLE,visibleCount))})`:undefined;
 const themeLink=useRef<Link|null>(null);
 const chooseTheme=useCallback((next:Theme)=>{
  setTheme(next);
  document.documentElement.dataset.theme=next;
  themeLink.current?.save(next);
 },[]);
 useEffect(()=>{
  const restore=()=>{let value:Theme=DEFAULT_THEME;try{value=safeTheme(localStorage.getItem(THEME_KEY));}catch{}setTheme(value);document.documentElement.dataset.theme=value;};
  themeLink.current=connect(THEME_KEY,restore,()=>{});
  const sync=(event:StorageEvent)=>{if(event.key===null||event.key===THEME_KEY&&event.newValue===null)restore()};
  restore();window.addEventListener('storage',sync);window.addEventListener('pageshow',restore);return()=>{themeLink.current?.close();themeLink.current=null;window.removeEventListener('storage',sync);window.removeEventListener('pageshow',restore);};
 },[]);
 useEffect(()=>{let live=true;const controller=new AbortController();const timer=setTimeout(()=>controller.abort(),5500);
  (async()=>{let cached:Project[]|null=null;
   try{const raw=JSON.parse(sessionStorage.getItem(CACHE)||'null');if(raw){cached=catalogFromTree(raw.tree,bundled);if(live)setProjects(cached);if(Date.now()-raw.time<60000){if(live)setStatus(cached.length+'개 프로젝트 · GitHub 목록');return;}}}catch{}
   try{const response=await fetch(API,{headers:{Accept:'application/vnd.github+json'},signal:controller.signal,cache:'no-cache'});if(!response.ok)throw Error('GitHub '+response.status);const tree=await response.json();const next:Project[]=catalogFromTree(tree,bundled);if(live){setProjects(next);setStatus(next.length+'개 프로젝트 · GitHub 목록');}try{sessionStorage.setItem(CACHE,JSON.stringify({time:Date.now(),tree}));}catch{}}
   catch{if(live)setStatus((cached??fallback).length+'개 프로젝트 · 저장된 목록 (GitHub 연결 불가)');}
   finally{clearTimeout(timer);}
  })();return()=>{live=false;clearTimeout(timer);controller.abort();};
 },[]);
 // Resize by actual container width, not viewport guesses or intersection events.
 useEffect(()=>{
  const node=track.current;if(!node)return;
  const measure=()=>{const width=node.clientWidth;if(width>0)setCapacity(Math.max(1,Math.min(MAX_VISIBLE,Math.floor((width+CARD_GAP)/(CARD_MIN+CARD_GAP)))));};
  measure();
  const observer=typeof ResizeObserver!=='undefined'?new ResizeObserver(measure):null;
  observer?.observe(node);window.addEventListener('resize',measure);
  return()=>{observer?.disconnect();window.removeEventListener('resize',measure);};
 },[view]);
 useEffect(()=>{setPageIndex(i=>Math.min(i,pageCount-1));},[pageCount]);
 const go=(index:number)=>setPageIndex(Math.max(0,Math.min(index,pageCount-1)));
 const selectView=(next:'carousel'|'list')=>{setPageIndex(0);setView(next);};
 const [scene,setScene]=useState(0);
 const rooftop=scenes[scene].key==='rooftop';
 const newYear=rooftop||scenes[scene].key==='new-year';
 const [intro,setIntro]=useState(true);
 const [replay,setReplay]=useState(0);
 const finish=useCallback(()=>setIntro(false),[]);
 const restart=()=>{
   setMenu(false);setWatch(false);setPaused(false);
   setReplay(n=>n+1);setIntro(true);
   hero.current?.scrollIntoView({behavior:'instant'});
 };
 const [paused,setPaused]=useState(true);
 const [inView,setInView]=useState(true);
 const [watch,setWatch]=useState(false);
 const [lightOS,setLightOS]=useState(false);
 const [menu,setMenu]=useState(false);
 const toolbar=useRef<HTMLDivElement>(null);
 const hero=useRef<HTMLElement>(null);
 const music=useMusicBox();
 const day=theme==='light'||theme==='system'&&lightOS;
 const step=(amount:number)=>setScene(i=>(i+scenes.length+amount)%scenes.length);
 useEffect(()=>{
   const motion=matchMedia('(prefers-reduced-motion: reduce)'),light=matchMedia('(prefers-color-scheme: light)');
   const syncLight=()=>setLightOS(light.matches);
   const syncMotion=()=>{setPaused(motion.matches);if(motion.matches)finish()};
   if(location.hash==='#projects')finish();
   else if(!motion.matches)window.scrollTo({top:0,behavior:'instant'});
   const away=(e:PointerEvent)=>{if(!toolbar.current?.contains(e.target as Node))setMenu(false)};
   const key=(e:KeyboardEvent)=>{
     // Neither the opening shot nor its replay has transport controls.
     if(hero.current?.dataset.intro==='true'){
       if(!e.metaKey&&!e.ctrlKey&&!e.altKey&&
         ['Escape',' ','Enter','Tab','Home','End','PageUp','PageDown','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.key))e.preventDefault();
       return;
     }
     if(e.key==='Escape'){setMenu(false);setWatch(false)}
     if(e.target instanceof Element&&e.target.closest('input,button,a,select,textarea')||e.metaKey||e.ctrlKey||e.altKey)return;
     if(SCENE_PLAYER&&window.scrollY<window.innerHeight*.6){
       if(e.key==='ArrowLeft')step(-1);
       if(e.key==='ArrowRight')step(1);
     }
   };
   let visible=true;
   const syncScreen=()=>setInView(!document.hidden&&visible);
   const io=new IntersectionObserver(([e])=>{visible=e.isIntersecting;syncScreen();if(!visible)setWatch(false)});
   io.observe(hero.current);
   syncLight();syncMotion();
   light.addEventListener('change',syncLight);motion.addEventListener('change',syncMotion);
   document.addEventListener('visibilitychange',syncScreen);
   document.addEventListener('pointerdown',away);document.addEventListener('keydown',key);
   return ()=>{
     io.disconnect();light.removeEventListener('change',syncLight);motion.removeEventListener('change',syncMotion);
     document.removeEventListener('visibilitychange',syncScreen);
     document.removeEventListener('pointerdown',away);document.removeEventListener('keydown',key);
   };
 },[]);
 useEffect(()=>{
   if(!AUTO_ADVANCE||paused||!inView||intro)return;
   const timer=setTimeout(()=>step(1),24000);
   return ()=>clearTimeout(timer);
 },[paused,inView,scene,intro]);

 const soundLabel=music.unavailable?'오르골을 사용할 수 없습니다':music.playing?'오르골 끄기':'오르골 켜기';
 return <>
  <Head>
   <title>한봄 디지털 발표회 | 바이브코딩 앱 제작</title>
   <meta name="description" content="졸업을 앞둔 한봄고등학교 응용프로그래밍개발 수업에서 만든 바로봄, 다음역, 수원, 하루결을 만나 보세요."/>
   <meta name="color-scheme" content="light dark"/>
   <link rel="preload" href="/assets/winter/hanbom-first.jpg?v=6e54bfbd" as="image"/>
   <link rel="preload" href="/assets/fonts/RooftopTitle.ttf" as="font" type="font/ttf" crossOrigin="anonymous"/>
   <link rel="stylesheet" href="/assets/project-launcher.css?v=20261230-screening"/>
   <link rel="stylesheet" href="/assets/christmas-village.css?v=20261217"/>
  </Head>
  <div className="launcher-shell" id="top">
   <a className="launcher-skip" inert={intro} href="#projects">작품 바로가기</a>
   <section className="opening" data-intro={intro} data-roof={rooftop}
    onContextMenu={intro?e=>e.preventDefault():undefined} onMouseDown={intro?e=>e.preventDefault():undefined}
    data-celebration={newYear} data-paused={paused||!inView} data-watch={watch} ref={hero} aria-label="새해 불꽃놀이와 겨울 발표회 소개">
    {rooftop?<Rooftop paused={paused||!inView} intro={intro} replay={replay} finish={finish}/>:
     <WinterScenes index={scene} paused={paused||!inView} day={day} snow={theme==='christmas'}/>}
    <svg width="0" height="0" aria-hidden="true" style={{position:'absolute'}}>
     <defs>
      <filter id="glass-rim" x="0" y="0" width="100%" height="100%" colorInterpolationFilters="sRGB">
       <feTurbulence type="fractalNoise" baseFrequency="0.012 0.071" numOctaves="2" seed="27" result="waves"/>
       <feGaussianBlur in="waves" stdDeviation="1.4" result="surface"/>
       <feDisplacementMap in="SourceGraphic" in2="surface" scale="24" xChannelSelector="R" yChannelSelector="G"/>
      </filter>
     </defs>
    </svg>
    <header className="mast" inert={intro}>
      <a className="wordmark" href="#top"><Emblem/><span>한봄 디지털 발표회</span></a>
      <nav aria-label="발표회 설정">
       <a className="journal-link" href="/journal/" aria-label="작업일지" title="작업일지">
         <svg aria-hidden="true" width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round"><path d="M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1Z M12 6v14"/></svg><span>작업일지</span>
       </a>
       <button className="tool" type="button" onClick={music.toggle} aria-pressed={music.playing} aria-label={soundLabel} title={soundLabel} disabled={music.unavailable}>
        <Icon name={music.playing?'sound':'mute'}/>
       </button>
       <button className="tool" type="button" onClick={()=>setPaused(!paused)} title={paused?'움직임 재생':'움직임 멈추기'} aria-label={paused?'움직임 재생':'움직임 멈추기'}>
        <Icon name={paused?'play':'pause'}/>
       </button>
       <div className="themes" ref={toolbar} onBlur={e=>{if(!e.currentTarget.contains(e.relatedTarget as Node))setMenu(false)}}>
        <button className="tool" type="button" onClick={()=>setMenu(!menu)} aria-expanded={menu} aria-label="화면 테마" title="화면 테마">
          <Icon name={day?'sun':theme==='christmas'?'snow':'moon'}/>
        </button>
        {menu&&<div role="group" aria-label="테마 선택" className="theme-menu">{THEMES.map(t=>
          <button key={t.id} type="button" aria-pressed={theme===t.id} onClick={()=>{chooseTheme(t.id);setMenu(false);toolbar.current?.querySelector('button')?.focus()}}>
           {t.label}{theme===t.id&&<Icon name="check"/>}
          </button>)}</div>}
       </div>
       <a className="github" href={REPO} target="_blank" rel="noopener noreferrer" aria-label="GitHub 저장소 새 탭"><Mark/><span>GitHub</span></a>
      </nav>
    </header>
    <div className="invitation" inert={watch||intro}>
      {newYear?<p className="course celebration"><span/>2027 새해 특별전<span/></p>:<p className="course">2026 <span/> 응용프로그래밍개발</p>}
      <h1>바이브코딩 앱 전시회</h1>
      <p className="story">졸업을 앞둔 겨울, 한봄의 교실에서<br/>AI와 함께 만든 세 작품을 소개합니다.</p>
      <a className="enter" href="#projects">작품 둘러보기 <Icon name="down"/></a>
    </div>
    <div className="scene-bar" inert={intro}>
      {SCENE_PLAYER&&<div className="reel" role="group" aria-label="겨울 장면 선택">
        <button className="tool" aria-label="이전 풍경" onClick={()=>step(-1)}><Icon name="left"/></button>
        <div className="shot-name"><span>{scenes[scene].title}</span>
          <div className="frames">{scenes.map(({title},i)=><button key={title} aria-label={title} aria-pressed={scene===i} onClick={()=>setScene(i)}/>)}</div>
        </div>
        <button className="tool" aria-label="다음 풍경" onClick={()=>step(1)}><Icon name="right"/></button>
      </div>}
      {rooftop&&<button className="watch replay" onClick={restart}><Icon name="play"/>인트로 다시 보기</button>}
      <button className="watch" aria-pressed={watch} onClick={()=>setWatch(!watch)}>
        <Icon name={watch?'back':'expand'}/>{watch?'소개로 돌아가기':'풍경만 보기'}
      </button>
    </div>
   </section>
   <main inert={intro} id="projects" className="exhibition">
    <div className="exhibition-head">
      <div><p className="school">한봄고등학교 · 응용프로그래밍개발</p><h2>출품작</h2></div>
      <div className="layout-switch" role="group" aria-label="작품 보기">
        <button type="button" aria-pressed={carousel} onClick={()=>selectView('carousel')}><Icon name="grid"/>캐러셀</button>
        <button type="button" aria-pressed={!carousel} onClick={()=>selectView('list')}><Icon name="list"/>목록</button>
      </div>
    </div>
    {paged&&projects.length===2&&<div className="project-picks" role="group" aria-label="출품작 선택">
      {projects.map((project,index)=><button key={project.key} type="button" aria-pressed={index===active}
        aria-controls="project-deck" onClick={()=>go(index)}>{project.title}</button>)}
    </div>}
    {paged&&projects.length>2&&<div className="pager">
      <button type="button" onClick={()=>go(active-1)} disabled={active===0} aria-label="이전 프로젝트"><Icon name="left"/></button>
      <span aria-live="polite">{active+1} / {pageCount}</span>
      <button type="button" onClick={()=>go(active+1)} disabled={active===pageCount-1} aria-label="다음 프로젝트"><Icon name="right"/></button>
    </div>}
    <nav ref={track} id="project-deck" className={'proposal-list '+view} style={{'--card-width':cardWidth} as CSSProperties} aria-label="프로젝트 선택"
     onTouchStart={e=>{const t=e.touches[0];touch.current=paged&&t?{x:t.clientX,y:t.clientY}:null}}
     onTouchCancel={()=>{touch.current=null}}
     onTouchEnd={e=>{
       const start=touch.current;touch.current=null;
       const t=e.changedTouches[0];if(window.getSelection()?.toString()||!paged||!start||!t)return;
       const dx=t.clientX-start.x,dy=t.clientY-start.y;
       if(Math.abs(dx)>55&&Math.abs(dx)>Math.abs(dy)*1.4)go(active+(dx<0?1:-1))
     }}>
      {projects.map((project,index)=><Exhibit key={project.key} project={project} paused={paused} hidden={carousel&&capacity>0&&(index<first||index>=first+perPage)}/>)}
      {!projects.length&&<p>현재 공개된 프로젝트가 없습니다.</p>}
    </nav>
    <footer className="colophon">
      <span role="status">{status}</span><div className="paper-links"><a href="/journal/">작업일지</a><a href="/docs/">문서 자료실</a></div><a href="#top">풍경으로 돌아가기 <Icon name="up"/></a>
      <div className="suwon-credit">
       <a href="https://twin.thehanbom.rhee.life/#aerial" target="_blank" rel="noopener noreferrer">수원 3D 탐방 <Icon name="diagonal"/></a>
       <span>지도 © <a href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a> · <a href={REPO+'/blob/main/THIRD_PARTY_NOTICES.md'}>지형과 건물 자료 출처</a></span>
      </div>
    </footer>
   </main>
  </div>
 </>;
}

function Exhibit({project:p,hidden,paused}:{project:Project;hidden:boolean;paused:boolean}){
 const clinic=p.id==='clinic',kiosk=p.id==='kiosk',haru=p.id==='harugyeol';
 const primary=clinic?'clinic/index.html':p.landingPath||p.stages[0]?.path||'';
 const launch=haru?submissionFor(p.id,primary)?.stagePath||primary:primary;
 const versions=clinic||haru?[...p.stages].reverse():p.stages;
 const previewCount=haru?2:versions.length;
 const revision=(s:Stage)=>{
   const link=submissionFor(p.id,s.path);
   return <div className="revision" key={s.path}>
     <a href={publicPath(s.path)}>{s.label}<Icon name="diagonal"/></a>
     {link&&<a href={link.href} download={link.filename} title={link.filename} aria-label={s.label+' HTML 다운로드'}>
       <img src="/assets/brand/html5white.svg" width="14" height="16" alt=""/>HTML 저장<Icon name="download"/>
     </a>}
   </div>;
 };
 const source=p.isFolder?'/tree/main/pages/'+encodePath(p.id):'/blob/main/pages/'+encodePath(primary.replace(/\.html$/,'.tsx'));
 return <article hidden={hidden} className={'exhibit '+p.id} style={{'--accent':p.accent,'--contrast':foregroundFor(p.accent)} as CSSProperties}>
   <div className="print" aria-hidden="true">
     <InteractiveDots dotColor={clinic?'#32e6bb':haru?'#00df71':'#06aeff'} backgroundColor="#060d17"/>
     {clinic?<HospitalModel className="clinic-mark" still={paused}/>:kiosk?<div className="rail-lockup"><img src="/assets/brand/korail-card-white-text.svg" alt="" draggable={false}/></div>:
      haru?<img className="leaf" src="/assets/brand/harugyeol-card-logo.svg" alt="" draggable={false}/>:<strong>{p.title.slice(0,1)}</strong>}
   </div>
   <div className="description">
    <div className="name-row"><h3><a href={publicPath(primary)}>{p.title}<Icon name="diagonal"/></a></h3>
      <a className="source" href={REPO+source} target="_blank" rel="noopener noreferrer" title="GitHub 소스 보기" aria-label={p.title+' 소스 보기'}><Mark/></a>
    </div>
    <p>{kiosk?'수원역에서 열차를 고르고 모의 발권까지 체험하는 키오스크.':haru?'식단과 운동, 체중을 기록하고 일주일의 변화를 살펴보는 앱.':p.description}</p>
    <div className="entry-points">
      <a className="open-project" href={publicPath(launch)}>{haru?'완성본 열기':'작품 열기'}<Icon name="right"/></a>
      {(kiosk||haru||clinic)&&<a href={'/showroom/'+p.id}><Icon name="gallery"/>이미지 쇼룸</a>}
    </div>
    <div className="versions">
      {versions.slice(0,previewCount).map(revision)}
      {versions.length>previewCount&&<details>
        <summary>이전 버전 <span>({versions.length-previewCount})</span></summary>
        {versions.slice(previewCount).map(revision)}
      </details>}
    </div>
   </div>
 </article>;
}

const paths={
 sound:'M3 9h4l5-4v14l-5-4H3z M16 8q4 4 0 8 M19 4q7 8 0 16',
 mute:'M3 9h4l5-4v14l-5-4H3z M16 9l6 6m0-6-6 6',
 play:'M6 4l13 8-13 8Z',pause:'M8 5v14M16 5v14',
 moon:'M20 15A9 9 0 0 1 9 4a9 9 0 1 0 11 11Z',
 sun:'M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0',
 snow:'M12 2v20M3.34 7l17.32 10M3.34 17l17.32-10M9 4l3 3 3-3M9 20l3-3 3 3M4 10l4-.5L6.5 5.8M17.5 18.2 16 14.5l4-.5M4 14l4 .5-1.5 3.7M17.5 5.8 16 9.5l4 .5',
 down:'M12 3v18m-7-7 7 7 7-7',up:'M12 21V3m-7 7 7-7 7 7',left:'M15 5l-7 7 7 7',right:'M9 5l7 7-7 7',check:'M5 12l5 5L20 7',
 diagonal:'M5 19 19 5M6 5h13v13',back:'M4 12h16M11 5l-7 7 7 7',
 expand:'M4 9V4h5m6 0h5v5M4 15v5h5m6 0h5v-5',
 gallery:'M3 4h18v16H3zM3 17l5-5 4 4 4-6 5 7 M11 9a1 1 0 1 1-2 0 1 1 0 1 1 2 0',
 grid:'M4 5h6v14H4zM14 5h6v14h-6z',list:'M4 6h16M4 12h16M4 18h16',
 download:'M12 3v12m-5-5 5 5 5-5M4 16v4h16v-4'
};
function Icon({name}:{name:keyof typeof paths}){
 return <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d={paths[name]}/></svg>;
}
