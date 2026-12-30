import * as THREE from 'three';

import {addBuildings} from './suwon-buildings';
const noise = `
float hash(vec2 p) {
    vec3 p3 = fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));
    p3 += dot(p3,p3.yzx+33.33);
    return fract((p3.x+p3.y)*p3.z);
}
float noise(vec2 p){
    vec2 i=floor(p), f=fract(p);
    f=f*f*(3.-2.*f);
    return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),
        mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
}`;
const skyFragment = noise+`
varying vec3 ray;
uniform float time,flash;
void main(){
    vec3 d=normalize(ray);
    float a=atan(d.z,-d.x);
    float h=max(d.y,0.);
    // Last light after sunset. A warm band grazes the skyline, and the
    // upper sky stays a deep clear blue so the smaller embers stay visible.
    float west=pow(max(0.,dot(normalize(d.xz),vec2(-.56,.8285))),5.);
    float east=pow(max(0.,dot(normalize(d.xz),vec2(-.13,-.9915))),4.);
    float heat=.25+.72*west+.35*east;
    float altitude=h+.021*sin(1.8*a+.55)-.042*heat;
    vec3 zenith=vec3(.012,.061,.148);
    vec3 blue=mix(vec3(.062,.228,.354),zenith,smoothstep(.29,.71,altitude));
    vec3 apricot=vec3(1.,.513,.215)+heat*vec3(.10,.27,.18);
    vec3 coral=mix(vec3(.79,.203,.204),vec3(1.,.342,.245),heat);
    vec3 c=mix(apricot,coral,smoothstep(.044,.19,altitude));
    c=mix(c,vec3(.45,.256,.292),smoothstep(.15,.27,altitude));
    c=mix(c,blue,smoothstep(.23,.38,altitude));
    vec2 p=vec2(a*2.45+time*.003,d.y*35.+1.25*sin(a*1.83));
    float streaks=noise(p)*.52+noise(p*2.07)*.31+noise(p*4.2)*.17;
    float cloud=smoothstep(.45,.79,streaks)*(1.-smoothstep(.24,.47,h));
    vec3 rim=mix(vec3(1.,.57,.245),vec3(1.,.255,.126),smoothstep(.14,.34,h));
    c=mix(c,rim,.54*cloud);
    c+=vec3(.07,.13,.10)*heat*exp(-130.*(h-.12)*(h-.12));
    c+=vec3(.095,.069,.045)*flash*(1.-smoothstep(.12,.7,h));
    vec2 field=vec2(a,asin(d.y))*155.;
    float spark=hash(floor(field));
    float star=exp(-dot(fract(field)-.5,fract(field)-.5)*75.);
    c+=vec3(.95,.88,1.)*step(.985,spark)*star*(.6+.35*sin(spark*10200.+time*1.6));
    c+=(hash(gl_FragCoord.xy)-.5)/255.;
    gl_FragColor=vec4(c,1.);
}`;
const cityFragment = noise+`
varying vec3 pos;
varying vec3 normalAxis;
varying float variation;
uniform float flash;
void main(){
    float dist=distance(cameraPosition,pos);
    vec2 grid=vec2(abs(normalAxis.z)>.5 ? pos.x : pos.z,pos.y)/vec2(2.5,3.05);
    float seed=variation;
    grid.x+=seed;
    vec2 q=abs(fract(grid)-.5);
    float lit=hash(floor(grid)+seed);
    float edge=max(q.x*1.27,q.y*1.6);
    float pane=1.-smoothstep(.25,.29,edge);
    float gradient=abs(normalAxis.z)*.038+.035*normalAxis.y;
    vec3 wall=vec3(.022,.062,.088)+gradient+vec3(.025,.018,.03)*fract(seed);
    wall+=vec3(.112,.058,.034)*flash;
    wall+=vec3(.05,.035,.003)*exp(-max(pos.y,0.)*.1);
    vec3 tint=mix(vec3(.62,.76,1.),vec3(1.,.67,.33),smoothstep(.19,.45,hash(vec2(seed,2.))));
    float glow=(.29+.75*fract(lit*63.))*step(.63,lit)*(1.-abs(normalAxis.y));
    vec3 c=wall+tint*glow*(pane+.16*exp(-9.*edge*edge));
    c=mix(c,vec3(.56,.274,.184),1.-exp(-dist*.00041));
    gl_FragColor=vec4(c,1.);
}`;
export function addCity(scene:THREE.Scene,buildings:ArrayBuffer){
    const uniforms={time:{value:0}, flash:{value:0}};
    const sky=new THREE.Mesh(new THREE.SphereGeometry(740,32,18),new THREE.ShaderMaterial({
        side:THREE.BackSide,depthWrite:false,uniforms,
        vertexShader:`varying vec3 ray;void main(){
            ray=position;gl_Position=projectionMatrix*viewMatrix*vec4(position+cameraPosition,1.);
        }`,
        fragmentShader:skyFragment
    }));
    sky.renderOrder=-10;
    sky.frustumCulled=false;
    scene.add(sky);

    const walls=new THREE.ShaderMaterial({
        uniforms,
        vertexShader:`attribute float seed;
        varying vec3 pos;
        varying vec3 normalAxis;
        varying float variation;
        void main(){
            pos=position;
            normalAxis=normal;
            variation=seed*81.;
            gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
        }`,
        fragmentShader:cityFragment
    });
    addBuildings(scene,buildings,walls);
    return (time:number,flash:number)=>{
        uniforms.time.value=time;
        uniforms.flash.value=flash;
    };
}
