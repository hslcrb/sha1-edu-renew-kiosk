// Run the submitted HTML in an isolated browser, with no site assets or network.
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {chromium} from 'playwright-core';
import binary from '@sparticuz/chromium';
import {submissionEntries} from '../src/submissions.mjs';

const source = process.argv[2] || 'out/submission';
const files = new Map(submissionEntries().filter(e=>e.bundle==='clinic')
    .map(e=>['/v'+e.version+'.html',path.join(source,e.filename)]));
assert.equal(files.size,2);
const base='https://clinic.local';
const browser=await chromium.launch({
    executablePath:process.env.CHROME_BIN||await binary.executablePath(),
    args:['--no-sandbox','--disable-dev-shm-usage']
});
try {
    const page=await browser.newPage({viewport:{width:1366,height:840},reducedMotion:'no-preference'});
    const errors=[];
    page.setDefaultTimeout(14000);
    page.setDefaultNavigationTimeout(45000);
    page.on('pageerror',e=>errors.push(e.message));
    await page.route('**/*',route=>{
        const url=new URL(route.request().url());
        if(url.origin!==base||!files.has(url.pathname))return route.abort();
        return route.fulfill({path:files.get(url.pathname),contentType:'text/html; charset=utf-8'});
    });
    const click=name=>page.getByRole('button',{name,exact:true}).click();
    const screen=name=>page.locator('[data-screen='+name+']').waitFor();
    await page.goto(base+'/v1.html');
    await screen('welcome');
    await page.locator('.department').first().click();
    await screen('slots');
    await click('다음 주');
    await page.locator('main .primary').click();
    await click('모의 예약 확정');
    await screen('booked');
    await page.reload();
    await click('내 예약');
    await screen('booked');
    const ticket=page.locator('.visit-ticket');
    const before=await ticket.innerText();
    await click('예약 변경');
    await click('내 예약으로');
    assert.equal(await ticket.innerText(),before);
    await click('예약 변경');
    await page.locator('main .primary').click();
    await click('변경 확정');
    const changed=await ticket.innerText();
    assert.notEqual(changed,before);
    const download=page.waitForEvent('download');
    await click('달력 파일 저장 (.ics)');
    const calendar=fs.readFileSync(await (await download).path(),'utf8');
    assert(calendar.includes('BEGIN:VEVENT\r\n'));
    assert(calendar.includes('LOCATION:한봄병원 본관 2층 203호'));
    await click('예약 취소');
    await click('예약 유지');
    assert.equal(await ticket.innerText(),changed);
    await click('예약 취소');
    await click('취소 확정');
    await screen('empty');
    await page.reload();
    await click('내 예약');
    await screen('empty');
    console.log('Saved, reloaded, abandoned change, rescheduled, exported ICS, kept and cancelled.');

    for(const file of files.keys()){
        for(const view of ['welcome','slots','review','booked','change','cancel']){
            await page.goto('about:blank');
            await page.goto(base+file+'#demo=1&screen='+view);
            await screen(view);
            // On a narrow viewport the model is hidden on all but the first screen.
            await page.locator('canvas.hospital-model:is([data-model=webgl],[data-model=software])').waitFor();
            assert(await page.evaluate(async ()=>{
                const faces=await document.fonts.load('16px "Pretendard GOV"','바로봄');
                await document.fonts.ready;
                return faces.length>0 && document.querySelector('canvas.hospital-model').width>0;
            }),file+' missing embedded resources');
            for(const width of [320,390,768,920,1120,1440]){
                await page.setViewportSize({width,height:844});
                assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),width,[view,file,width].join(' '));
            }
        }
    }
    assert.deepEqual(errors,[]);
    console.log('Embedded resources and 72 layout checks passed.');
} finally {
    await browser.close();
}
