// Run after Cloudflare Pages deploys. --head also checks the deployed commit.
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {setTimeout as wait} from 'node:timers/promises';
import {ORIGINS} from '../src/domains.mjs';

const hash=body=>createHash('sha256').update(body).digest('hex');
const head=process.argv.includes('--head')
  ? execFileSync('git',['rev-parse','--verify','HEAD'],{cwd:new URL('../',import.meta.url),encoding:'utf8'}).trim()
  : null;

async function read(origin,path){
  const url=new URL(path,origin);
  assert(url.protocol==='https:'&&url.origin===origin&&url.pathname===path,'Unexpected document path '+path);
  for(let attempt=0;attempt<3;attempt++){
    try{
      const response=await fetch(url,{cache:'no-store',redirect:'manual',credentials:'omit',signal:AbortSignal.timeout(25000)});
      if(response.status===200)return Buffer.from(await response.arrayBuffer());
      await response.body?.cancel();
      const message='HTTP '+response.status+' '+url;
      if(response.status>=500||[408,425,429].includes(response.status))throw Error(message);
      assert.fail(message);
    }catch(error){
      if(error instanceof assert.AssertionError||attempt===2)throw Error('Cannot verify '+url+' ('+error.message+')',{cause:error});
      await wait(700*2**attempt);
    }
  }
}

async function pair(path){
  const [a,b]=await Promise.all(ORIGINS.map(origin=>read(origin,path)));
  assert.equal(hash(a),hash(b),'Different document bytes at '+path);
  return a;
}

async function collection(kind){
  const base='/'+kind+'/';
  const index=await pair(base);
  assert.match(index.toString(),/<html\b/i,'Invalid index at '+base);
  const manifest=JSON.parse(await pair(base+'manifest.json'));
  const {entries,commit,searchFile}=manifest;
  assert.equal(manifest.kind,kind);
  assert.match(commit,/^[a-f0-9]{40}$/);
  if(head)assert.equal(commit,head,'Deployment does not match HEAD at '+base);
  assert.equal(typeof manifest.complete,'boolean');
  assert(Array.isArray(entries)&&entries.length>0,'Missing entries at '+base);
  const slugs=new Set();
  for(const entry of entries){
    assert.match(entry.slug,/^[a-z0-9][a-z0-9_-]*$/);
    assert.equal(entry.href,base+entry.slug);
    assert(!slugs.has(entry.slug),'Duplicate document '+entry.href);
    slugs.add(entry.slug);
    assert(entry.title?.trim()&&entry.file?.endsWith('.md'),'Missing source metadata for '+entry.href);
    // sha256 identifies the Markdown source, not the rendered page.
    assert.match(entry.sha256,/^[a-f0-9]{64}$/);
  }
  assert.match(searchFile,/^search-[a-f0-9]{16}\.json$/);
  const search=await pair(base+searchFile);
  assert.equal(searchFile,'search-'+hash(search).slice(0,16)+'.json','Search hash mismatch at '+base);
  const rows=JSON.parse(search);
  assert.equal(rows.length,entries.length);
  assert.deepEqual(new Set(rows.map(([slug])=>slug)),slugs,'Search inventory mismatch at '+base);
  return manifest;
}

const home=await pair('/');
assert.match(home.toString(),/<a\b[^>]*\shref=["']\/journal\/["']/i,'Missing journal link on home page');
const [journal,docs,pdf]=await Promise.all([
  collection('journal'),collection('docs'),pair('/journal/hanbom-journal.pdf')
]);
assert.equal(journal.commit,docs.commit,'Collections from different deployments');
assert.equal(pdf.subarray(0,5).toString(),'%PDF-');
assert(pdf.subarray(-1024).toString().trimEnd().endsWith('%%EOF'),'Truncated journal PDF');

// Each worker requests the same article from the two origins in parallel.
const pending=[...journal.entries,...docs.entries];
async function worker(){
  while(pending.length){
    const {href}=pending.shift();
    const html=await pair(href);
    assert.match(html.toString(),/<article\b/i,'Missing article at '+href);
  }
}
await Promise.all(Array.from({length:3},worker));
console.log('Verified documents on both domains',{
  commit:journal.commit,journal:journal.entries.length,docs:docs.entries.length,
  completeHistory:journal.complete&&docs.complete,pdfBytes:pdf.length,pdfSha256:hash(pdf)
});
