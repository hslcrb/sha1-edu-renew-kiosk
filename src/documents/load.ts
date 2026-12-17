// Used exclusively in Next.js static data loaders.
import {readFileSync} from 'node:fs';
import path from 'node:path';
import type {Section,Book,Chapter} from './reader';

function read(name:string){
  return JSON.parse(readFileSync(path.join(process.cwd(),'.tmp/documents',name+'.json'),'utf8'));
}
export function loadIndex(kind:Section){
  const props:Book=read(kind+'-index');
  return {props};
}
export function paths(kind:Section){
  return {paths:loadIndex(kind).props.entries.map(({slug})=>({params:{slug}})),fallback:false};
}
export function loadArticle(kind:Section,slug:string){
  const {entries,complete,commit}=loadIndex(kind).props;
  const index=entries.findIndex(e=>e.slug===slug);
  if(index<0)return {notFound:true};
  const entry:Chapter=read(kind)[index];
  if(entry.slug!==slug)throw Error('Document index mismatch');
  return {props:{entry,complete,commit,before:entries[index-1]||null,after:entries[index+1]||null}};
}
