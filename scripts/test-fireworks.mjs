// Test the deployed export as a viewer with no hardware acceleration, including
// first load, a blocked decoder, reduced motion and delivery of the correct model.
import assert from 'node:assert/strict';
import path from 'node:path';
import fs from 'node:fs';
import {chromium} from 'playwright-core';

const live=process.argv[2];
const origin=live?new URL(live).origin:'https://local.test';
const browser=await chromium.launch({executablePath:process.env.CHROME_BIN||'/usr/bin/chromium',args:['--no-sandbox','--disable-webgl']});
try {
    const page=await browser.newPage({viewport:{width:1024,height:640},hasTouch:true,reducedMotion:'no-preference'});
    page.setDefaultTimeout(30000);
    const failures=[];
    page.on('pageerror',error=>failures.push(error.message));
    let blocked=false;
    await page.route('**/*',async route=>{
        const url=new URL(route.request().url());
        const key=decodeURIComponent(url.pathname);
        if(url.origin!==origin||blocked&&key.endsWith('hanbom-intro.mp4'))return route.abort();
        const file=path.resolve('out','.'+key+(key.endsWith('/')?'index.html':''));
        if(live){
            const response=await fetch(url,{cache:'no-store',signal:AbortSignal.timeout(20000)});
            if(!response.ok)failures.push(key+' '+response.status);
            const body=Buffer.from(await response.arrayBuffer());
            if(key.endsWith('.glb')||key.endsWith('.mp4'))assert(fs.readFileSync(file).equals(body),key);
            return route.fulfill({body,status:response.status,contentType:response.headers.get('content-type')});
        }
        if(!file.startsWith(path.resolve('out')+path.sep)||!fs.existsSync(file))return route.abort();
        return route.fulfill({path:file});
    });
    const intro=page.locator('.opening[data-intro=true]');
    const film=page.locator('.rooftop[data-renderer=film] video');
    const sky=page.locator('.rooftop[data-renderer=sky] .roof-sky');
    const home=page.locator('.opening[data-intro=false]');
    const click=name=>page.getByRole('button',{name,exact:true}).click();
    const visibleLine=i=>page.waitForFunction(i=>+getComputedStyle(document.querySelectorAll('.rooftop p')[i]).opacity>.85,i);
    const moving=()=>sky.evaluate(async element=>{
        const frame=element.toDataURL();
        await new Promise(resolve=>setTimeout(resolve,550));
        return frame!==element.toDataURL();
    });
    // A click or a scroll used to skip straight to the exhibition. Exercise
    // the edges, caption, toolbar area and keyboard on both playback paths.
    async function checkInputLock(){
        const {width,height}=page.viewportSize();
        const before=await page.locator('.rooftop video').evaluate(el=>el.currentTime);
        for(const [x,y] of [[1,1],[width-3,30],[width/2,height/4],[50,height-5]]){
            await page.mouse.click(x,y);
        }
        await page.mouse.dblclick(width/2,height/2);
        await page.mouse.click(60,80,{button:'right'});
        await page.mouse.wheel(0,height);
        for(const key of ['Escape','Space','Enter','Tab','PageDown','End','ArrowDown','ArrowRight'])await page.keyboard.press(key);
        await page.touchscreen.tap(width/2,height/2);
        const cdp=await page.context().newCDPSession(page);
        for(const [type,y] of [['touchStart',height*.8],['touchMove',height*.5],['touchMove',50],['touchEnd',0]]){
            await cdp.send('Input.dispatchTouchEvent',{type,touchPoints:y?[{x:110,y}]:[]});
        }
        await cdp.detach();
        await page.waitForTimeout(400);
        assert.equal(await intro.count(),1);
        assert.equal(await intro.getAttribute('data-paused'),'false');
        assert.equal(await page.evaluate(()=>window.scrollY),0);
        assert.equal(await page.locator('#projects[inert],.launcher-skip[inert]').count(),2);
        assert.equal(await page.locator('a:focus,button:focus').count(),0);
        if(!blocked)assert(await film.evaluate((el,t)=>!el.paused&&el.currentTime>t,before));
    }
    await page.goto(origin+'/',{waitUntil:'domcontentloaded'});
    await intro.waitFor();
    await film.waitFor();
    assert.deepEqual(await page.locator('.rooftop p').allTextContents(),['우리의 빛나는 청춘을 위하여','지나감에 안녕 새로움에 활짝']);
    assert.equal(await page.locator('.mast:visible,.scene-bar:visible,.invitation:visible,.reel').count(),0);
    await visibleLine(0);
    assert(await page.evaluate(()=>document.fonts.check('32px RooftopTitle')));
    await checkInputLock();
    if(process.env.SHOTS)await page.screenshot({path:process.env.SHOTS+'-school.png'});
    await visibleLine(1);
    if(process.env.SHOTS)await page.screenshot({path:process.env.SHOTS+'-sky.png'});
    await home.waitFor();
    await sky.waitFor();
    await page.waitForTimeout(1300);
    if(process.env.SHOTS)await page.screenshot({path:process.env.SHOTS+'-after.png'});
    assert(await moving());
    await click('움직임 멈추기');
    await page.waitForTimeout(350);
    assert(!(await moving()));
    await click('인트로 다시 보기');
    await film.waitFor();
    await visibleLine(0);
    await checkInputLock();
    await visibleLine(1);
    await home.waitFor();
    assert.equal(await page.locator('[inert]').count(),0);
    await page.keyboard.press('ArrowLeft');
    await sky.waitFor();
    assert.equal(await page.locator('.reel').count(),0);
    await page.mouse.wheel(0,500);
    await page.waitForFunction(()=>window.scrollY>100);
    await page.evaluate(()=>window.scrollTo({top:0,behavior:'instant'}));
    console.log('Both captions, click, keyboard, wheel and touch lock, pause after film, replay and scroll restoration passed.');
    blocked=true;
    await page.setViewportSize({width:390,height:844});
    await page.reload();
    await sky.waitFor();
    await visibleLine(0);
    assert(await moving());
    await checkInputLock();
    assert(await moving());
    await visibleLine(1);
    await home.waitFor();
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),390);
    await page.emulateMedia({reducedMotion:'reduce'});
    await page.reload();
    await home.waitFor();
    await sky.waitFor();
    await page.waitForTimeout(350);
    assert(!(await moving()));
    await click('움직임 재생');
    assert(await moving());
    await page.emulateMedia({reducedMotion:'no-preference'});
    await page.goto(origin+'/#projects');
    await page.reload();
    await home.waitFor();
    await page.waitForFunction(()=>window.scrollY>100);
    await page.locator('.clinic-mark[data-model=software]').waitFor();
    assert.deepEqual(failures,[]);
    console.log('Movie failure, mobile tap, reduced motion, project anchor and clinic GLB passed.',origin);
}finally{await browser.close()}
