// Replays a production export at both HTTPS origins in a disposable browser.
// All requests are intercepted unless --live is passed. No profile is reused.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
import {chromium} from 'playwright-core';
import binary from '@sparticuz/chromium';
import {ORIGINS} from '../src/domains.mjs';
import {submissionEntries} from '../src/submissions.mjs';

const live=process.argv.includes('--live');
const useNode=process.argv.includes('--node-fetch');
const executablePath=process.env.CHROME_BIN||await binary.executablePath();
const browser=await chromium.launch({executablePath,args:['--no-sandbox','--disable-dev-shm-usage']});
const csp=fs.readFileSync('out/_headers','utf8').match(/Content-Security-Policy: (.+)/)[1];
const [oldSite,newSite]=ORIGINS;
const today=new Date().toLocaleDateString('sv-SE',{timeZone:'Asia/Seoul'});
const slot='harugyeol-stage-2';
const seed=(id,name)=>JSON.stringify({[today]:{entries:[{kind:'meal',id,meal:'점심',name}]}});
const fixtures=['검사용식단갑','검사용식단을'];
const editions=[3,4];
const errors=[],requests=[];
let offline=false;
try {
  const ctx=await browser.newContext({reducedMotion:'reduce',timezoneId:'Asia/Seoul',viewport:{width:390,height:844},storageState:{
    cookies:[],origins:ORIGINS.map((origin,i)=>({origin,localStorage:[
      {name:slot,value:seed('legacy-'+i,fixtures[i])},
      ...editions.map(stage=>({name:'harugyeol-stage-'+stage,value:seed('revision-'+stage+'-'+i,fixtures[i]+stage)}))
    ]}))
  }});
  ctx.setDefaultTimeout(live?55000:15000);
  ctx.on('page',page=>page.on('pageerror',e=>errors.push(e.message)));
  await ctx.route('**/*',async route=>{
    const request=route.request(),url=new URL(request.url());
    if(url.protocol==='file:')return route.continue();
    requests.push(request.url());
    if(request.method()!=='GET'||fixtures.some(f=>decodeURIComponent(url.href).includes(f))){
      errors.push('Unexpected request');return route.abort();
    }
    if(!ORIGINS.includes(url.origin))return route.abort();
    if(offline&&url.pathname.startsWith('/hanbom-local/'))return route.abort();
    // On managed networks Node may have the HTTPS proxy and trusted CA
    // configured while the disposable Chromium installation does not.
    if(live&&useNode){
      try{
        const res=await fetch(url,{redirect:'manual',signal:AbortSignal.timeout(50000)});
        const headers=Object.fromEntries(res.headers);
        // fetch returns the decompressed body. Never replay set-cookie.
        for(const key of ['content-length','content-encoding','transfer-encoding','set-cookie'])delete headers[key];
        return route.fulfill({status:res.status,headers,body:Buffer.from(await res.arrayBuffer())});
      }catch(e){errors.push(url.pathname+' '+e.message);return route.abort()}
    }
    if(live)return route.continue();
    const pathname=decodeURIComponent(url.pathname);
    const rel=pathname.endsWith('/')?pathname+'index.html':path.extname(pathname)?pathname:pathname+'.html';
    const file=path.resolve('out','.'+rel);
    if(!file.startsWith(path.resolve('out')+path.sep)||!fs.existsSync(file))return route.fulfill({status:404});
    const headers=pathname.startsWith('/hanbom-local/')?{'content-security-policy':csp}:{};
    return route.fulfill({path:file,headers});
  });
  const a=await ctx.newPage(),b=await ctx.newPage();
  const linked=p=>p.locator('[data-connection=linked]').waitFor();
  const click=(p,name)=>p.getByRole('button',{name,exact:true}).first().click();
  const visit=async(p,origin,stage=2)=>{
    await p.goto(origin+'/harugyeol/stage-'+stage+'?screen=history');
    await linked(p);
  };
  const expectNames=async(p,...names)=>{
    for(const name of names)await p.getByText(name,{exact:true}).waitFor();
    assert.equal(await p.locator('.entry').count(),names.length);
  };
  await visit(a,oldSite);
  await visit(b,newSite);
  await expectNames(a,...fixtures);
  await expectNames(b,...fixtures);
  await click(a,fixtures[0]+' 삭제');
  await b.getByText(fixtures[0],{exact:true}).waitFor({state:'detached'});
  await expectNames(b,fixtures[1]);
  await click(b,'식단');
  await click(b,'새 음식 직접 입력');
  await b.getByLabel('음식 이름',{exact:true}).fill('연결테스트');
  await click(b,'저장');
  await a.getByText('연결테스트',{exact:true}).waitFor();
  await click(a,'실행 취소');
  await a.reload();await linked(a);
  await expectNames(a,...fixtures,'연결테스트');
  await click(b,'기록');await expectNames(b,...fixtures,'연결테스트');
  await visit(b,newSite,1);await expectNames(b);
  await b.goto(newSite+'/harugyeol/stage-2?demo=1&screen=history');
  await b.locator('[data-demo=true][data-ready=true]').waitFor();
  assert.equal(await b.locator('iframe').count(),0);
  await visit(b,newSite);await expectNames(b,...fixtures,'연결테스트');
  console.log('Two-way merge, deletion, concurrent addition, undo, reload, stage and demo isolation passed.');
  await a.goto('about:blank');
  offline=true;
  await b.reload();await b.locator('[data-connection=blocked]').waitFor();
  await expectNames(b,...fixtures,'연결테스트');
  await click(b,'연결테스트 삭제');
  await expectNames(b,...fixtures);
  offline=false;await click(b,'다시 연결');await linked(b);
  await visit(a,oldSite);await expectNames(a,...fixtures);
  await a.goto(oldSite+'/');
  await click(a,'화면 테마');await click(a,'라이트');
  await b.goto(newSite+'/showroom/harugyeol');
  await b.locator('html[data-theme=light]').waitFor({state:'attached'});
  console.log('Offline recovery and theme continuity passed.');
  for(const stage of editions){
    const [first,second]=fixtures.map(f=>f+stage);
    await visit(a,oldSite,stage);await visit(b,newSite,stage);
    await expectNames(a,first,second);await expectNames(b,first,second);
    await click(a,first+' 삭제');
    await b.getByText(first,{exact:true}).waitFor({state:'detached'});
    await expectNames(b,second);
    await click(a,'실행 취소');
    await expectNames(b,first,second);
    await b.goto(newSite+'/harugyeol/stage-'+stage+'?demo=1&screen=history');
    await b.locator('[data-demo=true][data-ready=true]').waitFor();
    assert.equal(await b.locator('iframe').count(),0);
    assert.equal(await b.getByText(first,{exact:true}).count(),0);
  }
  console.log('New editions merge their own records across domains, with undo and demo isolation.');
  await a.close();await b.close();
  const filePage=await ctx.newPage();
  for(const {filename,id,bundle,initialRoute,title,version} of submissionEntries()){
    const start=requests.length;
    const target=pathToFileURL(path.resolve('out/submission',filename)).href;
    await filePage.goto(target);
    await filePage.locator(id==='kiosk'?'#screen-title':'[data-ready=true]').waitFor();
    assert.equal(await filePage.locator('iframe').count(),0);
    assert(await filePage.evaluate(async()=>{
      await document.fonts.ready;
      return Array.from(document.fonts).some(f=>f.status==='loaded')&&
        Array.from(document.images).every(i=>i.complete&&i.naturalWidth>0);
    }));
    assert.equal(await filePage.locator('body').getAttribute('data-initial-route'),initialRoute);
    if(bundle==='experience'){
      assert((await filePage.title()).includes(title));
      await filePage.locator('[data-screen=home][data-demo=false]').waitFor();
      const name='오프라인 식사 '+version;
      await click(filePage,'식단 기록 추가');
      await click(filePage,'직접 입력');
      await click(filePage,'식단 저장');
      await filePage.getByRole('alert').waitFor();
      await filePage.getByLabel('음식 이름',{exact:true}).fill(name);
      await click(filePage,'식단 저장');
      await expectNames(filePage,name);
      await filePage.reload();
      await filePage.locator('[data-screen=history][data-demo=false]').waitFor();
      await expectNames(filePage,name);
      if(version===3){
        await click(filePage,name+' 수정');
        await filePage.getByLabel('음식 이름',{exact:true}).fill(name+' 수정본');
        await click(filePage,'수정 내용 저장');
        await expectNames(filePage,name+' 수정본');
        await click(filePage,'실행 취소');
        await expectNames(filePage,name);
      }
      // The standalone only has local controls, even in its demonstration.
      await filePage.goto('about:blank');
      await filePage.goto(target+'#'+initialRoute+'?demo=1&screen=food');
      await filePage.locator('[data-ready=true][data-demo=true][data-screen=food]').waitFor();
      assert.equal(await filePage.locator('iframe').count(),0);
      assert.equal(await filePage.locator('a[href]:not([href^="#"])').count(),0);
      await click(filePage,'예시 종료');
      await filePage.locator('[data-ready=true][data-demo=false][data-screen=home]').waitFor();
      await expectNames(filePage,name);
    }else if(bundle==='harugyeol'){
      await filePage.locator('header a[href="#home"]').click();
      await filePage.locator('nav.stages').waitFor();
      assert.deepEqual(await filePage.locator('nav.stages a').evaluateAll(links=>links.map(a=>a.getAttribute('href'))),['#stage-1','#stage-2']);
      await filePage.locator('a[href="#stage-2"]').click();
      await filePage.locator('[data-ready=true][data-screen=home]').waitFor();
    }
    assert.equal(requests.length,start,'Offline file attempted a network request');
  }
  assert.deepEqual(errors,[]);
  console.log(submissionEntries().length+' downloaded HTML files use embedded resources only.');
}finally{await browser.close()}
