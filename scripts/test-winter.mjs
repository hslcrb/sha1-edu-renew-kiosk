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

const lake=fs.readFileSync('site/assets/winter/new-year.glb');
const gate=landscapeData(lake.buffer.slice(lake.byteOffset,lake.byteOffset+lake.byteLength));
assert(gate.every(Number.isFinite)&&gate.length>0);
const show=JSON.parse(fs.readFileSync('site/assets/winter/new-year.json','utf8'));
assert.equal(show.seconds*show.fps,576);
assert.equal(show.shots.length,32);
for(const {frames,path,style,color} of show.shots){
  assert(show.vectors[style].length>50&&show.colors[color].length===3);
  assert.deepEqual(path.at(-1),frames[0].slice(0,3));
  assert(frames.at(-1)[2]<frames[0][2]);
  assert(frames.at(-1)[3]>frames[0][3]);
}
console.log('new-year',gate.length/12,'triangles, 32 animated shells');
