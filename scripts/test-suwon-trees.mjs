// Run the real renderer in a headless WebGL 2 context with the bundled assets.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {build} from 'esbuild';
import {chromium} from 'playwright-core';

const code=(await build({
    stdin:{resolveDir:process.cwd(),contents:`
        import * as T from 'three';
        import {addGround} from './src/launcher/suwon-ground';
        import {addTrees} from './src/launcher/suwon-trees';
        window.check=async()=>{
            const scene=new T.Scene();
            const data=async kind=>(await fetch('suwon-'+kind+'.bin')).arrayBuffer();
            await addGround(scene,await data('terrain'));
            const trees=await addTrees(scene,await data('trees'));
            const renderer=new T.WebGLRenderer({preserveDrawingBuffer:true});
            renderer.setSize(720,405);
            const camera=new T.PerspectiveCamera(55,16/9,.28,52000);
            camera.position.set(14,23,-3);
            camera.lookAt(0,4,60);
            const sun=new T.DirectionalLight(0xffcc99,2);
            sun.position.set(-1,2,.4);
            scene.add(new T.HemisphereLight(0xc4deff,0xc98040,1),sun);
            const draw=seconds=>{
                trees(seconds,camera);
                renderer.render(scene,camera);
                return renderer.domElement.toDataURL();
            };
            const first=draw(0),second=draw(2),reset=draw(0);
            const canopy=scene.getObjectByName('한봄고 식재와 수원 숲');
            const counts={},centers=[];
            const matrix=new T.Matrix4(),point=new T.Vector3();
            for(const mesh of canopy.children){
                if(!mesh.instanceColor)continue;
                counts[mesh.name]=(counts[mesh.name]||0)+mesh.count;
                if(mesh.name!=='본관 조경수')continue;
                for(let i=0;i<mesh.count;i++){
                    mesh.getMatrixAt(i,matrix);
                    point.setFromMatrixPosition(matrix).applyMatrix4(mesh.matrixWorld);
                    centers.push(point.toArray());
                }
            }
            const map=scene.getObjectByName('수원 지형과 경기 남부의 능선').material.uniforms.forest.value;
            const size=[map.image.width,map.image.height];
            const error=renderer.getContext().getError();
            renderer.dispose();
            return {counts,centers,size,error,wind:first!==second,repeat:first===reset&&first.length>10000};
        };
    `},bundle:true,write:false,format:'iife'
})).outputFiles[0].text;
const browser=await chromium.launch({
    executablePath:process.env.CHROMIUM||'/usr/bin/chromium',
    args:['--enable-unsafe-swiftshader','--disable-dev-shm-usage'],
});
try{
    const page=await browser.newPage();
    const errors=[];
    page.on('console',message=>{if(message.type()==='error')errors.push(message.text())});
    await page.route('https://trees.test/**',route=>{
        const file=new URL(route.request().url()).pathname.slice(1);
        if(!file)return route.fulfill({body:'<link rel="icon" href="data:,">',contentType:'text/html'});
        if(!['suwon-terrain.bin','suwon-trees.bin'].includes(file))return route.abort();
        return route.fulfill({body:readFileSync('site/assets/winter/'+file)});
    });
    await page.goto('https://trees.test/');
    await page.addScriptTag({content:code});
    const result=await page.evaluate(()=>window.check());
    assert.deepEqual(errors,[]);
    assert.equal(result.error,0);
    assert.deepEqual(result.size,[2048,2048]);
    assert.deepEqual(result.counts,{
        '나무 근경':71,'남측 지주목':8,'남측 생울타리':100,
        '본관 조경수':9,'본관 낮은 관목':125,'나무 원경':11639,
    });
    assert.equal(result.centers.filter(([x,y,z])=>Math.abs(x)>6.5&&Math.abs(y-.681)<.001&&z>2&&z<3).length,8);
    assert.ok(result.wind&&result.repeat);
    console.log('Tree instances, campus alignment, forest coverage and wind passed.',result.counts);
}finally{
    await browser.close();
}
