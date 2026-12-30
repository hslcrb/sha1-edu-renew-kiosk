import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import {spawn,spawnSync} from 'node:child_process';
import {once} from 'node:events';
import {createServer} from 'node:http';
import {createHash} from 'node:crypto';
import {DOCUMENT_FIT as fit} from '../src/capture-plan.mjs';
import {ORIGINS} from '../src/domains.mjs';
import {screenFingerprints} from './capture-fingerprints.mjs';
import {kioskFixture} from './capture-kiosk-fixture.mjs';

// 96 dpi; HWPUNIT=1/7200 inch. Smallest template cell interior is 341.69 x 277.67px.
// Keep a small margin for paragraph spacing and border. No stretching/cropping.
const out=path.resolve('out'),dest=path.join(out,'screenshots');
const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'hanbom-render-'));
const pause=ms=>new Promise(r=>setTimeout(r,ms));
let browser,browserClosed,ws,server,session,id=0,logs='';
const pending=new Map(),results=[];
const digest=b=>createHash('sha256').update(b).digest('hex');
const commit=process.env.CF_PAGES_COMMIT_SHA||null;
let fixtureHTML=null;
const force=new Set((process.env.CAPTURE_FORCE||'').split(',').map(x=>x.trim()).filter(Boolean));
async function until(fn,label,ms=25000){
 const end=Date.now()+ms;let err;
 while(Date.now()<end){try{const x=await fn();if(x)return x}catch(e){err=e}await pause(70)}
 throw Error('Timed out: '+label+(err?' '+err.message:''));
}
function cdp(method,params={},attach=true){
 return new Promise((resolve,reject)=>{
  const key=++id,timer=setTimeout(()=>{pending.delete(key);reject(Error('CDP timeout '+method))},25000);
  pending.set(key,{resolve,reject,timer});
  ws.send(JSON.stringify({id:key,method,params,...(attach&&session?{sessionId:session}:{})}));
 });
}
async function ev(expression){const r=await cdp('Runtime.evaluate',{expression,awaitPromise:true,returnByValue:true});if(r.exceptionDetails)throw Error(r.exceptionDetails.exception?.description||r.exceptionDetails.text);return r.result.value}
async function launch(){
 let bin=[process.env.CHROME_BIN,'chromium','chromium-browser','google-chrome','google-chrome-stable'].filter(Boolean).find(x=>spawnSync(x,['--version'],{stdio:'ignore',timeout:3000}).status===0),extra=[];
 if(!bin){const mod=await import('@sparticuz/chromium');const chromium=mod.default||mod;bin=await chromium.executablePath();extra=(chromium.args||[]).filter(a=>!/^--(?:single-process|headless|remote-debugging-port|user-data-dir)(?:=|$)/.test(a))}
 browser=spawn(bin,[...extra,'--headless','--no-sandbox','--disable-dev-shm-usage','--disable-background-networking','--no-first-run','--remote-debugging-address=127.0.0.1','--remote-debugging-port=0','--user-data-dir='+path.join(tmp,'profile'),'about:blank'],{stdio:['ignore','pipe','pipe']});
 browserClosed=once(browser,'close').catch(()=>{});
 for(const s of [browser.stdout,browser.stderr])s.on('data',x=>{logs=(logs+x.toString()).slice(-24000)});
 const url=await until(()=>logs.match(/DevTools listening on (ws:\/\/[^\s]+)/)?.[1],'Chromium startup',30000);
 ws=new WebSocket(url);await once(ws,'open');
 ws.addEventListener('message',e=>{const m=JSON.parse(String(e.data)),p=pending.get(m.id);if(!p)return;pending.delete(m.id);clearTimeout(p.timer);m.error?p.reject(Error(m.error.message)):p.resolve(m.result)});
 const target=await cdp('Target.createTarget',{url:'about:blank'},false);
 session=(await cdp('Target.attachToTarget',{targetId:target.targetId,flatten:true},false)).sessionId;
 await cdp('Page.enable');await cdp('Runtime.enable');await cdp('Network.enable');
 await cdp('Network.setBlockedURLs',{urls:['https://*']});
 await cdp('Emulation.setTimezoneOverride',{timezoneId:'Asia/Seoul'});
 await cdp('Emulation.setEmulatedMedia',{features:[{name:'prefers-color-scheme',value:'light'},{name:'prefers-reduced-motion',value:'reduce'}]});

}
async function serve(){
 server=createServer((req,res)=>{try{
  const pathname=decodeURIComponent(new URL(req.url,'http://localhost').pathname);
  if(pathname==='/__capture/kiosk.html'&&fixtureHTML){res.writeHead(200,{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store'});res.end(fixtureHTML);return;}
  const file=path.resolve(out,'.'+pathname);
  if(!file.startsWith(out+path.sep)||!fs.statSync(file).isFile())throw Error('not found');
  res.writeHead(200,{'Content-Type':{'.html':'text/html; charset=utf-8','.png':'image/png','.json':'application/json'}[path.extname(file)]||'application/octet-stream','Cache-Control':'no-store'});
  fs.createReadStream(file).pipe(res);
 }catch{res.writeHead(404);res.end()}});
 server.listen(0,'127.0.0.1');await once(server,'listening');return 'http://127.0.0.1:'+server.address().port;
}
async function navigate(url,v,ready){
 await cdp('Emulation.setDeviceMetricsOverride',{width:v.width,height:v.height,deviceScaleFactor:1,mobile:false});
 const r=await cdp('Page.navigate',{url});if(r.errorText)throw Error(r.errorText);
 await until(()=>ev('location.href==='+JSON.stringify(url)+' && document.readyState==="complete" && ('+ready+')'),'render '+url);
}
async function fonts(names){
 await ev('(async()=>{for(const f of '+JSON.stringify(names)+'){const x=await document.fonts.load("400 18px "+JSON.stringify(f),"하루결 다음역");if(!x.length||x.some(i=>i.status!=="loaded"))throw Error("Font unavailable: "+f)}await document.fonts.ready;await Promise.all([...document.images].map(i=>i.decode()));await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));return true})()');
}
function pngCheck(b){if(b.length<512||b.subarray(0,8).toString('hex')!=='89504e470d0a1a0a')throw Error('Invalid PNG');return {width:b.readUInt32BE(16),height:b.readUInt32BE(20)}}
async function capture(e,screen,num,v,ready){
 await until(()=>ev(ready),'screen '+screen);await ev('window.scrollTo(0,0);true');
 const m=await cdp('Page.getLayoutMetrics'),w=v.width,h=Math.max(v.height,Math.ceil(m.cssContentSize.height));
 if(m.cssContentSize.width>w+1||h>10000)throw Error('Invalid layout '+screen+' '+JSON.stringify(m.cssContentSize));
 const clip={x:0,y:0,width:w,height:h,scale:1};
 const shot=await cdp('Page.captureScreenshot',{format:'png',fromSurface:true,captureBeyondViewport:true,clip});
 const raw=Buffer.from(shot.data,'base64'),size=pngCheck(raw);
 if(size.width!==w||size.height!==h)throw Error('Unexpected render size '+screen);
 // Resize the captured pixels, not the page viewport. Preserve the exact layout.
 const scale=Math.min(fit.width/w,fit.height/h,1);
 const dw=Math.max(1,Math.floor(w*scale)),dh=Math.max(1,Math.floor(h*scale));
 const encoded=await ev('(async()=>{const im=new Image();im.src="data:image/png;base64,'+shot.data+'";await im.decode();const c=document.createElement("canvas");c.width='+dw+';c.height='+dh+';const ctx=c.getContext("2d");ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality="high";ctx.drawImage(im,0,0,c.width,c.height);return c.toDataURL("image/png").split(",")[1]})()');
 const small=Buffer.from(encoded,'base64'),ss=pngCheck(small);
 if(ss.width>fit.width||ss.height>fit.height||ss.width!==dw||ss.height!==dh)throw Error('Document fit failed '+screen);
 const filename=e.filename,original=e.originalFilename;
 fs.writeFileSync(path.join(dest,filename),small);fs.writeFileSync(path.join(dest,original),raw);
 results.push({key:e.key,id:e.id,version:e.version,screen,filename,href:e.href,width:dw,height:dh,originalHref:e.originalHref,originalWidth:w,originalHeight:h,sha256:digest(small),originalSha256:digest(raw),fingerprint:e.fingerprint,capturedFrom:commit,capturedAt:new Date().toISOString(),reused:false});
 console.log('Captured '+filename+' '+dw+'x'+dh+' (original '+w+'x'+h+')');
}
const kiosk={width:1440,height:1000},mobile={width:390,height:844};
const ks=s=>'document.body.dataset.stage==='+JSON.stringify(s);
async function render(base,e){
 if(e.bundle==='korail'){
  const ready=ks(e.screen)+' && !!document.querySelector("#screen-title")';
  await navigate(base+'/__capture/kiosk.html?capture='+encodeURIComponent(e.screen),kiosk,ready);
  await fonts(['Pretendard GOV','Korail2007']);
  await capture(e,e.screen,e.index,kiosk,ready);
 }else if(e.id==='clinic'){
  const viewport={width:1120,height:834};
  const ready='!!document.querySelector(".clinic-app[data-ready=true][data-demo=true][data-screen='+e.screen+'] canvas:is([data-model=webgl],[data-model=software])")';
  await navigate('about:blank',viewport,'true');
  await navigate(base+e.submissionHref+'#demo=1&screen='+e.screen,viewport,ready);
  await fonts(['Pretendard GOV']);
  await capture(e,e.screen,e.index,viewport,ready);
 }else if(e.id==='harugyeol'){
  const ready='!!document.querySelector(".shell[data-ready=true][data-demo=true][data-screen='+e.screen+']")';
  // A hash-only navigation can leave the previous editor mounted. Boot every
  // chosen screen with a fresh document, including the single-version files.
  if(e.bundle==='experience')await navigate('about:blank',mobile,'true');
  await navigate(base+e.submissionHref+'#'+e.initialRoute+'?demo=1&screen='+e.screen,mobile,ready);
  await fonts(['Pretendard GOV Variable']);
  await capture(e,e.screen,e.index,mobile,ready);
 }else throw Error('No capture plan: '+e.bundle);
}
async function fetchBytes(origin,href,limit){
 const url=new URL(href,origin);
 if(!ORIGINS.includes(origin)||url.protocol!=='https:'||url.origin!==origin||!url.pathname.startsWith('/screenshots/')||url.pathname!==href)throw Error('Invalid reuse path');
 const r=await fetch(url,{cache:'no-store',redirect:'error',signal:AbortSignal.timeout(12000)});
 if(!r.ok)throw Error('HTTP '+r.status+' '+href);
 if(Number(r.headers.get('content-length'))>limit)throw Error('Asset too large '+href);
 const b=Buffer.from(await r.arrayBuffer());
 if(b.length>limit)throw Error('Asset too large '+href);
 return b;
}
async function previous(){
 if(force.has('all'))return null;
 // Pin all PNG requests to the host that provided the validated manifest.
 for(const origin of ORIGINS){
  try{
   const p=JSON.parse((await fetchBytes(origin,'/screenshots/manifest.json',1024*1024)).toString('utf8'));
   if(p.schema!==2||!Array.isArray(p.entries))throw Error('Invalid manifest');
   return {origin,entries:new Map(p.entries.map(x=>[x.key,x]))};
  }catch(e){console.log('Previous capture cache unavailable at '+origin+': '+e.message)}
 }
 return null;
}
async function reuse(e,cache){
 const old=cache?.entries.get(e.key);
 if(!old||old.fingerprint!==e.fingerprint||old.filename!==e.filename||old.href!==e.href||old.originalHref!==e.originalHref||force.has('all')||force.has(e.id)||force.has(e.id+':'+e.version)||force.has(e.key))return false;
 try{
  const [small,raw]=await Promise.all([fetchBytes(cache.origin,e.href,4*1024*1024),fetchBytes(cache.origin,e.originalHref,20*1024*1024)]);
  const a=pngCheck(small),b=pngCheck(raw);
  if(digest(small)!==old.sha256||digest(raw)!==old.originalSha256||a.width!==old.width||a.height!==old.height||b.width!==old.originalWidth||b.height!==old.originalHeight||a.width>fit.width||a.height>fit.height)throw Error('Cached capture failed integrity checks');
  fs.writeFileSync(path.join(dest,e.filename),small);fs.writeFileSync(path.join(dest,e.originalFilename),raw);
  results.push({...old,reused:true});console.log('Reused '+e.key+' from '+(old.capturedFrom||'previous build'));return true;
 }catch(err){console.log('Recapture '+e.key+': '+err.message);return false}
}
try{
 fs.mkdirSync(dest,{recursive:true});
 const plan=screenFingerprints(),cache=await previous(),changed=[];
 // Bound concurrency: asset pairs are small, but avoid hammering the production host.
 for(let i=0;i<plan.length;i+=4){
  const group=plan.slice(i,i+4),states=await Promise.all(group.map(e=>reuse(e,cache)));
  for(const [j,e] of group.entries())if(!states[j])changed.push(e);
 }
 console.log('Capture plan: '+changed.length+' render, '+(plan.length-changed.length)+' reuse');
 if(changed.length){
  const first=changed.find(e=>e.bundle==='korail');
  if(first)fixtureHTML=await kioskFixture(path.join(out,'submission',first.submissionFilename));
  const base=await serve();await launch();
  for(const e of changed)await render(base,e);
 }else console.log('No screen changed; Chromium not launched.');
 if(results.length!==plan.length)throw Error('Expected '+plan.length+' screens, got '+results.length);
 const byKey=new Map(results.map(e=>[e.key,e]));
 const entries=plan.map(p=>byKey.get(p.key));if(entries.some(e=>!e))throw Error('Incomplete screen inventory');
 const summary={rendered:changed.length,reused:plan.length-changed.length};
 fs.writeFileSync(path.join(dest,'manifest.json'),JSON.stringify({schema:2,commit,generatedAt:new Date().toISOString(),documentFit:fit,summary,entries},null,2)+'\n');
 console.log('Verified '+entries.length+' original + document-fit PNG pairs. '+JSON.stringify(summary));
}catch(e){console.error(e,logs.slice(-4000));process.exitCode=1}
finally{
 // Let Chromium flush its profile and close inherited streams before removal.
 if(browser){
  if(ws?.readyState===WebSocket.OPEN)void cdp('Browser.close',{},false).catch(()=>{});
  else browser.kill();
  await Promise.race([browserClosed,pause(3000)]);
  if(browser.exitCode===null&&browser.signalCode===null){
   browser.kill('SIGKILL');
   await Promise.race([browserClosed,pause(2000)]);
  }
 }
 if(ws)ws.close();for(const p of pending.values())clearTimeout(p.timer);
 if(server)await new Promise(resolve=>server.close(resolve));
 fs.rmSync(tmp,{recursive:true,force:true,maxRetries:6,retryDelay:150});
}
