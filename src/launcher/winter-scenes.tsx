import {useEffect,useRef} from 'react';
import {VillageSnow} from './village-snow';
import {ChristmasVillage} from './christmas-village';

// Fixed orthographic camera matches the Cycles bake. Coordinates in millimetres.
const vertex = `
attribute vec3 position;
varying vec2 uv;
varying vec3 world;
void main(){
 world=position*.001;
 vec3 p=world-vec3(0.,0.,2.8);
 float k=inversesqrt(1.+.24*.24);
 vec2 clip=vec2(p.x/20.,(p.z+.24*p.y)*k/5.);
 uv=vec2(.5+.5*clip.x,.5-.5*clip.y);
 gl_Position=vec4(clip,(p.y-.24*p.z)*k/32.,1.);
}`;
const fragment = `
precision highp float;
uniform sampler2D bake;
varying vec2 uv;
varying vec3 world;
void main(){
 vec4 color=texture2D(bake,uv);
 if(color.a<.05) discard;
 vec3 n=normalize(cross(dFdx(world),dFdy(world)));
 float rim=pow(1.-abs(dot(n,normalize(vec3(0.,-1.,.24)))),3.);
 float haze=smoothstep(5.,19.,world.y);
 vec3 rgb=mix(color.rgb,vec3(.27,.38,.52),haze*.24);
 rgb+=vec3(.03,.06,.09)*rim;
 gl_FragColor=vec4(rgb*color.a,color.a);
}`;

function Landscape({name}:{name:string}){
 const ref=useRef<HTMLCanvasElement>(null);
 useEffect(()=>{
  const canvas=ref.current!;
  const gl=canvas.getContext('webgl',{antialias:true,alpha:true,depth:true,preserveDrawingBuffer:true});
  if(!gl || !gl.getExtension('OES_standard_derivatives') || !('DecompressionStream' in window))return;
  const controller=new AbortController();
  const image=new Image();
  image.src='/assets/winter/'+name+'.webp';
  const program=gl.createProgram()!;
  const texture=gl.createTexture();
  const buffer=gl.createBuffer();
  const lost=()=>{delete canvas.dataset.ready};
  canvas.addEventListener('webglcontextlost',lost);
  async function load(){
   const response=await fetch('/assets/winter/'+name+'.mesh.gz',{signal:controller.signal});
   if(!response.ok)throw Error('Mesh unavailable');
   const data=await response.blob();
   const bytes=new Uint8Array(await data.arrayBuffer());
   const vertices=bytes[0]===31 && bytes[1]===139 ?
    await new Response(data.stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer() : bytes.buffer;
   await image.decode();
   if(controller.signal.aborted||!gl)return;
   if(!vertices.byteLength||vertices.byteLength%18)throw Error('Invalid triangle buffer');
   for(const type of [gl.VERTEX_SHADER,gl.FRAGMENT_SHADER]){
    const shader=gl.createShader(type)!;
    gl.shaderSource(shader,type===gl.VERTEX_SHADER?vertex:'#extension GL_OES_standard_derivatives : enable\n'+fragment);
    gl.compileShader(shader);
    gl.attachShader(program,shader);
    gl.deleteShader(shader);
   }
   gl.linkProgram(program);
   if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program)||'WebGL');
   gl.useProgram(program);
   gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
   gl.bufferData(gl.ARRAY_BUFFER,vertices,gl.STATIC_DRAW);
   const a=gl.getAttribLocation(program,'position');
   gl.enableVertexAttribArray(a);
   gl.vertexAttribPointer(a,3,gl.SHORT,false,0,0);
   gl.bindTexture(gl.TEXTURE_2D,texture);
   for(const wrap of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,wrap,gl.CLAMP_TO_EDGE);
   gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
   gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,image);
   gl.enable(gl.DEPTH_TEST);
   gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
   gl.drawArrays(gl.TRIANGLES,0,vertices.byteLength/6);
   if(gl.getError()===gl.NO_ERROR)canvas.dataset.ready='true';
  }
  load().catch(()=>lost());
  return ()=>{
   controller.abort();
   canvas.removeEventListener('webglcontextlost',lost);
   gl.deleteBuffer(buffer);gl.deleteTexture(texture);gl.deleteProgram(program);
  };
 },[name]);
 return <div className={'winter-view winter-'+name}>
  <canvas width={1920} height={480} ref={ref}/>
  <img alt="" src={'/assets/winter/'+name+'.webp'}/>
 </div>;
}

export function WinterScenes(){
 const sceneRef=useRef<HTMLDivElement>(null);
 return <div className="winter-scenes" ref={sceneRef} aria-hidden="true">
  <div className="winter-sky"/>
  <div className="winter-stage">
   {['meadow','ryokan','hanok'].map(name=><Landscape key={name} name={name}/>)}
   <div className="winter-view winter-village"><ChristmasVillage snowing={false}/></div>
  </div>
  <VillageSnow sceneRef={sceneRef}/>
 </div>;
}
