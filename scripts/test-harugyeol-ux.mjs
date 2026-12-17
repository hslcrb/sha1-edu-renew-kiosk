// Run after npm run build. Use file URLs and disposable browser profiles.
import {strict as assert} from 'node:assert';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {chromium} from 'playwright-core';
import binary from '@sparticuz/chromium';
import {submissionEntries} from '../src/submissions.mjs';

const browser=await chromium.launch({executablePath:process.env.CHROME_BIN||await binary.executablePath(),args:['--no-sandbox','--disable-dev-shm-usage']});
const failures=[];
try{
  for(const app of submissionEntries().filter(a=>a.bundle==='experience')){
    const ctx=await browser.newContext({offline:true,timezoneId:'Asia/Seoul',viewport:{width:390,height:844}});
    const page=await ctx.newPage();
    page.setDefaultTimeout(5000);
    page.on('pageerror',e=>failures.push(e.message));
    page.on('request',req=>{if(/^https?:/.test(req.url()))failures.push(req.url())});
    const file=pathToFileURL(resolve(process.argv[2]||'out/submission',app.filename)).href;
    const button=name=>page.getByRole('button',{name,exact:true});
    const click=name=>button(name).first().click();
    const field=id=>page.locator('#'+id);
    const rows=page.locator('.hr-detail li');
    const ready=()=>page.locator('main[data-ready=true]').waitFor();
    await page.goto(file);
    await ready();
    const full=app.version===3;
    await click('첫 식단 기록하기');
    await click('식단 저장');
    await page.getByRole('alert').waitFor();
    await click('점심');
    await click('현미밥');
    assert.match(await page.locator('.hr-review').innerText(),/점심[\s\S]*현미밥/);
    await click('기록');
    assert.equal(await rows.count(),0);
    await click('식단');
    await click('직접 입력');
    assert.equal(await field('food-name').inputValue(),'현미밥');
    await field('food-name').fill('버섯밥');
    await click('이전 날짜');
    assert.equal(await field('food-name').inputValue(),'');
    await click('오늘');
    assert.equal(await field('food-name').inputValue(),'버섯밥');
    await field('food-name').press('Enter');
    await rows.waitFor();
    await click('실행 취소');
    assert.equal(await rows.count(),0);
    await click('운동');
    await field('exercise-name').fill('걷기');
    await field('minutes').fill('0');
    await click('운동 저장');
    await page.locator('#minutes:focus[aria-invalid="true"]').waitFor();
    await field('minutes').fill('20');
    await field('minutes').press('Enter');
    await rows.waitFor();
    await click('체중');
    await field('weight').fill('62.23');
    await click('체중 저장');
    await page.locator('#weight:focus[aria-invalid="true"]').waitFor();
    await field('weight').fill('62.2');
    await click('체중 저장');
    await rows.nth(1).waitFor();
    if(full){
      await page.locator('.hr-filters').getByText('운동',{exact:true}).click();
      assert.equal(await rows.count(),1);
      await click('걷기 수정');
      await click('5분 늘리기');
      await click('수정 내용 저장');
      await rows.filter({hasText:'25분'}).waitFor();
      await click('실행 취소');
      await rows.filter({hasText:'20분'}).waitFor();
      await click('큰 글자');
      await page.setViewportSize({width:320,height:600});
      assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),320);
    }
    await click('걷기 삭제');
    assert.equal(await rows.count(),1);
    await click('실행 취소');
    await page.reload();
    await ready();
    await click('기록');
    assert.equal(await rows.count(),2);
    await ctx.close();
    console.log('Verified '+app.filename+' offline entry, validation, dates, persistence and undo'+(full?', including filter and edit.':'.'));
  }
  assert.deepEqual(failures,[]);
}finally{await browser.close()}
