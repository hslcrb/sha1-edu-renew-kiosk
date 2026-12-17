export function Emblem(){
 return <>
  <span className="hanbom-mark" aria-hidden="true">
   <img className="hanbom-color" src="/assets/brand/hanbom.svg" width="36" height="36" alt="" draggable={false}/>
   <img className="hanbom-white" src="/assets/brand/hanbom-white.svg" width="36" height="36" alt="" draggable={false}/>
  </span>
  <svg className="exhibition-emblem" width="36" height="36" viewBox="0 0 40 40" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
   <circle cx="20" cy="20" r="18" strokeDasharray="1.7 2"/>
   <path d="M6 26l9-11 6 8 4-5 9 10M10 29h20M12 19h6M24 8q0 6-5 6 5 0 5 5 0-5 5-5-5 0-5-6Z" strokeLinejoin="round"/>
  </svg>
 </>;
}
