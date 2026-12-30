// Run against a finished static export. Serve only local files to Chromium.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {chromium} from 'playwright-core';
import binary from '@sparticuz/chromium';

for(const name of ['hanbom.svg','hanbom-white.svg','hanbomgo.svg']){
  const asset='assets/brand/'+name;
  assert(fs.readFileSync(asset).equals(fs.readFileSync('out/'+asset)),asset+' changed during export');
}
const base='https://marks.local';
const chapter=JSON.parse(fs.readFileSync('out/journal/manifest.json')).entries[0].href;
const browser=await chromium.launch({executablePath:process.env.CHROME_BIN||await binary.executablePath(),args:['--no-sandbox','--disable-dev-shm-usage']});
try{
  const page=await browser.newPage({reducedMotion:'reduce'});
  page.setDefaultTimeout(7000);
  // Loading the entire 3D hero may take longer than a single UI action.
  page.setDefaultNavigationTimeout(30000);
  await page.route('**/*',route=>{
    const url=new URL(route.request().url());
    const key=decodeURIComponent(url.pathname);
    const file=path.resolve('out','.'+key+(key.endsWith('/')?'index.html':path.extname(key)?'':'.html'));
    if(url.origin!==base||!file.startsWith(path.resolve('out')+path.sep))return route.abort();
    return route.fulfill({path:file});
  });
  const button=name=>page.getByRole('button',{name,exact:true});
  for(const width of [320,1440]){
    await page.setViewportSize({width,height:900});
    for(const url of ['/','/journal/',chapter]){
      await page.goto(base+url);
      await page.evaluate(()=>document.fonts.ready);
      const brand=page.locator(url==='/'?'.wordmark':'.doc-nav .home');
      let baseline;
      for(const [theme,label] of Object.entries({light:'라이트',dark:'다크',christmas:'크리스마스',system:'시스템'})){
        await button('화면 테마').click();
        await button(label).click();
        await page.locator('html[data-theme='+theme+']').waitFor({state:'attached'});
        // Toggle the OS preference in place, including under explicit overrides.
        for(const colorScheme of ['light','dark']){
          await page.emulateMedia({colorScheme});
          const test=[url,width,theme,colorScheme].join(' ');
          const light=theme==='light'||theme==='system'&&colorScheme==='light';
          const logo=brand.locator('.hanbom-mark img:visible');
          assert.equal(await logo.count(),1,test);
          assert.equal(await logo.getAttribute('src'),'/assets/brand/'+(light?'hanbom.svg':'hanbom-white.svg'),test);
          await logo.evaluate(el=>el.decode());
          const image=await logo.boundingBox();
          const emblem=await brand.locator('.hanbom-mark + svg').boundingBox();
          const link=await brand.boundingBox();
          const nav=await page.locator('header.mast nav,header.doc-nav nav').boundingBox();
          assert(image.x>=0&&image.x+image.width<=emblem.x&&link.x+link.width<=nav.x&&nav.x+nav.width<=width,test);
          baseline??=[image,emblem];
          assert.deepEqual([image,emblem],baseline,'Logo moved at '+test);
        }
      }
    }
  }
  console.log('Verified all three original SVGs and 48 theme, display and header combinations.');
}finally{await browser.close()}
