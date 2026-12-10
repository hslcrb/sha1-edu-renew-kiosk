import { useEffect, useRef, useState } from 'react';
import { ChristmasBear } from './christmas-bear';
import { VillageArt } from './village-art';
import { VillageSnow } from './village-snow';


/** A decorative panorama shared by both directory pages. */
export function ChristmasVillage({ snowing }: { snowing: boolean }) {
  const sceneRef = useRef<HTMLDivElement>(null);
  const [worldWidth,setWorldWidth]=useState(1440);
  useEffect(()=>{
    const scene=sceneRef.current;if(!scene)return;
    const measure=()=>{const {width,height}=scene.getBoundingClientRect();if(height>0)setWorldWidth(Math.max(1440,Math.ceil(width*320/height)));};
    measure();const observer=typeof ResizeObserver!=='undefined'?new ResizeObserver(measure):null;observer?.observe(scene);window.addEventListener('resize',measure);
    return()=>{observer?.disconnect();window.removeEventListener('resize',measure);};
  },[]);
  const extra=(worldWidth-1440)/2;
  return <div className="iris-village" ref={sceneRef} aria-hidden="true">
    <svg className="iris-village-panorama" viewBox={`${-extra} 0 ${worldWidth} 320`} preserveAspectRatio="xMidYMax slice" focusable="false">
      <VillageArt extent={extra>0?extra+16:0} />
      <ChristmasBear />
      <g className="iris-village-drift">
        <path fill="#e0eee5" d="M-12 291 Q82 283 177 289 T370 292 Q427 284 507 290 T673 291 Q727 290 768 285 T858 287 Q901 293 956 286 T1082 289 Q1184 294 1250 285 T1452 286 V355 H-12Z" />
        <path fill="#f1f5e9" d="M-12 289 Q82 281 177 287 T370 290 Q427 282 507 288 T673 289 Q727 288 768 283 T858 285 Q901 291 956 284 T1082 287 Q1184 292 1250 283 T1452 284 V293 Q1344 282 1252 291 T1082 294 Q1000 288 958 292 T854 293 Q805 283 767 291 T671 296 Q578 298 503 293 T372 296 Q265 298 176 292 T-12 295Z" />
      </g>
    </svg>
    {snowing && <VillageSnow sceneRef={sceneRef} />}
  </div>;
}
