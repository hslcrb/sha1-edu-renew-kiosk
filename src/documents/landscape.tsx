// A side view of the same night train. The tunnel is outside the viewBox,
// so the loop resets only after the entire train has crossed the viaduct.
export function Landscape(){
  return <svg className="scenery" aria-hidden="true" viewBox="0 0 1200 364" preserveAspectRatio="xMaxYMax slice">
    <defs>
      <linearGradient id="sky" x2="0" y2="1">
        <stop stopColor="#091429"/><stop offset=".51" stopColor="#274775"/>
        <stop offset=".83" stopColor="#d99986"/><stop offset="1" stopColor="#192d4d"/>
      </linearGradient>
      <linearGradient id="haze"><stop stopColor="#071326" stopOpacity=".96"/><stop offset=".43" stopColor="#071326" stopOpacity=".6"/><stop offset=".76" stopColor="#081426" stopOpacity="0"/></linearGradient>
      <radialGradient id="glow"><stop stopColor="#fff2c4" stopOpacity=".46"/><stop offset="1" stopColor="#ffe7a4" stopOpacity="0"/></radialGradient>
      <path id="pine" d="M0 0-8 20-5 19-13 32-8 31-18 48 18 48 8 31 13 32 5 19 8 20Z"/>
      <g id="coach">
        <rect width="76" height="21" fill="#90352e" rx="3"/><path d="M1 0h74M-2 21h80" stroke="#161e35" strokeWidth="4"/>
        <path d="M4 16h68" stroke="#ea9355" strokeWidth="1.5"/>
        {[0,1,2,3,4,5,6,7].map(i=><rect key={i} x={4+i*8.8} y="4" width="6" height="9" fill={i%3?'#ffcf76':'#fff4b1'} rx=".6"/>)}
      </g>
      <g id="arch"><path d="M0 0H98V100H90V55C90 3 8 3 8 55V100H0Z" fill="#0a1830"/><path d="M0 4H98" stroke="#253758" strokeWidth="2"/></g>
      <g id="star" fill="#ffebbe"><path d="M0-6Q.6 0 5 0 .6 0 0 6-.6 0-5 0-.6 0 0-6Z"/></g>
    </defs>
    <rect width="1200" height="364" fill="url(#sky)"/>
    {Array.from({length:113},(_,i)=><circle key={i} fill="#fff7e6" cx={(131*i+17*i*i)%1199} cy={(61*i+3*i*i)%231} r={i%9===1?1.45:.81} opacity={.2+(i%7)/10}/>)}
    <g className="journal-moon"><circle cx="974" cy="137" r="98" fill="url(#glow)"/><circle cx="974" cy="137" r="28" fill="#fff1ca"/></g>
    <use href="#star" x="602" y="118"/><use href="#star" x="1132" y="96"/><use href="#star" x="854" y="66"/>
    <path d="M0 214 182 183 300 226 439 207 510 222 560 198 598 225 664 176 706 209 750 164 796 207 826 200 913 239 996 190 1108 237 1200 183V364H0Z" fill="#86778a"/>
    <path fill="#e7b3a8" d="m598 225 66-49 42 33-28-14-14-9-28 24 13-16Zm108-16 44-45 46 43-31-19-13-13-15 18 3-10Zm207 30 83-49 35 15-36-7-32 22 11-13Z"/>
    <path fill="#415276" d="M0 264 160 193 250 256 386 201 461 250 562 214 688 263 776 227 821 195 852 183 892 226 911 215 970 253 1055 201 1115 161 1200 217V364H0Z"/>
    <path d="m776 227 45-32 31-12 40 43-38-27-11 15-9-11Zm194 26 85-52 60-40 85 56-56-22-29-22-35 37 5-15-47 32 16-15Z" fill="#c29898"/>
    <path d="M0 293 392 261 543 243 676 291 800 268 910 302 1004 272 1138 223 1200 253V365H0Z" fill="#2c4161"/>
    <path d="M0 352 404 274 683 332 860 348 1174 270 1200 272V364H0Z" fill="#172e4b"/>
    {Array.from({length:96},(_,i)=><use key={i} href="#pine" fill="#142942" transform={'translate('+(i*13)+' '+(266+(i*17)%24)+') scale('+(0.28+i%5*.087)+')'}/>)}
    <g transform="translate(0 285)">
      <g className="moving-train">
        <use href="#coach" x="0"/><use href="#coach" x="80"/><use href="#coach" x="160"/>
        <path d="M240 21V0H261V6H292V21Z" fill="#101b2a"/>
        <path d="M242 20V0H261V20M290 4V18" stroke="#cd512c" strokeWidth="3" fill="none"/>
        <path d="M238-1H264M281 7V-5M277-5H285" stroke="#101826" strokeWidth="4"/>
        <rect x="246" y="4" width="9" height="9" rx="1" fill="#ffd582"/>
        <path d="M294 11 375 20H294Z" fill="#ffda87" opacity=".28"/>
        <circle cx="294" cy="12" r="17" fill="url(#glow)"/><circle cx="294" cy="12" r="2.4" fill="#ffeba7"/>
        {[0,1,2,3,4,5].map(i=><circle key={i} cx={282-i*10} cy={-13-i*4} r={3+i*1.1} fill="#e4d4ce" opacity={.46-i*.06}/>)}
      </g>
    </g>
    <path stroke="#e8d1bd" strokeWidth="2" d="M0 308H1200"/>
    {Array.from({length:13},(_,i)=><use key={i} href="#arch" x={i*98} y="309"/>)}
    <path d="M0 333 450 287 619 348 758 364H0M910 364 1131 313 1200 308V364Z" fill="#0a162b"/>
    {[490,534,562,586,613,1088,1124,1148,1175,1202].map((x,i)=><use key={x} href="#pine" fill="#081427" transform={'translate('+x+' '+(i<5?232+i*17:288-(i-5)*22)+') scale('+(i<5?2.6-i*.3:1.25+(i-5)*.49)+')'}/>)}
    <rect width="1200" height="364" fill="url(#haze)"/>
  </svg>
}
