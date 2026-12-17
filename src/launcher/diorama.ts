import {landscapeData} from './winter-glb';

// Metres, Z up. Camera faces the pass (+Y). The same projection is used for
// opaque geometry and depth-tested light halos. No view-dependent photo texture.
const projection = `
uniform vec3 eye;
uniform vec2 turn;
uniform vec2 lens;
uniform float train;
uniform float time;
vec4 project(vec3 p){
  vec3 q=p-eye;
  float x=q.x*cos(turn.x)-q.y*sin(turn.x);
  float depth=q.x*sin(turn.x)+q.y*cos(turn.x);
  float y=q.z*cos(turn.y)-depth*sin(turn.y);
  float z=q.z*sin(turn.y)+depth*cos(turn.y);
  return vec4(x*lens.x,y*lens.y,1.004*z-.4,z);
}`;

const vertex = `
attribute vec4 vertex;
varying vec3 pos;
varying float mat;
void main(){
  pos=vertex.xyz;
  mat=vertex.w;
  if(mat>=32.){pos.x+=train;mat-=32.;}
  gl_Position=project(pos);
}`;
const fragment = `
precision highp float;
varying vec3 pos;
varying float mat;
uniform float time;
uniform float meadow;
uniform float daylight;
uniform vec3 eye;
uniform vec3 lamps[10];
void main(){
  vec3 n=normalize(cross(dFdx(pos),dFdy(pos)));
  vec3 view=normalize(eye-pos);
  float side=dot(n,normalize(vec3(.55,-.2,.81)));
  float sky=max(0.,n.z);
  float rim=pow(1.-abs(dot(n,view)),3.);
  float dist=length(eye-pos);
  vec3 rgb;
  int id=int(mat+.5);
  vec3 blue=vec3(.19,.31,.51);
  if(id==0){
    float frost=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.005837))))*.036;
    rgb=mix(blue,vec3(.64,.77,.96),sky*.51+.34*side+.07)+frost;
    if(pos.z<1.8 && pos.y<10.){
      float ao=1.-.44*exp(-abs(pos.y+3.-sin(pos.x*.36))*3.)*meadow*step(pos.x,2.6);
      ao-=.55*meadow*exp(-.68*dot(pos.xy-vec2(5.,0.),pos.xy-vec2(5.,0.)));
      ao-=(1.-meadow)*.39*smoothstep(-4.,0.,pos.y);
      // Soft contact around the lantern bases and the viaduct piers.
      for(int i=0;i<10;i++){
        vec2 q=lamps[i].xy-pos.xy;
        ao-=.47*exp(-dot(q,q)*8.);
      }
      rgb*=max(.26,ao);
    }
    rgb+=vec3(.18,.14,.11)*rim;
    for(int i=0;i<10;i++){
      vec3 l=lamps[i]-pos;
      float d=dot(l,l);
      rgb+=vec3(.96,.41,.078)*max(.1,dot(n,normalize(l)))*1.28/(1.55+d*d);
    }
  }
  else if(id==6 || id==7 || id==8){
    rgb=id==8?vec3(1.,.94,.66):id==7?vec3(1.,.21,.065):vec3(1.,.68,.27);
    rgb*=.965+.035*sin(pos.x*3.+time*2.7+pos.y);
  }
  else if(id>=12){
    float peak=clamp((pos.z-3.)*.15,0.,1.);
    rgb=mix(vec3(.105,.18,.33),vec3(.48,.55,.72),float(id-12)*.29);
    rgb+=vec3(.24,.16,.14)*max(0.,side)*peak;
    if(pos.y>19.)rgb+=vec3(.19,.09,.06)*peak;
  }
  else{
    rgb=id==1?vec3(.035,.15,.18):id==2?vec3(.24,.123,.099):
      id==4?vec3(.46,.2,.095):id==5?vec3(.27,.34,.46):
      id==9?vec3(.71,.1,.05):id==10?vec3(.24,.34,.48):vec3(.066,.105,.19);
    rgb*=.72+.48*side+.18*sky;
    if(id==2 || id==4)rgb+=vec3(.12,.055,.01)*smoothstep(0.,2.,pos.z);
  }
  float fog=smoothstep(19.,70.,dist);
  vec3 air=mix(vec3(.31,.42,.62),vec3(1.,.68,.55),smoothstep(27.,65.,dist));
  if(id!=6&&id!=7&&id!=8)rgb=mix(rgb,air,.48*fog);
  rgb+=daylight*vec3(.22,.195,.16)*(.7+.3*sky);
  gl_FragColor=vec4(rgb,1.);
}`;
const lights = `
attribute vec4 vertex;
uniform float size;
varying float power;
void main(){
  vec3 p=vertex.xyz;
  if(p.y==13. && vertex.w>1.)p.x+=train;
  gl_Position=project(p);
  gl_Position.z-=.001;
  gl_PointSize=clamp(size*vertex.w/gl_Position.w,2.,200.);
  power=.82+.18*sin(2.1*time+vertex.z*7.+vertex.x);
}`;
const glow = `
precision mediump float;
varying float power;
void main(){
  vec2 v=gl_PointCoord-.5;
  float r=length(v)*2.;
  float flare=(exp(-r*4.)*.57+exp(-r*r*11.)*.11)*power*smoothstep(0.,.24,1.-r);
  gl_FragColor=vec4(vec3(1.,.57,.19)*flare,flare*.66);
}`;

// Each puff leaves the moving chimney at its own time, expands and drifts
// behind the engine. Depth testing keeps it behind nearby roofs and trees.
const steamVertex = `
attribute vec4 vertex;
uniform float size;
varying float opacity;
void main(){
  float age=fract(time*.31+vertex.x);
  vec3 origin=vec3(train+1.16,13.,4.68);
  vec3 drift=vec3(-9.15*age*age,vertex.y*age,1.86*sqrt(age)+vertex.z*age);
  gl_Position=project(origin+drift);
  gl_PointSize=clamp(size*(.19+age*1.8)/gl_Position.w,1.,110.);
  opacity=.25*(1.-age)*smoothstep(0.,.06,age);
}`;
const steamFragment = `
precision mediump float;
varying float opacity;
void main(){
  float a=opacity*(1.-smoothstep(.03,.5,length(gl_PointCoord-.5)));
  gl_FragColor=vec4(vec3(.96,.87,.85)*a,a);
}`;

function pointsFor(name:string) {
  const meadow=name==='meadow', lamps:number[]=[], halos:number[]=[];
  const light=(x:number,y:number,z:number,r:number)=>{
    lamps.push(x,y,z);halos.push(x,y-.32,z,r);
  };
  if(meadow){
    for(let i=0;i<=12;i+=3){
      const x=-19+i*1.8;
      light(x,-3.25+Math.sin(x*.36),1,3);
    }
    light(5,-.5,2.48,1.8);
    halos.push(5,-.22,7.02,3.8);
    for(let i=0;i<7;i++)for(let j=0;j<22;j++){
      const a=j*Math.PI/11+.52*i, r=1.65*(1-i*.85/7);
      halos.push(5+r*Math.cos(a),r*Math.sin(a)-.06,2.39+i*.553+.062*Math.sin(4*a),.96);
    }
  }else{
    for(const x of [-17,-12,-8,-5,0,5,9,14,18])light(x,-4+Math.sin(x),1,3.6);
    for(let i=-18;i<19;i+=2){
      const han=name==='hanok';
      const primary=han?Math.abs(i+4)<6:Math.abs(i-3)<5;
      if(primary || (han?Math.abs(i-12)<4:Math.abs(i+11)<4)){
        halos.push(i,primary?-1.05:1,1.66,4.6);
        if(primary&&!han)halos.push(i,-1.05,3.79,4);
      }
    }
  }
  while(lamps.length<30)lamps.push(100,100,-100);
  for(let x=-32;x<34;x+=4)halos.push(x,12.4,3.44,1.6);
  halos.push(1.72,13,3.8,3.6);
  return {lamps,halos:new Float32Array(halos)};
}

export type Shot={x:number;y:number;scroll:number;closeup:number;day:boolean;time:number};
export async function prepareScene(canvas:HTMLCanvasElement,name:string,signal:AbortSignal){
  const load=async(asset:string)=>{
    const response=await fetch('/assets/winter/'+asset+'.glb',{signal});
    if(!response.ok)throw Error('Missing winter mesh');
    return landscapeData(await response.arrayBuffer());
  };
  const [main,pass]=await Promise.all([load(name),load('night-train')]);
  signal.throwIfAborted();
  const gl=canvas.getContext('webgl',{antialias:true,alpha:true,depth:true,powerPreference:'low-power'});
  if(!gl||!gl.getExtension('OES_standard_derivatives'))throw Error('No derivatives');
  const cleanup:Array<()=>void>=[];
  const dispose=()=>cleanup.splice(0).forEach(clean=>clean());
  signal.addEventListener('abort',dispose,{once:true});
  function batch(vs:string,fs:string,data:Float32Array){
    const p=gl.createProgram()!;
    cleanup.push(()=>gl.deleteProgram(p));
    for(const type of [gl.VERTEX_SHADER,gl.FRAGMENT_SHADER]){
      const s=gl.createShader(type)!;
      gl.shaderSource(s,type===gl.VERTEX_SHADER?projection+vs:'#extension GL_OES_standard_derivatives : enable\n'+fs);
      gl.compileShader(s);
      if(!gl.getShaderParameter(s,gl.COMPILE_STATUS)){
        const issue=gl.getShaderInfoLog(s);gl.deleteShader(s);throw Error(issue);
      }
      gl.attachShader(p,s);gl.deleteShader(s);
    }
    gl.linkProgram(p);
    if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p));
    const buf=gl.createBuffer()!;
    cleanup.push(()=>gl.deleteBuffer(buf));
    gl.bindBuffer(gl.ARRAY_BUFFER,buf);
    gl.bufferData(gl.ARRAY_BUFFER,data,gl.STATIC_DRAW);
    const loc=(key:string)=>gl.getUniformLocation(p,key);
    const attr=gl.getAttribLocation(p,'vertex');
    const uniforms={eye:loc('eye'),turn:loc('turn'),lens:loc('lens'),train:loc('train'),time:loc('time'),size:loc('size'),day:loc('daylight'),lamps:loc('lamps[0]'),meadow:loc('meadow')};
    return {uniforms,count:data.length/4,bind(){
      gl.useProgram(p);gl.bindBuffer(gl.ARRAY_BUFFER,buf);
      gl.enableVertexAttribArray(attr);gl.vertexAttribPointer(attr,4,gl.FLOAT,false,0,0);
    }};
  }
  const {lamps,halos}=pointsFor(name);
  const merged=new Float32Array(main.length+pass.length);
  merged.set(main);merged.set(pass,main.length);
  const world=batch(vertex,fragment,merged),bloom=batch(lights,glow,halos);
  const puffs=Float32Array.from({length:48*4},(_,i)=>{
    const j=Math.floor(i/4);
    return [j/48,.32*Math.sin(3*j),.36*Math.cos(7*j),1][i%4];
  });
  const steam=batch(steamVertex,steamFragment,puffs);
  world.bind();
  gl.uniform3fv(world.uniforms.lamps,lamps);
  gl.uniform1f(world.uniforms.meadow,Number(name==='meadow'));
  gl.enable(gl.DEPTH_TEST);
  gl.blendFunc(gl.ONE,gl.ONE);
  canvas.dataset.triangles=String(world.count/3);
  return ({x,y,scroll,closeup,day,time}:Shot)=>{
    const w=canvas.width,h=canvas.height,aspect=w/h;
    const portrait=aspect<1, wave=Math.sin(time*.22);
    const focus=portrait?(name==='meadow'?3.95:name==='hanok'?-4:3):0;
    const drift=wave*(1.55+closeup*2.1)+x*2.25;
    const distance=(portrait?22:17.8)+1.15*Math.cos(time*.32)-2.9*scroll-3.2*closeup;
    const height=4.65+.38*Math.sin(time*.39)+.88*y+scroll*1.45;
    const center=(portrait?8.35:7.03)-2.55*closeup;
    const focal=Math.max(2.16,aspect/1.04);
    const pitch=Math.atan((center-height-2.9*scroll-.44*y)/distance);
    const pan=Math.atan((-drift+.97*x+.48*wave)/distance);
    gl.viewport(0,0,w,h);
    gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
    for(const pass of [world,steam,bloom]){
      pass.bind();
      const u=pass.uniforms;
      gl.uniform3f(u.eye,focus+drift,-distance,height);
      gl.uniform2f(u.turn,pan,pitch);
      gl.uniform2f(u.lens,focal/aspect,focal);
      gl.uniform1f(u.train,(time*2.85+(portrait?37:29))%76-36);
      gl.uniform1f(u.time,time);
      if(pass===world){
        gl.uniform1f(u.day,Number(day));
        gl.drawArrays(gl.TRIANGLES,0,pass.count);
      }else{
        gl.uniform1f(u.size,h*focal*.5);
        gl.blendFunc(gl.ONE,pass===steam?gl.ONE_MINUS_SRC_ALPHA:gl.ONE);
        gl.enable(gl.BLEND);gl.depthMask(false);
        gl.drawArrays(gl.POINTS,0,pass.count);
        gl.depthMask(true);gl.disable(gl.BLEND);
      }
    }
  };
}
