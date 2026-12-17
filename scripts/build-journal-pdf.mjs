// Print the same sanitized articles as the website. All assets come from out/.
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import {chromium} from 'playwright-core';
import binary from '@sparticuz/chromium';
import {ORIGINS} from '../src/domains.mjs';

const articles=JSON.parse(await fs.readFile('.tmp/documents/journal.json','utf8'));
assert(Array.isArray(articles)&&articles.length,'No journal entries to print');
const out=await fs.realpath('out');
const issue=ORIGINS[1]+'/journal/';
const number=n=>String(n).padStart(2,'0');
const esc=text=>String(text).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const date=text=>esc(text).replaceAll('-','.');
const tocPages=Math.ceil(articles.length/17);
const perPage=Math.ceil(articles.length/tocPages);
const title='한봄 디지털 발표회 작업일지';

const css=`
@font-face{font-family:HB;src:url('/assets/fonts/PretendardGOVVariable-1.3.9.woff2') format('woff2');font-weight:45 920}
@page{
  size:A4;margin:22mm 21mm 21mm;
  font:9pt HB;color:#516786;
  @top-left{content:"한봄 디지털 발표회";font-weight:700}
  @top-right{content:"작업일지"}
  @bottom-left{content:"HANBOM    /    DEVELOPMENT JOURNAL";font-size:7.5pt;letter-spacing:.06em}
  @bottom-right{content:counter(page) "    /    " counter(pages);font-weight:700}
}
@page:first{
  margin:0;
  @top-left{content:none} @top-right{content:none} @bottom-left{content:none} @bottom-right{content:none}
}
*{box-sizing:border-box}
body{margin:0;font:400 10.8pt/1.64 HB,sans-serif;font-variant-numeric:tabular-nums;color:#142845;word-break:keep-all;overflow-wrap:anywhere;-webkit-print-color-adjust:exact}
a{color:#0e569e;text-underline-offset:2pt}
h1,h2,h3,h4,h5,h6{break-after:avoid;margin:6mm 0 2mm;font-weight:700;letter-spacing:-.025em;line-height:1.32}
h1{font-size:22pt;letter-spacing:-.04em;margin:4mm 0 6mm;text-wrap:balance}
h2{font-size:15pt}h3,h4,h5,h6{font-size:12pt}
p,ul,ol{margin:0 0 3mm;widows:2;orphans:2}
ul,ol{padding-left:6mm}
li{margin-bottom:1.8mm}
li:nth-last-child(2){break-after:avoid}
li::marker{color:#2967aa;font-weight:700}
strong{font-weight:700}
pre,code{font:400 .92em/1.6 HB;color:#174c83;letter-spacing:0;white-space:pre-wrap;word-break:break-all}
pre,blockquote{margin:4mm 0;padding:3mm 4mm;background:#f1f5fa;border-left:.7mm solid #85acce}
pre{break-inside:avoid}
pre code{font:inherit}
td code{font-size:.86em}
table{width:100%;border-collapse:collapse;font-size:9.8pt;margin:4mm 0}
th,td{padding:2mm;text-align:left;vertical-align:top;border-bottom:.25mm solid #c5d4e3}
th{background:#eaf1fa}
tr,figure,img{break-inside:avoid}
figure{margin:4mm 0}
img{display:block;max-width:100%;max-height:165mm;width:auto;height:auto;object-fit:contain;margin:3mm auto}
figcaption{font-size:9pt;text-align:center;color:#526683}
.cover{position:relative;isolation:isolate;height:296mm;padding:18mm 21mm 0;overflow:hidden}
.cover h1{font-size:45pt;line-height:1.19;margin:26mm 0 9mm;letter-spacing:-.06em}
.cover h1 span{color:#1f5da8}
.cover p{font-size:13pt;line-height:1.6}
.cover .meta{padding-bottom:4mm;border-bottom:.5mm solid}
.sky{position:absolute;inset:auto 0 0;height:127mm;overflow:hidden;background:linear-gradient(#0e203f,#123764 55%,#38547d 80%)}
.sky img{position:absolute;bottom:0;left:0;width:100%;height:69mm;object-position:56% 100%;object-fit:cover;margin:0}
.sky p{position:absolute;top:17mm;left:21mm;color:#fff;font-weight:700;line-height:1.6;font-size:15pt}
.sky a{color:#c7ddf8;font-size:10pt;font-weight:400}
.meta,.row{display:flex;gap:4mm;align-items:baseline}
.meta{break-after:avoid;font-size:10pt;font-weight:700;color:#1f5da8}
.meta a{font-weight:400;font-size:9pt}
.push{margin-left:auto}
nav,article{break-before:page}
nav h1,nav .continuation{font-size:25pt;margin:5mm 0 8mm;font-weight:700}
.row{text-decoration:none;color:inherit;border-top:.25mm solid #ccd7e4;break-inside:avoid;padding:2.7mm 0;line-height:1.32}
.row b{min-width:8mm;color:#1f5da8}
.row time{white-space:nowrap;font-size:9pt;color:#465d7e}
.folio{flex:none;width:13mm;font-size:9pt;font-weight:700;text-align:right}
article header{break-inside:avoid;break-after:avoid;margin-bottom:6mm;border-bottom:.55mm solid #203b5c}
article .meta b{font-size:17pt;line-height:1}
article .meta time{color:#516786;font-weight:400}
`;
const contents=Array.from({length:tocPages},(_,i)=>{
  const start=i*perPage;
  const rows=articles.slice(start,start+perPage).map((a,j)=>`
    <a class="row" href="#entry-${start+j}"><b>${number(start+j+1)}</b><span>${esc(a.title)}</span>
    <time class="push">${date(a.date)}</time><span class="folio"></span></a>`).join('');
  return `<nav id="toc-${i}"><div class="meta">CONTENTS <span class="push">${number(i+1)} / ${number(tocPages)}</span></div>
    ${i?'<p class="continuation">차례</p>':'<h1>차례</h1>'}${rows}</nav>`;
}).join('');
const chapters=articles.map((a,i)=>`<article id="entry-${i}">
 <header><div class="meta"><b>${number(i+1)}</b> ${esc(a.topic)} <time>${date(a.date)}</time>
 <a class="push" href="#toc-${Math.floor(i/perPage)}">차례</a><a href="${esc(a.href)}">웹에서 읽기</a></div>
 <h1>${esc(a.title)}</h1></header><div class="copy">${a.html}</div></article>`).join('');

const html=`<!doctype html><html lang="ko"><meta charset="utf-8"><title>${title}</title>
<style>${css}</style><body>
<div class="cover">
 <div class="meta">한봄고등학교 <span class="push">응용프로그래밍개발</span></div>
 <h1>한봄 디지털 발표회 <br><span>작업일지</span></h1>
 <p>졸업을 앞둔 겨울, 교실에서 만든 두 앱이<br>하나의 전시회가 되기까지.</p>
 <div class="sky"><p>${date(articles.at(-1).date)} ~ ${date(articles[0].date)}<br>
 <a href="#toc-0">개발기 ${articles.length}편 · 차례 보기</a></p>
 <img alt="눈 덮인 전나무 숲과 불을 밝힌 트리" src="/assets/winter/meadow.webp"></div>
</div>${contents}${chapters}</body></html>`;

// The pinned Chromium prints /Page objects in document order and named anchors
// in /Dests. If another browser serializes differently, keep the linked contents
// from pass one rather than printing estimated page numbers.
function folios(pdf){
  const data=pdf.toString('latin1');
  const pages=new Map(Array.from(data.matchAll(/^(\d+) 0 obj\n<<\/Type \/Page\b/gm),([,id],i)=>[id,i+1]));
  const destinations=new Map(Array.from(data.matchAll(/^\/entry-(\d+) \[(\d+) 0 R \/XYZ/gm),([,i,id])=>[+i,pages.get(id)]));
  const numbers=articles.map((_,i)=>destinations.get(i));
  return numbers.every((n,i)=>n>(i?numbers[i-1]:tocPages+1))?numbers:null;
}

const browser=await chromium.launch({executablePath:process.env.CHROME_BIN||await binary.executablePath(),
  args:['--no-sandbox','--disable-dev-shm-usage','--disable-background-networking']});
try{
  const page=await browser.newPage({serviceWorkers:'block',locale:'ko-KR'});
  await page.emulateMedia({media:'print'});
  const rejected=[];
  // Use the live base URL for hyperlinks without sending any network requests.
  await page.route('**/*',async route=>{
    const req=route.request();
    if(req.url()===issue&&req.resourceType()==='document'){
      return route.fulfill({contentType:'text/html; charset=utf-8',body:html,headers:{
        'Content-Security-Policy':"default-src 'none'; style-src 'unsafe-inline'; base-uri 'none'; img-src 'self'; font-src 'self'"
      }});
    }
    const url=new URL(req.url());
    if(url.origin===ORIGINS[1]&&['image','font'].includes(req.resourceType())){
      const file=await fs.realpath(path.resolve(out,'.'+decodeURIComponent(url.pathname))).catch(()=>null);
      if(file?.startsWith(out+path.sep)&&/\.(woff2|png|svg|jpe?g|webp|gif|avif)$/i.test(file))return route.fulfill({path:file});
    }
    rejected.push(url.pathname);
    return route.abort();
  });
  await page.goto(issue);
  await page.evaluate(async()=>{
    // Scope local heading IDs per chapter so duplicate headings remain linkable.
    const copies=Array.from(document.querySelectorAll('.copy'));
    const anchors=new Map();
    for(const [i,copy] of copies.entries()){
      const chapter=copy.closest('article');
      const base=chapter.querySelector('header a:last-child').pathname.replace(/\/$/,'');
      anchors.set(base,chapter.id);
      for(const el of copy.querySelectorAll('[id]')){
        const key=base+'#'+el.id;
        el.id=chapter.id+'-'+el.id;
        anchors.set(key,el.id);
      }
    }
    for(const copy of copies){
      const article=copy.closest('article').querySelector('header a:last-child').href;
      for(const link of copy.querySelectorAll('a[href]')){
        const url=new URL(link.getAttribute('href'),article);
        const target=anchors.get(url.pathname.replace(/\/$/,'')+decodeURIComponent(url.hash));
        link.href=url.origin===location.origin&&!url.search&&target?'#'+target:url.href;
      }
    }
    await Promise.all(Array.from(document.images,img=>{img.loading='eager';return img.decode()}));
    await document.fonts.ready;
    if(!Array.from(document.fonts).some(f=>f.family==='HB'&&f.status==='loaded'))throw Error('Missing journal font');
  });
  assert.deepEqual(rejected,[],'Journal resources must exist locally in out/');
  const print=()=>page.pdf({format:'A4',preferCSSPageSize:true,printBackground:true,outline:true,tagged:true});
  let bytes=await print();
  const pages=folios(bytes);
  if(pages){
    await page.locator('.folio').evaluateAll((spans,numbers)=>{
      spans.forEach((span,i)=>span.textContent=numbers[i]+'쪽');
    },pages);
    const numbered=await print();
    assert.deepEqual(folios(numbered),pages,'The table of contents changed pagination');
    bytes=numbered;
  }
  assert(bytes.subarray(0,5).toString()==='%PDF-'&&bytes.includes('/Outlines')&&bytes.includes('%%EOF'),'Invalid PDF export');
  assert(bytes.length<24*1024*1024,'Journal PDF exceeds the static file budget');
  await fs.mkdir(path.join(out,'journal'),{recursive:true});
  await fs.writeFile(path.join(out,'journal/hanbom-journal.pdf'),bytes);
  console.log('Printed '+articles.length+' journal entries to hanbom-journal.pdf ('+bytes.length+' bytes)');
}finally{await browser.close()}
