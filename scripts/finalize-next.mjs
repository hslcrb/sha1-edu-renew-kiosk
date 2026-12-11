import fs from 'node:fs';import path from 'node:path';
function copy(dir){for(const e of fs.readdirSync(dir,{withFileTypes:true})){const p=path.join(dir,e.name),target=path.join('out',path.relative('site',p));if(e.isDirectory()){fs.mkdirSync(target,{recursive:true});copy(p);}else if(!/\.html$/i.test(e.name)&&!['kiosk.js','kiosk-model.js','project-launcher.mjs','project-catalog.mjs'].includes(e.name)){fs.mkdirSync(path.dirname(target),{recursive:true});fs.copyFileSync(p,target);}}}
copy('site');
const routes=['index','kiosk-01','harugyeol','harugyeol/stage-1','harugyeol/stage-2','showroom/kiosk','showroom/harugyeol'];
for(const route of routes){const p=path.join('out',route+'.html');if(!fs.existsSync(p)||!fs.readFileSync(p,'utf8').includes('__NEXT_DATA__'))throw Error('Missing Next export: '+p);}
fs.mkdirSync('out/harugyeol',{recursive:true});fs.copyFileSync('out/harugyeol.html','out/harugyeol/index.html');
console.log('Verified 7 native Next routes and legacy URL alias');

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
