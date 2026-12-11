import Head from 'next/head';
import {submissionFor} from '../src/submissions.mjs';
import {useCallback,useEffect,useRef,useState,type CSSProperties} from 'react';
import {catalogFromPaths,catalogFromTree,foregroundFor,encodePath} from '../src/catalog';
import {ChristmasVillage} from '../src/launcher/christmas-village';

type Stage={path:string;label:string};
type Project={key:string;id:string;title:string;description:string;accent:string;sourcePath:string;isFolder:boolean;stages:Stage[];landingPath?:string};
type Theme='system'|'light'|'dark'|'christmas';
const REPO='https://github.com/hslcrb/sha1-edu-renew-kiosk';
const API='https://api.github.com/repos/hslcrb/sha1-edu-renew-kiosk/git/trees/main?recursive=1';
const CACHE='ax-hanbom:tsx-project-tree:v3';
const THEME_KEY='ax-hanbom:launcher-theme:v2';
const DEFAULT_THEME:Theme='christmas';
const CARD_GAP=16;
const CARD_MIN=212;
const MAX_VISIBLE=3;
const THEMES:{id:Theme;label:string}[]=[{id:'system',label:'시스템'},{id:'light',label:'라이트'},{id:'dark',label:'다크'},{id:'christmas',label:'크리스마스'}];
const fallback:Project[]=catalogFromPaths(['site/kiosk-01.html','site/harugyeol/index.html','site/harugyeol/stage-1.html','site/harugyeol/stage-2.html']);
const publicPath=(path:string)=>'/'+encodePath(path.replace(/index\.html$/,'').replace(/\.html$/,''));
const safeTheme=(x:string|null):Theme=>THEMES.some(t=>t.id===x)?x as Theme:DEFAULT_THEME;
function Mark(){return <svg className="github-mark" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true" focusable="false"><path d="M6.766 11.328c-2.063-.25-3.516-1.734-3.516-3.656 0-.781.281-1.625.75-2.188-.203-.515-.172-1.609.063-2.062.625-.078 1.468.25 1.968.703.594-.187 1.219-.281 1.969-.281.765 0 1.406.094 1.968.281.563-.453 1.343-.781 1.968-.703.235.453.266 1.547.063 2.062.469.563.75 1.407.75 2.188 0 1.922-1.453 3.406-3.516 3.656.344.297.5.672.5 1.188v2.047A8 8 0 1 0 6.266 14.563v-1.25c-.219.094-.5.156-.75.156-1.031 0-1.64-.562-2.078-1.609-.172-.422-.36-.672-.719-.719-.187-.015-.25-.093-.25-.187 0-.188.313-.328.625-.328.453 0 .844.281 1.25.86.313.452.64.655 1.031.655s.641-.14 1-.5c.266-.265.47-.5.657-.656"/></svg>}
function StageLink({href,label,external=false}:{href:string;label:string;external?:boolean}){return <a className={'stage-pill'+(external?' source-pill':'')} href={href} target={external?'_blank':undefined} rel={external?'noopener noreferrer':undefined}><Mark/><span className="pill-label">{label}</span><span className="pill-arrow" aria-hidden="true">{external?'↗':'→'}</span></a>}

type Submission={href:string;filename:string};
function StageRow({href,label,submission}:{href:string;label:string;submission?:Submission}){
 return <div className="stage-row"><StageLink href={href} label={label}/>{submission&&<a className="html-download-pill" href={submission.href} download={submission.filename} title={submission.filename+' 다운로드'} aria-label={label+' HTML 다운로드: '+submission.filename}><img src="/assets/brand/html5white.svg" alt="" width={19} height={22} draggable={false} onDragStart={e=>e.preventDefault()}/></a>}</div>;
}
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
 const chooseTheme=useCallback((next:Theme)=>{
  setTheme(next);
  document.documentElement.dataset.theme=next;
  try{localStorage.setItem(THEME_KEY,next);}catch{}
 },[]);
 useEffect(()=>{
  const restore=()=>{let value:Theme=DEFAULT_THEME;try{value=safeTheme(localStorage.getItem(THEME_KEY));}catch{}setTheme(value);document.documentElement.dataset.theme=value;};
  const sync=(event:StorageEvent)=>{if(event.key===THEME_KEY||event.key===null)restore();};
  restore();window.addEventListener('storage',sync);window.addEventListener('pageshow',restore);return()=>{window.removeEventListener('storage',sync);window.removeEventListener('pageshow',restore);};
 },[]);
 useEffect(()=>{let live=true;const controller=new AbortController();const timer=setTimeout(()=>controller.abort(),5500);
  (async()=>{let cached:Project[]|null=null;
   try{const raw=JSON.parse(sessionStorage.getItem(CACHE)||'null');if(raw){cached=catalogFromTree(raw.tree);if(live)setProjects(cached);if(Date.now()-raw.time<60000){if(live)setStatus(cached.length+'개 프로젝트 · GitHub 목록');return;}}}catch{}
   try{const response=await fetch(API,{headers:{Accept:'application/vnd.github+json'},signal:controller.signal,cache:'no-cache'});if(!response.ok)throw Error('GitHub '+response.status);const tree=await response.json();const next:Project[]=catalogFromTree(tree);if(live){setProjects(next);setStatus(next.length+'개 프로젝트 · GitHub 목록');}try{sessionStorage.setItem(CACHE,JSON.stringify({time:Date.now(),tree}));}catch{}}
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
 return <><Head><title>AX 한봄 | 프로젝트</title><meta name="description" content="AX 한봄 AI UI 제작·개선 프로젝트를 선택합니다."/><meta name="color-scheme" content="light dark"/><link rel="stylesheet" href="/assets/kiosk.css?v=20261209-tsx"/><link rel="stylesheet" href="/assets/project-launcher.css?v=20261211-dots"/><link rel="stylesheet" href="/assets/christmas-village.css?v=20261210-panorama"/><link rel="stylesheet" href="https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.8/dist/web/variable/pretendardvariable-gov-dynamic-subset.css"/></Head>
 <div className="launcher-shell"><a className="launcher-skip" href="#projects">프로젝트 바로가기</a>
 <header className="launcher-topbar"><span className="launcher-brand">AX 한봄 <span>AI UI LAB</span></span><div className="launcher-theme-wrap"><span className="launcher-theme-label">화면 테마</span><div className="launcher-theme" role="group" aria-label="화면 테마">{THEMES.map(t=><button key={t.id} type="button" aria-pressed={theme===t.id} onClick={()=>chooseTheme(t.id)}>{t.label}</button>)}</div></div></header>
 <main className="launcher" id="projects"><p className="launcher-context">DESIGN FOR EVERYONE</p><h1>프로젝트</h1><p className="launcher-description">AI와 함께 만든 화면들. 살펴볼 프로젝트를 선택해 주세요.</p><a className="repository-pill" href={REPO} target="_blank" rel="noopener noreferrer" aria-label="GitHub 저장소 (새 탭)"><Mark/><span>GitHub</span><span aria-hidden="true">↗</span></a>
 <div className="launcher-section-header"><div><h2>프로젝트 둘러보기</h2><p className="catalog-status" role="status" aria-live="polite">{status}</p></div><div className="launcher-view" role="group" aria-label="프로젝트 보기"><button type="button" aria-pressed={view==='carousel'} onClick={()=>selectView('carousel')}>캐러셀</button><button type="button" aria-pressed={view==='list'} onClick={()=>selectView('list')}>목록</button></div></div>
 <div className="carousel-controls" hidden={!paged}><button type="button" onClick={()=>go(active-1)} disabled={active===0} aria-label="이전 프로젝트">←</button><span aria-live="polite">{active+1} / {pageCount}</span><button type="button" onClick={()=>go(active+1)} disabled={active===pageCount-1} aria-label="다음 프로젝트">→</button></div>
 <nav ref={track} className={'proposal-list '+(carousel?'proposal-carousel':'proposal-grid')} style={{'--card-width':cardWidth} as CSSProperties} aria-label="프로젝트 선택" onTouchStart={e=>{const t=e.touches[0];touch.current=paged&&t?{x:t.clientX,y:t.clientY}:null;}} onTouchCancel={()=>{touch.current=null;}} onTouchEnd={e=>{const start=touch.current;touch.current=null;const t=e.changedTouches[0];if(window.getSelection()?.toString()||!paged||!start||!t)return;const dx=t.clientX-start.x,dy=t.clientY-start.y;if(Math.abs(dx)>55&&Math.abs(dx)>Math.abs(dy)*1.4)go(active+(dx<0?1:-1));}}>{projects.map((project,index)=><article key={project.key} className="project-group" hidden={carousel&&capacity>0&&(index<first||index>=first+perPage)} data-index={index} style={{'--project-accent':project.accent,'--project-foreground':foregroundFor(project.accent)} as CSSProperties}><div className={'project-visual'+(project.id==='kiosk'?' project-visual-korail':project.id==='harugyeol'?' project-visual-harugyeol':'')} aria-hidden={project.id!=='kiosk'}>{project.id==='kiosk'?<KorailCover/>:project.id==='harugyeol'?<img className="harugyeol-card-mark" src="/assets/brand/harugyeol-card-logo.svg" alt="" draggable={false} onDragStart={e=>e.preventDefault()} decoding="async"/>:<span className="project-glyph">{project.title.slice(0,1)}</span>}<span className="project-visual-number">{String(index+1).padStart(2,'0')} / {String(projects.length).padStart(2,'0')}</span></div><div className="project-body"><div className="project-heading"><h3>{project.title}</h3><a className="project-arrow" aria-label={project.title+' 열기'} href={publicPath(project.landingPath||project.stages[0]?.path||'')}>↗</a></div>{!carousel&&project.id==='kiosk'&&<span className="korail-caption">한국철도 발권키오스크 리뉴얼프로젝트</span>}<p className="project-subtitle">{project.description||'AI UI 프로젝트'}</p><div className="project-stages">{project.landingPath&&<StageRow href={publicPath(project.landingPath)} label="프로젝트 열기" submission={submissionFor(project.id,project.landingPath)}/>}{project.stages.map(stage=><StageRow key={stage.path} href={publicPath(stage.path)} label={stage.label} submission={submissionFor(project.id,stage.path)}/>)}{(project.id==='kiosk'||project.id==='harugyeol')&&<a className="stage-pill" href={'/showroom/'+project.id}><svg className="github-mark" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="3"/><circle cx="8.5" cy="8.5" r="1.5"/><path d="m3 17 5-5 4 4 4-6 5 7"/></svg><span className="pill-label">이미지 쇼룸</span><span className="pill-arrow" aria-hidden="true">→</span></a>}<StageLink external label="GitHub 소스 보기" href={project.isFolder?REPO+'/tree/main/pages/'+encodePath(project.id):REPO+'/blob/main/pages/'+encodePath(project.stages[0]?.path.replace(/\.html$/,'.tsx')||project.id+'.tsx')}/></div></div></article>)}{!projects.length&&<p className="catalog-empty">현재 공개된 프로젝트가 없습니다.</p>}</nav>
 <p className="launcher-footer">AX 한봄 · AI를 활용한 UI 제작·개선 과제</p></main>{theme==='christmas'&&<ChristmasVillage snowing={true}/>}</div></>;
}

function KorailCover(){
 return <>
   <InteractiveDots/>
   <div className="korail-brand">
     <img src="/assets/brand/koraillogo.svg" alt="KORAIL" draggable={false}/>
     <span className="korail-caption">한국철도 발권키오스크 리뉴얼프로젝트</span>
   </div>
 </>;
}

// Adapted from UI Layout's InteractiveDots (21st.dev) for a bounded card.
function InteractiveDots(){
 const ref = useRef<HTMLCanvasElement>(null);
 useEffect(()=>{
  const canvas = ref.current;
  const host = canvas?.parentElement;
  const ctx = canvas?.getContext('2d');
  if (!canvas || !ctx || !host) return;

  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  type Point = {x:number; y:number};
  const dots: (Point & {phase:number; edge:number})[] = [];
  let ripples: (Point & {time:number; intensity:number})[] = [];
  let mouse: Point | null = null;
  let strength = 0, inside = false, visible = false;
  let frame = 0, width = 0, height = 0, spacing = 0, last = 0;

  function point(e:PointerEvent, element:HTMLElement):Point {
    const rect = element.getBoundingClientRect();
    return {x:(e.clientX-rect.left)*width/rect.width,
            y:(e.clientY-rect.top)*height/rect.height};
  }
  const move = (e:PointerEvent) => {
    if (motion.matches || e.pointerType==='touch') return;
    mouse = point(e,host);
    inside = true;
  };
  const leave = () => { inside = false; };
  const press = (e:PointerEvent) => {
    if (motion.matches || e.button!==0 ||
        (e.target instanceof Element && e.target.closest('.korail-caption'))) return;
    ripples = ripples.slice(-7);
    ripples.push({...point(e,host),time:performance.now(),intensity:2});
  };

  const draw = (now:number) => {
    const dt = Math.max(0,now-last);
    last = now;
    strength += (Number(inside)-strength)*(1-Math.exp(-dt/95));
    ripples = ripples.filter(r=>now-r.time<3000);
    ctx.globalAlpha = 1;
    ctx.fillStyle = '#000';
    ctx.fillRect(0,0,width,height);
    const scale = spacing/30;
    for (const {x,y,phase,edge} of dots) {
      const hover = mouse ? strength*Math.max(0,1-Math.hypot(x-mouse.x,y-mouse.y)/Math.min(150,width*.42)) : 0;
      let wave = 0;
      for (const r of ripples) {
        const age = Math.max(0,now-r.time)/3000;
        const distance = Math.hypot(x-r.x,y-r.y);
        const band = Math.abs(distance-age*300);
        wave += Math.max(0,1-band/60)*(1-age)*r.intensity;
      }
      const influence = hover+Math.min(2,wave);
      const t = now*.0003;
      const sweep = x*.029+y*.021+Math.sin(y*.04-now*.0006)-now*.0019;
      const pulse = (.5+.5*Math.sin(sweep))**2;
      const radius = Math.min(spacing*.43,scale*(2+6*influence+.5*Math.sin(t+phase)+2.6*pulse));
      const white = .5+.5*Math.cos(sweep*.72+now*.00035+influence*.6);
      ctx.globalAlpha = Math.min(1,.27+.4*influence+.1*Math.abs(Math.sin(t*.5+phase))+.56*pulse)*(.19+.81*edge);
      ctx.fillStyle = 'rgb('+Math.round(6+249*white)+','+Math.round(174+81*white)+',255)';
      ctx.beginPath();
      ctx.arc(x,y,radius,0,Math.PI*2);
      ctx.fill();
    }
    if (visible && !motion.matches) frame=requestAnimationFrame(draw);
  };
  const refresh = () => {
    cancelAnimationFrame(frame);
    if (!visible || motion.matches) {
      mouse=null;
      inside=false;
      strength=0;
      ripples=[];
    }
    if (visible && dots.length) draw(motion.matches ? 0 : performance.now());
  };
  const resize = new ResizeObserver(()=>{
    width=canvas.clientWidth;
    height=canvas.clientHeight;
    const dpr=Math.min(devicePixelRatio||1,2);
    canvas.width=Math.round(width*dpr);
    canvas.height=Math.round(height*dpr);
    ctx.setTransform(dpr,0,0,dpr,0,0);
    spacing=width<100?7:14;
    dots.length=0;
    for(let x=spacing/2;x<width;x+=spacing){
      for(let y=spacing/2;y<height;y+=spacing){
        const edge=Math.min(1,((x/width-.5)*2)**4+((y/height-.5)*2.6)**4);
        dots.push({x,y,edge,phase:Math.random()*Math.PI*2});
      }
    }
    refresh();
  });
  const view=new IntersectionObserver(([entry])=>{
    visible=entry.isIntersecting;
    refresh();
  });
  resize.observe(canvas);
  view.observe(canvas);
  host.addEventListener('pointermove',move);
  host.addEventListener('pointerenter',move);
  host.addEventListener('pointerleave',leave);
  host.addEventListener('pointercancel',leave);
  host.addEventListener('pointerdown',press);
  motion.addEventListener('change',refresh);
  return ()=>{
    cancelAnimationFrame(frame);
    resize.disconnect();
    view.disconnect();
    host.removeEventListener('pointermove',move);
    host.removeEventListener('pointerenter',move);
    host.removeEventListener('pointerleave',leave);
    host.removeEventListener('pointercancel',leave);
    host.removeEventListener('pointerdown',press);
    motion.removeEventListener('change',refresh);
  };
 },[]);
 return <canvas ref={ref} aria-hidden="true"/>;
}
