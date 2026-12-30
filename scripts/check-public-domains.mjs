// Manual post-deploy check. Add --downloads to compare all standalone apps.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {ORIGINS} from '../src/domains.mjs';
import {capturePlan,DOCUMENT_FIT} from '../src/capture-plan.mjs';
import {submissionEntries} from '../src/submissions.mjs';

const pages=['/','/clinic/','/clinic/first','/showroom/clinic','/kiosk-01','/harugyeol/','/harugyeol/stage-1','/harugyeol/stage-2','/harugyeol/stage-3','/harugyeol/stage-4','/showroom/kiosk','/showroom/harugyeol'];
const aliases=[
  ['/하루결','/harugyeol/'],
  ['/하루결/stage-2?screen=meal','/harugyeol/stage-2?screen=meal'],
  ['/하루결/stage-3?screen=food','/harugyeol/stage-3?screen=food'],
  ['/하루결/stage-4?screen=history','/harugyeol/stage-4?screen=history'],
  ['/kiosk-01.html','/kiosk-01'],
  ['/harugyeol/stage-1.html?screen=weight','/harugyeol/stage-1?screen=weight']
];
const sha=bytes=>createHash('sha256').update(bytes).digest('hex');

async function read(origin,path,expected){
  let url=new URL(path,origin);
  const signal=AbortSignal.timeout(25000);
  for(let hop=0;hop<=4;hop++){
    assert.equal(url.origin,origin,'Unexpected origin for '+path);
    const res=await fetch(url,{redirect:'manual',cache:'no-store',signal});
    if([301,302,303,307,308].includes(res.status)){
      await res.body?.cancel();
      const target=res.headers.get('location');
      assert(target,'Missing redirect for '+url);
      url=new URL(target,url);
      continue;
    }
    assert.equal(res.status,200,'HTTP '+res.status+' '+url);
    assert.equal(url.href,new URL(expected,origin).href,'Wrong destination for '+path);
    if(path==='/hanbom-local/'){
      const csp=res.headers.get('content-security-policy')||'';
      assert(csp.includes("default-src 'none'") && csp.includes("script-src 'self'"));
      assert.equal(csp.match(/frame-ancestors ([^;]+)/)?.[1].trim(),ORIGINS.join(' '));
      assert.equal(res.headers.get('referrer-policy'),'no-referrer');
    }
    return Buffer.from(await res.arrayBuffer());
  }
  throw Error('Redirect loop for '+path);
}

async function pair(path,expected=path){
  const [a,b]=await Promise.all(ORIGINS.map(origin=>read(origin,path,expected)));
  assert.equal(sha(a),sha(b),'Domains differ at '+path);
  return a;
}

const html=[...pages.map(path=>[path,path]),...aliases];
const builds=new Set();
for(let i=0;i<html.length;i+=4){
  await Promise.all(html.slice(i,i+4).map(async ([path,expected])=>{
    const bytes=await pair(path,expected);
    const data=bytes.toString().match(/<script id="__NEXT_DATA__"[^>]*>([^<]+)<\/script>/);
    assert(data,'Missing Next.js export at '+path);
    const {page,buildId}=JSON.parse(data[1]);
    assert.equal(page,new URL(expected,ORIGINS[0]).pathname.replace(/\/$/,'')||'/');
    assert(buildId);builds.add(buildId);
  }));
}
assert.equal(builds.size,1,'Pages from different deployments');
const bridge=await pair('/hanbom-local/');
const asset=bridge.toString().match(/src="(\/hanbom-local\/connect-([0-9a-f]{12})\.js)"/);
assert(asset,'Missing domain bridge');
assert.equal(sha(await pair(asset[1])).slice(0,12),asset[2],'Wrong domain bridge script');
const [captures,submissions,dots,train]=await Promise.all([
  pair('/screenshots/manifest.json'),pair('/submission/manifest.json'),
  pair('/r/interactive-dots.json'),pair('/assets/winter/night-train.glb')
]);
const {entries,commit}=JSON.parse(captures);
const paths=e=>[e.key,e.href,e.originalHref];
assert.deepEqual(entries.map(paths),capturePlan().map(paths));
const apps=submissionEntries();
assert.deepEqual(JSON.parse(submissions),apps.map(({id,version,filename,href})=>({id,version,filename,href})));
assert.equal(JSON.parse(dots).name,'interactive-dots');
assert.equal(train.toString('ascii',0,4),'glTF');
assert.equal(train.readUInt32LE(8),train.length);
assert.equal(sha(await pair(entries[0].href)),entries[0].sha256);
console.log('Both domains verified', {commit,pages:pages.length,aliases:aliases.length,screens:entries.length,apps:apps.length,trainBytes:train.length});
if(process.argv.includes('--downloads')){
  // Verify the two report grids against their public manifest as well as
  // comparing both hosts. Each thumbnail must fit without cropping.
  const report=entries.filter(e=>e.id==='clinic'||e.id==='harugyeol'&&[2,3].includes(e.version));
  for(let i=0;i<report.length;i+=3){
    await Promise.all(report.slice(i,i+3).map(async e=>{
      const png=await pair(e.href);
      assert.equal(sha(png),e.sha256);
      assert.equal(png.readUInt32BE(16),e.width);
      assert.equal(png.readUInt32BE(20),e.height);
      assert(e.width<=DOCUMENT_FIT.width&&e.height<=DOCUMENT_FIT.height);
    }));
  }
  console.log('Verified '+report.length+' report screenshots on both domains.');
  for(const {href,id,version,initialRoute} of apps){
    const file=await pair(href,href.replace(/\.html$/,''));
    assert(file.includes('data:font/woff2;base64,') && file.includes('<script>'));
    assert(file.includes('data-initial-route="'+initialRoute+'"'));
    console.log(id,'v'+version,file.length,'bytes on both domains');
  }
}
