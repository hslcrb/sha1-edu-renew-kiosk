import type {PointerEvent} from 'react';

const paths={
  home:'M3 10 12 3l9 7v9a2 2 0 0 1-2 2h-5v-7h-4v7H5a2 2 0 0 1-2-2z',
  meal:'M4 3v6a4 4 0 0 0 8 0V3M8 3v18M20 3c-3 3-5 6-5 11h5v7M20 3v11',
  exercise:'M2 12h5l3-8 4 16 3-8h5',
  weight:'M5 4h14a3 3 0 0 1 3 3v11a3 3 0 0 1-3 3H5a3 3 0 0 1-3-3V7a3 3 0 0 1 3-3Zm3 6a5 5 0 0 1 8 0M12 13l2-3',
  history:'M4 7h16M4 12h16M4 17h10',
  calendar:'M5 5h14a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2Zm3-2v4m8-4v4M3 10h18M8 15h.1m4 0h.1m4 0h.1',
  leaf:'M12 21V10M12 16Q1 16 2 7q10-1 10 9Zm0-4Q12 2 22 3q1 9-10 9Z',
  plus:'M5 12h14M12 5v14',minus:'M5 12h14',left:'m15 18-6-6 6-6',right:'m9 18 6-6-6-6',
  back:'M20 12H4m7-7-7 7 7 7',check:'m4 12 5 5L20 6',close:'m6 6 12 12M6 18 18 6',
  pencil:'m4 15 11-11q2-2 4 0l1 1q2 2 0 4L9 20l-6 1 1-6Zm9-9 5 5',
  trash:'M3 6h18M6 6l1 15h10l1-15M9 6V3h6v3M10 10v6m4-6v6',
  아침:'M3 17h18M6 20h12M7 14a5 5 0 0 1 10 0M4 7l2 2M12 3v3M20 7l-2 2M2 13h1M21 13h1',
  점심:'M12 7a5 5 0 1 1 0 10 5 5 0 0 1 0-10M12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.5 1.5M17.5 17.5 19 19M19 5l-1.5 1.5M6.5 17.5 5 19',
  저녁:'M20 15A9 9 0 0 1 9 4 9 9 0 1 0 20 15M17 3v6M14 6h6',
  간식:'M21 13a9 9 0 1 1-10-10q-1 6 5 5 0 5 5 5ZM8 10h.1M9 16h.1M14 14h.1',
};
export function Icon({name,size=20}:{name:string,size?:number}){
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.85" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d={paths[name]}/>
  </svg>;
}

export function Field({count,final}:{count:number,final:boolean}){
  function follow(e:PointerEvent<SVGSVGElement>){
    if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;
    const frame=e.currentTarget.getBoundingClientRect();
    e.currentTarget.style.setProperty('--look',(4*((e.clientX-frame.left)/frame.width-.66))+'px');
  }
  return <svg className="hr-field" viewBox="0 0 360 148" preserveAspectRatio="xMaxYMax meet" aria-hidden="true"
    onPointerMove={follow} onPointerLeave={e=>e.currentTarget.style.removeProperty('--look')}>
    <defs>
      <linearGradient id="hr-hill" x2="0" y2="1"><stop stopColor="#bdd972"/><stop offset="1" stopColor="#61bb73"/></linearGradient>
      <linearGradient id="hr-clay" x2=".26" y2="1"><stop stopColor="#fffef9"/><stop offset=".77" stopColor="#fff8dc"/><stop offset="1" stopColor="#ecd898"/></linearGradient>
    </defs>
    <circle cx="322" cy="34" r="20" fill={final?'#ffde8c':'#ffc447'}/>
    <path d="M135 49q1-11 14-9a15 15 0 0 1 28 1q12-3 14 8ZM293 46q1-6 10-6 8-16 19 0 8-1 10 6Z" fill="#fffced" opacity={final?.45:.85}/>
    <path fill={final?'#6eb596':'#9ada9b'} d="M0 148Q131 73 211 85T360 70V148Z"/>
    <path fill={final?'#388869':'#63ba80'} d="M0 148Q165 133 278 81T360 76V148Z"/>
    {[[197,99,18],[178,105,11],[214,106,13],[332,87,18],[348,88,23]].map(([x,y,r])=>
      <g key={x} transform={'translate('+x+' '+y+')'}><ellipse rx={r*.46} ry={r} cy={-r} fill="#1d715a"/><path d={'M0 0v-'+r+'l-5 -4m5 11 5-4'} fill="none" stroke="#1b523f" strokeWidth="1.8"/></g>)}
    <path d="M-460 126Q0 100 140 115T360 96L360 148H-460Z" fill="url(#hr-hill)"/>
    <path d="M120 148Q225 57 360 105V148Z" fill={final?'#81b86d':'#7bc96d'}/>
    <path d="M-460 146Q20 66 190 148ZM267 148Q315 105 360 107V148Z" fill="#3a9a61"/>
    <path d="M-460 139Q10 87 107 148H-460Z" fill="#267354"/>
    <ellipse cx="264" cy="119" rx="41" ry="5" opacity=".25" fill="#164734"/>
    <g className="hr-seed">
      <path d="M263 64q5-15 2-24" stroke="#3f7845" strokeWidth="5"/>
      <g className="hr-sway">
        <path d="M265 48Q232 49 233 23Q260 17 265 48" fill="#9bc94e"/>
        <path d="M264 48Q253 17 294 12Q301 44 264 48" fill="#d1e955"/>
        <path d="M244 31Q255 36 264 48Q266 34 283 24" stroke="#51995a" strokeWidth="2" fill="none"/>
      </g>
      <path d="M244 112v5m40-5v5" stroke="#254333" strokeWidth="11" strokeLinecap="round"/>
      <path d="M230 94q-15-1-18-12m83 16q14 4 17-4" stroke="#fff5d6" strokeWidth="9" strokeLinecap="round" fill="none"/>
      <path d="M265 51c-23 0-39 21-39 42 0 17 16 22 40 22 23 0 37-6 37-23 0-15-16-41-38-41" fill="url(#hr-clay)"/>
      <g className="hr-look" fill="#203c36"><ellipse cx="251" cy="84" rx="3" ry="4"/><ellipse cx="276" cy="84" rx="3" ry="4"/></g>
      <path d="M258 90q5 6 10 0" fill="none" stroke="#203c36" strokeWidth="2.5" strokeLinecap="round"/>
      <g fill="#ffad87"><ellipse cx="242" cy="91" rx="5" ry="3"/><ellipse cx="285" cy="91" rx="5" ry="3"/></g>
    </g>
    {[[201,118],[326,115],[301,130],[176,127],[226,133],[347,136],[156,140],[87,131]].slice(0,count).map(([x,y],i)=>
      <g key={x} transform={'translate('+x+' '+y+')'}><g className="hr-bloom">
        <path d="M0 1v10l5-4" stroke="#2e7549" strokeWidth="2" fill="none"/>
        {[0,72,144,216,288].map(a=><ellipse key={a} transform={'rotate('+a+')'} cy="-4.5" rx="3.2" ry="4.9" fill={i%2?'#fff9d6':'#ff9a73'}/>)}
        <circle r="3" fill="#ffcb4c"/>
      </g></g>)}
  </svg>;
}

export function Stamp({view}:{view:string}){
  return <svg className="hr-stamp" viewBox="0 0 100 74" aria-hidden="true">
    <ellipse cx="50" cy="63" rx="39" ry="5" fill="#306450" opacity=".13"/>
    {view==='meal'?<>
      <path d="M14 37q1-17 17-19 9-13 23-4 9-7 19 3 15 1 15 20Z" fill="#ffe2a0"/>
      <path d="M19 32q-4-17 10-13 7-14 17-2-1 21-27 15Z" fill="#69aa63"/>
      <circle cx="57" cy="22" r="14" fill="#fff"/><circle cx="57" cy="22" r="8" fill="#ffb228"/>
      <circle cx="77" cy="28" r="8.5" fill="#ed7047"/>
      <path d="M11 31h79Q87 55 61 59v4H40v-4Q15 54 11 31Z" fill="#e8814a"/>
      <path d="M13 37h75" stroke="#fff0bf" strokeWidth="4"/>
    </>:view==='food'?<>
      <path d="M47 22Q32 0 63 5Q66 20 47 22" fill="#77af50"/>
      <path d="M45 27q4-14-6-21" fill="none" stroke="#785737" strokeWidth="4" strokeLinecap="round"/>
      <path d="M45 21q-28-11-29 10c0 18 10 38 28 29 21 10 29-15 29-27q1-22-28-12Z" fill="#eb774f"/>
      <path d="M29 26q-7 6-6 12" stroke="#ffd9a4" strokeWidth="4" fill="none" strokeLinecap="round"/>
      <path d="M60 60l19-34 10 5-20 34-13 1Z" fill="#ffc254"/><path d="m60 60 9 5-13 1z" fill="#225644"/>
    </>:view==='exercise'?<>
      <path d="M10 34q-2-17 6-17 17 17 23-3 6-8 14 4l18 15q18 3 19 12v8l-17 5-60-7Z" fill="#49977e"/>
      <path d="M9 44q56 14 82 1l-1 11Q68 68 9 54Z" fill="#f3c855"/>
      <path d="m39 34 19-3 14 13-16-6-10 5Z" fill="#fff3c3"/>
      <path d="m56 20-6 5m13 1-6 5m13 1-6 5" stroke="#f8fbdd" strokeWidth="4" strokeLinecap="round"/>
    </>:<>
      <rect x="18" y="13" width="64" height="50" rx="12" fill="#6869b5"/>
      <rect x="18" y="8" width="64" height="50" rx="12" fill="#9b99df"/>
      <path d="M31 24q19-18 38 0l-8 12H39Z" fill="#fff8dc"/>
      <path d="m50 33 6-10" stroke="#ed6749" strokeWidth="3" strokeLinecap="round"/>
      <path d="M32 42v6m36-6v6" stroke="#6869b5" strokeWidth="7" strokeLinecap="round"/>
    </>}
  </svg>;
}
