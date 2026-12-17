import assert from 'node:assert/strict';
import fs from 'node:fs';
import {dirname,join} from 'node:path';
import {createHash} from 'node:crypto';
import {urlPath} from './document-markdown.mjs';

const read=file=>fs.readFileSync(file,'utf8');
const sha=bytes=>createHash('sha256').update(bytes).digest('hex');
const staged='.tmp/documents/';
const all=new Map();
for(const kind of ['journal','docs']){
  const folder='out/'+kind;
  const manifest=read(staged+kind+'-index.json');
  const {entries,searchFile}=JSON.parse(manifest);
  const search=read(staged+searchFile);
  assert.equal(searchFile,'search-'+sha(search).slice(0,16)+'.json');
  assert.deepEqual(new Set(JSON.parse(search).map(([slug])=>slug)),new Set(entries.map(e=>e.slug)));
  const index=read(folder+'.html');
  for(const item of entries){
    assert(index.includes('href="'+item.href+'"'),'Entry missing from '+folder+': '+item.slug);
    assert.equal(sha(fs.readFileSync(item.file)),item.sha256,'Source changed during build');
    const html=read('out'+item.href+'.html');
    assert(html.includes('<article')&&html.includes(item.sha256),'Article not exported '+item.slug);
    assert(!/iris-the-private|\b\d{5}_[가-힣]/.test(html+search),'Unredacted identifier in '+item.slug);
    all.set(item.href,html);
  }
  // The directory URL and the native Next path serve identical static HTML.
  fs.writeFileSync(folder+'/index.html',index);
  fs.writeFileSync(folder+'/manifest.json',manifest);
  fs.writeFileSync(folder+'/'+searchFile,search);
}
for(const file of JSON.parse(read(staged+'assets.json'))){
  const output=join('out/docs/figures',file.slice(5));
  fs.mkdirSync(dirname(output),{recursive:true});
  fs.copyFileSync(file,output);
  assert.equal(decodeURIComponent(urlPath(output)),output);
}
for(const [href,html] of all){
  const article=html.split('<article>')[1].split('</article>')[0];
  for(const [,raw] of article.matchAll(/(?:href|src)="([^"]+)"/g)){
    if(!raw.startsWith('/')&&!raw.startsWith('#'))continue;
    const {pathname,hash}=new URL(raw,'https://example.org'+href);
    const name='out'+decodeURIComponent(pathname);
    if(![name,name+'.html',join(name,'index.html')].some(file=>fs.statSync(file,{throwIfNoEntry:false})?.isFile()))
      throw Error('Missing public link '+raw+' in '+href);
    if(hash&&all.has(pathname))assert(all.get(pathname).includes('id="'+decodeURIComponent(hash.slice(1))+'"'),'Missing heading '+raw);
  }
}
console.log('Verified '+all.size+' static documents, local references, sources and search indexes.');
