import Head from 'next/head';
import {harugyeolLabels} from '../catalog';
import {submissionEntries} from '../submissions.mjs';
import {connect,THEME} from '../domain-link';
import {useEffect, useRef, useState} from 'react';

type Entry = {
  key: string; id: string; version: number; screen: string; filename: string;
  href: string; width: number; height: number;
  originalHref: string; originalWidth: number; originalHeight: number;
};
type Manifest = {
  commit?: string; generatedAt: string;
  documentFit: {width: number; height: number}; entries: Entry[];
};
type Kind = 'submission' | 'original';
type Progress = {sent: number; total: number; active: boolean; stopped: boolean};

const releases=submissionEntries();
const titles: Record<string,string> = {
  welcome:'진료 선택',slots:'진료 시간',reviewVisit:'예약 확인',booked:'내 진료 예약',change:'예약 변경',cancel:'취소 확인',
  configure:'여정 선택', options:'열차 선택', review:'내용 확인', payment_pending:'모의 결제 중',
  fulfillment_pending:'발권 처리 중', complete:'발권 완료', empty:'열차 없음', payment_failed:'결제 실패',
  payment_unknown:'결제 결과 미확인', result_pending:'결제 결과 확인 중', print_error:'발권 오류',
  home:'오늘 대시보드', meal:'식단 기록', food:'음식 직접 입력', exercise:'운동 기록', weight:'체중 기록', history:'기록 조회'
};
const paths = {
  save:'M12 3v12m-5-5 5 5 5-5M4 16v4h16v-4',
  back:'M20 12H4m7-7-7 7 7 7', prev:'M15 5l-7 7 7 7', next:'M9 5l7 7-7 7',
  close:'M5 5l14 14M5 19 19 5', expand:'M4 9V4h5m6 0h5v5M4 15v5h5m6 0h5v-5',
  open:'M5 19 19 5m-11 0h11v11', play:'M6 4l13 8-13 8Z'
};
function Icon({name}: {name: keyof typeof paths}) {
  return <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d={paths[name]}/></svg>;
}
function fileName(e: Entry, kind: Kind) {
  return kind==='original' ? e.filename.replace(/\.png$/, '-original.png') : e.filename;
}
function fileHref(e: Entry, kind: Kind) {return kind==='original' ? e.originalHref : e.href}
function validEntry(e: Entry) {
  return !!e && typeof e.filename==='string' && typeof e.screen==='string' && Number.isInteger(e.version)
    && [e.href,e.originalHref].every(url => typeof url==='string' && url.startsWith('/screenshots/'))
    && [e.width,e.height,e.originalWidth,e.originalHeight].every(n => Number.isInteger(n) && n>0);
}
const number = (n:number) => String(n).padStart(2,'0');
const nameOf = (e:Entry) => e.id==='clinic'&&e.screen==='review'?titles.reviewVisit:titles[e.screen] || e.screen;

function Downloads({entry}: {entry:Entry}) {
  return <div className="showroom-actions">
    {(['submission','original'] as const).map(kind => {
      const label = kind==='submission' ? '문서용' : '원본';
      const size = kind==='submission' ? entry.width+'×'+entry.height : entry.originalWidth+'×'+entry.originalHeight;
      return <a key={kind} href={fileHref(entry,kind)} download={fileName(entry,kind)}
        aria-label={'v'+entry.version+' '+nameOf(entry)+' '+label+' PNG 다운로드'} title={label+' '+size+'px'}>
        <Icon name="save"/>{label}
      </a>;
    })}
  </div>;
}

// The native modal owns focus containment, focus return and Escape dismissal.
function Viewer({items, index, change}: {items:Entry[]; index:number|null; change:(index:number|null)=>void}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const start = useRef<{x:number;y:number}|null>(null);
  const entry = index===null ? null : items[index];
  useEffect(() => {
    if (entry && !dialog.current.open) dialog.current.showModal();
  }, [entry]);
  const step = (n:number) => change((index+n+items.length)%items.length);
  return <dialog ref={dialog} className="showroom-viewer" aria-labelledby="viewer-title" onClose={()=>change(null)}
    onKeyDown={ev => {
      if (ev.metaKey || ev.ctrlKey || ev.altKey) return;
      if (ev.key==='ArrowRight' || ev.key==='ArrowLeft') {
        ev.preventDefault();
        step(ev.key==='ArrowRight' ? 1 : -1);
      }
    }}>
    {entry && <>
      <div className="viewer-title">
        <h2 id="viewer-title" aria-live="polite" aria-atomic="true">
          <span>{number(index+1)} / {number(items.length)}</span> {nameOf(entry)} <small>v{entry.version}</small>
        </h2>
        <button onClick={()=>dialog.current.close()} aria-label="크게 보기 닫기"><Icon name="close"/></button>
      </div>
      <div className="viewer-image"
        onTouchStart={e => {
          const t = e.touches[0];
          start.current = e.touches.length===1 ? {x:t.clientX, y:t.clientY} : null;
        }}
        onTouchCancel={()=>{start.current=null}}
        onTouchEnd={e => {
          const from=start.current, t=e.changedTouches[0];
          start.current=null;
          if (!from || !t || e.touches.length || (window.visualViewport?.scale ?? 1)>1) return;
          const dx=t.clientX-from.x, dy=t.clientY-from.y;
          if (Math.abs(dx)>44 && Math.abs(dx)>Math.abs(dy)*1.5) step(dx<0 ? 1 : -1);
        }}>
        <img key={entry.filename} src={entry.originalHref} alt={nameOf(entry)+' 화면'} draggable={false}/>
      </div>
      {items.length>1 && <div className="viewer-arrows">
        <button aria-label="이전 화면" onClick={()=>step(-1)}><Icon name="prev"/></button>
        <button aria-label="다음 화면" onClick={()=>step(1)}><Icon name="next"/></button>
      </div>}
      <div className="viewer-footer">
        <a href={entry.originalHref} target="_blank" rel="noopener noreferrer" aria-label="원본 이미지 새 탭에서 열기">
          <span>{entry.originalWidth}×{entry.originalHeight}px</span> 원본 열기 <Icon name="open"/>
        </a>
        <Downloads entry={entry}/>
      </div>
    </>}
  </dialog>;
}

export default function Showroom({project}: {project:'kiosk'|'harugyeol'|'clinic'}) {
  const korail=project==='kiosk', name=korail?'다음역, 수원':project==='clinic'?'바로봄':'하루결';
  const labels=project==='clinic'?['초기안','디자인 개선']:harugyeolLabels;
  const [manifest,setManifest]=useState<Manifest|null>(null);
  const [error,setError]=useState('');
  const [version,setVersion]=useState<number|'all'>('all');
  const [kind,setKind]=useState<Kind>('submission');
  const [viewer,setViewer]=useState<number|null>(null);
  const [progress,setProgress]=useState<Progress|null>(null);
  const [attempt,setAttempt]=useState(0);
  const cancel=useRef(false), running=useRef(false);
  useEffect(()=>{
    const apply=()=>{
      let theme='christmas';
      try {
        const t=localStorage.getItem(THEME);
        if (t && ['system','light','dark','christmas'].includes(t)) theme=t;
      } catch {}
      document.documentElement.dataset.theme=theme;
    };
    apply();
    const link=connect(THEME,apply,()=>{});
    return ()=>link.close();
  },[]);
  useEffect(()=>{
    const controller=new AbortController();
    setError('');
    setManifest(null);
    (async()=>{
      try {
        const r=await fetch('/screenshots/manifest.json',{cache:'no-store',signal:controller.signal});
        if(!r.ok) throw Error('HTTP '+r.status);
        const m:Manifest=await r.json();
        if(!Array.isArray(m.entries) || !m.entries.every(validEntry) || !m.documentFit) throw Error('Invalid capture manifest');
        if(controller.signal.aborted) return;
        const available=m.entries.filter(e=>e.id===project).map(e=>e.version);
        const requested=new URLSearchParams(window.location.search).get('version');
        const selected=available.find(v=>String(v)===requested);
        setVersion(korail||requested==='all'||!available.length?'all':selected??Math.max(...available));
        setManifest(m);
      } catch {
        if(!controller.signal.aborted) setError('이미지 목록을 불러오지 못했습니다. 다시 시도해 주세요.');
      }
    })();
    return ()=>controller.abort();
  },[attempt,project,korail]);
  useEffect(()=>()=>{cancel.current=true},[]);
  const all=(manifest?.entries??[]).filter(e=>e.id===project);
  const versions=[...new Set(all.map(e=>e.version))].sort((a,b)=>b-a);
  const items=all.filter(e=>version==='all'||e.version===version);

  const release=releases.find(r=>r.id===project&&r.version===version);
  const versionLabel=version==='all'?'전체':'v'+version+' '+(labels[version]??'');
  const appPath=release?'/'+release.stagePath.replace(/index\.html$/,'').replace(/\.html$/,''):korail?'/kiosk-01':'/'+project+'/';

  function chooseVersion(next:number|'all') {
    setVersion(next);
    setProgress(null);
    const url=new URL(window.location.href);
    url.searchParams.set('version',String(next));
    window.history.replaceState(window.history.state,'',url);
  }

  async function downloadAll() {
    if(running.current || !items.length) return;
    cancel.current=false;
    running.current=true;
    let sent=0;
    const total=items.length;
    setProgress({sent,total,active:true,stopped:false});
    try {
      for (const entry of items) {
        if(cancel.current) break;
        const a=document.createElement('a');
        a.href=fileHref(entry,kind);
        a.download=fileName(entry,kind);
        document.body.appendChild(a);
        a.click();
        a.remove();
        sent++;
        setProgress({sent,total,active:true,stopped:false});
        if(sent<total) await new Promise(resolve=>setTimeout(resolve,450));
      }
    } finally {
      running.current=false;
      setProgress({sent,total,active:false,stopped:cancel.current});
    }
  }

  return <>
    <Head>
      <title>{name} 이미지 쇼룸 | 한봄 디지털 발표회</title>
      <meta name="description" content={name+'의 화면을 순서대로 감상하고 한글 문서용 또는 원본 PNG로 저장하세요.'}/>
      <meta name="color-scheme" content="light dark"/>
      <link rel="stylesheet" href="/assets/showroom.css?v=20261230"/>
    </Head>
    <main className="showroom" data-showroom={project}>
      <header className="showroom-header">
        <a className="showroom-back" href="/#projects"><Icon name="back"/>한봄 디지털 발표회</a>
        <nav aria-label="이미지 쇼룸">
          <a href="/showroom/clinic" aria-current={project==='clinic'?'page':undefined}>바로봄</a>
          <a href="/showroom/kiosk" aria-current={korail?'page':undefined}>다음역, 수원</a>
          <a href="/showroom/harugyeol" aria-current={project==='harugyeol'?'page':undefined}>하루결</a>
        </nav>
      </header>
      <section className="showroom-intro">
        <div className="showroom-landscape" aria-hidden="true"/>
        <h1>{name} <span>이미지 쇼룸</span></h1>
        <p>{project==='clinic'?'진료 선택부터 예약 변경과 취소까지, 초기안 네 화면과 개선안 여섯 화면을 비교하세요.':korail ? '수원에서 동대구까지, 여정 선택부터 모의 발권까지의 네 장면입니다.' : '버전별로 기록 과정을 살펴보고, 한글 문서에 넣을 작은 이미지나 원본을 받으세요.'}</p>
        <div className="showroom-links">
          <button aria-haspopup="dialog" disabled={!items.length} onClick={()=>setViewer(0)}><Icon name="play"/>첫 화면부터 보기</button>
          <a href={appPath}>{release?'v'+release.version+' ':''}앱 체험하기<Icon name="open"/></a>
        </div>
      </section>
      {error ? <section className="showroom-empty" role="alert">
        <p>{error}</p><button onClick={()=>setAttempt(x=>x+1)}>다시 시도</button>
      </section> : !manifest ? <p className="showroom-empty" role="status">이미지를 불러오는 중입니다.</p> : <>
        <div className="showroom-tools">
          {versions.length>1 ? <div className="showroom-tabs" role="group" aria-label="버전 선택">
            {([...versions,'all'] as const).map(v=>
              <button key={v} aria-pressed={version===v} disabled={progress?.active} onClick={()=>chooseVersion(v)}>
                {v==='all'?'전체':<><span>v{v}</span>{labels[v]}</>}
              </button>)}
          </div> : <strong>화면 순서</strong>}
          <div className="showroom-batch">
            <div className="showroom-filters" role="group" aria-label="다운로드 규격">
              {(['submission','original'] as const).map(k=>
                <button key={k} aria-pressed={kind===k} disabled={progress?.active} onClick={()=>{setKind(k);setProgress(null)}}>
                  {k==='submission'?'문서용 PNG':'원본 PNG'}
                </button>)}
            </div>
            <button className="showroom-all" onClick={downloadAll} disabled={progress?.active||!items.length}>
              <Icon name="save"/>{progress?.active?'요청 중':'전체 다운로드 ('+items.length+')'}
            </button>
          </div>
        </div>
        <p className="showroom-meta" role="status">
          {versionLabel} · {items.length}개 화면 · {kind==='submission'?'문서용 최대 '+manifest.documentFit.width+'×'+manifest.documentFit.height+'px':'원본 크기'}
        </p>
        {progress && <div className="showroom-progress" role="status">
          <span>{progress.stopped?'중단됨':progress.active?'파일 요청 중':'파일 다운로드 요청 완료'} · {progress.sent}/{progress.total}</span>
          <progress max={progress.total} value={progress.sent}/>
          {progress.active && <button onClick={()=>{cancel.current=true}}>중단</button>}
          <small>브라우저에서 여러 파일 다운로드를 허용해야 할 수 있습니다. 실제 저장 여부는 다운로드 목록에서 확인하세요.</small>
        </div>}
        <section className="showroom-grid" aria-label="화면 이미지 목록">
          {items.map((e,i)=><article key={e.key||e.filename} className="showroom-card">
            <button className="showroom-preview" aria-haspopup="dialog"
              aria-label={'v'+e.version+' '+nameOf(e)+' 크게 보기'} onClick={()=>setViewer(i)}>
              <img src={e.originalHref} alt={nameOf(e)+' 화면'} width={e.originalWidth} height={e.originalHeight} loading={i<4?'eager':'lazy'} decoding="async"/>
              <span><Icon name="expand"/></span>
            </button>
            <div className="showroom-caption">
              <h2><span>{number(i+1)}</span>{nameOf(e)}</h2>
              <small>v{e.version} · 문서용 {e.width}×{e.height}px</small>
              <Downloads entry={e}/>
            </div>
          </article>)}
        </section>
        {!items.length && <p className="showroom-empty">이 버전의 이미지가 아직 없습니다.</p>}
        <Viewer items={items} index={viewer} change={setViewer}/>
        <footer className="showroom-footer">
          <a href="/"><Icon name="back"/>발표회로 돌아가기</a>
          <span>빌드 {manifest.commit?.slice(0,8)||'로컬'} · {new Date(manifest.generatedAt).toLocaleString('ko-KR',{timeZone:'Asia/Seoul'})}</span>
        </footer>
      </>}
    </main>
  </>;
}
