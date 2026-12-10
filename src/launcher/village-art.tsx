import { useId } from 'react';

const snow = '#fff2d8';
const timber = '#57463d';
const amber = '#ffce78';

function LanternWindow({ x, y }: { x: number; y: number }) {
  return <g transform={`translate(${x} ${y})`}>
    <path d="M0 19V4Q0 0 4 0H12Q15 0 15 4V19Z" fill="#794d3d" />
    <path d="M2.4 16.5V4.6Q2.4 2 5 2H10.6Q12.6 2 12.6 4.6V16.5Z" fill={amber} />
    <path d="M7.6 2V17M2.4 9H12.6" fill="none" stroke="#a56d45" strokeWidth="1.4" />
    <path d="M-1 19Q4 17 9 18T16 17.5" fill="none" stroke={snow} strokeWidth="2.7" strokeLinecap="round" />
  </g>;
}

/** A gabled cottage in three planes, with a cap that can gain fresh snow. */
function Cottage({ x, y, scale, wall, roof }: {
  x: number; y: number; scale: number; wall: string; roof: string;
}) {
  return <g transform={`translate(${x} ${y}) scale(${scale})`}>
    <path d="M6 54 41 16 80 53V98H6Z" fill={wall} />
    <path d="m80 53 38-8v43l-38 10Z" fill="#9f6253" />
    <path d="m90 20 1-18 8-1v21Z" fill="#9e665b" />
    <path d="m89 1 12-1 1 4-13 2Z" fill={snow} />
    <path d="m40 14 38-7 44 39-44 11Z" fill={roof} />
    <path d="m40 14 38-7 44 39-8-1-9-7-5-1q-3-1-3-5l-8-4-14-13Z" fill="#dce7da" />
    <path d="M-1 54 36 13q4-5 8-1l39 40-6 7-36-37L5 60Z" fill={timber} />
    <path d="m-1 52 36-40q5-5 9-1l39 40q1 3-2 4l-6-2-6-7q-4 1-6-3l-5-7-8-6-9-11-12 13q-5 1-8 9l-6 4-8 10q-6 4-8-1Z" fill={snow} />
    <path className="iris-roof-snow" d="m0 52 38-40q2-2 5 0l38 39m-39-38 35-7" fill="none" stroke={snow} strokeLinecap="round" strokeLinejoin="round" />
    <path d="M9 61H76M10 89H75" stroke={timber} strokeOpacity=".25" strokeWidth="1.5" />
    <LanternWindow x={14} y={64} />
    <LanternWindow x={55} y={64} />
    <path d="M35 96V76q0-8 7-8t7 8v20Z" fill={timber} />
    <path d="M38 79v-3q0-4 4-4t4 4v3Z" fill={amber} />
    <circle cx="45.5" cy="86" r="1.3" fill="#edbb78" />
    <circle cx="41" cy="45" r="8" fill="#375e4c" />
    <circle cx="41" cy="45" r="4.1" fill={wall} />
    <path d="m40 49-4-1 1 4 4-2 4 2 1-4-4 1" fill="#a63d4a" />
    <path d="m89 62 7-2v14l-7 2Zm15-3 7-2v13l-7 2Z" fill="#f5b56a" />
    <path d="m89 68 7-2m8-1 7-2" stroke="#9f6253" strokeWidth="1.4" />
    <path d="M3 97q16-3 27-1l10 2 10-2q15-2 33 0" stroke="#deeadc" strokeWidth="3" fill="none" strokeLinecap="round" />
  </g>;
}

/** The clockmaker's little tower in the village square. */
function ClockHouse() {
  return <g transform="translate(687 134)">
    <path d="m38 75 47-4 34 19-48 11Z" fill="#995b61" />
    <path d="m39 74 45-6 34 19q0 5-7 3L83 74l-36 6Z" fill="#e7eade" />
    <path className="iris-roof-snow" d="m41 75 42-6 34 18" fill="none" stroke={snow} strokeLinecap="round" strokeLinejoin="round" />
    <path d="m72 100 44-10v27l-44 7Z" fill="#926d55" />
    <path d="m75 98-26-18-18 20v23l44 1Z" fill="#bc785f" />
    <LanternWindow x={51} y={99} />
    <path d="m87 100 7-1v12l-7 1zm15-3 7-1v12l-7 1z" fill={amber} />
    <path d="M8 46h32v79H8Z" fill="#dfb980" />
    <path d="m40 46 12-5v81l-12 3Z" fill="#a98561" />
    <path d="M5 79h37v4H5z" fill="#796653" />
    <path d="m41 79 13-5v4l-13 5Z" fill="#65594e" />
    <path d="M12 50h24v25H12Z" fill="#c68060" />
    <circle cx="24" cy="62" r="9.6" fill="#695140" />
    <circle cx="24" cy="62" r="7.9" fill="#ffe2a1" />
    <path d="M24 56v6l4 2" fill="none" stroke={timber} strokeWidth="1.7" strokeLinecap="round" />
    <path d="M17 120v-16a7 7 0 0 1 14 0v16Z" fill="#73574a" />
    <path d="M19 110v-6a5 5 0 0 1 10 0v6Z" fill={amber} />
    <path d="M24 98v12m-5-4h10" stroke="#9b6948" strokeWidth="1.6" />
    <path d="M1 46q15-13 22-37L28 8q6 20 23 31l5 3-15 7Z" fill="#687f78" />
    <path d="M24 9q0 22-13 33l31 1q-12-18-18-34Z" fill="#82958a" />
    <path d="M3 45q13-9 21-37l2 4q0 6 4 12l-4-1-4 7-3 1q-5 12-12 15l35-2 10-4 3 2-12 6-38 1q-5-1-2-4Z" fill={snow} />
    <path className="iris-roof-snow" d="M4 46q14-12 20-35m-19 36 37-1 10-4" fill="none" stroke={snow} strokeLinecap="round" />
    <path d="M24 10V-4m0 2q9-6 16-1-6 0-8 4-4-2-8-1" fill="#d39a59" stroke="#d39a59" strokeWidth="1.3" />
    <path d="M5 125q9-4 17-1t20-1" fill="none" stroke="#d9e7da" strokeWidth="3" strokeLinecap="round" />
  </g>;
}

const farPines = [
  [30, 201, .45], [70, 200, .32], [179, 183, .31], [230, 179, .4], [252, 180, .25],
  [350, 211, .38], [389, 204, .48], [507, 178, .31], [527, 174, .38], [589, 182, .28],
  [842, 214, .28], [935, 213, .30], [1007, 197, .41], [1042, 193, .29], [1152, 182, .36],
  [1225, 180, .47], [1250, 183, .35], [1361, 211, .37], [1390, 209, .45],
];
const spruces = [
  [-6, 249, 1.2], [53, 245, .80], [160, 244, .76], [342, 251, .53],
  [410, 251, .72], [452, 254, .48], [522, 249, .46], [814, 241, .39],
  [978, 253, .72], [1023, 250, .56], [1170, 258, .85], [1201, 254, .53],
  [1356, 250, .9], [1420, 254, 1.07],
];
const stars = [[110, 95, 2.8], [194, 123, 1.5], [370, 124, 2.2], [475, 93, 2.4],
  [597, 105, 1.5], [661, 63, 2.1], [817, 80, 1.8], [917, 99, 2.3],
  [1048, 77, 2.7], [1172, 120, 1.7], [1298, 92, 2.1]];

/** Extend the actual snowfield and tree line in the same coordinate system. */
function VillageExtension({side,length,fir,silhouette,meadow,lamp}:{side:'left'|'right';length:number;fir:string;silhouette:string;meadow:string;lamp:string}){
 const left=side==='left', n=Math.ceil(length/120)+1;
 const hill=(base:number,amplitude:number,phase:number)=>{
  let d='M0 '+base;
  for(let i=0;i<n;i++)d+=' Q'+(i*120+60)+' '+(base+Math.cos(i*1.3+phase)*amplitude)+' '+((i+1)*120)+' '+(base+Math.sin((i+1)*1.6+phase)*amplitude);
  return d+' V360 H0Z';
 };
 const drift=left?291:286;
 return <g transform={left?'scale(-1 1)':'translate(1440 0)'} data-village-extension={side}>
  <path d={hill(left?178:169,13,.3)} fill="#204438"/>
  {Array.from({length:n*3},(_,i)=><use key={'far'+i} href={'#'+silhouette} fill="#284e42" transform={'translate('+(36+i*43)+' '+(201+Math.sin(i*1.4)*8)+') scale('+(0.26+(i%4)*.075)+') translate(0 -54)'}/>)}
  <path d={hill(left?209:205,11,1.2)} fill="#395f50"/>
  <path d={hill(left?236:229,9,2)} fill={'url(#'+meadow+')'}/>
  {Array.from({length:n*2},(_,i)=><use key={'fir'+i} href={'#'+fir} transform={'translate('+(48+i*78)+' '+(248+Math.sin(i*1.9)*4)+') scale('+(0.48+((i+2)%4)*.16)+')'}/>)}
  {Array.from({length:Math.ceil(length/360)},(_,i)=><g key={'home'+i}><Cottage x={125+i*360} y={176+(i%2)*10} scale={.78} wall={i%2?'#dfae87':'#c89173'} roof={i%2?'#995b61':'#825d60'}/><use href={'#'+lamp} transform={'translate('+(232+i*360)+' 263) scale(.78)'}/></g>)}
  <path d={hill(left?271:265,5,1.1)} fill="#cfe0d2"/>
  <g className="iris-village-drift"><path d={hill(drift,3,.8)} fill="#e0eee5"/><path d={'M0 '+(drift-2)+Array.from({length:n},(_,i)=>' Q'+(i*120+60)+' '+(drift-5+(i%3)*2)+' '+((i+1)*120)+' '+(drift-2)).join('')} fill="none" stroke="#f1f5e9" strokeWidth="3"/></g>
  {Array.from({length:n},(_,i)=><path key={'star'+i} transform={'translate('+(56+i*128)+' '+(88+(i%3)*18)+') scale('+(1.4+i%3*.35)+')'} d="M0-2.2Q.1-.3 1.5 0 .2.2 0 2.2-.2.3-1.5 0-.2-.2 0-2.2Z" fill="#eec782"/>)}
 </g>;
}

export function VillageArt({extent=0}:{extent?:number}) {
  const uid = useId();
  const fir = `${uid}-fir`;
  const silhouette = `${uid}-silhouette`;
  const lamp = `${uid}-lamp`;
  const meadow = `${uid}-meadow`;
  return <g aria-hidden="true">
    <defs>
      <linearGradient id={meadow} x1="0" y1="0" x2=".16" y2="1">
        <stop stopColor="#b5cfc0" />
        <stop offset="1" stopColor="#80aa9e" />
      </linearGradient>
      <path id={silhouette} d="m0 0 9 23-3-1 8 12-5-2 9 13-8-2 9 12Q1 62-16 55l8-12-8 2 10-14-6 2 9-13-4 2Z" />
      <g id={fir}>
        <path d="m-3-13 6-3 1 18-9 1Z" fill="#655447" />
        <path d="M0-96q5 13 13 22l-6 1q6 12 17 20l-9 2q8 12 19 18l-12 3q7 9 18 16Q12-4-1-10q-15 5-38-3 11-7 17-17l-11-2q12-8 18-19l-9-1q12-10 19-22l-7-1Q-4-84 0-96Z" fill="#315d50" />
        <path d="M0-93q2 16 9 21l-6-1q4 13 16 20l-9 2q7 11 16 17l-11 3q4 9 15 16-17 6-25 3Q5-46 0-93Z" fill="#234d43" />
        <path d="M0-96q4 9 11 17l-6-2 4 7q-7 0-10-5l-7 4 4-7-6 3q6-7 10-17Zm-8 32q-5 9-15 13l11 1q9-2 13-8-9 6-14 4Zm11 3q6 8 16 11l-9 1q-7-1-10-6Zm-17 21q-5 8-16 10 9 3 18-2l6-8-7 5Zm23 6q9 8 19 7l-7 4q-10-1-16-9ZM-18-20q-7 6-15 7 13 4 23-3l4-5q-6 4-12 4Z" fill="#abc7b8" />
        <path d="m-3-83 3-8 3 7-3-1Zm-13 31 5-4-2 4Zm-7 21 6-4-2 4Z" fill="#f4eed5" />
      </g>
      <g id={lamp}>
        <path d="M0 0v-31m-3 31h6" fill="none" stroke="#4c5044" strokeWidth="2.8" strokeLinecap="round" />
        <path d="m-5-44 5-4 5 4-1.1 10-4 3-3.5-3Z" fill="#735946" />
        <path d="M-3.3-43h6.6l-1 8h-4.5Z" fill="#ffda88" />
        <path d="m-7-44 6-5 2 1 5 4Z" fill={snow} />
      </g>
    </defs>

    {extent>0&&<><VillageExtension side="left" length={extent} fir={fir} silhouette={silhouette} meadow={meadow} lamp={lamp}/><VillageExtension side="right" length={extent} fir={fir} silhouette={silhouette} meadow={meadow} lamp={lamp}/></>}
    <g fill="#eec782">
      {stars.map(([x, y, r]) => <path key={x} transform={`translate(${x} ${y}) scale(${r})`}
        d="M0-2.2Q.1-.3 1.5 0 .2.2 0 2.2-.2.3-1.5 0-.2-.2 0-2.2Z" />)}
      <path className="iris-village-moon" d="M758 55a16 16 0 1 0 20 23c-8 2-16-2-20-8-2-5-2-10 0-15Z" fill="#f1cc83" />
    </g>

    <path d="M0 178q69 13 135-11 77-27 142 1c78 34 119 40 194 12s125-31 198 1 92 30 143 18 93 4 141 6 80-23 136-33 68-13 138 4 117 26 213-7v94H0Z" fill="#204438" />
    <g fill="#284e42">{farPines.map(([x,y,s]) => <use key={x} href={`#${silhouette}`}
      transform={`translate(${x} ${y}) scale(${s}) translate(0 -54)`} />)}</g>
    <path d="M0 209q90 1 161-19 69-19 132 5t123 9q75-19 146-9 74 9 157 18t161 0q75-13 145-7 67 6 136-13t126 9 153 3v54H0Z" fill="#395f50" />
    <path d="M0 236q85-22 169-17 72 6 138 7 60 1 113-9 57-10 124 4 84 18 176 14c76-2 144-19 218-13s129 18 207 6 143-15 205-7 66 9 90 8v91H0Z" fill={`url(#${meadow})`} />
    <path d="M0 254q100-22 192-17m166-7q39-8 65-9m443 12q44-9 84-5m239 10q77-11 129-6" fill="none" stroke="#d5e0cf" strokeWidth="1.9" strokeLinecap="round" />

    <g>{spruces.map(([x,y,s]) => <use key={x} href={`#${fir}`} transform={`translate(${x} ${y}) scale(${s})`} />)}</g>
    <Cottage x={190} y={170} scale={.75} wall="#c89173" roof="#825d60" />
    <Cottage x={1085} y={168} scale={.79} wall="#c89575" roof="#955b62" />
    <g transform="translate(1094 217)">
      <path d="M2 3h45v22H2Z" fill="#755042" />
      <path d="M5 5h39v16H5Z" fill="#ffd48b" />
      <path d="M18 5v16m16-16v16" stroke="#9c6a4a" strokeWidth="1.8" />
      <path d="M0 2 5-6h40l4 8v3q-3 4-7 0-3 4-6 0-4 4-7 0-4 4-7 0-4 4-7 0-4 4-7 0-5 4-8 0Z" fill="#eee4c8" />
      <path d="m9-6-2 8v3q4 4 8 0V2l1-8Zm14 0-1 8v3q4 4 7 0V2l-1-8Zm13 0 1 8v3q3 4 6 0V2l-2-8Z" fill="#ae5860" />
    </g>
    <Cottage x={1280} y={189} scale={.55} wall="#d3ad80" roof="#87645e" />
    <Cottage x={492} y={185} scale={.67} wall="#c6856c" roof="#885860" />

    <ClockHouse />
    <path d="M662 144c-8-9 9-13 4-20-3-4-10-3-9-10" fill="none" stroke="#acc3ad" strokeWidth="2" strokeLinecap="round" opacity=".32" />
    <Cottage x={553} y={149} scale={1.14} wall="#dfae87" roof="#9c525c" />
    <use href={`#${lamp}`} transform="translate(690 264) scale(.9)" />
    <use href={`#${lamp}`} transform="translate(792 262) scale(.82)" />

    <g transform="translate(475 258)">
      <use href={`#${fir}`} transform="scale(.97)" />
      <g fill="none" stroke="#dbb875" strokeWidth="1.1" strokeLinecap="round">
        <path d="M-11-67q13 8 22 0m-29 17q19 12 37-1m-45 20q27 14 53 0" />
      </g>
      <g fill="#f6c575"><circle cx="-8" cy="-65" r="2.1" /><circle cx="4" cy="-62" r="1.8" />
        <circle cx="15" cy="-48" r="2" /><circle cx="-12" cy="-46" r="1.8" />
        <circle cx="-19" cy="-28" r="2" /><circle cx="9" cy="-25" r="1.8" /></g>
      <g fill="#df8b80"><circle cx="-3" cy="-45" r="2" /><circle cx="-4" cy="-24" r="2.1" />
        <circle cx="22" cy="-29" r="1.8" /></g>
      <path d="m0-101 2 4.1 4.6.7-3.3 3.2.8 4.6L0-90.6l-4.1 2.2.8-4.6-3.3-3.2 4.6-.7Z" fill={amber} />
    </g>

    <path d="M0 271q85-9 165-7t132 2c64-3 94-11 146-9 48 2 76 15 130 15 64 1 95-10 143-8 47 3 71 7 118 4 71-5 114-10 163-4 74 10 108 9 167 2s115-6 164 2 88 0 112-3v55H0Z" fill="#cfe0d2" />
    <path d="M528 267q34 7 69 3m160-4q33 6 58 3m190-4q21 1 34 4M243 269q17 1 33-1m-197 15 26-1m1055-6q19 0 34-2" fill="none" stroke="#e8eedc" strokeWidth="2" strokeLinecap="round" />
    <g fill="#92b1a5" opacity=".9" transform="rotate(-9 780 280)">
      <ellipse cx="756" cy="273" rx="3.3" ry="1.4" /><ellipse cx="765" cy="276" rx="3.8" ry="1.6" />
      <ellipse cx="779" cy="276" rx="4.1" ry="1.8" /><ellipse cx="789" cy="280" rx="4.1" ry="1.8" />
      <ellipse cx="804" cy="279" rx="4.4" ry="1.9" /><ellipse cx="817" cy="282" rx="4.6" ry="2" />
    </g>
  </g>;
}
