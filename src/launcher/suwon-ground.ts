import * as THREE from 'three';

// Survey grid in east/south metres. The school and the other models are
// already in the campus frame, so rotate the entire terrain just once.
const yaw=.16, c=Math.cos(yaw),s=Math.sin(yaw);

const terrainName='수원 지형과 경기 남부의 능선';

export function setForestCover(scene:THREE.Scene,map:THREE.Texture){
    const terrain=scene.getObjectByName(terrainName) as THREE.Mesh<THREE.BufferGeometry,THREE.ShaderMaterial>;
    terrain.material.uniforms.forest.value=map;
}

export async function addGround(scene:THREE.Scene,bytes:ArrayBuffer){
    const [tag,inner,outer,count,size]=new Uint32Array(bytes,0,5);
    const lampStart=20+2*(inner+outer), imageStart=lampStart+4*count;
    if(tag!==0x53555731||inner!==513**2||outer!==385**2||count%3||size+imageStart>=bytes.byteLength)
        throw Error('Incorrect Suwon terrain');
    const city=new Int16Array(bytes,20,inner);
    const rim=new Int16Array(bytes,20+2*inner,outer);
    const [map,detail]=await Promise.all([
        createImageBitmap(new Blob([bytes.slice(imageStart,imageStart+size)],{type:'image/jpeg'})),
        createImageBitmap(new Blob([bytes.slice(imageStart+size)],{type:'image/png'}))
    ]);
    const streets=new THREE.Texture(detail);
    streets.needsUpdate=true;
    streets.addEventListener('dispose',()=>detail.close());
    const photo=new THREE.Texture(map);
    photo.needsUpdate=true;
    photo.addEventListener('dispose',()=>map.close());
    const land=new THREE.ShaderMaterial({
        uniforms:{photo:{value:photo},streets:{value:streets},forest:{value:null}},
        vertexShader:`
            varying vec2 coords;
            varying float elev;
            varying vec3 pos;
            void main(){
                pos=position;
                coords=uv;
                elev=position.y;
                gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
            }`,
        fragmentShader:`
            uniform sampler2D photo,streets,forest;
            varying vec2 coords;
            varying float elev;
            varying vec3 pos;
            void main(){
                vec3 face=normalize(cross(dFdx(pos),dFdy(pos)));
                float dist=distance(pos,cameraPosition);
                vec3 color=texture2D(photo,coords).rgb*vec3(.36,.435,.51);
                vec2 closeup=(coords*20480.-vec2(4553.,9796.))/1024.;
                vec4 road=texture2D(streets,closeup);
                color=mix(color,road.rgb*vec3(.51,.53,.63),road.a*(1.-smoothstep(375.,510.,dist)));
                color=mix(color,vec3(.055,.121,.141),smoothstep(50.,210.,elev));
                // Continue the 10 m tree mask past the source scene's last
                // instanced tile. Do not stretch the edge across the outer DEM.
                float inside=step(max(abs(coords.x-.5),abs(coords.y-.5)),.5);
                float wooded=texture2D(forest,coords).r*inside*smoothstep(700.,1750.,dist);
                color=mix(color,color*vec3(.35,.66,.59)+vec3(.012,.029,.026),wooded);
                float sun=max(0.,dot(face,normalize(vec3(-.65,.16,.61))));
                color+=vec3(.23,.096,.039)*sun*(1.-.55*wooded);
                color=mix(color,vec3(.58,.325,.21),1.-exp(-dist*.000069));
                gl_FragColor=vec4(color,1.);
            }`,
    });
    // Preserve the 40 m samples around campus. Thin the grid progressively
    // towards the outer 61.44 km border instead of drawing invisible cells.
    function axis(offset:number){
        const values:number[]=[];
        for(let p=-30720+offset;p<=30720+offset;){
            values.push(p);
            const d=Math.abs(p-offset);
            const near=Math.abs(p)<1280;
            let step=d>10240?640:near?40:160;
            if(p===offset+10240)step=640;
            if(p===offset-10240)step=160;
            p+=step;
        }
        return values;
    }
    const east=axis(5120),south=axis(0);
    const pos=[],uv=[],indices=[];
    for(const z of south)for(const x of east){
        const i=pos.length/3;
        const inCity=Math.abs(x-5120)<=10240&&Math.abs(z)<=10240;
        const fx=(x+5120)/20480,fz=(z+10240)/20480;
        const altitude=inCity?city[512*fx+513*512*fz]:
            rim[Math.round((x+25600)/160)+385*Math.round((z+30720)/160)];
        pos.push((x+55)*c-(z-68)*s,altitude-.21,(x+55)*s+(z-68)*c);
        uv.push(fx,fz);
        if(i>=east.length&&i%east.length)indices.push(i-east.length-1,i-1,i-east.length,i-1,i,i-east.length);
    }
    const ground=new THREE.BufferGeometry();
    ground.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
    ground.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
    ground.setIndex(indices);
    const terrain=new THREE.Mesh(ground,land);
    terrain.name=terrainName;
    scene.add(terrain);
    const lamps=new THREE.BufferGeometry();
    lamps.setAttribute('position',new THREE.BufferAttribute(new Float32Array(bytes,lampStart,count),3));
    const lights=new THREE.Points(lamps,new THREE.ShaderMaterial({
        transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,
        vertexShader:`varying vec3 tint;
        void main(){
            vec4 p=modelViewMatrix*vec4(position,1.);
            gl_Position=projectionMatrix*p;
            gl_PointSize=clamp(1250./-p.z,1.25,18.);
            tint=mix(vec3(1.,.5,.16),vec3(.52,.78,1.),step(.81,fract(position.x*.43)));
        }`,
        fragmentShader:`varying vec3 tint;
        void main(){
            float r=length(gl_PointCoord-.5);
            gl_FragColor=vec4(tint*(exp(-360.*r*r)+.28*exp(-26.*r*r)),1.);
        }`
    }));
    lights.name='수원 도로 조명';
    scene.add(lights);
}
