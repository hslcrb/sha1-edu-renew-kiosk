import * as THREE from 'three';
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js';
import {rooftopPose} from './rooftop-camera';
import {addCity} from './rooftop-city';
import {createRooftopFireworks} from './rooftop-fireworks';

const url='/assets/winter/hanbom.glb';

async function campus(signal:AbortSignal) {
    for(let attempt=0;;attempt++){
        signal.throwIfAborted();
        try{
            const response=await fetch(url,{
                signal:AbortSignal.any ? AbortSignal.any([signal,AbortSignal.timeout(9000)]) : signal,
                cache:attempt?'reload':'default'
            });
            if(!response.ok)throw Error('Campus GLB '+response.status);
            const model=await new GLTFLoader().parseAsync(await response.arrayBuffer(),'/assets/winter/');
            return model.scene;
        }catch(error){
            if(signal.aborted||attempt>=1)throw error;
            await new Promise(resolve=>setTimeout(resolve,350));
        }
    }
}

export async function mountRooftop(canvas:HTMLCanvasElement,signal:AbortSignal) {
    const context=canvas.getContext('webgl2',{alpha:false,antialias:false,powerPreference:'high-performance'});
    if(!context)throw Error('WebGL 2 unavailable');
    const scene=new THREE.Scene();
    const camera=new THREE.PerspectiveCamera(54,1,.12,980);
    const school=await campus(signal);
    scene.add(school);
    const ground: THREE.Object3D[]=[];
    school.traverse(node=>{
        if(/^(Campus|Metalwork)(Court|Field|East)$/.test(node.name))ground.push(node);
    });
    const disposeScene=()=>{
        scene.traverse(node=>{
            if(!(node instanceof THREE.Mesh || node instanceof THREE.Points))return;
            node.geometry.dispose();
            for(const material of Array.isArray(node.material)?node.material:[node.material]){
                for(const value of Object.values(material))if(value instanceof THREE.Texture)value.dispose();
                material.dispose();
            }
            if(node instanceof THREE.InstancedMesh)node.dispose();
        });
        scene.clear();
    };
    if(signal.aborted){disposeScene();signal.throwIfAborted()}
    const renderer=new THREE.WebGLRenderer({canvas,context,alpha:false});
    const sky=addCity(scene);
    const moon=new THREE.DirectionalLight(0x9cbaff,1.32);
    moon.position.set(-8,11,5);
    const light=new THREE.HemisphereLight(0xc5ceff,0x8a5064,.93);
    const rim=new THREE.DirectionalLight(0xff9257,1.25);
    rim.position.set(8,2,-8);
    const flash=new THREE.DirectionalLight(0xffb987,.32);
    flash.position.set(3,6,11);
    scene.add(moon,light,rim,flash);
    const show=createRooftopFireworks(scene);
    signal.addEventListener('abort',()=>{
        show.dispose();
        disposeScene();
        renderer.dispose();
    },{once:true});
    return {
        size(width:number,height:number) {
            if(width<1||height<1)return;
            renderer.setSize(width,height,false);
            camera.aspect=width/height;
        },
        draw(seconds:number,playing:boolean) {
            rooftopPose(camera,seconds);
            // Fences and ground markings are occluded during the approach and after landing.
            for(const zone of ground)zone.visible=seconds>3.6 && (seconds<13 || camera.aspect<1.2);
            const pulse=show.update(seconds,playing,camera);
            sky(seconds,pulse);
            flash.intensity=.1+1.1*pulse;
            light.intensity=.85+.28*pulse;
            renderer.render(scene,camera);
        }
    };
}
