// Exercise the exported page offline, including a recoverable first request.
import assert from 'node:assert/strict';
import path from 'node:path';
import fs from 'node:fs';
import {chromium} from 'playwright-core';

const browser=await chromium.launch({executablePath:process.env.CHROME_BIN||'/usr/bin/chromium',args:['--no-sandbox','--disable-webgl']});
try {
    const page=await browser.newPage({viewport:{width:820,height:680},reducedMotion:'no-preference'});
    const failures=[];
    page.on('pageerror',error=>failures.push(error.message));
    let json=0, glb=0, offline=false;
    await page.route('**/*',route=>{
        const url=new URL(route.request().url());
        const key=decodeURIComponent(url.pathname);
        if(key.endsWith('new-year.json')&&++json===1)return route.abort();
        if(key.endsWith('new-year.glb')&&(++glb===1||offline))return route.fulfill({status:503});
        const file=path.resolve('out','.'+key+(key.endsWith('/')?'index.html':''));
        if(url.origin!=='https://local.test'||!file.startsWith(path.resolve('out')+path.sep)||!fs.existsSync(file))return route.abort();
        return route.fulfill({path:file});
    });
    for(const reduced of [false,true]){
        await page.emulateMedia({reducedMotion:reduced?'reduce':'no-preference'});
        await page.goto('https://local.test/');
        const canvas=page.locator('.simple-show[data-active]');
        await canvas.waitFor({timeout:15000});
        const moving=()=>canvas.evaluate(async element=>{
            const frame=element.toDataURL();
            await new Promise(resolve=>setTimeout(resolve,350));
            return frame!==element.toDataURL();
        });
        assert.equal(await moving(), !reduced);
        await page.getByRole('button',{name:reduced?'움직임 재생':'움직임 멈추기'}).click();
        await page.waitForTimeout(140);
        assert.equal(await moving(),reduced);
        await page.getByRole('button',{name:'다음 풍경'}).click();
        await page.locator('.meadow.present').waitFor();
    }
    offline=true;
    await page.emulateMedia({reducedMotion:'no-preference'});
    await page.goto('https://local.test/');
    const layer=page.locator('.simple-show[data-active]');
    await layer.waitFor();
    await page.waitForTimeout(1800);
    const a=await layer.evaluate(c=>c.toDataURL());
    await page.waitForTimeout(420);
    assert.notEqual(a,await layer.evaluate(c=>c.toDataURL()));
    assert.equal(json,0);
    assert(glb>=4);
    assert.deepEqual(failures,[]);
    console.log('Retry, WebGL fallback, reduced motion, playback toggle and winter scene switch passed.');
}finally{await browser.close()}
