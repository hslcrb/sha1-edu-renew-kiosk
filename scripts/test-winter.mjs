import {build} from 'esbuild';
import fs from 'node:fs';
import assert from 'node:assert/strict';

const {outputFiles:[bundle]}=await build({
  entryPoints:['src/launcher/winter-glb.ts'],
  outdir:'.tmp/winter-test',format:'esm',write:false
});
const {landscapeData}=await import('data:text/javascript;base64,'+Buffer.from(bundle.contents).toString('base64'));
const expected={meadow:74002,hanok:86726,ryokan:87587,'night-train':6882};
for(const [name,count] of Object.entries(expected)){
  const data=fs.readFileSync('site/assets/winter/'+name+'.glb');
  const vertices=landscapeData(data.buffer.slice(data.byteOffset,data.byteOffset+data.byteLength));
  assert.equal(vertices.length,count*12);
  assert(vertices.every(Number.isFinite));
  const mats=new Set();
  for(let i=3;i<vertices.length;i+=4)mats.add(vertices[i]);
  assert(mats.has(0));
  assert.equal(mats.has(32+9), name==='night-train');
  console.log(name, count, 'triangles');
}
assert.throws(()=>landscapeData(new ArrayBuffer(16)));
