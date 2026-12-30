import fs from 'node:fs';import path from 'node:path';
function copy(dir){for(const e of fs.readdirSync(dir,{withFileTypes:true})){const p=path.join(dir,e.name),target=path.join('out',path.relative('site',p));if(e.isDirectory()){fs.mkdirSync(target,{recursive:true});copy(p);}else if(!/\.html$/i.test(e.name)&&!['kiosk.js','kiosk-model.js','project-launcher.mjs','project-catalog.mjs'].includes(e.name)){fs.mkdirSync(path.dirname(target),{recursive:true});fs.copyFileSync(p,target);}}}
copy('site');
// Publish the supplied marks from the source of record, including the Illustrator metadata.
for(const mark of ['hanbom.svg','hanbom-white.svg','hanbomgo.svg']){
  fs.copyFileSync('assets/brand/'+mark,'out/assets/brand/'+mark);
}
const routes=['index','clinic','clinic/first','showroom/clinic','kiosk-01','harugyeol','harugyeol/stage-1','harugyeol/stage-2','harugyeol/stage-3','harugyeol/stage-4','showroom/kiosk','showroom/harugyeol'];
for(const route of routes){const p=path.join('out',route+'.html');if(!fs.existsSync(p)||!fs.readFileSync(p,'utf8').includes('__NEXT_DATA__'))throw Error('Missing Next export: '+p);}
fs.mkdirSync('out/harugyeol',{recursive:true});fs.copyFileSync('out/harugyeol.html','out/harugyeol/index.html');
fs.mkdirSync('out/clinic',{recursive:true});fs.copyFileSync('out/clinic.html','out/clinic/index.html');
console.log('Verified 12 native Next routes and legacy URL alias');

const item = {
  $schema: 'https://ui.shadcn.com/schema/registry-item.json',
  name: 'interactive-dots',
  title: 'Interactive Dots',
  type: 'registry:ui',
  description: 'Fixed grid with white-to-sky pulses and pointer ripples. Place inside a positioned container.',
  files: [{
    path: 'components/ui/interactive-dots.tsx',
    type: 'registry:ui',
    content: fs.readFileSync('src/components/ui/interactive-dots.tsx', 'utf8')
  }]
};
fs.mkdirSync('out/r', {recursive:true});
fs.writeFileSync('out/r/interactive-dots.json', JSON.stringify(item));

// Serve a script-only document. No Next runtime, trackers or user data in URLs.
const {build}=await import('esbuild');
const {ORIGINS}=await import('../src/domains.mjs');
fs.mkdirSync('out/hanbom-local',{recursive:true});
const {outputFiles:[bridge]}=await build({
  stdin:{contents:"import {servePartner} from './src/domain-link'; servePartner()",resolveDir:process.cwd()},
  bundle:true,platform:'browser',format:'iife',target:'es2022',minify:true,write:false
});
const {createHash}=await import('node:crypto');
const script='connect-'+createHash('sha256').update(bridge.contents).digest('hex').slice(0,12)+'.js';
fs.writeFileSync('out/hanbom-local/'+script,bridge.contents);
fs.writeFileSync('out/hanbom-local/index.html',
  '<!doctype html><html lang="ko"><meta charset="utf-8"><meta name="robots" content="noindex"><title>한봄 주소 연결</title><script defer src="/hanbom-local/'+script+'"></script></html>');
fs.appendFileSync('out/_headers',`
/hanbom-local/*
  Content-Security-Policy: default-src 'none'; base-uri 'none'; script-src 'self'; frame-ancestors ${ORIGINS.join(' ')}
  Referrer-Policy: no-referrer
  X-Robots-Tag: noindex
  Cache-Control: no-store
`);
