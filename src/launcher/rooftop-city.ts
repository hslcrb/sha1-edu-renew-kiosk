import * as THREE from 'three';

// Sky, layered hills and housing beyond the edge of the campus survey.
// The distant blocks are scenery, not a map of the neighbourhood.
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
    float blush=.5+.5*sin(a*2.7+1.);
    vec3 twilight=mix(vec3(.76,.30,.34),vec3(1.,.60,.37),blush);
    vec3 c=mix(vec3(.025,.031,.117),vec3(.16,.205,.47),exp(-h*4.5));
    c+=vec3(.034,.027,.115)*exp(-81.*(h-.18)*(h-.18));
    c=mix(c,twilight,exp(-h*13.2));
    vec2 p=vec2(a*2.+time*.005,d.y*29.+.65*sin(a*2.1));
    float streaks=noise(p)*.52+noise(p*2.07)*.31+noise(p*4.2)*.17;
    c+=vec3(.35,.155,.21)*smoothstep(.38,.85,streaks)*exp(-h*6.);
    c+=vec3(.15,.095,.16)*flash*(1.-smoothstep(.05,.7,h));
    vec2 field=vec2(a,asin(d.y))*155.;
    float spark=hash(floor(field));
    float star=exp(-dot(fract(field)-.5,fract(field)-.5)*75.);
    c+=vec3(.95,.88,1.)*step(.985,spark)*star*(.6+.35*sin(spark*10200.+time*1.6));
    for(int j=0;j<3;j++){
        float k=float(j);
        vec2 m=vec2(a*6.+10.*k,k);
        float edge=.033-k*.024+.064*noise(m)+.018*noise(m*5.)+.006*noise(m*15.);
        c=mix(c, mix(vec3(.12,.115,.255),vec3(.46,.272,.39),.6-.24*k),
            1.-smoothstep(edge-.001,edge+.001,d.y));
    }
    c+=(hash(gl_FragCoord.xy)-.5)/255.;
    gl_FragColor=vec4(c,1.);
}`;
const cityFragment = noise+`
varying vec3 pos;
varying vec3 normalAxis;
varying float seed;
uniform float flash;
void main(){
    float dist=distance(cameraPosition,pos);
    vec2 grid=vec2(abs(normalAxis.z)>.5 ? pos.x : pos.z,pos.y)/vec2(2.5,3.05);
    grid.x+=seed;
    vec2 q=abs(fract(grid)-.5);
    float lit=hash(floor(grid)+seed);
    float edge=max(q.x*1.27,q.y*1.6);
    float pane=1.-smoothstep(.25,.29,edge);
    float gradient=abs(normalAxis.z)*.038+.035*normalAxis.y;
    vec3 wall=vec3(.027,.04,.095)+gradient+vec3(.025,.018,.03)*fract(seed);
    wall+=vec3(.136,.065,.096)*flash;
    wall+=vec3(.05,.035,.003)*exp(-max(pos.y,0.)*.1);
    vec3 tint=mix(vec3(.62,.76,1.),vec3(1.,.67,.33),smoothstep(.19,.45,hash(vec2(seed,2.))));
    float glow=(.29+.75*fract(lit*63.))*step(.63,lit)*(1.-abs(normalAxis.y));
    vec3 c=wall+tint*glow*(pane+.16*exp(-9.*edge*edge));
    c=mix(c,vec3(.32,.243,.406),smoothstep(66.,480.,dist)*.91);
    gl_FragColor=vec4(c,1.);
}`;
export function addCity(scene:THREE.Scene){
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

    let seed=301226;
    const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
    const blocks=new THREE.InstancedMesh(new THREE.BoxGeometry(),new THREE.ShaderMaterial({
        uniforms,
        vertexShader:`varying vec3 pos;
        varying vec3 normalAxis;
        varying float seed;
        void main(){
            pos=(instanceMatrix*vec4(position,1.)).xyz;
            normalAxis=normal;
            seed=instanceMatrix[3].x*21.+instanceMatrix[3].z*7.;
            gl_Position=projectionMatrix*viewMatrix*vec4(pos,1.);
        }`,
        fragmentShader:cityFragment
    }),2400);
    const matrix=new THREE.Matrix4();
    const bulbs:number[]=[];
    let count=0;
    for(let i=-19;i<=19;i++)for(let j=-19;j<=19;j++){
        const x=i*19+rand()*6,z=j*19+rand()*7;
        const r=Math.hypot(x,z);
        if(r>370 || Math.abs(x)<80&&z>-65&&z<92 || i%7===0 || j%8===0 || rand()<.1)continue;
        const w=7+rand()*9, d=6+rand()*10;
        const high=r>148&&rand()>.72;
        const h=4+rand()*12+(high?12+rand()*30:0);
        blocks.setMatrixAt(count++,matrix.makeScale(w,h,d).setPosition(x,h/2-1,z));
        if(high){
            blocks.setMatrixAt(count++,matrix.makeScale(w*.32,2,d*.48).setPosition(x,h,z));
            if(rand()<.34) bulbs.push(x,h+1.6,z,1);
        }
        bulbs.push(x+w*.45,3,z+d*.56,rand()*.49);
    }
    blocks.count=count;
    scene.add(blocks);
    const ground=new THREE.Mesh(new THREE.PlaneGeometry(980,980),new THREE.MeshBasicMaterial({color:0x11182d}));
    ground.rotation.x=-Math.PI*.5;
    ground.position.y=-.55;
    scene.add(ground);
    for(let i=-300;i<=300;i+=6){
        bulbs.push(i,1.1,82,rand()*.88, -73,1.3,i,rand()*.9);
    }
    const positions=[],colors=[];
    for(let i=0;i<bulbs.length;i+=4){
        positions.push(...bulbs.slice(i,i+3));
        const k=bulbs[i+3];
        colors.push(...(k===1?[1,.08,.08]:k>.68?[.54,.8,1]:[1,.57,.21]));
    }
    const geometry=new THREE.BufferGeometry();
    geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
    geometry.setAttribute('lightColor',new THREE.Float32BufferAttribute(colors,3));
    const lights=new THREE.Points(geometry,new THREE.ShaderMaterial({
        transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,
        vertexShader:`attribute vec3 lightColor; varying vec3 tint;
        void main(){
            vec4 p=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*p;
            gl_PointSize=clamp(1800./-p.z,4.,32.);tint=lightColor;
        }`,
        fragmentShader:`varying vec3 tint; void main(){
            float r=length(gl_PointCoord-.5);
            gl_FragColor=vec4(tint*(exp(-480.*r*r)+.32*exp(-26.*r*r)),1.);
        }`
    }));
    scene.add(lights);
    return (time:number,flash:number)=>{
        uniforms.time.value=time;
        uniforms.flash.value=flash;
    };
}
