import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import {spawn,spawnSync} from 'node:child_process';
import {once} from 'node:events';
import {createServer} from 'node:http';
import {createHash} from 'node:crypto';
import {submissionEntries} from '../src/submissions.mjs';

// 96 dpi; HWPUNIT=1/7200 inch. Smallest template cell interior is 341.69 x 277.67px.
// Keep a small margin for paragraph spacing and border. No stretching/cropping.
const fit={width:336,height:264};
const out=path.resolve('out'),dest=path.join(out,'screenshots');
const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'hanbom-render-'));
const pause=ms=>new Promise(r=>setTimeout(r,ms));
let browser,ws,server,session,id=0,logs='';
const pending=new Map(),results=[];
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
 // In this isolated browser only, keep transient mock states visible long enough to capture.
 await cdp('Page.addScriptToEvaluateOnNewDocument',{source:'(()=>{const t=window.setTimeout.bind(window);window.setTimeout=(fn,ms,...args)=>t(fn,ms===850?4000:ms,...args)})()'});
}
async function serve(){
 server=createServer((req,res)=>{try{
  const pathname=decodeURIComponent(new URL(req.url,'http://localhost').pathname),file=path.resolve(out,'.'+pathname);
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
 const stem=e.filename.replace(/\.html$/,'')+'_'+String(num).padStart(2,'0')+'-'+screen,filename=stem+'.png',original=stem+'-original.png';
 fs.writeFileSync(path.join(dest,filename),small);fs.writeFileSync(path.join(dest,original),raw);
 results.push({id:e.id,version:e.version,screen,filename,href:'/screenshots/'+encodeURIComponent(filename),width:dw,height:dh,originalHref:'/screenshots/'+encodeURIComponent(original),originalWidth:w,originalHeight:h,sha256:createHash('sha256').update(small).digest('hex')});
 console.log('Captured '+filename+' '+dw+'x'+dh+' (original '+w+'x'+h+')');
}
const kiosk={width:1440,height:1000},mobile={width:390,height:844};
const ks=s=>'document.body.dataset.stage==='+JSON.stringify(s);
async function click(s){await until(()=>ev('!!document.querySelector('+JSON.stringify(s)+')&&!document.querySelector('+JSON.stringify(s)+').disabled'),'button '+s);await ev('document.querySelector('+JSON.stringify(s)+').click();true')}
async function korail(base,e){
 const names=['configure','options','review','payment_pending','fulfillment_pending','complete','empty','payment_failed','payment_unknown','result_pending','print_error'];
 const take=s=>capture(e,s,names.indexOf(s)+1,kiosk,ks(s));
 const start=async(s='')=>{await navigate(base+e.href+(s?'?scenario='+s:''),kiosk,ks('configure')+' && !!document.querySelector("#travel-date")?.value');await fonts(['Pretendard GOV','Korail2007'])};
 const choose=async()=>{await click('[data-station="seoul"]');await ev('(()=>{const e=document.querySelector("#travel-date"),d=new Date(e.min+"T12:00:00Z");d.setUTCDate(d.getUTCDate()+1);Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,"value").set.call(e,d.toISOString().slice(0,10));e.dispatchEvent(new Event("input",{bubbles:true}));e.dispatchEvent(new Event("change",{bubbles:true}));return true})()');await click('#primary-action')};
 const review=async()=>{await until(()=>ev(ks('options')),'options');await click('[data-train]');await click('#primary-action');await until(()=>ev(ks('review')),'review')};
 await start();await take('configure');await choose();await take('options');await review();await take('review');await click('#primary-action');await take('payment_pending');await take('fulfillment_pending');await take('complete');
 await start('empty');await choose();await take('empty');
 await start('payment-failed');await choose();await review();await click('#primary-action');await take('payment_failed');
 await start('payment-unknown');await choose();await review();await click('#primary-action');await take('payment_unknown');await click('#primary-action');await take('result_pending');
 await start('print-error');await choose();await review();await click('#primary-action');await take('print_error');
}
async function haru(base,e){
 const names=e.initialRoute==='stage-1'?['meal','exercise','weight','history']:['home','meal','food','exercise','weight','history'];
 for(const [i,s] of names.entries()){
  const ready='!!document.querySelector(".shell[data-ready=true][data-demo=true][data-screen='+s+']")';
  await navigate(base+e.href+'#'+e.initialRoute+'?screen='+s+'&demo=1',mobile,ready);await fonts(['Pretendard GOV Variable']);await capture(e,s,i+1,mobile,ready);
 }
}
try{
 fs.mkdirSync(dest,{recursive:true});const base=await serve();await launch();
 for(const e of submissionEntries()){
  if(e.bundle==='korail')await korail(base,e);else if(e.bundle==='harugyeol')await haru(base,e);else throw Error('No capture plan: '+e.bundle);
 }
 if(results.length!==21)throw Error('Expected 21 screens, got '+results.length);
 fs.writeFileSync(path.join(dest,'manifest.json'),JSON.stringify({schema:1,commit:process.env.CF_PAGES_COMMIT_SHA||null,generatedAt:new Date().toISOString(),documentFit:fit,entries:results},null,2)+'\n');
 console.log('Verified '+results.length+' original + document-fit PNG pairs.');
}catch(e){console.error(e,logs.slice(-4000));process.exitCode=1}
finally{
 if(ws)ws.close();for(const p of pending.values())clearTimeout(p.timer);
 if(browser){browser.kill();await Promise.race([once(browser,'exit'),pause(1500)]).catch(()=>{});if(browser.exitCode===null)browser.kill('SIGKILL')}
 if(server)await new Promise(resolve=>server.close(resolve));
 fs.rmSync(tmp,{recursive:true,force:true});
}
