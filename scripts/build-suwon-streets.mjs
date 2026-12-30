// node scripts/build-suwon-streets.mjs ../thehanbom
// Reuse the procedural outdoor models, their road datum and their local axes.
// Directions and data credits are in THIRD_PARTY_NOTICES.md.
import {readFileSync, writeFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {MeshoptSimplifier} from 'three/examples/jsm/libs/meshopt_simplifier.module.js';

const root=resolve(process.argv[2]||'../thehanbom');
const source=file=>import(pathToFileURL(resolve(root,file+'.js')).href);
const asset=file=>readFileSync(resolve(root,'public',file));
const data=file=>JSON.parse(readFileSync(resolve(root,file+'.json')));
const T=await source('node_modules/three/build/three.module');
const {elevation}=await source('city');
const {water,flattenLakes}=await source('water');
const {school,local}=await source('places');
const {throughTracks,railwaySample}=await source('line-one');
const {schoolBulbs,mappedBulbs}=await source('lamplight');
const {roadSignals,streetscape}=await source('crossings');
const height=elevation(flattenLakes(new Int16Array(Uint8Array.from(asset('heights.bin')).buffer)));
const datum=height(school.x,school.z);
const scene=new T.Scene();
scene.userData.night={value:.65};
const anchor={x:school.x,y:datum+22,z:school.z};

// Textured lettering on shop signs and subpixel surface textures are not
// sampled in the rooftop LOD. Collect their backing and framing in Node.
T.TextureLoader.prototype.load=()=>new T.Texture();
globalThis.document={createElement:()=>({getContext:()=>({fillText(){},strokeText(){}})})};
(await source('corner')).corner(scene,height);
(await source('rear')).rear(scene,height);
delete globalThis.document;
const viaduct=(await source('streetside')).streetside(scene,height,true);
streetscape(scene,height,false)(anchor);
const golf=(await source('golf')).golf(scene,height,true);
golf.levels[0].object.visible=false;
const updateFields=(await source('farmland')).farmland(scene,height,true,JSON.parse(asset('farmland.json')));
for(let i=0;i<20;i++)updateFields(anchor);
const rail=railwaySample(height);
(await source('rail-bridges')).railBridges(scene,height,true);
const wire=(await source('catenary')).catenary(scene,rail,true);
for(let d=0;d<=2400;d+=180){
    const [{x,z}]=rail(d);
    wire(x,z,0);
}
scene.traverse(o=>{if(o.name==='gantries')o.parent.visible=o.visible=true});
water(scene,height);
(await source('hwahong')).hwahongWater(scene,height,true);
const posts=(await source('command-posts')).commandPosts(scene,height,true);
posts({x:3620,z:-2320});
posts({x:4696,z:-3151});
scene.traverse(o=>{if(['동장대','서장대','서노대'].includes(o.name))o.visible=true});
for(const part of (await source('rampart-mesh')).wallSections(height)){
    part.build(false).forEach(g=>{
        if(!g)return;
        const m=new T.Mesh(g,new T.MeshBasicMaterial({vertexColors:true}));
        m.name=part.post?'성곽 초소':'화성 성곽';
        scene.add(m);
    });
}
scene.updateMatrixWorld();

// Quantized per district to preserve centimetres on campus without loading
// individual distant meshes or a texture atlas. Bake the fixed sunset here.
await MeshoptSimplifier.ready;
const groups=new Map();
function group(name,alpha=1){
    const id=name+' '+alpha;
    if(!groups.has(id))groups.set(id,{name,alpha,points:[],colors:[],indices:[]});
    return groups.get(id);
}
function vertex(out,x,y,z,color){
    const [u,w]=local(x,z);
    if(!Number.isFinite(x+y+z+color.r+color.g+color.b))throw Error([out.name,x,y,z,color.r,color.g,color.b].join(" "));
    out.points.push(u,y-datum,w);
    out.colors.push(color.r,color.g,color.b);
    return out.points.length/3-1;
}
const key=new T.Vector3(-8,11,5).normalize(),rim=new T.Vector3(8,2,-8).normalize();
const haze=new T.Color(0x9b5236);
function shade(color,normal,distance){
    const sunny=Math.max(0,normal.dot(rim)),cool=Math.max(0,normal.dot(key));
    const up=(normal.y+1)*.5;
    color.r*=.1+.21*up+.16*cool+.46*sunny;
    color.g*=.063+.19*up+.23*cool+.15*sunny;
    color.b*=.06+.15*up+.42*cool+.053*sunny;
    color.lerp(haze,1-Math.exp(-distance*.00013));
}
const retention={
    '창틀과 차양':.23,'창 유리':.39,'권선로 상판과 교각':.38,'권선로 아스팔트':.46,
    '서호육교 구조':.018,'수인로 철도 횡단교 구조':.029,'Hwahong · Suwoncheon':.035,
    '서장대':.04,'동장대':.04,'서노대':.14,'성곽 초소':.07,'화성 성곽':.32,
    'Suwon traffic':.13,'탑동 시설재배지와 농장 입구':.5,'주차장 가장자리 관목':.45
};
const position=new T.Vector3(),normal=new T.Vector3(),color=new T.Color();
const matrix=new T.Matrix4(),normals=new T.Matrix3(),baseColor=new T.Color();
scene.traverseVisible(m=>{
    const name=m.name;
    if(!m.isMesh||!name||['Store lettering','상가 간판','밭이랑'].includes(name))return;
    const {position:p,color:c,normal:n,finish,paint,signalAxis,lens}=m.geometry.attributes;
    const lake=m.material.isShaderMaterial;
    const deck=name.endsWith('산책로'),reeds=name.endsWith('수변 식생'),tower=name==='gantries';
    if(reeds)return; // subpixel reed clumps are collected as shoreline points below
    const region=lake||deck?'수원 수변':
        /^(성곽|화성|동장대|서장대|서노대)/.test(name)?'화성 성곽과 장대':
        /구조$/.test(name)||tower?'철도와 교량':
        /권선로 [상아방]/.test(name)?'권선구청 고가차도':
        /철탑|인조|방구망|시설재배/.test(name)?'탑동 농장과 골프장':'학교 주변 상가와 교차로';
    const out=group(region,m.material.alphaMap ? .19 : 1);
    let idx=m.geometry.index?.array||Uint32Array.from({length:p.count},(_,i)=>i);
    const ratio=retention[name];
    if(ratio&&idx.length>60){
        const target=3*Math.max(6,Math.floor(idx.length*ratio/3));
        const [reduced]=MeshoptSimplifier.simplifySloppy(idx,p.array,p.isInterleavedBufferAttribute?p.data.stride:3,null,target,.25);
        if(reduced.length)idx=reduced;
    }
    for(let i=0;i<(m.isInstancedMesh?m.count:1);i++){
        matrix.identity();
        if(m.isInstancedMesh)m.getMatrixAt(i,matrix);
        const dims=new T.Vector3().setFromMatrixScale(matrix);
        // Retain the boardwalk decks, not every nail or plank seam.
        if(deck&&dims.z<3.39)continue;
        // Only the structural struts resolve at the station distance.
        if(tower&&dims.y<5)continue;
        matrix.premultiply(m.matrixWorld);
        normals.getNormalMatrix(matrix);
        if(lake)baseColor.set(0x6d9daa);
        else if(name==='권선로 아스팔트')baseColor.set(0x47474d);
        else if(name==='화성 성곽')baseColor.set(0xa99c8b);
        else if(name==='주차장 가장자리 관목')baseColor.set(0x719553);
        else baseColor.copy(m.material.color);
        if(m.instanceColor)m.getColorAt(i,baseColor);
        const used=new Map();
        for(const k of idx){
            if(!used.has(k)){
                position.fromBufferAttribute(p,k).applyMatrix4(matrix);
                if(n)normal.fromBufferAttribute(n,k).applyNormalMatrix(normals);
                else normal.set(0,1,0);
                if(c)color.fromBufferAttribute(c,k).multiply(baseColor);
                else color.copy(baseColor);
                if(paint&&finish?.getX(k)===1)color.multiply(new T.Color().fromBufferAttribute(paint,i));
                const {x,y,z}=position;
                shade(color,normal,Math.hypot(x-school.x,z-school.z));
                if(signalAxis&&lens?.getX(k)===(signalAxis.getX(i)?1:3))
                    color.set(signalAxis.getX(i)?0xff1704:0x07ed8a);
                if(!Number.isFinite(x+y+z+color.r+color.g+color.b))throw Error([name,k,i,x,y,z,color.r,color.g,color.b].join(" "));
                used.set(k,vertex(out,x,y,z,color));
            }
            out.indices.push(used.get(k));
        }
    }
});

// At this distance keep the actual row endpoints and rail alignments,
// replacing sleepers and individual leaf blades with terrain-following strips.
function strip(out,x,z,a,b,width,lift,hex){
    const d=Math.hypot(a-x,b-z);
    if(!d)return;
    const u=-(b-z)*width*.5/d,v=(a-x)*width*.5/d;
    color.set(hex);
    const start=out.points.length/3;
    for(const [cx,cz] of [[x,z],[a,b]])for(const side of [-1,1]){
        const X=cx+side*u,Z=cz+side*v;
        vertex(out,X,height(X,Z)+lift,Z,color);
    }
    out.indices.push(start,start+1,start+2,start+1,start+3,start+2);
}
const rows=JSON.parse(asset('farmland.json')).rows;
const beds=group('탑동 밭이랑');
for(const [,k,x,z,a,b] of rows){
    strip(beds,x/10,z/10,a/10,b/10,k===1?1.58:1.76,[.23,.28,.34,.05,.47,.1][k],
        [0x3f4e31,0x394e30,0x71412a,0x233f41,0x726533,0x465332][k]);
}
const railway=group('경부선 선로');
for(const line of throughTracks(data('tracks'))){
    for(let i=3;i<line.length;i+=2)
        strip(railway,line[i-2],line[i-1],line[i],line[i+1],3.8,.13,0x503f38);
}

// Fixtures too far to distinguish individual meshes are stored as 3D points,
// including the bulbs attached to the school frontage and the viaduct deck.
const dots=group('가로등과 교통 신호');
for(const [x,z,h] of mappedBulbs())vertex(dots,x,height(x,z)+h,z,color.set(0xf5b675));
for(const [x,z,h] of schoolBulbs())vertex(dots,x,datum+h,z,color.set(0xffde95));
for(const {x,y,z} of viaduct.userData.bulbs)vertex(dots,x,y,z,color.set(0xffcb87));
for(const [x,z,a,w] of roadSignals){
    const span=w>=14?6.58:3.08;
    vertex(dots,x+span*Math.cos(.001*a),height(x,z)+5.93,z-span*Math.sin(.001*a),
        color.set(Math.abs(Math.cos(a*.001))>.7?0xe64539:0x389876));
}
const banks=group('호숫가 갈대');
scene.traverseVisible(m=>{
    if(!m.name.endsWith('수변 식생'))return;
    for(let i=0;i<m.count;i++){
        m.getMatrixAt(i,matrix);
        const {x,y,z}=position.setFromMatrixPosition(matrix);
        vertex(banks,x,y+.3,z,color.set(0x574736));
    }
});

const extensions=['KHR_materials_unlit','KHR_mesh_quantization'];
const gltf={
    asset:{version:'2.0',generator:'build-suwon-streets.mjs'},
    extensionsUsed:extensions,extensionsRequired:['KHR_mesh_quantization'],
    scene:0,scenes:[{nodes:[]}],nodes:[],meshes:[],accessors:[],bufferViews:[],buffers:[],
    materials:[1,.19].map(opacity=>({
        doubleSided:true,extensions:{KHR_materials_unlit:{}},
        pbrMetallicRoughness:{baseColorFactor:[1,1,1,opacity]},
        alphaMode:opacity<1?'BLEND':'OPAQUE'
    }))
};
const chunks=[];
let bytes=0;
function view(buffer,target,stride){
    const index=gltf.bufferViews.length;
    gltf.bufferViews.push({buffer:0,byteOffset:bytes,byteLength:buffer.length,target,byteStride:stride});
    chunks.push(buffer,Buffer.alloc((-buffer.length)&3));
    bytes+=(buffer.length+3)&~3;
    return index;
}
function accessor(info){
    return gltf.accessors.push(info)-1;
}
let triangles=0;
for(const {points,colors,indices,name,alpha} of groups.values()){
    if(!points.length)continue;
    const count=points.length/3;
    const min=[Infinity,Infinity,Infinity],max=min.map(x=>-x);
    for(let i=0;i<points.length;i++){
        const k=i%3;
        if(!Number.isFinite(points[i]+colors[i]))throw Error('Invalid vertex '+name);
        min[k]=Math.min(min[k],points[i]);
        max[k]=Math.max(max[k],points[i]);
    }
    const span=max.map((v,k)=>v-min[k]||1);
    const vertices=Buffer.alloc(count*12);
    for(let i=0;i<count;i++)for(let k=0;k<3;k++){
        const j=i*3+k;
        vertices.writeUInt16LE(Math.round((points[j]-min[k])*65535/span[k]),12*i+2*k);
        vertices[12*i+8+k]=Math.round(Math.min(1,Math.max(0,colors[j]))*255);
    }
    const bufferView=view(vertices,34962,12);
    const attributes={
        POSITION:accessor({bufferView,count,type:'VEC3',componentType:5123,normalized:true,
            min:[0,0,0],max:max.map((v,k)=>v===min[k]?0:65535)}),
        COLOR_0:accessor({bufferView,count,type:'VEC3',componentType:5121,normalized:true,byteOffset:8})
    };
    const primitive={attributes,mode:indices.length?4:0,material:alpha===1?0:1};
    if(indices.length){
        if(count>65535||indices.some(i=>i>=count))throw Error('Invalid index '+name);
        primitive.indices=accessor({type:'SCALAR',componentType:5123,count:indices.length,
            bufferView:view(Buffer.from(Uint16Array.from(indices).buffer),34963)});
        triangles+=indices.length/3;
    }
    gltf.scenes[0].nodes.push(gltf.nodes.length);
    gltf.nodes.push({name,mesh:gltf.meshes.length,translation:min,scale:span});
    gltf.meshes.push({primitives:[primitive]});
    console.log(name,count,indices.length/3);
}
gltf.buffers.push({byteLength:bytes});
const json=Buffer.from(JSON.stringify(gltf));
const manifest=Buffer.concat([json,Buffer.alloc((-json.length)&3,32)]);
const header=Buffer.alloc(20);
header.write('glTF');header.writeUInt32LE(2,4);header.writeUInt32LE(28+manifest.length+bytes,8);
header.writeUInt32LE(manifest.length,12);header.write('JSON',16);
const binary=Buffer.alloc(8);
binary.writeUInt32LE(bytes);binary.write('BIN',4);
const result=Buffer.concat([header,manifest,binary,...chunks]);
console.log({triangles,bytes:result.length});
writeFileSync('site/assets/winter/suwon-streets.glb',result);
