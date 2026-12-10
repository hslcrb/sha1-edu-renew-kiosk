/** Original AX Hanbom illustrations, composed to match the Iris winter village palette. */
function Star({x,y,s=1}:{x:number;y:number;s?:number}){return <path transform={`translate(${x} ${y}) scale(${s})`} d="M0-8Q1-1 8 0Q1 1 0 8Q-1 1-8 0Q-1-1 0-8Z" fill="#f1ca79"/>}
function Gift({x,y,color}:{x:number;y:number;color:string}){return <g transform={`translate(${x} ${y})`} strokeLinejoin="round"><rect x="0" y="8" width="30" height="25" rx="3" fill={color} stroke="#4f5142" strokeWidth="1.5"/><rect x="-2" y="5" width="34" height="7" rx="2" fill={color} stroke="#4f5142" strokeWidth="1.5"/><path d="M12 5h6v28h-6z" fill="#edbc6e"/><path d="M15 6C3 5 5-5 12 0l3 6C27 5 25-5 18 0Z" fill="#edbc6e" stroke="#906c43" strokeWidth="1"/></g>}
export function ChristmasWings(){
 return <div className="ax-christmas-wings" aria-hidden="true">
 <svg className="ax-christmas-wing ax-christmas-wing-left" viewBox="0 0 200 420" fill="none" focusable="false">
  <Star x={45} y={36} s={.8}/><Star x={151} y={76} s={.48}/><Star x={91} y={12} s={.45}/>
  <path d="M22 350Q52 339 94 345T181 349Q199 368 173 377T38 378Q9 369 22 350Z" fill="#cfe0d2"/>
  <path d="M34 351Q80 341 123 348T182 351" stroke="#f1f5e9" strokeWidth="3" strokeLinecap="round"/>
  <g transform="translate(96 80)">
   <path d="M-9 214h18v58H-9Z" fill="#79634e"/>
   <path d="M0 0C11 41 24 56 44 83L27 80Q42 113 62 136L43 132Q59 172 82 198L60 194Q73 227 87 243Q43 257 0 242Q-43 257-87 243Q-73 227-60 194L-82 198Q-59 172-43 132L-62 136Q-42 113-27 80L-44 83Q-11 41 0 0Z" fill="#315d50" stroke="#244d43" strokeWidth="2"/>
   <path d="M0 0Q8 60 27 80L14 79Q34 118 43 132L28 130Q51 177 60 194L44 190Q65 230 87 243Q48 258 0 242Z" fill="#234d43"/>
   <path d="M0 0Q13 47 38 76L28 74Q10 56 0 39Q-10 57-29 75L-38 76Z M-24 85Q-39 110-56 130Q-34 131-16 113L-6 102Q-15 104-24 85Z M21 89Q40 115 54 129Q35 133 21 113Z M-39 141Q-56 177-72 190Q-49 192-30 168L-24 154Z M39 141Q54 176 72 190Q49 191 35 166Z M-55 202Q-70 228-79 239Q-50 240-36 217Z M53 202Q74 229 79 239Q53 239 41 219Z" fill="#b5cfc0"/>
   <path d="M-27 80Q0 102 27 80M-49 132Q0 164 49 132M-66 187Q0 230 66 187" stroke="#e9bb76" strokeWidth="1.5" strokeLinecap="round"/>
   {[[ -19,87],[17,90],[-36,143],[-6,153],[31,144],[-53,200],[-21,213],[15,211],[48,200]].map(([x,y],i)=><circle key={i} cx={x} cy={y} r="3.2" fill={i%3===0?'#df8b80':'#ffce78'}/>)}
   <path d="M0-17 4-8 14-7 7 0 9 10 0 5-9 10-7 0-14-7-4-8Z" fill="#ffce78" stroke="#b18a51" strokeWidth="1"/>
  </g>
  <Gift x={34} y={337} color="#ae5860"/><Gift x={129} y={335} color="#458576"/>
  <path d="M26 310v-49q0-14 10-14t10 10" stroke="#f1e6d1" strokeWidth="6" strokeLinecap="round"/><path d="M26 308v-49q0-12 10-12" stroke="#b95b64" strokeWidth="6" strokeDasharray="7 7" strokeLinecap="butt"/>
  <circle cx="162" cy="152" r="2" fill="#d7e5d6"/><circle cx="22" cy="133" r="2" fill="#d7e5d6"/>
 </svg>
 <svg className="ax-christmas-wing ax-christmas-wing-right" viewBox="0 0 200 420" fill="none" focusable="false">
  <Star x={146} y={34} s={.8}/><Star x={53} y={70} s={.6}/><Star x={111} y={16} s={.4}/>
  <path d="M16 351Q60 340 106 349T185 351Q199 370 167 378T30 377Q7 370 16 351Z" fill="#cfe0d2"/>
  <path d="M29 351Q70 341 109 351T179 351" stroke="#f1f5e9" strokeWidth="3" strokeLinecap="round"/>
  <g transform="translate(44 183)">
   <path d="M0 65 58 9 116 65V158H0Z" fill="#cf9b77" stroke="#57463d" strokeWidth="2"/>
   <path d="M116 65 138 54V143L116 158Z" fill="#a46e59" stroke="#57463d" strokeWidth="2"/>
   <path d="M-8 67 57 1 124 65 116 75 58 17 0 76Z" fill="#995b61" stroke="#57463d" strokeWidth="2" strokeLinejoin="round"/>
   <path d="M-7 65 57 1 124 65 115 65 105 55 96 52 83 38 73 34 57 14 42 31 32 38 22 50 12 54 0 69Z" fill="#fff2d8"/>
   <path d="M-7 65 57 1 124 65" stroke="#fff2d8" strokeWidth="4" strokeLinecap="round"/>
   <path d="M89 30V7h13v36" fill="#a66b5b"/><path d="M86 6h19v5H86Z" fill="#f1e6d1"/>
   <path d="M8 88h100M8 119h100M15 70v83M101 71v82" stroke="#765b4c" strokeOpacity=".28" strokeWidth="1.5"/>
   {[15,80].map(x=><g key={x} transform={`translate(${x} 86)`}><rect width="21" height="29" rx="3" fill="#795946"/><rect x="3" y="3" width="15" height="22" rx="2" fill="#ffce78"/><path d="M10.5 3v22M3 14h15" stroke="#a56d45" strokeWidth="1.4"/><path d="M-1 29q9-4 23 0" stroke="#fff2d8" strokeWidth="2.5" strokeLinecap="round"/></g>)}
   <path d="M43 158v-43q0-14 15-14t15 14v43" fill="#73574a"/><path d="M49 117v-4q0-8 9-8t9 8v4Z" fill="#ffce78"/><circle cx="65" cy="134" r="2" fill="#edbc6e"/>
   <circle cx="58" cy="48" r="11" fill="#375e4c"/><circle cx="58" cy="48" r="5.6" fill="#cf9b77"/><path d="m58 53-6-2 1 6 5-2 5 2 1-6Z" fill="#ae5860"/>
   <path d="M-3 158Q20 153 42 159T82 158T120 157" stroke="#e0eee5" strokeWidth="4" strokeLinecap="round"/>
  </g>
  <g transform="translate(23 340)">
   <path d="M0 0v-77m-7 77h14" stroke="#6b6253" strokeWidth="4" strokeLinecap="round"/><path d="m-10-84 10-7 10 7-2 18-8 5-8-5Z" fill="#735946"/>
   <path d="M-7-82H7l-1 14H-6Z" fill="#ffce78"/><path d="m-13-84 13-9 13 9Z" fill="#fff2d8"/>
   <path d="M-30-82q30-20 60 0" stroke="#edbc6e" strokeOpacity=".2" strokeWidth="2"/>
  </g>
  <Gift x={56} y={343} color="#458576"/><Gift x={132} y={342} color="#ae5860"/>
  <path d="M157 169c-16-9 10-14 1-25s-17-5-13-18" stroke="#c4d3c1" strokeOpacity=".45" strokeWidth="2" strokeLinecap="round"/>
 </svg>
 </div>
}
