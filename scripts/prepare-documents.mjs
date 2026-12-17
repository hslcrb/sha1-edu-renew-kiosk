import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import fs from 'node:fs';
import {identify,redact,renderDocument,repository,urlPath} from './document-markdown.mjs';
import {documentHistory} from './document-history.mjs';

const git=(...args)=>execFileSync('git',args,{encoding:'utf8',maxBuffer:32*1024*1024});
const pinned=process.env.CF_PAGES==='1';
const dir='.tmp/documents';
const hash=data=>createHash('sha256').update(data).digest('hex');
const write=(name,data)=>fs.writeFileSync(dir+'/'+name,JSON.stringify(data)+'\n');
const summaries=JSON.parse(fs.readFileSync('src/documents/summaries.json','utf8'));

// Production uses the exact regular files committed at HEAD. Local previews
// also accept drafts in the published folders, and never follow symlinks.
const files=new Set(git('ls-tree','-rz','HEAD').split('\0').filter(row=>/^100(644|755) blob /.test(row)).map(row=>row.slice(row.indexOf('\t')+1)));
if(!pinned){
  for(const file of git('ls-files','-z','--cached','--others','--exclude-standard','--','docs','scripts','pages','src','art','site','assets').split('\0')){
    if(file)files.add(file);
  }
  for(const file of files)if(!fs.lstatSync(file,{throwIfNoEntry:false})?.isFile())files.delete(file);
}
const items=[],published=new Map(),unique=new Set(),assets=new Set();
for(const file of [...files].sort()){
  const info=identify(file);
  if(!info)continue;
  const href='/'+info.kind+'/'+info.slug;
  if(unique.has(href))throw Error('Duplicate document path '+href);
  const item={...info,href,file};
  published.set(file,item);
  items.push(item);unique.add(href);
}
const history=documentHistory([...published.keys()],{complete:process.argv.includes('--complete-history')});
if(pinned&&(!history.commit||history.commit!==process.env.CF_PAGES_COMMIT_SHA||git('status','--porcelain','--untracked-files=no','--',...published.keys())))
  throw Error('Document build is not on the deployed commit');
const ref=pinned?history.commit:'main';
const commit=pinned?history.commit:null;
const context={files,ref,published,assets};
const search={docs:[],journal:[]};
for(const item of items){
  const {file,kind,slug}=item;
  const raw=fs.readFileSync(file);
  const content=renderDocument(new TextDecoder('utf-8',{fatal:true}).decode(raw),{...context,file});
  const revisions=history.byPath[file].map(change=>({...change,subject:redact(change.subject)}));
  const knownDate=revisions[0]?.date;
  const date=item.date||(knownDate?new Date(Date.parse(knownDate)+9*3600000).toISOString().slice(0,10):'');
  const {text,summary,...rest}=content;
  Object.assign(item,rest,{summary:summaries[slug]||summary,date,revisions,sha256:hash(raw),
    source:repository+'/blob/'+ref+'/'+urlPath(file)});
  search[kind].push([slug,text.normalize('NFC').toLowerCase()]);
}
const compare=(a,b)=>b.date.localeCompare(a.date)||a.slug.localeCompare(b.slug);
const briefs=({html,headings,revisions,...info})=>info;
const topics=['기획','설계 결정','브랜드','검증','운영'];
fs.mkdirSync(dir,{recursive:true});
for(const kind of ['journal','docs']){
  const entries=items.filter(e=>e.kind===kind).sort((a,b)=>kind==='journal'?compare(a,b):
    topics.indexOf(a.topic)-topics.indexOf(b.topic)||a.slug.localeCompare(b.slug));
  if(!entries.length)throw Error('No documents for '+kind);
  const index=entries.map(briefs);
  const searchJSON=JSON.stringify(search[kind]);
  const searchFile='search-'+hash(searchJSON).slice(0,16)+'.json';
  fs.writeFileSync(dir+'/'+searchFile,searchJSON);
  write(kind+'.json',entries);
  write(kind+'-index.json',{kind,commit,complete:history.complete,entries:index,searchFile});
}
write('assets.json',[...assets]);
console.log('Compiled '+search.journal.length+' journal entries and '+search.docs.length+' reference documents. Git history '+(history.complete?'complete':'partial')+'.');
