// node scripts/build-suwon-terrain.mjs ../thehanbom
// Satellite base tiles, terrain and street data attribution: THIRD_PARTY_NOTICES.md
import fs from 'node:fs';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
import sharp from 'sharp';

const repo=path.resolve(process.argv[2]||'../thehanbom');
const source=name=>import(pathToFileURL(path.join(repo,name+'.js')).href);
const read=name=>fs.readFileSync(path.join(repo,'public',name));
const {school,local}=await source('places');
const {elevation}=await source('city');
const {flattenLakes}=await source('water');
const height=elevation(flattenLakes(new Int16Array(read('heights.bin').buffer)));
const datum=height(school.x,school.z);
const roads=JSON.parse(read('suwon.json')).filter(row=>row[0]<0);
const grid=new Int16Array(513*513);
for(let j=0;j<513;j++)for(let i=0;i<513;i++)grid[j*513+i]=height(i*40-5120,j*40-10240)-datum;
const rim=Int16Array.from(new Int16Array(read('outskirts.bin').buffer),h=>h-datum);
const lights=[];
const streets=[],paving=[],asphalt=[],paint=[],lots=[];
for(const line of roads){
    const width=-line[0];
    const path=[];
    for(let i=1;i<line.length;i+=2){
        const x=line[i],z=line[i+1];
        path.push(x+5120,z+10240);
        if(i===1||width<4)continue;
        const dx=x-line[i-2],dz=z-line[i-1];
        const l=Math.hypot(dx,dz),d=Math.hypot(x-school.x,z-school.z);
        if(l===0||d>3200||width<10&&d>850)continue;
        const count=Math.ceil(l/(d<600?24:60));
        for(let j=0;j<count;j++){
            const a=x-dx*j/count+dz*width*.43/l,b=z-dz*j/count-dx*width*.43/l;
            const [u,v]=local(a,b);
            if(Math.abs(u)<72&&v>-54&&v<65)continue;
            lights.push(u,height(a,b)-datum+(width<7?3.2:5.4),v);
        }
    }
    if(line.some((v,i)=>i%2&&Math.abs(v-school.x)<540&&Math.abs(line[i+1]-school.z)<540)){
        const points=path.join(' ');
        paving.push('<polyline stroke-width="'+(width+2.8)+'" stroke="#777065" points="'+points+'"/>');
        asphalt.push('<polyline stroke-width="'+width+'" stroke="#353942" points="'+points+'"/>');
        if(width>=10)paint.push('<polyline stroke-width=".23" stroke="#ffbd58" stroke-dasharray="6,3" points="'+points+'"/>');
    }
    streets.push('<polyline stroke-width="'+width+'" points="'+path.join(' ')+'"/>');
}
// Compile the source network once, keeping the original 20.48 km square.
const layer=Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="2048" height="2048" viewBox="0 0 20480 20480"><g fill="none" stroke="#63626a" stroke-linejoin="round" stroke-linecap="round">'+streets.join('')+'</g></svg>');
const tiles=[];
for(const x of [0,1])for(const z of [0,1]){
    const input=await sharp(read('compact/map'+x+z+'.webp')).resize(1024,1024).png().toBuffer();
    tiles.push({input,left:x*1024,top:z*1024});
}
const map=await sharp({create:{width:2048,height:2048,channels:3,background:'#394443'}})
    .composite([...tiles,{input:layer}]).jpeg({quality:80}).toBuffer();
// Near the railing, the 10 m satellite pixels cannot resolve street edges.
for(const [h,...flat] of JSON.parse(read('suwon.json'))){
    if(!(h>0)||Math.abs(flat[0]-school.x)>560||Math.abs(flat[1]-school.z)>560)continue;
    lots.push('<polygon fill="#171f29" fill-opacity=".75" points="'+flat.map((n,i)=>n+(i%2?10240:5120)).join(' ')+'"/>');
}
const near=Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="2048" height="2048" viewBox="4553 9796 1024 1024"><g fill="none" stroke-linecap="round" stroke-linejoin="round">'+[...lots,...paving,...asphalt,...paint].join('')+'</g></svg>');
const detail=await sharp(near).png({palette:true}).toBuffer();
const out='site/assets/winter/suwon-terrain.bin';
const header=Uint32Array.of(0x53555731,grid.length,rim.length,lights.length,map.length);
fs.writeFileSync(out,Buffer.concat([header,grid,rim,Float32Array.from(lights)].map(a=>Buffer.from(a.buffer)).concat(map,detail)));
console.log({roads:roads.length,lamps:lights.length/3,datum,bytes:fs.statSync(out).size});
