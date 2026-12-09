import fs from 'node:fs';
import path from 'node:path';
const catalog=JSON.parse(fs.readFileSync('src/generated-catalog.json','utf8'));
function copy(dir){
 for(const e of fs.readdirSync(dir,{withFileTypes:true})){
  const p=path.join(dir,e.name),target=path.join('out',path.relative('site',p));
  if(e.isDirectory()){fs.mkdirSync(target,{recursive:true});copy(p);}
  else if(!e.name.endsWith('.html')){fs.mkdirSync(path.dirname(target),{recursive:true});fs.copyFileSync(p,target);}
 }
}
copy('site');
for(const route of Object.keys(catalog)){
 const source=path.join('out',route?route+'.html':'index.html');
 if(!fs.existsSync(source)) throw new Error('Missing Next export: '+source);
 const original=path.join('site',route,'index.html');
 if(route&&fs.existsSync(original)){
  const target=path.join('out',route,'index.html');fs.mkdirSync(path.dirname(target),{recursive:true});fs.copyFileSync(source,target);
 }
 if(!fs.readFileSync(source,'utf8').includes('__NEXT_DATA__')) throw new Error('Not Next HTML: '+source);
}
console.log('Verified Next static output for',Object.keys(catalog).length,'routes');
