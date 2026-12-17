import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { build } from 'esbuild';
import { submissionEntries } from '../src/submissions.mjs';

const root=process.cwd();
const read=(file)=>fs.readFileSync(path.join(root,file),'utf8');
const bytes=(file)=>fs.readFileSync(path.join(root,file));
const data=(mime,buffer)=>'data:'+mime+';base64,'+buffer.toString('base64');
const sha=(buffer)=>createHash('sha256').update(buffer).digest('hex');
const out=path.join(root,'out','submission');
const cdn='https://edu.kioskrenew.rhee.life';
const cdnFontDir=path.join(root,'out','assets','fonts');
fs.mkdirSync(cdnFontDir,{recursive:true});
const logo=data('image/svg+xml',bytes('site/assets/brand/koraillogo.svg'));
const korailFont=data('font/ttf',bytes('site/assets/fonts/KORAIL2007.ttf'));
function requireReplace(s,from,to,label){if(!s.includes(from))throw Error('Source changed: '+label);return s.replace(from,to)}
// Download just the two version-pinned original WOFF2 assets at build time.
const fontLicense=read('assets/fonts/Pretendard-OFL.txt');
async function font(version,expected,family){
 const file='dist/web/variable/woff2/PretendardGOVVariable.woff2';
 const urls=[
  'https://raw.githubusercontent.com/orioncactus/pretendard/v'+version+'/packages/pretendard-gov/'+file,
  'https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v'+version+'/'+file,
  'https://unpkg.com/pretendard-gov@'+version+'/'+file
 ];
 const failures=[];
 for(const url of urls){
  try{
   const response=await fetch(url,{signal:AbortSignal.timeout(20000)});
   if(!response.ok)throw Error('HTTP '+response.status);
   const source=Buffer.from(await response.arrayBuffer());
   const actual=createHash('sha1').update('blob '+source.length+'\0').update(source).digest('hex');
   if(source.subarray(0,4).toString()!=='wOF2'||actual!==expected)throw Error('Font hash mismatch: '+actual);
   console.log('Verified Pretendard GOV '+version+' '+source.length+' bytes');
   const filename='PretendardGOVVariable-'+version+'.woff2';
   fs.writeFileSync(path.join(cdnFontDir,filename),source);
   return {css:'@font-face{font-family:"'+family+'";font-weight:45 920;font-style:normal;font-display:swap;src:url("'+cdn+'/assets/fonts/'+filename+'") format("woff2"),url("'+data('font/woff2',source)+'") format("woff2")}',license:fontLicense,hash:sha(source)};
  }catch(error){failures.push(url+': '+String(error));}
 }
 throw Error('Unable to retrieve pinned font '+version+': '+failures.join('; '));
}
const [font138,font139]=await Promise.all([
 font('1.3.8','1a4cabd1b060bfd47e0ee1085101f109df4788e7','Pretendard GOV Variable'),
 font('1.3.9','39432c2b9c752fc342653742627026ad44904cae','Pretendard GOV')
]);
const kioskCSS=requireReplace(read('site/assets/kiosk.css'),'url("fonts/KORAIL2007.ttf")','url("'+cdn+'/assets/fonts/KORAIL2007.ttf") format("truetype"),url("'+korailFont+'")','Korail TTF');
const landingCSS=read('site/assets/harugyeol-landing.css');
const stageCSS=read('site/assets/harugyeol-stage.css').replace(/@import\s+url\([^)]*\)\s*;/g,'');
const reactLicense=read('node_modules/react/LICENSE');
const domLicense=read('node_modules/react-dom/LICENSE');
const schedulerLicense=fs.existsSync(path.join(root,'node_modules/scheduler/LICENSE'))?read('node_modules/scheduler/LICENSE'):'';
function safeComment(text){return text.replace(/--/g,'- -')}
const appLicense=read('LICENSE');

function transformSource(file,s){
 if(file==='pages/kiosk-01.tsx'){
  s=requireReplace(s,'src="/assets/brand/koraillogo.svg"','src={'+JSON.stringify(cdn+'/assets/brand/koraillogo.svg')+'} onError={event=>{if(!event.currentTarget.src.startsWith("data:"))event.currentTarget.src='+JSON.stringify(logo)+'}}','Korail logo');
  s=requireReplace(s,' <a href="/">시안 목록으로 돌아가기</a>','','Offline kiosk noscript');
 }
 if(file==='pages/harugyeol/index.tsx'){
  s=requireReplace(s,'<a className="back" href="/#projects">← 한봄 디지털 발표회</a>','<span className="back">한봄 디지털 발표회 · 제출용</span>','Standalone landing label');
  s=requireReplace(s,'href="/harugyeol/stage-1"','href="#stage-1"','Stage 1 link');
  s=requireReplace(s,'href="/harugyeol/stage-2"','href="#stage-2"','Stage 2 link');
 }
 if(file==='src/harugyeol/app.tsx'){
  s=requireReplace(s,'new URLSearchParams(window.location.search)',"new URLSearchParams(window.location.hash.split('?')[1]||'')",'Offline screen query');
  s=requireReplace(s,"const u=new URL(window.location.href);u.searchParams.set('screen',v);window.history.replaceState(null,'',u)","try{const q=new URLSearchParams(window.location.hash.split('?')[1]||'');q.set('screen',v);window.history.replaceState(null,'','#stage-'+stage+'?'+q.toString())}catch{}",'Offline URL updates');
  s=requireReplace(s,"href:otherHref?('?screen='+view):('stage-'+stage+'.html?screen='+view)","href:'#stage-'+stage+'?screen='+encodeURIComponent(view)",'Offline demo exit');
  s=requireReplace(s,"h('span',null,'교육용 프로토타입 · 기기 내 저장 · 건강 평가 없음'),h('a'","h('span',null,'교육용 프로토타입 · 기기 내 저장 · 건강 평가 없음'),h('a',{href:'#home'},'하루결 처음으로'),h('a'",'Offline landing return');
 }
 return s;
}
const adapter={name:'standalone-next-adapter',setup(b){
 b.onResolve({filter:/^next\/head$/},()=>({path:'head',namespace:'submission'}));
 b.onLoad({filter:/.*/,namespace:'submission'},()=>({contents:'export default function Head(){return null}',loader:'js'}));
 b.onLoad({filter:/\.tsx$/},args=>{
  const file=path.relative(root,args.path).split(path.sep).join('/');
  if(!['pages/kiosk-01.tsx','pages/harugyeol/index.tsx','src/harugyeol/app.tsx'].includes(file))return;
  return {contents:transformSource(file,fs.readFileSync(args.path,'utf8')),loader:'tsx',resolveDir:path.dirname(args.path)};
 });
}};
const kioskEntry=[
 "import React from 'react';",
 "import {createRoot} from 'react-dom/client';",
 "import Korail from './pages/kiosk-01';",
 "createRoot(document.getElementById('root')).render(<Korail/>);"
].join('\n');
const haruEntry=[
 "import React,{useState,useEffect,useLayoutEffect} from 'react';",
 "import {createRoot} from 'react-dom/client';",
 "import Landing from './pages/harugyeol/index';",
 "import HarugyeolApp from './src/harugyeol/app';",
 "const getRoute=()=>{const hash=location.hash.slice(1);return hash==='home'?'home':/^(stage-[12])(?:\\?|$)/.test(hash)?hash:(document.body.dataset.initialRoute||'home');};",
 "function App(){",
 "const [route,setRoute]=useState(getRoute);const stage=route.startsWith('stage-1')?1:route.startsWith('stage-2')?2:0;",
 "useEffect(()=>{const sync=()=>setRoute(getRoute());window.addEventListener('hashchange',sync);sync();return()=>window.removeEventListener('hashchange',sync)},[]);",
 "useLayoutEffect(()=>{document.getElementById('landing-css').media=stage?'not all':'all';document.getElementById('stage-css').media=stage?'all':'not all';document.title=stage?'하루결 | '+(stage===1?'1단계 초기안':'2단계 디자인 개선안'):'하루결 | AX 한봄';window.scrollTo(0,0)},[stage]);",
 "return stage?<HarugyeolApp key={route} stage={stage} otherHref={stage===1?'#stage-2':'#stage-1'}/>:<Landing/>;",
 "}",
 "createRoot(document.getElementById('root')).render(<App/>);"
].join('\n');
async function bundle(name,contents){
 const result=await build({stdin:{contents,resolveDir:root,sourcefile:name+'.tsx',loader:'tsx'},bundle:true,write:false,platform:'browser',format:'iife',target:'es2022',jsx:'automatic',minify:true,legalComments:'inline',define:{'process.env.NODE_ENV':'"production"'},plugins:[adapter],logLevel:'warning'});
 if(result.outputFiles.length!==1)throw Error('Expected one JS bundle: '+name);
 return result.outputFiles[0].text;
}
function escapeScript(code){return code.replace(/<\/script/gi,'<\\/script')}
function html({name,title,css,js,bodyClass='',icon='',fontInfo,notes='',landing=false,initialRoute='home'}){
 const credits=safeComment([appLicense,reactLicense,domLicense,schedulerLicense,fontInfo.license,notes].join('\n\n'));
 const stylesheet=landing?'<style id="landing-css">'+css[0]+'</style><style id="stage-css" media="not all">'+css[1]+'</style>':'<style>'+css+'</style>';
 const favicon=icon?'<link rel="icon" type="image/svg+xml" href="'+icon+'">':'<link rel="icon" href="data:,">';
 return '<!doctype html>\n<html lang="ko" data-project="'+name+'">\n<head>\n<meta charset="utf-8">\n<meta name="viewport" content="width=device-width,initial-scale=1">\n<meta name="color-scheme" content="light dark">\n<meta http-equiv="Content-Security-Policy" content="default-src \'none\'; script-src \'unsafe-inline\'; style-src \'unsafe-inline\'; img-src data: https://edu.kioskrenew.rhee.life; font-src data: https://edu.kioskrenew.rhee.life; connect-src \'none\'; object-src \'none\'; base-uri \'none\'; form-action \'none\'">\n<title>'+title+'</title>\n'+favicon+'\n<style>'+fontInfo.css+'\n#root{display:contents}</style>\n'+stylesheet+'\n<!--\n'+credits+'\n-->\n</head>\n<body class="'+bodyClass+'" data-initial-route="'+initialRoute+'"><div id="root"></div><noscript>이 체험을 이용하려면 브라우저에서 JavaScript를 켜 주세요.</noscript>\n<script>'+escapeScript(js)+'</script>\n</body>\n</html>\n';
}
const kiosk=html({name:'korail',title:'한눈에 고르는 승차권 | 다음역, 수원',css:kioskCSS,js:await bundle('korail',kioskEntry),bodyClass:'kiosk-page',icon:logo,fontInfo:font139,notes:'코레일 로고 및 서체: 기존 사용자 제공 원본 자산. 권리자는 한국철도공사 및 원본 표시 권리자이며 MIT/OFL 적용 대상이 아니다. 독립적인 학교 과제용 모의 체험이다. 재배포 조건은 원본 권리자의 안내를 따른다.'});
const haru=html({name:'harugyeol',title:'하루결 | AX 한봄',css:[landingCSS,stageCSS],js:await bundle('harugyeol',haruEntry),fontInfo:font138,landing:true});
function verify(name,content){
 if(!content.startsWith('<!doctype html>')||!content.includes('Content-Security-Policy'))throw Error('Invalid HTML '+name);
 if(/<script\b[^>]*\bsrc\s*=|<link\b[^>]*\brel=["']stylesheet["']|@import\s+url\(/i.test(content))throw Error('External script or stylesheet found: '+name);
 for(const match of content.matchAll(/url\(["']?(https?:\/\/[^"')\s]+|\/assets\/[^"')\s]+|\.\.?\/[^"')\s]+)/gi)){
  if(!match[1].startsWith(cdn+'/assets/'))throw Error('Unexpected remote resource: '+match[1]);
 }
 if(!content.includes('data:font/woff2;base64,')||!content.includes('connect-src \'none\''))throw Error('Offline resources missing: '+name);
 const n=Buffer.byteLength(content);if(n>24*1024*1024)throw Error('Pages asset too large: '+name);
 return {file:name,bytes:n,sha256:sha(Buffer.from(content))};
}
fs.mkdirSync(out,{recursive:true});
const outputs = new Map([['harugyeol.html',haru]]);
const bundles={korail:kiosk,harugyeol:haru};
for(const entry of submissionEntries()){
 const source=bundles[entry.bundle];
 if(!source)throw Error('Missing submission bundle: '+entry.bundle);
 const content=entry.initialRoute==='home'?source:requireReplace(source,'data-initial-route="home"','data-initial-route="'+entry.initialRoute+'"',entry.filename);
 outputs.set(entry.filename,content);
 if(entry.legacy)outputs.set(entry.legacy,content);
}
const report=[...outputs].map(([file,content])=>{const result=verify(file,content);fs.writeFileSync(path.join(out,file),content,'utf8');return result});
fs.writeFileSync(path.join(out,'manifest.json'),JSON.stringify(submissionEntries().map(({id,version,filename,href})=>({id,version,filename,href})),null,2)+'\n');
console.log('Verified standalone submission HTML (inline JS/CSS, own-CDN fonts with offline fallback): '+JSON.stringify(report));
