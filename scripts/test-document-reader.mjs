// Exercise the exported site under an isolated origin, without touching any
// student's storage or sending the search terms to a server.
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {chromium} from 'playwright-core';
import binary from '@sparticuz/chromium';

const base='https://reader.local';
const browser=await chromium.launch({executablePath:process.env.CHROME_BIN||await binary.executablePath(),args:['--no-sandbox','--disable-dev-shm-usage']});
const journal=JSON.parse(fs.readFileSync('out/journal/manifest.json'));
const docs=JSON.parse(fs.readFileSync('out/docs/manifest.json'));
const errors=[];
async function checkWidth(p){
  await p.evaluate(()=>document.fonts.ready);
  assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'Horizontal overflow at '+p.url());
}
async function shot(p,name){
  await checkWidth(p);
  if(process.env.DOC_SHOTS)await p.screenshot({path:'.tmp/reader-'+name+'.png'});
}
try{
 const context=await browser.newContext({viewport:{width:1440,height:930},reducedMotion:'reduce'});
 await context.route('**/*',route=>{
   const url=new URL(route.request().url());
   if(url.origin!==base)return route.abort();
   const key=decodeURIComponent(url.pathname);
   const file=path.resolve('out','.'+key+(key.endsWith('/')?'index.html':path.extname(key)?'':'.html'));
   if(!file.startsWith(path.resolve('out')+path.sep)||!fs.existsSync(file)){
     errors.push('Missing '+key);return route.fulfill({status:404})
   }
   return route.fulfill({path:file});
 });
 const p=await context.newPage();p.setDefaultTimeout(7000);
 p.on('pageerror',e=>errors.push(e.message));
 await p.goto(base+'/journal/');
 assert.equal(await p.locator('.entries li').count(),journal.entries.length);
 await shot(p,'index');
 const input=p.locator('input[type=search]');
 await input.fill('MessageChannel');
 await p.locator('.entries a[href$="domain-compatibility"]').waitFor();
 assert.notEqual(await p.locator('.entries li').count(),journal.entries.length);
 await p.reload();
 await p.locator('.entries a[href$="domain-compatibility"]').waitFor();
 await p.getByRole('button',{name:'검색 지우기'}).click();
 await p.getByRole('button',{name:'하루결',exact:true}).click();
 assert.equal(await p.locator('.entries li').count(),journal.entries.filter(e=>e.topic==='하루결').length);
 await input.fill('없는조건-987654');await p.locator('.empty').waitFor();
 await p.getByText('전체 글 보기').click();
 await p.getByText('최신순').click();
 assert.equal(await p.locator('.entries li a').first().getAttribute('href'),journal.entries.at(-1).href);
 await p.locator('.entries a[href$="night-train-camera"]').click();
 await p.locator('article h1').waitFor();
 await shot(p,'chapter');
 await p.locator('aside nav a').first().click();assert(new URL(p.url()).hash.length>1);
 await p.getByRole('button',{name:'본문 글자 크기 변경'}).click();
 assert.equal(await p.locator('.prose').getAttribute('data-size'),'1');
 await p.locator('details.history summary').click();
 assert(await p.locator('.history code').isVisible());
 await p.getByRole('button',{name:'화면 테마'}).click();
 await p.getByRole('button',{name:'라이트'}).click();
 await p.locator('.doc-nav a[href="/docs/"]').click();
 await p.locator('html[data-theme=light]').waitFor({state:'attached'});
 assert.equal(await p.locator('.entries li').count(),docs.entries.length);
 await shot(p,'docs');
 for(const width of [390,320]){
   await p.setViewportSize({width,height:844});
   await p.goto(base+'/');await shot(p,'home'+width);
   await p.locator('.mast a[href="/journal/"]').click();
   await p.locator('.listing').waitFor();
   await shot(p,'mobile'+width);
   await p.locator('.entries a[href$="domain-compatibility"]').click();
   await p.locator('article h1').waitFor();
   await p.locator('.compact-toc summary').click();
   await shot(p,'toc'+width);
 }
 if(process.argv.includes('--all')){
   for(const {href} of [...journal.entries,...docs.entries]){
     await p.goto(base+href);
     await checkWidth(p);
   }
 }
 assert.deepEqual(errors,[]);
 console.log('Reader navigation, body search, filters, URL restoration, themes, headings and mobile layout OK.');
}finally{await browser.close()}
