import type {Shot} from './diorama';
import {landscapeData} from './winter-glb';
import trajectories from '../../site/assets/winter/new-year.json';

type Path = number[][];
type Shell = {start:number; style:string; color:number; path:Path; frames:Path};
type Show = {
    fps:number; seconds:number; lights:Path; stars:Path; shots:Shell[];
    colors:Path; vectors:Record<string,Path>; arc:Path;
};

// Package the Blender keyframes with the player. The only optional download
// for motion is the detailed landscape, and its failure cannot stop the clock.
const show:Show = trajectories;
const projection = `
uniform vec3 eye;
uniform vec2 lens, tilt;
uniform float yaw, mirror;
vec4 project(vec3 p) {
    p.z *= mirror;
    vec3 d = p-eye;
    float side = d.x*cos(yaw)-d.y*sin(yaw);
    float depth = dot(d.xy,vec2(sin(yaw),cos(yaw)));
    float w = depth*tilt.x+d.z*tilt.y;
    return vec4(side*lens.x,(d.z*tilt.x-depth*tilt.y)*lens.y,1.002*w-.4,w);
}`;
const solid = `
attribute vec4 position;
varying vec3 pos;
varying float material;
void main(){
    pos=position.xyz;
    material=position.w;
    gl_Position=project(pos);
}`;
const paint = `
varying vec3 pos;
varying float material;
uniform float time, flash;
void main(){
    vec3 n=normalize(cross(dFdx(pos),dFdy(pos)));
    float moon=.32+.68*max(0.,dot(n,vec3(-.42,-.45,.79)));
    float x=abs(pos.x);
    float arch=length(vec2(mod(pos.x+1.95,3.9)-1.95,pos.z-1.64));
    float warmth=exp(-1.32*arch)*step(x,13.65);
    warmth+=.61*exp(-abs(pos.z-5.)*.99)*step(x,7.);
    warmth+=.54*exp(-abs(pos.z-7.62)*1.8)*step(x,4.6);
    int m=int(material+.5);
    vec3 c;
    if(m>=12){
        float layer=(material-12.)/3.;
        c=mix(vec3(.045,.083,.22),vec3(.49,.36,.61),layer);
        c+=vec3(.19,.22,.27)*moon*max(.05,n.z);
        c+=vec3(.11,.06,.07)*smoothstep(3.,13.,pos.z);
    }else if(m==6||m==7||m==8){
        c=m==6?vec3(1.,.58,.17):m==7?vec3(1.,.17,.02):vec3(1.,.85,.47);
        c*=.92+.08*sin(time*3.+pos.x*4.);
    }else{
        c=m==0?vec3(.59,.72,1.):m==1?vec3(.041,.112,.175):m==2?vec3(.31,.087,.042):
          m==3?vec3(.059,.069,.15):m==4?vec3(.88,.145,.047):m==5?vec3(.24,.29,.44):
          m==9?vec3(.054,.47,.45):m==10?vec3(.53,.55,.66):vec3(1.,.63,.19);
        c*=moon;
        if(m==0)c*=.79+.21*clamp(pos.z*.3,0.,1.);
        c+=vec3(1.,.35,.05)*warmth;
        c+=vec3(.22,.092,.124)*flash*(.25+.75*moon);
    }
    gl_FragColor=vec4(c,1.);
}`;

const points = `
attribute vec4 position, tint;
uniform float size;
varying vec4 color;
void main(){
    gl_Position=project(position.xyz);
    gl_PointSize=clamp(position.w*size/gl_Position.w,1.25,340.);
    color=tint;
}`;
const spark = `
varying vec4 color;
void main(){
    vec2 p=abs(gl_PointCoord-.5)*2.;
    float r=length(p);
    float intensity=exp(-r*r*7.);
    if(color.a>.5){
        intensity=.78*exp(-r*4.)+.38*exp(-r*r*11.);
        if(color.a>1.5)intensity+=exp(-min(p.x,p.y)*61.)*1.5;
    }
    gl_FragColor=vec4(color.rgb*intensity*(1.-smoothstep(.65,1.,r)),1.);
}`;

const plane = `
attribute vec2 position;
varying vec2 uv;
void main(){uv=position*.5+.5;gl_Position=vec4(position,0.,1.);}
`;
const noise = `
varying vec2 uv;
uniform float time;
float hash(vec2 p){
    vec3 a=fract(vec3(p.xyx)*.1031);
    a+=dot(a,a.yzx+33.33);
    return fract((a.x+a.y)*a.z);
}
float value(vec2 p){
    vec2 i=floor(p),f=fract(p);
    f=f*f*(3.-2.*f);
    return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),
               mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
}`;
const sky = noise+`
uniform float flash;
void main(){
    float v=uv.y;
    vec3 c=mix(vec3(.018,.024,.105),vec3(.085,.164,.54),smoothstep(.03,.68,1.-v));
    c+=vec3(.015,.095,.22)*exp(-abs(v-.56)*9.);
    vec2 p=uv*vec2(5.,39.)+time*.031;
    float mist=value(p)*.57+value(p*2.45)*.29+value(p*6.)*.14;
    float edge=abs(uv.x-.5);
    c+=vec3(.83,.29,.22)*smoothstep(.0,.26,.495-v+mist*.11+edge*.045);
    c+=vec3(.17,.083,.26)*mist*edge*2.;
    c+=vec3(.115,.057,.063)*flash*edge;
    gl_FragColor=vec4(c,1.);
}`;
// Sample the reflected geometry in thin, slightly displaced horizontal strips.
const lake = noise+`
uniform sampler2D scene;
uniform float line;
void main(){
    vec2 q=uv;
    float depth=smoothstep(-.01,.062,line-uv.y);
    float ripple=0.;
    if(depth>0.){
        ripple=value(uv*vec2(74.,370.)+vec2(time*.27,time*1.91))-.5;
        float wave=value(uv*vec2(14.,124.)-time*.97)-.5;
        q+=vec2(ripple*.014,(ripple+wave)*.085)*depth;
    }
    vec3 c=texture2D(scene,q).rgb;
    c=mix(c,c*vec3(.78,.71,.76)+vec3(.035,.08,.19)*(.8+ripple),depth);
    gl_FragColor=vec4(c,1.);
}`;

// Project the Blender trajectories with a fixed camera while the GLB loads,
// or when the machine cannot maintain real-time WebGL rendering.
export function simpleShow(canvas:HTMLCanvasElement, signal:AbortSignal) {
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const taps:{shell:Shell; start:number; x:number; y:number}[]=[];
    let clock=0;
    const hero=canvas.closest('section');
    hero.addEventListener('click',event=>{
        if(hero.dataset.paused==='true'||(event.target as Element).closest('a,button'))return;
        const b=canvas.getBoundingClientRect();
        if(!b.width || !b.height)return;
        const x=(event.clientX-b.left)/b.width,y=(event.clientY-b.top)/b.height;
        if(y>=.64)return;
        taps.push({shell:show.shots[Math.floor(clock*9)%show.shots.length],start:clock,x,y});
        if(taps.length>3)taps.shift();
    },{signal});
    return ({time}:Shot) => {
        clock=time;
        const w = canvas.width, h = canvas.height;
        const scale = Math.min(h,w*.75);
        ctx.clearRect(0,0,w,h);
        ctx.globalCompositeOperation = 'lighter';
        const portrait = w<h;
        function burst(s:Shell,age:number,tap?:typeof taps[number]){
            const frame = Math.floor(age * show.fps);
            if (frame < 0 || frame >= s.frames.length) return;
            const [x,y,z,r] = s.frames[frame];
            const [ox,,oz] = s.frames[0];
            const cx = tap ? tap.x*w+(x-ox)*scale/(y+38) : w*(.5+.6*x/(y+38));
            const cy = tap ? tap.y*h+(oz-z)*scale/(y+38)
                : (portrait ? h*.182+(21-z)*scale/57 : h*(.34+(21-z)/63));
            const [red,green,blue] = show.colors[s.color];
            const color = [red,green,blue].map(v=>Math.round(v*255));
            const glow = ctx.createRadialGradient(cx,cy,0,cx,cy,scale*.24);
            glow.addColorStop(0,'rgba('+color+',.42)');
            glow.addColorStop(1,'rgba('+color+',0)');
            ctx.globalAlpha = Math.min(1,(1-frame/s.frames.length)*2);
            ctx.fillStyle = glow;
            ctx.fillRect(cx-scale*.25,cy-scale*.25,scale*.5,scale*.5);
            const tail = s.frames[Math.max(0,frame-9)];
            const inner = s.frames[Math.max(0,frame-3)];
            ctx.strokeStyle = 'rgba('+color+',.76)';
            ctx.fillStyle = '#ffefc4';
            ctx.lineWidth = Math.max(.7,scale*.0013);
            ctx.beginPath();
            for (const [dx,dy,dz] of show.vectors[s.style]) {
                const size = scale * (tap ? .68 : 1) / (38+y+dy*r);
                const u = cx+dx*r*size,v = cy-dz*r*size;
                ctx.moveTo(cx+dx*tail[3]*size,cy-(dz*tail[3]+tail[2]-z)*size);
                ctx.lineTo(u,v);
                ctx.fillRect(u-1,v-1,1.8,1.8);
                ctx.fillRect(cx+dx*inner[3]*size,cy-(dz*inner[3]+inner[2]-z)*size,1,1);
            }
            ctx.stroke();
        }
        for(const s of show.shots) burst(s,(time-s.start+show.seconds)%show.seconds);
        for(const tap of taps) burst(tap.shell,time-tap.start,tap);
    };
}

export async function prepareNewYear(canvas:HTMLCanvasElement,signal:AbortSignal){
    async function loadWorld(){
        for(let attempt=0; ; attempt++){
            try {
                signal.throwIfAborted();
                const res=await fetch('/assets/winter/new-year.glb',{
                    signal:AbortSignal.any?AbortSignal.any([signal,AbortSignal.timeout(12000)]):signal,
                    cache:attempt?'reload':'default'
                });
                if(!res.ok)throw Error('Missing new year landscape');
                return landscapeData(await res.arrayBuffer());
            } catch(error) {
                if(signal.aborted||attempt===2)throw error;
                await new Promise(resolve=>setTimeout(resolve,400*(attempt+1)));
            }
        }
    }
    const world=await loadWorld();
    signal.throwIfAborted();
    const gl=canvas.getContext('webgl',{alpha:false,antialias:false,failIfMajorPerformanceCaveat:true});
    if(!gl||!gl.getExtension('OES_standard_derivatives'))throw Error('WebGL unavailable');
    const clean:Array<()=>void>=[];
    signal.addEventListener('abort',()=>clean.forEach(f=>f()),{once:true});
    const program=(vert:string,frag:string,data:Float32Array,stride:number)=>{
        const p=gl.createProgram();
        const buffer=gl.createBuffer();
        clean.push(()=>{gl.deleteProgram(p);gl.deleteBuffer(buffer)});
        for(const type of [gl.VERTEX_SHADER,gl.FRAGMENT_SHADER]){
            const s=gl.createShader(type);
            gl.shaderSource(s,type===gl.VERTEX_SHADER?vert:
                '#extension GL_OES_standard_derivatives : enable\nprecision highp float;\n'+frag);
            gl.compileShader(s);
            if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));
            gl.attachShader(p,s);
            gl.deleteShader(s);
        }
        gl.bindAttribLocation(p,0,'position');
        gl.bindAttribLocation(p,1,'tint');
        gl.linkProgram(p);
        if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p));
        gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
        gl.bufferData(gl.ARRAY_BUFFER,data,stride===8?gl.DYNAMIC_DRAW:gl.STATIC_DRAW);
        const loc=(name:string)=>gl.getUniformLocation(p,name);
        const uniforms={eye:loc('eye'),lens:loc('lens'),tilt:loc('tilt'),yaw:loc('yaw'),
            mirror:loc('mirror'),size:loc('size'),line:loc('line'),time:loc('time'),flash:loc('flash')};
        return ()=>{
            gl.useProgram(p);
            gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
            gl.enableVertexAttribArray(0);
            gl.vertexAttribPointer(0,Math.min(4,stride),gl.FLOAT,false,stride*4,0);
            if(stride===8){
                gl.enableVertexAttribArray(1);
                gl.vertexAttribPointer(1,4,gl.FLOAT,false,32,16);
            }else gl.disableVertexAttribArray(1);
            return uniforms;
        };
    };
    const screen=new Float32Array([-1,-1,3,-1,-1,3]);
    const dust=new Float32Array(8*46000);
    const scenery=program(projection+solid,paint,world,4);
    const particles=program(projection+points,spark,dust,8);
    const atmosphere=program(plane,sky,screen,2);
    const water=program(plane,lake,screen,2);
    const fb=gl.createFramebuffer(),texture=gl.createTexture(),depth=gl.createRenderbuffer();
    clean.push(()=>{gl.deleteTexture(texture);gl.deleteFramebuffer(fb);gl.deleteRenderbuffer(depth)});
    gl.bindTexture(gl.TEXTURE_2D,texture);
    for(const edge of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])
        gl.texParameteri(gl.TEXTURE_2D,edge,gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
    gl.blendFunc(gl.ONE,gl.ONE);
    canvas.dataset.triangles=String(world.length/12);
    let width=0,height=0,cursor=0;
    function point(x:number,y:number,z:number,r:number,c:number[],a:number,kind=0){
        if(cursor>=dust.length||z<0)return;
        dust[cursor++]=x;dust[cursor++]=y;dust[cursor++]=z;dust[cursor++]=r;
        dust[cursor++]=c[0]*a;dust[cursor++]=c[1]*a;dust[cursor++]=c[2]*a;dust[cursor++]=kind;
    }
    const gold=[1,.58,.19],white=[1,.91,.64],ice=[.69,.83,1];
    function sample(path:Path,t:number){
        const pos=Math.max(0,Math.min(path.length-1,t)),i=Math.floor(pos);
        const a=path[i],b=path[i+1]||a;
        return a.map((v,k)=>v+(b[k]-v)*(pos-i));
    }
    const taps:Shell[]=[];
    let fire:(x:number,z:number)=>void;
    const hero=canvas.closest('section');
    hero.addEventListener('click',event=>{
        if(hero.dataset.paused==='true'||(event.target as Element).closest('a,button'))return;
        const b=canvas.getBoundingClientRect();
        const v=(event.clientY-b.top)/b.height;
        if(v<.64)fire?.((event.clientX-b.left)/b.width,v);
    },{signal});

    return ({x,y,time,closeup,scroll}:Shot)=>{
        const w=canvas.width,h=canvas.height,aspect=w/h;
        gl.bindFramebuffer(gl.FRAMEBUFFER,fb);
        if(w!==width||h!==height){
            gl.bindTexture(gl.TEXTURE_2D,texture);
            gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,w,h,0,gl.RGBA,gl.UNSIGNED_BYTE,null);
            gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,texture,0);
            gl.bindRenderbuffer(gl.RENDERBUFFER,depth);
            gl.renderbufferStorage(gl.RENDERBUFFER,gl.DEPTH_COMPONENT16,w,h);
            gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,depth);
            if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE)throw Error('Lake buffer');
            width=w;height=h;
        }
        gl.viewport(0,0,w,h);
        const narrow=Math.max(0,Math.min(1,(1.36-aspect)*1.55));
        const distance=38+narrow*6-closeup*3.1-scroll*3;
        const eyeX=2.3*Math.sin(time*Math.PI/12)+x*2.8;
        const eyeZ=5.06+narrow*1.2+y*.57+scroll*1.5;
        const pitch=.131+.063*narrow-.032*closeup-.048*scroll;
        const yaw=Math.atan2(-eyeX+x*.64,distance+3);
        const lens=2.16-.53*narrow;
        const xScale=aspect/1.778*2.16/lens*(distance+19)/57;
        const radius=Math.min(1,xScale*1.24);
        const posX=(p:number)=>p*xScale;
        const posZ=(z:number)=>z-narrow*Math.max(0,z-7)*.255;
        fire=(u,v)=>{
            const sx=(u-.5)*2*aspect/lens,sy=(.5-v)*2/lens;
            const dz=(sy+Math.tan(pitch))/(1-sy*Math.tan(pitch));
            const tx=eyeX+(sx/(Math.cos(pitch)-sy*Math.sin(pitch))+Math.tan(yaw))*(distance+13);
            const tz=eyeZ+dz*(distance+13);
            const model=show.shots[Math.floor(time*9)%show.shots.length];
            taps.push({...model,start:time,frames:model.frames.map(([a,,c,r])=>
                [tx+a-model.frames[0][0],13,tz+c-model.frames[0][2],r*.68])});
            if(taps.length>3)taps.shift();
        };

        cursor=0;
        let flash=0;
        for(const [a,b,c,r] of show.stars){
            const power=.5+.37*Math.sin(time*1.62+a);
            point(a,b,c,r*4,ice,power);
            if(r>.075)point(a,b,c,2.2,white,power*.38,2);
        }
        for(const [a,b,c,r] of show.lights)point(a,b,c,r*1.59,gold,.81+.12*Math.sin(time*2+a),1);
        function comet(path:Path,t:number,duration:number,sign=1,large=false){
            if(t<0||t>duration+1)return;
            const count=large?550:110;
            for(let j=0;j<count;j++){
                const lag=j/count,age=t-lag;
                if(age<0||age>duration)continue;
                const [a,b,c]=sample(path,(path.length-1)*age/duration);
                const q=lag*(large?1.3:.55);
                const X=sign*posX(a)+q*Math.sin(j*83);
                const Z=posZ(c)+q*Math.cos(j*31)-2*lag*lag;
                point(X,b,Z,j===0?.74:.24*radius, j%4?gold:white,1.55*(1-lag));
                if(!j)point(X,b,Z,large?5.2:2.4,white,1.0,2);
            }
        }
        for(const start of [-.28,8.65,17.44])
            comet(show.arc,(time-start+show.seconds)%show.seconds,3.2,start===8.65?-1:1,true);
        function burst(s:Shell,age:number,manual=false){
            if(age<0||age*show.fps>=s.frames.length-1)return;
            const willow=s.style==='willow';
            const base=show.colors[s.color];
            const fraction=age*show.fps/s.frames.length;
            const fade=Math.min(1,(1-fraction)*2.35);
            const [cx,cy,cz]=s.frames[0];
            const X=manual?cx:posX(cx),Z=manual?cz:posZ(cz);
            flash=Math.max(flash,Math.exp(-age*3.6));
            point(X,cy,Z,31*radius,base,.48*fade,1);
            point(X,cy,Z,9*radius,white,1.1*Math.exp(-age*6.5),2);
            const tips=show.vectors[s.style];
            const steps=willow?31:20;
            for(let j=0;j<steps;j++){
                const f=j/steps,lag=f*(willow?1.08:.52);
                if(lag>age)break;
                const [a,b,c,r]=sample(s.frames,(age-lag)*show.fps);
                for(let i=0;i<tips.length;i++){
                    const [dx,dy,dz]=tips[i];
                    const color=i>=tips.length-42?gold:base;
                    const flicker=.68+.32*Math.sin(i*276.37+age*11+j*.44);
                    const light=(1-f)*fade*flicker*(s.style==='ring'?.42:1);
                    const px=X+(a-cx)+dx*r*radius;
                    const pz=Z+(c-cz)*radius+dz*r*radius+.13*f*Math.sin(i*13+j);
                    const py=b+dy*r*radius;
                    const size=(j?.253:.33)*Math.max(.64,radius);
                    point(px,py,pz,size,color,light*(j?.86:2.72));
                    if(!j){
                        point(px,py,pz,1.43*radius,color,light*.58,1);
                        if(i%13===0)point(px,py,pz,2*radius,white,light*.72,2);
                    }
                }
            }
        }
        for(const s of show.shots){
            const age=(time-s.start+show.seconds)%show.seconds;
            comet(s.path,(age+1.23)%show.seconds,1.23);
            burst(s,age);
        }
        for(const s of taps)burst(s,time-s.start,true);

        gl.clear(gl.DEPTH_BUFFER_BIT);
        const back=atmosphere();
        gl.uniform1f(back.time,time);gl.uniform1f(back.flash,flash);
        gl.drawArrays(gl.TRIANGLES,0,3);
        gl.enable(gl.DEPTH_TEST);
        for(const bind of [scenery,particles]){
            const u=bind();
            gl.uniform3f(u.eye,eyeX,-distance,eyeZ);
            gl.uniform2f(u.lens,lens/aspect,lens);
            gl.uniform2f(u.tilt,Math.cos(pitch),Math.sin(pitch));
            gl.uniform1f(u.yaw,yaw);gl.uniform1f(u.time,time);
            gl.uniform1f(u.flash,flash);
            if(bind===particles){
                gl.bufferSubData(gl.ARRAY_BUFFER,0,dust.subarray(0,cursor));
                gl.uniform1f(u.size,h*lens*.5);
                gl.depthMask(false);
                gl.enable(gl.BLEND);
            }
            for(const mirror of [1,-1]){
                gl.uniform1f(u.mirror,mirror);
                if(bind===particles)gl.drawArrays(gl.POINTS,0,cursor/8);
                else gl.drawArrays(gl.TRIANGLES,0,world.length/4);
            }
        }
        gl.depthMask(true);
        gl.disable(gl.DEPTH_TEST);
        gl.disable(gl.BLEND);
        gl.bindFramebuffer(gl.FRAMEBUFFER,null);
        const surface=water();
        gl.uniform1f(surface.time,time);
        gl.uniform1f(surface.line,.5-lens*.5*Math.tan(pitch+Math.atan(eyeZ/distance)));
        gl.drawArrays(gl.TRIANGLES,0,3);
    };
}
