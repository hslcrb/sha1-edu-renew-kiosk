// node scripts/build-suwon-trees.mjs ../thehanbom
// Run the twin's own landscape generator once at the rooftop, including its
// road, landmark and water exclusions. Preserve each prototype and instance.
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
import {resolve,join} from 'node:path';
import {pathToFileURL} from 'node:url';
import sharp from 'sharp';

const root=resolve(process.argv[2]||'../thehanbom');
const source=name=>import(pathToFileURL(join(root,name+'.js')).href);
const read=file=>readFileSync(join(root,'public',file));
const T=await source('node_modules/three/build/three.module');
const {landscape}=await source('landscape');
const {school,replaced,keepClear}=await source('places');
const {elevation}=await source('city');
const {water,flattenLakes}=await source('water');
const {streets}=await source('streets');
const {starfieldClear}=await source('starfield');
const {fortressFootprint}=await source('fortress');
const {railwayClear}=await source('tracks');
const {cornerBlocked}=await source('corner');
const {streetsideClear}=await source('streetside');
const {rearClear}=await source('rear');
const {golfClear}=await source('golf');
const footprints=[replaced],avoid=[keepClear,railwayClear,cornerBlocked,streetsideClear,rearClear,golfClear];
for(const [module,site] of Object.entries({
    'hwaseo-stop':'hwaseoStop',cityhall:'cityHall',gwonseon:'gwonseon',
    station:'station',fortress:'fortress',starfield:'starfield',
})){
    const methods=await source(module);
    footprints.push(methods[site+'Footprint']);
    avoid.push(methods[site+'Clear']);
}
const height=elevation(flattenLakes(new Int16Array(Uint8Array.from(read('heights.bin')).buffer)));
const datum=height(school.x,school.z);
const data=JSON.parse(read('suwon.json')).filter(path=>!footprints.some(test=>test(path)));
for(const path of JSON.parse(read('infill.json'))){
    if(!fortressFootprint(path)&&!starfieldClear(path[1],path[2]))data.push(path);
}
const forest=read('forest.bin');
assert.equal(forest.length,524288);
// The source uses browser APIs. Resolve all of its texture and mask reads
// locally. Only the spatial index of the streets module is needed here.
T.TextureLoader.prototype.load=file=>Object.assign(new T.Texture(),{name:file});
globalThis.document={createElement:()=>({getContext:()=>null})};
globalThis.fetch=async file=>{
    assert.equal(file,'/forest.bin');
    return new Response(forest);
};
const roads=streets();
roads.index(data);
const lakes=water(new T.Scene(),height);
const scene=new T.Scene();
const update=landscape(scene,height,data,(x,z)=>
    avoid.some(test=>test(x,z))||lakes.contains(x,z)||roads.blocked(x,z));
await new Promise(resolve=>setImmediate(resolve));
const eye=new T.Vector3(school.x+18,datum+23,school.z-6);
// Five tiles per update. The original generator covers at most 13*13.
for(let i=0;i<34;i++)update(eye,0);
const counts={};
for(const node of scene.children){
    if(node.isInstancedMesh&&node.material.map.name!=='/tree-bark.webp'){
        counts[node.name]=(counts[node.name]||0)+node.count;
    }
}
console.log(counts);
assert.equal(counts['남측 지주목'],8);
assert.equal(counts['본관 조경수'],9);
assert.ok(counts['나무 원경']>11000);

// SWT1. A short manifest indexes word-aligned array views and embedded maps.
// Retain the full-resolution WorldCover + OSM mask outside the tree tiles.
const chunks=[];
let length=0;
function store(array){
    const bytes=Buffer.from(array.buffer,array.byteOffset,array.byteLength);
    const span=[length,bytes.length];
    const pad=(-bytes.length)&3;
    chunks.push(bytes,Buffer.alloc(pad));
    length+=bytes.length+pad;
    return span;
}
const pixels=new Uint8Array(2048*2048);
let candidates=0;
for(let i=0;i<pixels.length;i++)if(forest[i>>3]&(1<<(i&7))){
    pixels[i]=255;
    candidates++;
}
const mask=store(await sharp(pixels,{raw:{width:2048,height:2048,channels:1}})
    .png({palette:true,colours:2}).toBuffer());
const textures={};
for(const name of ['tree-bark','leaf-cluster','tree0','tree1','tree2']){
    textures[name]=store(read(name+'.webp'));
}
const geometryIds=new Map(),geometries=[],batches=new Map();
for(const mesh of scene.children){
    const geometry=mesh.geometry;
    if(!geometryIds.has(geometry)){
        geometryIds.set(geometry,geometries.length);
        assert.ok(geometry.index.array instanceof Uint16Array);
        const attributes={};
        for(const [name,attr] of Object.entries(geometry.attributes)){
            assert.ok(attr.array instanceof Float32Array&&attr.array.every(Number.isFinite));
            attributes[name]=store(attr.array);
        }
        geometries.push({attributes,index:store(geometry.index.array)});
    }
    const id=geometryIds.get(geometry);
    const {map}=mesh.material;
    if(!mesh.isInstancedMesh){
        assert.equal(mesh.name,'남측 배수로와 식재지');
        textures.path=store(await sharp(map.image.data,{raw:{width:512,height:512,channels:4}})
            .webp({quality:88}).toBuffer());
        continue;
    }
    const texture=map.name.slice(1,-5);
    const key=id+'/'+texture+'/'+mesh.name;
    if(!batches.has(key))batches.set(key,{id,texture,name:mesh.name,matrices:[],colors:[]});
    const batch=batches.get(key);
    batch.matrices.push(mesh.instanceMatrix.array);
    if(mesh.instanceColor)batch.colors.push(mesh.instanceColor.array);
}
const instances=[];
for(const {id,texture,name,matrices,colors} of batches.values()){
    // These transforms contain only yaw, non-uniform scale and translation.
    // Pack far positions to 1/16 m, and basis vectors & colours to 1/1024.
    const cards=/^tree[0-2]$/.test(texture);
    const colored=colors.length>0;
    const itemSize=colored?11:8;
    const count=matrices.reduce((n,array)=>n+array.length/16,0);
    const values=cards?new Int16Array(count*itemSize):new Float32Array(count*itemSize);
    let cursor=0;
    for(const [tile,mat] of matrices.entries()){
        for(let j=0;j<mat.length;j+=16){
            const entry=[mat[j+12],mat[j+13],mat[j+14],mat[j],mat[j+2],mat[j+5],mat[j+8],mat[j+10]];
            if(colored)entry.push(...colors[tile].subarray(j/16*3,j/16*3+3));
            for(let k=0;k<entry.length;k++){
                const v=cards?Math.round(entry[k]*(k<3?16:1024)):entry[k];
                assert.ok(Number.isFinite(v)&&Math.abs(v)<32768);
                values[cursor++]=v;
            }
        }
    }
    instances.push({id,texture,name,count,cards,colored,values:store(values)});
}
const manifest=Buffer.from(JSON.stringify({school,datum,mask,textures,geometries,instances}));
const header=Buffer.alloc(8);
header.write('SWT1');
header.writeUInt32LE(manifest.length,4);
const output=Buffer.concat([header,manifest,Buffer.alloc((-manifest.length)&3),...chunks]);
writeFileSync('site/assets/winter/suwon-trees.bin',output);
console.log({candidates,batches:instances.length,bytes:output.length});
