import * as THREE from 'three';
import {setForestCover} from './suwon-ground';

type Span=[number,number];
interface Planting {
    school:{x:number,z:number,angle:number};
    datum:number;
    mask:Span;
    textures:Record<string,Span>;
    geometries:{attributes:Record<string,Span>,index:Span}[];
    instances:{
        id:number; texture:string; name:string; count:number;
        cards:boolean; colored:boolean; values:Span;
    }[];
}

// The original school generator models the branches and rotates each spray
// separately. Apply gusts in world space so the leaf tips follow their twig.
function treeMaterial(map:THREE.Texture,leaves:boolean,wind:{value:number}){
    const material=new THREE.MeshLambertMaterial({
        map,vertexColors:leaves,side:leaves?THREE.DoubleSide:THREE.FrontSide,
        alphaTest:leaves ? .39 : 0,
    });
    material.customProgramCacheKey=()=>leaves?'canopy':'branches';
    material.onBeforeCompile=shader=>{
        shader.uniforms.treeTime=wind;
        shader.vertexShader='uniform float treeTime;\n'+shader.vertexShader.replace(
            '#include <begin_vertex>',`
            #include <begin_vertex>
            float phase=dot(instanceMatrix[3].xz,vec2(.23,.12));
            float reach=max(0.,position.y-.2);
            float gust=.009*sin(treeTime*1.57-phase)+.003*sin(treeTime*2.33+phase*.63);
            float sway=reach*reach*gust;
            ${leaves?`
                float tip=smoothstep(.06,.91,fract(uv.y*2.));
                sway+=.0027*tip*sin(5.4*treeTime-phase+dot(position,vec3(12.,17.,15.)));
            `:''}
            transformed.xz+=sway*vec2(dot(normalize(instanceMatrix[0].xz),vec2(.86,.51)),
                                       dot(normalize(instanceMatrix[2].xz),vec2(.86,.51)));`);
        if(leaves){
            shader.fragmentShader=shader.fragmentShader.replace('#include <normal_fragment_begin>',
                '#include <normal_fragment_begin>\n normal*=faceDirection;');
        }
    };
    return material;
}

export async function addTrees(scene:THREE.Scene,bytes:ArrayBuffer){
    const header=new DataView(bytes);
    if(header.getUint32(0)!==0x53575431)throw Error('Incorrect Suwon tree data');
    const size=header.getUint32(4,true),start=8+Math.ceil(size/4)*4;
    const data:Planting=JSON.parse(new TextDecoder().decode(new Uint8Array(bytes,8,size)));
    const {school,datum}=data;
    const maps:Record<string,THREE.Texture>={};
    const sources={...data.textures,forest:data.mask};
    await Promise.all(Object.entries(sources).map(async ([name,[offset,length]])=>{
        const blob=new Blob([bytes.slice(start+offset,start+offset+length)],{
            type:name==='forest'?'image/png':'image/webp'
        });
        const bitmap=await createImageBitmap(blob,{
            imageOrientation:name==='forest'||name==='path'?'none':'flipY',
            premultiplyAlpha:'none',colorSpaceConversion:'none',
        });
        const map=new THREE.Texture(bitmap);
        if(name!=='forest')map.colorSpace=THREE.SRGBColorSpace;
        if(name==='tree-bark')map.wrapT=THREE.RepeatWrapping;
        if(name==='path')map.wrapS=THREE.RepeatWrapping;
        map.addEventListener('dispose',()=>bitmap.close());
        map.needsUpdate=true;
        maps[name]=map;
    }));
    setForestCover(scene,maps.forest);
    const shapes=data.geometries.map(({attributes,index})=>{
        const geometry=new THREE.BufferGeometry();
        for(const [key,[offset,length]] of Object.entries(attributes)){
            const values=new Float32Array(bytes,start+offset,length/4);
            geometry.setAttribute(key,new THREE.BufferAttribute(values,key==='uv'?2:3));
        }
        geometry.setIndex(new THREE.BufferAttribute(new Uint16Array(bytes,start+index[0],index[1]/2),1));
        return geometry;
    });
    const path=new THREE.Mesh(shapes[0],new THREE.MeshLambertMaterial({map:maps.path,vertexColors:true}));
    path.name='남측 배수로와 식재지';
    scene.add(path);

    // Invert the school's world transform once, for every source tile.
    const grove=new THREE.Group();
    grove.name='한봄고 식재와 수원 숲';
    grove.rotation.y=-school.angle;
    grove.position.set(-school.x,-datum,-school.z).applyQuaternion(grove.quaternion);
    const wind={value:0};
    const bark=treeMaterial(maps['tree-bark'],false,wind);
    const leaves=treeMaterial(maps['leaf-cluster'],true,wind);
    const matrix=new THREE.Matrix4(),color=new THREE.Color();
    for(const {id,texture,name,count,cards,colored,values:[offset,length]} of data.instances){
        const material=cards
            ?new THREE.MeshLambertMaterial({map:maps[texture],side:THREE.DoubleSide,alphaTest:.32})
            :colored?leaves:bark;
        const mesh=new THREE.InstancedMesh(shapes[id],material,count);
        mesh.name=name;
        const a=cards?new Int16Array(bytes,start+offset,length/2):new Float32Array(bytes,start+offset,length/4);
        const p=cards?1/16:1,b=cards?1/1024:1;
        if(a.length!==count*(colored?11:8))throw Error('Invalid tree count');
        for(let i=0,j=0;i<count;i++,j+=colored?11:8){
            matrix.set(a[j+3]*b,0,a[j+6]*b,a[j]*p,
                       0,a[j+5]*b,0,a[j+1]*p,
                       a[j+4]*b,0,a[j+7]*b,a[j+2]*p,
                       0,0,0,1);
            mesh.setMatrixAt(i,matrix);
            if(colored)mesh.setColorAt(i,color.setRGB(a[j+8]*b,a[j+9]*b,a[j+10]*b));
        }
        grove.add(mesh);
    }
    scene.add(grove);
    return (seconds:number,_camera?:THREE.PerspectiveCamera)=>{wind.value=seconds};
}
