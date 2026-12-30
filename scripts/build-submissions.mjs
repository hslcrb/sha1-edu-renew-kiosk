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
const fontDir=path.join(root,'out','assets','fonts');
fs.mkdirSync(fontDir,{recursive:true});
const logo=data('image/svg+xml',bytes('site/assets/brand/koraillogo.svg'));
const korailFont={
 family:'Korail2007',filename:'KORAIL2007.ttf',weight:'400',format:'truetype',
 embedded:data('font/ttf',bytes('site/assets/fonts/KORAIL2007.ttf'))
};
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
   fs.writeFileSync(path.join(fontDir,filename),source);
   return {family,filename,weight:'45 920',format:'woff2',embedded:data('font/woff2',source)};
  }catch(error){failures.push(url+': '+String(error));}
 }
 throw Error('Unable to retrieve pinned font '+version+': '+failures.join('; '));
}
const [font138,font139]=await Promise.all([
 font('1.3.8','1a4cabd1b060bfd47e0ee1085101f109df4788e7','Pretendard GOV Variable'),
 font('1.3.9','39432c2b9c752fc342653742627026ad44904cae','Pretendard GOV')
]);
// All font faces are installed together before the app mounts.
const kioskCSS=read('site/assets/kiosk.css').replace(/@font-face\s*\{[^{}]*url\("fonts\/KORAIL2007\.ttf"\)[^{}]*\}/,'');
const landingCSS=read('site/assets/harugyeol-landing.css');
const experienceCSS=read('site/assets/harugyeol-experience.css').replace(/@font-face\s*\{[^{}]*\}/gi,'');
const stageCSS=read('site/assets/harugyeol-stage.css').replace(/@import\s+url\([^)]*\)\s*;/g,'');
const reactLicense=read('node_modules/react/LICENSE');
const domLicense=read('node_modules/react-dom/LICENSE');
const schedulerLicense=fs.existsSync(path.join(root,'node_modules/scheduler/LICENSE'))?read('node_modules/scheduler/LICENSE'):'';
function safeComment(text){return text.replace(/--/g,'- -')}
const appLicense=read('LICENSE');

function transformSource(file,s){
 // Standalone metadata is generated below. Do not bundle the site's stylesheet links.
 s=s.replace(/<Head>[\s\S]*?<\/Head>/g,'');
 if(file==='pages/kiosk-01.tsx'){
  const localIcon='document.querySelector(\'link[rel="icon"]\').href';
  s=requireReplace(s,'src="/assets/brand/koraillogo.svg"','src={/^https?:$/.test(location.protocol)?"/assets/brand/koraillogo.svg":'+localIcon+'} onError={event=>{if(!event.currentTarget.src.startsWith("data:"))event.currentTarget.src='+localIcon+'}}','Korail logo');
  s=requireReplace(s,' <a href="/">시안 목록으로 돌아가기</a>','','Offline kiosk noscript');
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
  if(!['pages/kiosk-01.tsx','src/harugyeol/app.tsx'].includes(file))return;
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
 "import HarugyeolApp,{Meadow} from './src/harugyeol/app';",
 // These two archived stages share an offline selector. The web landing also
 // links to later submissions that cannot be opened in this standalone file.
 `function Landing(){
   return <main>
    <header><span className="back">한봄 디지털 발표회 · 제출용</span><span>응용프로그래밍개발</span></header>
    <section className="cover"><Meadow/><div className="title"><p>가볍게 기록하는 오늘</p><h1>하루결</h1></div></section>
    <nav className="stages" aria-label="하루결 시안">
      <a className="stage" href="#stage-1"><span><small>1단계 · 초기안</small><strong>직접 입력하기</strong><span>식단과 운동, 체중을 직접 적어 보세요.</span></span><b aria-hidden="true">↗</b></a>
      <a className="stage" href="#stage-2"><span><small>2단계 · 개선안</small><strong>빠르게 기록하기</strong><span>한 번에 기록하고 일주일의 변화를 살펴보세요.</span></span><b aria-hidden="true">↗</b></a>
    </nav>
    <p className="foot">제출 파일의 기록은 이 브라우저에 단계별로 따로 저장돼요.</p>
   </main>
 }`,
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
// This pure function runs in both the build check and the standalone file.
// A file URL must never resolve /assets/ against the user's filesystem root.
function fontCSS(protocol,faces){
 const web=protocol==='https:'||protocol==='http:';
 return faces.map(({family,weight,filename,format,embedded})=>{
  const relative=web?'url("/assets/fonts/'+filename+'") format("'+format+'"),':'';
  return '@font-face{font-family:"'+family+'";font-weight:'+weight+';font-style:normal;font-display:swap;src:'+relative+'url("'+embedded+'") format("'+format+'")}';
 }).join('\n');
}
function fontScript(faces){
 for(const protocol of ['file:','https:','http:']){
  const css=fontCSS(protocol,faces);
  for(const face of faces){
   const local='url("/assets/fonts/'+face.filename+'")';
   if(!css.includes(face.embedded)||css.includes(local)!==(protocol!=='file:'))throw Error('Invalid font sources: '+protocol+' '+face.filename);
  }
 }
 const code='document.getElementById("fonts").textContent=('+fontCSS.toString()+')(location.protocol,'+JSON.stringify(faces)+');';
 return '<style id="fonts"></style><script>'+escapeScript(code)+'</script>';
}
const policy="default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src 'self' data:; font-src 'self' data:; connect-src 'none'; object-src 'none'; base-uri 'none'; form-action 'none'";
function html({name,title,css,js,bodyClass='',icon='',faces,notes='',landing=false,initialRoute='home'}){
 const credits=safeComment([appLicense,reactLicense,domLicense,schedulerLicense,fontLicense,notes].join('\n\n'));
 const stylesheet=landing?'<style id="landing-css">'+css[0]+'</style><style id="stage-css" media="not all">'+css[1]+'</style>':'<style>'+css+'</style>';
 const favicon=icon?'<link rel="icon" type="image/svg+xml" href="'+icon+'">':'<link rel="icon" href="data:,">';
 return `<!doctype html>
<html lang="ko" data-project="${name}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="color-scheme" content="light dark">
<meta http-equiv="Content-Security-Policy" content="${policy}">
<title>${title}</title>
${favicon}
${fontScript(faces)}
<style>#root{display:contents}</style>
${stylesheet}
<!--
${credits}
-->
</head>
<body class="${bodyClass}" data-initial-route="${initialRoute}"><div id="root"></div><noscript>이 체험을 이용하려면 브라우저에서 JavaScript를 켜 주세요.</noscript>
<script>${escapeScript(js)}</script>
</body>
</html>
`;
}
const kiosk=html({name:'korail',title:'한눈에 고르는 승차권 | 다음역, 수원',css:kioskCSS,js:await bundle('korail',kioskEntry),bodyClass:'kiosk-page',icon:logo,faces:[font139,korailFont],notes:'코레일 로고 및 서체: 기존 사용자 제공 원본 자산. 권리자는 한국철도공사 및 원본 표시 권리자이며 MIT/OFL 적용 대상이 아니다. 독립적인 학교 과제용 모의 체험이다. 재배포 조건은 원본 권리자의 안내를 따른다.'});
const haru=html({name:'harugyeol',title:'하루결 | AX 한봄',css:[landingCSS,stageCSS],js:await bundle('harugyeol',haruEntry),faces:[font138],landing:true});
// Bundle each new revision as a separate entry point. Its version is fixed by
// the submitted file, independently of URL fragments or neighbouring files.
async function experienceFile(entry){
 const js=await bundle('harugyeol-v'+entry.version,`
   import {createRoot} from 'react-dom/client';
   import Experience from './src/harugyeol/experience';
   createRoot(document.getElementById('root')).render(<Experience version={${entry.version}} offline/>);
 `);
 return html({name:'harugyeol',title:'하루결 | '+entry.title,css:experienceCSS,js,faces:[font138],initialRoute:entry.initialRoute});
}
function verify(name,content){
 if(!content.startsWith('<!doctype html>')||!content.includes('Content-Security-Policy'))throw Error('Invalid HTML '+name);
 if(/<script\b[^>]*\bsrc\s*=|<link\b[^>]*\brel=["']stylesheet["']|@import\s+url\(/i.test(content))throw Error('External script or stylesheet found: '+name);
 // Fonts come from fontScript. A stray static CSS URL would also run on file:.
 for(const [,css] of content.matchAll(/<style\b[^>]*>([\s\S]*?)<\/style>/gi)){
  if(/url\(\s*["']?(?!["']?data:)/i.test(css))throw Error('Unexpected standalone CSS resource: '+name);
 }
 if(!content.includes('data:font/woff2;base64,')||!content.includes(policy))throw Error('Offline resources missing: '+name);
 if(content.includes('data-project="clinic"')&&!content.includes('data:model/gltf-binary;base64,Z2xURg'))throw Error('Missing embedded hospital GLB: '+name);
 if(content.includes('data-project="korail"')&&(!content.includes('data:font/ttf;base64,')||!content.includes('data:image/svg+xml;base64,')))throw Error('Offline Korail assets missing: '+name);
 const n=Buffer.byteLength(content);if(n>24*1024*1024)throw Error('Pages asset too large: '+name);
 return {file:name,bytes:n,sha256:sha(Buffer.from(content))};
}
fs.mkdirSync(out,{recursive:true});
const outputs = new Map([['harugyeol.html',haru]]);
const bundles={korail:kiosk,harugyeol:haru};
for(const entry of submissionEntries()){
 if(entry.bundle==='clinic'){
  const model=data('model/gltf-binary',bytes('site/assets/brand/clinic.glb'));
  const css=read('site/assets/clinic.css').replace(/@font-face\s*\{[^{}]*\}/gi,'');
  const js=await bundle('clinic-v'+entry.version,`
    import {createRoot} from 'react-dom/client';
    import Clinic from './src/clinic/app';
    createRoot(document.getElementById('root')).render(<Clinic version={${entry.version}} modelSrc={${JSON.stringify(model)}} offline/>);
  `);
  const notes=read('node_modules/three/LICENSE')+'\n'+read('node_modules/lucide-react/LICENSE')+'\nGSAP Standard License https://gsap.com/standard-license/';
  outputs.set(entry.filename,html({name:'clinic',title:'바로봄 | '+entry.title,css,js,faces:[font139],initialRoute:entry.initialRoute,notes}));
  continue;
 }
 if(entry.bundle==='experience'){
  outputs.set(entry.filename,await experienceFile(entry));
  continue;
 }
 const source=bundles[entry.bundle];
 if(!source)throw Error('Missing submission bundle: '+entry.bundle);
 const content=entry.initialRoute==='home'?source:requireReplace(source,'data-initial-route="home"','data-initial-route="'+entry.initialRoute+'"',entry.filename);
 outputs.set(entry.filename,content);
 if(entry.legacy)outputs.set(entry.legacy,content);
}
const report=[...outputs].map(([file,content])=>{const result=verify(file,content);fs.writeFileSync(path.join(out,file),content,'utf8');return result});
fs.writeFileSync(path.join(out,'manifest.json'),JSON.stringify(submissionEntries().map(({id,version,filename,href})=>({id,version,filename,href})),null,2)+'\n');
console.log('Verified standalone submission HTML (inline JS/CSS, same-origin web and fully embedded file assets): '+JSON.stringify(report));
