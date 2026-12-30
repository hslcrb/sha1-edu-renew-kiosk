// node scripts/build-suwon-extras.mjs ../thehanbom
// Repack the remaining seven Blender scenes from thehanbom in the same
// Y-up, metre-based frame as hanbom.glb. No images or external buffers.
import fs from 'node:fs';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
import assert from 'node:assert/strict';
import {Matrix4, Quaternion, Vector3, Euler} from 'three';

const repo=path.resolve(process.argv[2]||'../thehanbom');
const source=name=>import(pathToFileURL(path.join(repo,name+'.js')).href);
const asset=name=>fs.readFileSync(path.join(repo,'public',name));
const {school,local,parked,gateParking}=await source('places');
const {roomOrigin,desks}=await source('classroom-layout');
const {paints}=await source('traffic-car');
const {libraryAngle,libraryBase}=await source('library-path');
const {starfield}=await source('starfield');
const {elevation}=await source('city');
const {flattenLakes}=await source('water');
const {trainPose}=await source('line-one');
const {buildLine,busTrip}=await source('bus-line');
const height=elevation(flattenLakes(new Int16Array(Uint8Array.from(asset('heights.bin')).buffer)));
const base=height(school.x,school.z);
const pose=(x,y,z,yaw=0,pitch=0,roll=0)=>
    new Matrix4().makeRotationFromEuler(new Euler(pitch,yaw,roll,'YXZ')).setPosition(x,y,z);
const world=(x,y,z,yaw,pitch,roll)=>{
    const [u,v]=local(x,z);
    return pose(u,y-base,v,yaw-school.angle,pitch,roll);
};
const files=new Map();
function read(name){
    if(files.has(name))return files.get(name);
    const raw=asset(name+'.glb'),length=raw.readUInt32LE(12);
    const doc=JSON.parse(raw.subarray(20,20+length));
    function values(index){
        const a=doc.accessors[index],v=doc.bufferViews[a.bufferView];
        const offset=raw.byteOffset+28+length+(v.byteOffset||0)+(a.byteOffset||0);
        const Type={5121:Uint8Array,5123:Uint16Array,5125:Uint32Array,5126:Float32Array}[a.componentType];
        assert(!v.byteStride&&!a.sparse);
        return new Type(raw.buffer,offset,a.count*(a.type==='VEC3'?3:1));
    }
    const result={doc,values};
    files.set(name,result);
    return result;
}

// The rooftop camera never enters the buildings. Keep structure and furnishings,
// but omit tiny triangles and replace indoor texture atlases with linear tints.
function batch(name,area,root){
    const {doc,values}=read(name);
    const xyz=[],colors=[],indices=[],weld=new Map();
    const a=new Vector3(),b=new Vector3(),c=new Vector3(),normal=new Vector3();
    function vertex(p,color){
        const key=[p.x,p.y,p.z].map(x=>Math.round(x*1000)).join(',')+':'+color;
        let id=weld.get(key);
        if(id===undefined){
            id=weld.size;
            weld.set(key,id);
            xyz.push(...p.toArray());
            colors.push(...color,255);
        }
        return id;
    }
    function visit(index,parent){
        const node=doc.nodes[index];
        const transform=parent.clone().multiply(new Matrix4().compose(
            new Vector3(...(node.translation||[0,0,0])),
            new Quaternion(...(node.rotation||[0,0,0,1])).normalize(),
            new Vector3(...(node.scale||[1,1,1]))));
        for(const child of node.children||[])visit(child,transform);
        if(node.mesh===undefined)return;
        for(const primitive of doc.meshes[node.mesh].primitives){
            const positions=values(primitive.attributes.POSITION),idx=values(primitive.indices);
            const mat=doc.materials[primitive.material];
            const fallback=/window|glass|glazing|windshield/i.test(mat.name)?[.025,.082,.12]:[.32,.34,.35];
            const albedo=mat.name==='Pearl white'?[1,1,1]:mat.pbrMetallicRoughness?.baseColorFactor||fallback;
            const color=albedo.slice(0,3).map(x=>Math.round(x*255));
            for(let i=0;i<idx.length;i+=3){
                a.fromArray(positions,idx[i]*3).applyMatrix4(transform);
                b.fromArray(positions,idx[i+1]*3).applyMatrix4(transform);
                c.fromArray(positions,idx[i+2]*3).applyMatrix4(transform);
                normal.subVectors(b,a).cross(c.sub(a));
                if(normal.lengthSq()<4*area*area&&mat.name!=='Chevrons')continue;
                c.fromArray(positions,idx[i+2]*3).applyMatrix4(transform);
                indices.push(vertex(a,color),vertex(b,color),vertex(c,color));
            }
        }
    }
    for(const i of doc.scenes[doc.scene].nodes){
        if(root&&doc.nodes[i].name!==root)continue;
        if(doc.nodes[i].name==='PupilDesk'){
            for(const [x,z] of desks)visit(i,pose(x,0,z));
        }else visit(i,new Matrix4());
    }
    assert(weld.size>0&&weld.size<65535&&xyz.every(Number.isFinite));
    const min=[Infinity,Infinity,Infinity],max=[-Infinity,-Infinity,-Infinity];
    const positions=Float32Array.from(xyz);
    positions.forEach((v,i)=>{
        min[i%3]=Math.min(min[i%3],v);
        max[i%3]=Math.max(max[i%3],v);
    });
    const position=attribute(positions,'VEC3',5126,{min,max});
    const color=attribute(Uint8Array.from(colors),'VEC4',5121,{normalized:true});
    const triangles=attribute(Uint16Array.from(indices),'SCALAR',5123);
    const primitive={attributes:{POSITION:position,COLOR_0:color},material:0,indices:triangles};
    console.log(name,indices.length/3,'triangles',weld.size,'vertices');
    return gltf.meshes.push({name,primitives:[primitive]})-1;
}

const gltf={asset:{version:'2.0',generator:'build-suwon-extras.mjs',
    copyright:'hslcrb/thehanbom, OpenStreetMap contributors (ODbL 1.0)'},
    scene:0,nodes:[],meshes:[],accessors:[],bufferViews:[],
    materials:[{name:'SuwonDetails',doubleSided:true,pbrMetallicRoughness:{metallicFactor:.08,roughnessFactor:.7}}]};
const parts=[];
let byteLength=0;
function attribute(data,type,componentType,options={}){
    const bufferView=gltf.bufferViews.push({buffer:0,byteOffset:byteLength,byteLength:data.byteLength,
        target:type==='SCALAR'?34963:34962})-1;
    const size=Math.ceil(data.byteLength/4)*4;
    parts.push(Buffer.from(data.buffer),Buffer.alloc(size-data.byteLength));
    byteLength+=size;
    return gltf.accessors.push({bufferView,type,componentType,
        count:data.length/({SCALAR:1,VEC3:3,VEC4:4}[type]),...options})-1;
}

function place(name,mesh,matrix,extras){
    const translation=new Vector3(),rotation=new Quaternion();
    matrix.decompose(translation,rotation,new Vector3());
    gltf.nodes.push({name,mesh,translation:translation.toArray(),rotation:rotation.toArray(),extras});
}
const [cx,cz,level]=roomOrigin;
place('classroom',batch('classroom',.019),pose(cx,level,cz));
place('passage',batch('passage',.08),new Matrix4());
// At the west hall the stage faces north. tools/campus.py skews the shell
// by .013 radians. Reverse the separate gym's local -Z to align its stage.
place('gym',batch('gym',.25),pose(-60.4,.14,33.35,Math.PI-.013));
place('library',batch('library',.9),world(starfield.x,height(starfield.x,starfield.z)+libraryBase,starfield.z,libraryAngle));
// Reuse the same Blender saloon across the source parking bays in one draw.
const cars=[...parked,...gateParking];
const positions=cars.flatMap(({a,b})=>[a,.083,b]);
const rotations=cars.flatMap(({dx,dz})=>new Quaternion().setFromRotationMatrix(
    pose(0,0,0,Math.atan2(-dx,-dz))).toArray());
const paint=cars.flatMap(({tint})=>paints[tint].toArray());
const attributes={
    TRANSLATION:attribute(Float32Array.from(positions),'VEC3',5126),
    ROTATION:attribute(Float32Array.from(rotations),'VEC4',5126),
    _COLOR_0:attribute(Float32Array.from(paint),'VEC3',5126)
};
const extension='EXT_mesh_gpu_instancing';
gltf.extensionsRequired=gltf.extensionsUsed=[extension];
gltf.nodes.push({name:'vehicle',mesh:batch('vehicle',.006),
    extensions:{[extension]:{attributes}},extras:{cars:cars.length}});

// The source train uses two Blender prototypes. Seat each car separately on
// the surveyed grade at Suwon station and reverse the last driving cab.
const train=['Front','Trailer'].map(root=>batch('commuter',.12,root));
for(let i=0;i<10;i++){
    const {x,y,z,yaw,pitch}=trainPose(-20*i,height);
    const transform=world(x,y,z,yaw,pitch);
    if(i===9)transform.multiply(pose(0,0,0,Math.PI));
    place(i?'commuter'+i:'commuter',train[i===0||i===9?0:1],transform);
}

// Integrate the original 88 service at the school stop. Store quarter-second
// samples until the next stop, so seeking the shot never restarts a live clock.
const line=buildLine(JSON.parse(asset('suwon.json')),JSON.parse(asset('driveways.json')));
const trip=busTrip(line,line.stops.findIndex(s=>s.id==='02084'));
const route=[];
let matrix;
for(let i=0;i<=480;i++){
    const {x,z,yaw,index}=trip.advance(i ? .25 : 0,i*.25);
    const c=Math.cos(yaw),s=Math.sin(yaw);
    const ground=(a,b)=>height(x+c*a+s*b,z-s*a+c*b);
    const fl=ground(-1,-2.7),fr=ground(1,-2.7),rl=ground(-1,2.7),rr=ground(1,2.7);
    const transform=world(x,(fl+fr+rl+rr)/4+.024,z,yaw,
        Math.atan((fl+fr-rl-rr)/10.8),Math.atan((fr+rr-fl-rl)/4));
    matrix??=transform;
    const p=new Vector3(),q=new Quaternion();
    transform.decompose(p,q,new Vector3());
    route.push(...p.toArray(),...q.toArray());
    if(line.stops[index].id==='02831')break;
}
assert.equal(line.stops[trip.bus.index].id,'02831');
place('bus88',batch('bus88',.002),matrix,{fps:4,route:route.map(x=>+x.toFixed(6))});
gltf.scenes=[{name:'SuwonDetails',nodes:gltf.nodes.map((_,i)=>i)}];
gltf.buffers=[{byteLength}];
gltf.asset.extras={sources:Array.from(files.keys(),n=>n+'.glb')};
const json=Buffer.from(JSON.stringify(gltf)),length=Math.ceil(json.length/4)*4;
const size=28+length+byteLength;
const header=Buffer.from(new Uint32Array([0x46546c67,2,size,length,0x4e4f534a]).buffer);
const bin=Buffer.from(new Uint32Array([byteLength,0x004e4942]).buffer);
const output=Buffer.concat([header,json,Buffer.alloc(length-json.length,32),bin,...parts]);
assert.equal(output.length,size);
fs.writeFileSync('site/assets/winter/suwon-extras.glb',output);
console.log(size,'bytes,',cars.length,'parked cars,',route.length/7,'route samples');
