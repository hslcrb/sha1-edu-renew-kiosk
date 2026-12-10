// Private, in-memory screenshot fixture. Never emitted into the public build.
import fs from 'node:fs';
import path from 'node:path';
import {build} from 'esbuild';
import {CAPTURE_SCREENS} from '../src/capture-plan.mjs';
export async function kioskFixture(submissionFile){
 const root=process.cwd(),logo='data:image/svg+xml;base64,'+fs.readFileSync('site/assets/brand/koraillogo.svg').toString('base64');
 function replace(s,a,b){if(!s.includes(a))throw Error('Kiosk capture fixture anchor missing: '+a.slice(0,80));return s.replace(a,b)}
 const seed=[
  "const c=model.koreaClock();setToday(c.date);",
  "const stage=new URLSearchParams(location.search).get('capture') as Stage;",
  "if(!"+JSON.stringify(CAPTURE_SCREENS.kiosk)+".includes(stage))throw Error('Invalid private capture stage');",
  "const base=model.createSession(c.date);",
  "const date=model.addDays(c.date,1),trains=model.buildTrains('seoul',date,c);",
  "update(stage==='configure'?base:{...base,stage,destination:'seoul',date,trains:stage==='empty'?[]:trains,train:stage==='empty'||stage==='options'?null:trains[0],paymentAttempts:['configure','options','review','empty'].includes(stage)?0:1,scenarioUsed:['empty','payment_failed','payment_unknown','result_pending','print_error'].includes(stage)});"
 ].join('');
 const adapter={name:'private-capture-fixture',setup(b){
  b.onResolve({filter:/^next\/head$/},()=>({path:'head',namespace:'capture'}));
  b.onLoad({filter:/.*/,namespace:'capture'},()=>({contents:'export default function Head(){return null}',loader:'js'}));
  b.onLoad({filter:/kiosk-01\.tsx$/},args=>{
   let source=fs.readFileSync(args.path,'utf8');
   source=replace(source,'src="/assets/brand/koraillogo.svg"','src={'+JSON.stringify(logo)+'}');
   source=replace(source,' <a href="/">시안 목록으로 돌아가기</a>','');
   source=replace(source,"const c=model.koreaClock();setToday(c.date);update(model.createSession(c.date));",seed);
   return {contents:source,loader:'tsx',resolveDir:path.dirname(args.path)};
  });
 }};
 const entry="import React from 'react';import {createRoot} from 'react-dom/client';import Korail from './pages/kiosk-01';createRoot(document.getElementById('root')).render(<Korail/>);";
 const result=await build({stdin:{contents:entry,resolveDir:root,sourcefile:'capture-only.tsx',loader:'tsx'},bundle:true,write:false,platform:'browser',format:'iife',target:'es2022',jsx:'automatic',minify:true,legalComments:'inline',define:{'process.env.NODE_ENV':'"production"'},plugins:[adapter],logLevel:'warning'});
 const html=fs.readFileSync(submissionFile,'utf8'),start=html.lastIndexOf('\n<script>'),end=html.lastIndexOf('</script>');
 if(start<0||end<start)throw Error('Cannot locate kiosk submission script');
 return html.slice(0,start)+'\n<script>'+result.outputFiles[0].text.replace(/<\/script/gi,'<\\/script')+html.slice(end);
}
