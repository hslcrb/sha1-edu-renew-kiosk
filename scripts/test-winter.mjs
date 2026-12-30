import {createHash} from 'node:crypto';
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

function checkModel(file, required, triangles){
  const raw=fs.readFileSync('site/assets/'+file+'.glb');
  assert.equal(raw.subarray(0,4).toString(),'glTF');
  assert.equal(raw.readUInt32LE(8),raw.length);
  const gltf=JSON.parse(raw.subarray(20,20+raw.readUInt32LE(12)));
  for(const name of required) assert(gltf.nodes.some(node=>node.name===name),name);
  const count=gltf.meshes.flatMap(mesh=>mesh.primitives)
    .filter(p=>p.mode===undefined||p.mode===4)
    .reduce((sum,p)=>sum+gltf.accessors[p.indices].count/3,0);
  assert.equal(count,triangles);
  assert(gltf.buffers.every(buffer=>!buffer.uri));
  console.log(file,count,'triangles');
  return gltf;
}
const school=checkModel('winter/hanbom',['CampusRoof','MetalworkRoof','Turf','CourtTiles','Pavement','Canopy','Deck','GymGlass','HanbomInk','HanbomIvory','HanbomEdge'],285948);
assert.equal(school.asset.extras.logo_sha256,createHash('sha256').update(fs.readFileSync('assets/brand/hanbomgo.svg')).digest('hex'));
const ink=school.nodes.find(n=>n.name==='HanbomInk');
const extents=school.accessors[school.meshes[ink.mesh].primitives[0].attributes.POSITION];
for(const [corner,xyz] of [['min',[25.05,19.88,.527]],['max',[35.87588,21.48,.534]]]){
  for(let i=0;i<3;i++)assert(Math.abs(extents[corner][i]-xyz[i])<.0001,'plaque moved');
}
checkModel('brand/clinic',['Barobom'],41652);
const {outputFiles:[cameraBundle]}=await build({
  stdin:{contents:`export {rooftopPose} from './src/launcher/rooftop-camera';
     export {PerspectiveCamera,Vector3} from 'three';`,resolveDir:process.cwd()},
  bundle:true,format:'esm',write:false,minify:true,
});
const {rooftopPose,PerspectiveCamera,Vector3}=await import('data:text/javascript;base64,'+Buffer.from(cameraBundle.contents).toString('base64'));
for(const aspect of [390/844,768/1024,1,16/9,2.4]){
  const camera=new PerspectiveCamera(54,aspect,.12,980);
  const prev=new Vector3();
  for(let i=0;i<=200;i++){
    const t=i/10;
    rooftopPose(camera,t);
    assert(camera.projectionMatrix.elements.every(Number.isFinite));
    if(i)assert(prev.distanceTo(camera.position)<1.1,'camera jump at '+t);
    if(t<=2.5)for(const x of [27.17,35.87]){
      const sign=new Vector3(x,20.75,.54).project(camera);
      assert(Math.max(Math.abs(sign.x),Math.abs(sign.y))<1,'missing sign at '+[aspect,t]);
    }
    if(camera.position.z<.24)assert(camera.position.y>22.06,'crossed railing');
    if(t>=16)assert(camera.getWorldDirection(new Vector3()).z>.92);
    prev.copy(camera.position);
  }
}
console.log('Five camera aspect ratios, initial sign, rail clearance and field direction passed.');

const landmarks=checkModel('winter/suwon-landmarks',[
  'tapdong','gwonseon','station','hwaseo-stop','hwaseo','starfield','cityhall',
  'paldal','stadium','palace','jangan','west-gate','hwahong','changnyong',
],79490);
const terrain=fs.readFileSync('site/assets/winter/suwon-terrain.bin');
assert.equal(terrain.readUInt32LE(0),0x53555731);
assert.equal(terrain.readUInt32LE(4),513**2);
assert.equal(terrain.readUInt32LE(8),385**2);
assert.equal(terrain.readUInt32LE(12),5248*3);
const satellite=20+2*(513**2+385**2)+5248*3*4;
assert.equal(terrain.readUInt16BE(satellite),0xffd8);
assert.equal(terrain.readUInt32BE(satellite+terrain.readUInt32LE(16)),0x89504e47);
const {outputFiles:[cityBundle]}=await build({
  stdin:{contents:`export {addBuildings} from './src/launcher/suwon-buildings';
      export {Scene,MeshBasicMaterial} from 'three';`,resolveDir:process.cwd()},
  bundle:true,format:'esm',write:false,minify:true,
});
const {Scene,MeshBasicMaterial,addBuildings}=await import('data:text/javascript;base64,'+Buffer.from(cityBundle.contents).toString('base64'));
const city=new Scene();
addBuildings(city,Uint8Array.from(fs.readFileSync('site/assets/winter/suwon-buildings.bin')).buffer,new MeshBasicMaterial());
assert.equal(city.children.length,119);
assert.equal(city.children.reduce((total,node)=>total+node.geometry.index.count/3,0),402557);
for(const {geometry:g} of city.children){
  assert(Number.isFinite(g.boundingSphere.radius));
  assert.equal(g.getAttribute('seed').count,g.getAttribute('position').count);
  assert(g.index.array.every(i=>i<g.getAttribute('position').count));
}
console.log('All 14 landmarks, Suwon terrain, two street detail levels and 119 building cells passed.');


// Source model coverage, including the variants used for the head and tail
// of the train, is independent of the camera's current viewing direction.
const additions=['gym','classroom','library','passage','vehicle','commuter','bus88'];
const other=checkModel('winter/suwon-extras',additions,24162);
const sourceModels=new Set(['campus',...landmarks.nodes.map(n=>n.name),...additions]);
assert.equal(sourceModels.size,22);
if(process.argv[2]){
  const assets=fs.readdirSync(process.argv[2]+'/public');
  assert.deepEqual(assets.filter(file=>file.endsWith('.glb')).sort(),Array.from(sourceModels,name=>name+'.glb').sort());
}
const streets=checkModel('winter/suwon-streets',[
  '학교 주변 상가와 교차로','권선구청 고가차도','탑동 농장과 골프장','철도와 교량',
  '수원 수변','화성 성곽과 장대','탑동 밭이랑','경부선 선로','가로등과 교통 신호','호숫가 갈대',
],52684);
const points=streets.meshes.map(m=>m.primitives[0]).filter(p=>p.mode===0);
assert.deepEqual(points.map(p=>streets.accessors[p.attributes.POSITION].count),[5430,6639]);
const train=other.nodes.filter(n=>n.name.startsWith('commuter'));
assert.equal(train.length,10);
for(let i=1;i<train.length;i++){
  const a=new Vector3().fromArray(train[i-1].translation);
  const b=new Vector3().fromArray(train[i].translation);
  assert(Math.abs(a.distanceTo(b)-20)<.5);
}
const car=other.nodes.find(n=>n.name==='vehicle');
for(const attr of Object.values(car.extensions.EXT_mesh_gpu_instancing.attributes)){
  assert.equal(other.accessors[attr].count,17);
}
const {outputFiles:[busBundle]}=await build({
  stdin:{contents:`export {setupExtras} from './src/launcher/suwon-extras';
      export {Group} from 'three';`,resolveDir:process.cwd()},
  bundle:true,format:'esm',write:false,minify:true,
});
const {Group,setupExtras}=await import('data:text/javascript;base64,'+Buffer.from(busBundle.contents).toString('base64'));
const group=new Group(),bus=new Group();
bus.name='bus88';
bus.userData=other.nodes.find(n=>n.name===bus.name).extras;
group.add(bus);
const drive=setupExtras(group);
drive(0);
const stop=bus.position.clone();
for(let frame=1;frame<=60*60;frame++){
  const before=bus.position.clone();
  drive(frame/60);
  assert(before.distanceTo(bus.position)<.5 && Math.abs(bus.quaternion.length()-1)<1e-6);
}
assert(bus.position.distanceTo(stop)>100);
drive(0);
assert(bus.position.equals(stop));
console.log('22 Blender models, street fixtures, 17 cars, 10 train cars and reproducible bus motion passed.');
