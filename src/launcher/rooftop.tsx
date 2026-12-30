import {useEffect,useRef} from 'react';
import {simpleShow} from './new-year';
import type {mountRooftop} from './rooftop-scene';
import {CAMPUS_FILE,INTRO_SECONDS} from './rooftop-config';

type Props={paused:boolean; intro:boolean; replay:number; finish:()=>void};
type Mode='waiting'|'live'|'film'|'sky';

// A single clock drives the camera, both captions and the handoff to the exhibition.
// Never reset the GL scene on a tab switch, a pause, or a replay.
export function Rooftop({paused,intro,replay,finish}:Props){
    const root=useRef<HTMLDivElement>(null);
    const state=useRef({paused,intro,replay});
    const wake=useRef(()=>{});
    useEffect(()=>{
        state.current={paused,intro,replay};
        wake.current();
    },[paused,intro,replay]);
    useEffect(()=>{
        const box=root.current;
        const canvas=box.querySelector('canvas');
        const film=box.querySelector('video');
        const sky=box.querySelector<HTMLCanvasElement>('.roof-sky');
        const captions=box.querySelectorAll('p');
        const effects=new AbortController(), gpu=new AbortController();
        const {signal}=effects;
        const backup=simpleShow(sky,signal);
        let mode:Mode='waiting', scene:Awaited<ReturnType<typeof mountRooftop>>;
        let frame=0,last=0,seconds=0,run=0,slow=0,quality=1,stalled=0;
        let timer=0,finished=false,loadingTime=0;
        function resize(){
            const w=box.clientWidth,h=box.clientHeight;
            const scale=quality*Math.min(devicePixelRatio||1,1.6,Math.sqrt(1850000/(w*h)));
            if(w===0||h===0)return;
            scene?.size(Math.round(w*scale),Math.round(h*scale));
            sky.width=Math.round(w*Math.min(1,scale));
            sky.height=Math.round(h*Math.min(1,scale));
            start();
        }
        function switchTo(next:Mode){
            mode=next;
            box.dataset.renderer=mode;
            last=stalled=0;
        }
        function useSky(){
            if(signal.aborted)return;
            film.pause();
            switchTo('sky');
            start();
        }
        function playFilm(){
            if(signal.aborted||mode!=='film'||state.current.paused)return;
            film.play().catch(()=>{if(mode==='film'&&!state.current.paused)useSky()});
        }
        function fallback(){
            if(signal.aborted||mode==='sky'||mode==='film')return;
            window.clearTimeout(timer);
            scene=undefined;
            gpu.abort();
            if(!state.current.intro||!film.canPlayType('video/mp4'))return useSky();
            switchTo('film');
            if(!film.hasAttribute('src'))film.src='/assets/winter/hanbom-intro.mp4?v=e6d1d7e4';
            film.currentTime=seconds;
            playFilm();
            start();
        }
        function tick(now:number){
            frame=0;
            const {paused,intro}=state.current;
            if(signal.aborted)return;
            const dt=last?Math.max(0,(now-last)/1000):0;
            if(!paused&&last&&dt<1/48){
                frame=requestAnimationFrame(tick);
                return;
            }
            last=now;
            if(mode==='waiting'){
                // Start moving on the first paint, even while the campus and city
                // are still on the wire. Save both titles for the actual shot.
                loadingTime+=paused?0:Math.min(.18,dt);
                backup?.({time:loadingTime,x:0,y:0,scroll:0,closeup:0,day:false});
                if(!paused)frame=requestAnimationFrame(tick);
                return;
            }
            if(!intro&&seconds<INTRO_SECONDS)seconds=18;
            if(mode==='film'){
                if(!intro||film.ended){
                    seconds=Math.max(INTRO_SECONDS,seconds);
                    return useSky();
                }
                if(!paused){
                    stalled=film.currentTime>seconds+.001?0:stalled+dt;
                    if(stalled>2.8)return useSky();
                    seconds=film.currentTime;
                }
            }else if(!paused){
                seconds+=Math.min(dt,.22);
            }
            if(mode==='live'){
                try {
                    if(dt>.09&&!paused)slow++;
                    else slow=Math.max(0,slow-1);
                    if(slow>=5){
                        if(quality<.65)return fallback();
                        quality*=.62;
                        slow=0;
                        resize();
                        return;
                    }
                    scene.draw(seconds,!paused);
                }catch{return fallback()}
            }else if(mode==='sky'){
                backup?.({time:seconds,x:0,y:0,scroll:0,closeup:0,day:false});
            }
            if(intro){
                captions.forEach((p,i)=>{
                    const begin=i?9.35:.65,end=i?15.35:4.5;
                    const alpha=Math.max(0,Math.min(1,(seconds-begin)/1.25,(end-seconds)/.94));
                    p.style.opacity=String(alpha*alpha*(3-2*alpha));
                    p.style.translate='0 '+Math.max(0,1-(seconds-begin)/3)*10+'px';
                });
                if(seconds>=INTRO_SECONDS&&!finished){finished=true;finish()}
            }
            if(!paused)frame=requestAnimationFrame(tick);
        }
        function start(){
            cancelAnimationFrame(frame);
            last=0;
            if(!signal.aborted)frame=requestAnimationFrame(tick);
        }
        wake.current=()=>{
            if(run!==state.current.replay){
                run=state.current.replay;
                seconds=0;
                finished=false;
                captions.forEach(p=>p.style.opacity='0');
                if(mode==='sky'){switchTo('waiting');fallback()}
                else if(mode==='film')film.currentTime=0;
            }
            if(mode==='film'){
                if(state.current.paused)film.pause();
                else if(film.paused)playFilm();
            }
            start();
        };
        film.addEventListener('error',useSky,{signal});
        canvas.addEventListener('webglcontextlost',fallback,{signal});
        const observer=new ResizeObserver(resize);
        observer.observe(box);
        resize();
        async function prepare(){
            const gl=canvas.getContext('webgl2',{alpha:false,antialias:false,powerPreference:'high-performance'});
            const debug=gl?.getExtension('WEBGL_debug_renderer_info');
            if(!gl||debug&&/SwiftShader|llvmpipe|Software Rasterizer/i.test(gl.getParameter(debug.UNMASKED_RENDERER_WEBGL))){
                return fallback();
            }
            // Only accelerated viewers need the 3D model. Fetch it concurrently
            // with the renderer instead of competing with the software fallback.
            const link=document.createElement('link');
            link.rel='preload';link.as='fetch';link.crossOrigin='anonymous';
            link.href='/assets/winter/'+CAMPUS_FILE;
            document.head.append(link);
            gpu.signal.addEventListener('abort',()=>link.remove(),{once:true});
            timer=window.setTimeout(fallback,4000);
            const {mountRooftop}=await import('./rooftop-scene');
            if(gpu.signal.aborted)return;
            const loaded=await mountRooftop(canvas,gpu.signal);
            if(gpu.signal.aborted)return;
            window.clearTimeout(timer);
            scene=loaded;
            switchTo('live');
            resize();
        }
        prepare().catch(fallback);
        return ()=>{
            wake.current=()=>{};
            effects.abort();
            gpu.abort();
            window.clearTimeout(timer);
            cancelAnimationFrame(frame);
            observer.disconnect();
            film.pause();
            film.removeAttribute('src');
            film.load();
        };
    },[finish]);

    return <div className="rooftop" ref={root} data-renderer="waiting" aria-hidden={!intro}>
        <canvas className="roof-live" aria-hidden="true"/>
        <video playsInline muted preload="none" disablePictureInPicture aria-hidden="true"/>
        <canvas className="roof-sky" aria-hidden="true"/>
        <p>우리의 빛나는 <span>청춘을 위하여</span></p>
        <p>지나감에 안녕 <span>새로움에 활짝</span></p>
    </div>;
}
