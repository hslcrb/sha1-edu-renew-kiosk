import * as THREE from 'three';
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js';
import {rooftopPose} from './rooftop-camera';
import {addCity} from './rooftop-city';
import {createRooftopFireworks} from './rooftop-fireworks';

import {CAMPUS_FILE} from './rooftop-config';
import {addGround} from './suwon-ground';
import {addTrees} from './suwon-trees';
import {setupExtras} from './suwon-extras';

async function readAsset(name:string,signal:AbortSignal) {
    for(let attempt=0;;attempt++){
        signal.throwIfAborted();
        try{
            const response=await fetch('/assets/winter/'+name,{
                signal:AbortSignal.any ? AbortSignal.any([signal,AbortSignal.timeout(9000)]) : signal,
                cache:attempt?'reload':'default'
            });
            if(!response.ok)throw Error(name+' '+response.status);
            return await response.arrayBuffer();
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
    const camera=new THREE.PerspectiveCamera(54,1,.28,52000);
    const loader=new GLTFLoader();
    const model=async(name:string)=>(await loader.parseAsync(await readAsset(name,signal),'/assets/winter/')).scene;
    const [school,landmarks,buildings,terrain,trees,streets,extras]=await Promise.all([
        model(CAMPUS_FILE),model('suwon-landmarks.glb'),
        readAsset('suwon-buildings.bin',signal),readAsset('suwon-terrain.bin',signal),
        readAsset('suwon-trees.bin',signal),model('suwon-streets.glb'),model('suwon-extras.glb'),
    ]);
    scene.add(school,landmarks,streets,extras);
    await addGround(scene,terrain);
    const sway=await addTrees(scene,trees);
    const drive=setupExtras(extras);
    const field=school.children.filter(node=>/^(Campus|Metalwork)(Court|Field|East)$/.test(node.name));
    const disposeScene=()=>{
        scene.traverse(node=>{
            if(!(node instanceof THREE.Mesh || node instanceof THREE.Points))return;
            node.geometry.dispose();
            for(const material of Array.isArray(node.material)?node.material:[node.material]){
                for(const value of Object.values(material))if(value instanceof THREE.Texture)value.dispose();
                if(material instanceof THREE.ShaderMaterial){
                    for(const uniform of Object.values(material.uniforms)){
                        if(uniform.value instanceof THREE.Texture)uniform.value.dispose();
                    }
                }
                material.dispose();
            }
            if(node instanceof THREE.InstancedMesh)node.dispose();
        });
        scene.clear();
    };
    if(signal.aborted){disposeScene();signal.throwIfAborted()}
    const renderer=new THREE.WebGLRenderer({canvas,context,alpha:false});
    // The sun stays fixed throughout this shot. Capture a single shadow
    // map for the campus so that the trees and rooftop equipment sit on
    // the ground without paying for a second render on every frame.
    renderer.shadowMap.enabled=true;
    renderer.shadowMap.type=THREE.PCFShadowMap;
    renderer.shadowMap.autoUpdate=false;
    renderer.shadowMap.needsUpdate=true;
    scene.traverse(node=>{
        if(!(node instanceof THREE.Mesh))return;
        node.receiveShadow=true;
        node.castShadow=node.parent===school||node.parent===landmarks||
            (node instanceof THREE.InstancedMesh&&node.count<500);
    });
    const sky=addCity(scene,buildings);
    const moon=new THREE.DirectionalLight(0x9ac6ed,1.25);
    moon.position.set(-110,105,70);
    moon.castShadow=true;
    moon.shadow.mapSize.set(1536,1536);
    Object.assign(moon.shadow.camera,{left:-95,right:95,bottom:-95,top:95,near:5,far:330});
    moon.shadow.normalBias=.045;
    moon.shadow.bias=-.00028;
    moon.shadow.intensity=.78;
    const light=new THREE.HemisphereLight(0xffe1bc,0x935540,.93);
    const rim=new THREE.DirectionalLight(0xff8952,1.56);
    rim.position.set(8,2,-8);
    const flash=new THREE.DirectionalLight(0xffb987,.32);
    flash.position.set(3,6,11);
    scene.add(moon,light,rim,flash);
    const show=createRooftopFireworks(scene);
    signal.addEventListener('abort',()=>{
        show.dispose();
        moon.shadow.dispose();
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
            // Keep all casters on the first pass, then omit the field only while
            // the roof or the building itself occludes it on this camera track.
            for(const zone of field)zone.visible=renderer.shadowMap.needsUpdate||
                (seconds>3.6 && (seconds<13 || camera.aspect<1.2));
            sway(seconds,camera);
            drive(seconds);
            const pulse=show.update(seconds,playing,camera);
            sky(seconds,pulse);
            flash.intensity=.1+1.1*pulse;
            light.intensity=.85+.28*pulse;
            renderer.render(scene,camera);
        }
    };
}
