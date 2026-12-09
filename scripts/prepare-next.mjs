import fs from 'node:fs';
import path from 'node:path';
const site='site';
const catalog={};
const attrs=s=>Object.fromEntries([...s.matchAll(/([\w:-]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+)))?/g)].map(m=>[m[1],m[2]??m[3]??m[4]??'']));
function visit(dir){
 for(const item of fs.readdirSync(dir,{withFileTypes:true})){
  const p=path.join(dir,item.name);
  if(item.isDirectory()){visit(p);continue;}
  if(!item.name.endsWith('.html')) continue;
  const html=fs.readFileSync(p,'utf8');
  const head=html.match(/<head[^>]*>([\s\S]*?)<\/head>/i);
  const body=html.match(/<body([^>]*)>([\s\S]*?)<\/body>/i);
  if(!head||!body) throw new Error('Invalid HTML '+p);
  let route=path.relative(site,p).split(path.sep).join('/').replace(/\.html$/,'').replace(/(^|\/)index$/,'');
  route=route.replace(/\/$/,'');
  if(catalog[route]) throw new Error('Duplicate route '+route);
  const scripts=[];
  const strip=s=>s.replace(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi,(_,a,code)=>{scripts.push({attrs:attrs(a),code});return '';});
  const cleanHead=strip(head[1]).replace(/<meta\s+charset=[^>]+>/gi,'');
  catalog[route]={head:cleanHead,body:strip(body[2]),bodyAttrs:attrs(body[1]),scripts};
 }
}
visit(site);
fs.mkdirSync('src',{recursive:true});
fs.writeFileSync('src/generated-catalog.json',JSON.stringify(catalog));
console.log('Next routes:',Object.keys(catalog));
