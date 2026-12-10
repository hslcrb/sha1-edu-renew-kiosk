import Head from 'next/head';
import {useEffect,useRef,useState} from 'react';

type Entry={key:string;id:string;version:number;screen:string;filename:string;href:string;width:number;height:number;originalHref:string;originalWidth:number;originalHeight:number;capturedAt?:string;capturedFrom?:string;reused?:boolean};
type Manifest={schema:number;commit?:string;generatedAt:string;documentFit:{width:number;height:number};summary?:{rendered:number;reused:number};entries:Entry[]};
type Kind='submission'|'original';
const titles:Record<string,string>={configure:'여정 선택',options:'열차 선택',review:'내용 확인',payment_pending:'모의 결제 중',fulfillment_pending:'발권 처리 중',complete:'발권 완료',empty:'열차 없음',payment_failed:'결제 실패',payment_unknown:'결제 결과 미확인',result_pending:'결제 결과 확인 중',print_error:'발권 오류',home:'오늘 대시보드',meal:'식단 기록',food:'음식 직접 입력',exercise:'운동 기록',weight:'체중 기록',history:'기록 조회'};
function fileName(e:Entry,kind:Kind){return kind==='original'?e.filename.replace(/\.png$/,'-original.png'):e.filename}
function fileHref(e:Entry,kind:Kind){return kind==='original'?e.originalHref:e.href}
function validEntry(e:Entry){return !!e&&typeof e.filename==='string'&&typeof e.screen==='string'&&typeof e.href==='string'&&typeof e.originalHref==='string'&&e.href.startsWith('/screenshots/')&&e.originalHref.startsWith('/screenshots/')&&Number.isInteger(e.version)}
const wait=(ms:number)=>new Promise<void>(r=>setTimeout(r,ms));
function SaveIcon(){return <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M12 3v12m-5-5 5 5 5-5M4 16v4h16v-4"/></svg>}
export default function Showroom({project}:{project:'kiosk'|'harugyeol'}){
 const korail=project==='kiosk',name=korail?'다음역, 수원':'하루결';
 const [manifest,setManifest]=useState<Manifest|null>(null);
 const [error,setError]=useState('');
 const [version,setVersion]=useState<number|'all'>('all');
 const [kind,setKind]=useState<Kind>('submission');
 const [progress,setProgress]=useState<{sent:number;total:number;active:boolean;stopped:boolean}|null>(null);
 const [attempt,setAttempt]=useState(0);
 const cancel=useRef(false),running=useRef(false);
 useEffect(()=>{const apply=()=>{let theme='christmas';try{const t=localStorage.getItem('ax-hanbom:launcher-theme:v2');if(t&&['system','light','dark','christmas'].includes(t))theme=t}catch{}document.documentElement.dataset.theme=theme};apply();window.addEventListener('storage',apply);return()=>window.removeEventListener('storage',apply)},[]);
 useEffect(()=>{const controller=new AbortController();setError('');setManifest(null);
  (async()=>{try{const r=await fetch('/screenshots/manifest.json',{cache:'no-store',signal:controller.signal});if(!r.ok)throw Error('HTTP '+r.status);const m:Manifest=await r.json();if(!Array.isArray(m.entries)||!m.entries.every(validEntry)||!m.documentFit)throw Error('Invalid capture manifest');if(!controller.signal.aborted)setManifest(m)}catch(e){if(!controller.signal.aborted)setError('이미지 목록을 불러오지 못했습니다. 다시 시도해 주세요.')}})();
  return()=>controller.abort();
 },[attempt]);
 useEffect(()=>()=>{cancel.current=true},[]);
 const all=(manifest?.entries??[]).filter(e=>e.id===project);
 const versions=[...new Set(all.map(e=>e.version))].sort((a,b)=>a-b);
 const items=all.filter(e=>version==='all'||e.version===version);
 async function downloadAll(){
  if(running.current||!items.length)return;
  const queue=items.map(e=>({href:fileHref(e,kind),filename:fileName(e,kind)}));
  cancel.current=false;running.current=true;let sent=0;
  setProgress({sent,total:queue.length,active:true,stopped:false});
  try{
   for(const item of queue){if(cancel.current)break;
    const a=document.createElement('a');a.href=item.href;a.download=item.filename;a.style.display='none';document.body.appendChild(a);a.click();a.remove();
    sent++;setProgress({sent,total:queue.length,active:true,stopped:false});
    if(sent<queue.length)await wait(450);
   }
  }finally{running.current=false;setProgress({sent,total:queue.length,active:false,stopped:cancel.current})}
 }
 return <><Head><title>{name} 이미지 쇼룸 | AX 한봄</title><meta name="description" content={name+'의 빌드 자동 생성 화면 이미지와 제출용 PNG 다운로드'}/><meta name="color-scheme" content="light dark"/><link rel="stylesheet" href="/assets/showroom.css?v=20261210"/></Head>
 <main className="showroom" data-showroom={project}>
 <header className="showroom-header"><a className="showroom-back" href="/">← 프로젝트</a><nav aria-label="이미지 쇼룸"><a href="/showroom/kiosk" aria-current={korail?'page':undefined}>코레일</a><a href="/showroom/harugyeol" aria-current={!korail?'page':undefined}>하루결</a></nav></header>
 <section className="showroom-intro"><p>AX 한봄 · SCREEN GALLERY</p><h1>{name} 이미지 쇼룸</h1><p>{korail?'수원역에서 동대구역까지, 예시 승차권을 선택하고 모의 발권을 완료하는 네 단계입니다.':'빌드에서 실제 렌더링한 화면입니다.'} 한글 문서 제출용 또는 고해상도 원본을 개별 파일로 내려받을 수 있습니다.</p></section>
 {error?<section className="showroom-empty" role="alert"><p>{error}</p><button type="button" onClick={()=>setAttempt(x=>x+1)}>다시 시도</button></section>:!manifest?<p className="showroom-empty" role="status">이미지를 불러오는 중입니다.</p>:<>
 <div className="showroom-tools">
 <div className="showroom-filters" role="group" aria-label="버전 선택"><button type="button" aria-pressed={version==='all'} disabled={progress?.active} onClick={()=>setVersion('all')}>전체</button>{versions.map(v=><button type="button" key={v} aria-pressed={version===v} disabled={progress?.active} onClick={()=>setVersion(v)}>v{v}{project==='harugyeol'?(v===0?' · 초기안':v===1?' · 개선안':''):''}</button>)}</div>
 <div className="showroom-filters" role="group" aria-label="다운로드 규격"><button type="button" aria-pressed={kind==='submission'} disabled={progress?.active} onClick={()=>setKind('submission')}>문서용 PNG</button><button type="button" aria-pressed={kind==='original'} disabled={progress?.active} onClick={()=>setKind('original')}>원본 PNG</button></div>
 <button className="showroom-all" type="button" onClick={downloadAll} disabled={progress?.active||!items.length}><SaveIcon/>{progress?.active?'다운로드 요청 중':'전체 다운로드 ('+items.length+')'}</button>
 </div>
 <p className="showroom-meta">{items.length}개 화면 · 문서용 최대 {manifest.documentFit.width}×{manifest.documentFit.height}px · ZIP 없이 개별 PNG 저장</p>
 {progress&&<div className="showroom-progress" role="status" aria-live="polite"><span>{progress.stopped?'중단됨':progress.active?'파일 요청 중':'파일 다운로드 요청 완료'} · {progress.sent}/{progress.total}</span><progress max={progress.total} value={progress.sent}/>{progress.active&&<button type="button" onClick={()=>{cancel.current=true}}>중단</button>}<small>브라우저에서 여러 파일 다운로드를 허용해야 할 수 있습니다. 실제 저장 여부는 브라우저 다운로드 목록에서 확인하세요.</small></div>}
 <section className="showroom-grid" aria-label="화면 이미지 목록">{items.map((e,i)=><article key={e.key||e.filename} className="showroom-card"><a className="showroom-preview" href={e.originalHref} target="_blank" rel="noopener noreferrer" aria-label={(titles[e.screen]||e.screen)+' 원본 이미지 새 탭에서 열기'}><img src={e.originalHref} alt={(titles[e.screen]||e.screen)+' 화면'} width={e.originalWidth} height={e.originalHeight} loading={i<3?'eager':'lazy'} decoding="async"/></a><div className="showroom-card-info"><p>v{e.version} · {String(i+1).padStart(2,'0')}</p><h2>{titles[e.screen]||e.screen}</h2><small>{e.width}×{e.height}px · 문서용</small><div className="showroom-actions"><a href={e.href} download={e.filename}><SaveIcon/>문서용</a><a href={e.originalHref} download={fileName(e,'original')}><SaveIcon/>원본</a></div></div></article>)}</section>
 {!items.length&&<p className="showroom-empty">이 버전의 이미지가 아직 없습니다.</p>}
 <footer className="showroom-footer">빌드 {manifest.commit?.slice(0,8)||'로컬'} · {new Date(manifest.generatedAt).toLocaleString('ko-KR',{timeZone:'Asia/Seoul'})}</footer></>}
 </main></>;
}
