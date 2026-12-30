import {useEffect,useRef,useState} from 'react';
import {VillageSnow} from './village-snow';
import {ChristmasVillage} from './christmas-village';
import {prepareNewYear,simpleShow} from './new-year';
import {prepareScene, type Shot} from './diorama';

// Keep the landscape controls separate from the project's card carousel.
export const SCENE_PLAYER = false;
export const AUTO_ADVANCE = false;
export const scenes = [
  {key:'rooftop',title:'한봄고 옥상'},
  {key:'new-year',title:'새해 불꽃놀이'},
  {key:'meadow',title:'별이 내리는 언덕'},
  {key:'hanok',title:'한옥의 겨울밤'},
  {key:'ryokan',title:'눈 속의 료칸'},
  {key:'village',title:'크리스마스 마을'},
];

type Props={index:number; paused:boolean; day:boolean; snow:boolean};

function Landscape({name,paused,day}:{name:string;paused:boolean;day:boolean}){
  const ref=useRef<HTMLCanvasElement>(null);
  const simple=useRef<HTMLCanvasElement>(null);
  const [version,restore]=useState(0);
  const redraw=useRef(()=>{});
  const settings=useRef({paused,day});
  useEffect(()=>{settings.current={paused,day};redraw.current()},[paused,day]);
  useEffect(()=>{
    const canvas=ref.current!,hero=canvas.closest('section')!;
    const controller=new AbortController();
    const {signal}=controller;
    let render:((shot:Shot)=>void)|undefined;
    let backup:typeof render, stalls=0;
    let raf=0,inside=true,previous=0,t=0,x=0,y=0,px=0,py=0,scroll=0,closeup=0;
    let drag:number|undefined,origin=0,slowFrames=0,scale=1;
    function frame(now:number){
      raf=0;
      if(!inside||!(render||backup)||document.hidden||signal.aborted)return;
      const {paused,day}=settings.current;
      const dt=previous?Math.min(.18,(now-previous)*.001):0;
      if(!paused)raf=requestAnimationFrame(frame);
      if(previous&&dt<.025&&!paused)return;
      previous=now;
      if(!paused){
        t+=dt;
        // Bound the fill cost on high-DPI screens and software WebGL.
        if(render&&backup&&previous&&dt>.16&&++stalls>=5) {
          render=undefined;delete canvas.dataset.ready;
        }
        if(render&&dt>.085&&scale>.6&&++slowFrames>8){
          slowFrames=0;scale*=.75;resize();return;
        }
        const ease=1-Math.exp(-dt*3);
        closeup+=(Number(hero.dataset.watch==='true')-closeup)*(1-Math.exp(-dt*1.4));
        x+=(px-x)*ease;y+=(py-y)*ease;
        scroll+=(Math.min(1,Math.max(0,-hero.getBoundingClientRect().top/hero.clientHeight))-scroll)*ease;
      }
      const shot={x,y,scroll,closeup,time:t,day};
      if(render){
        try{
          render(shot);
          if(!canvas.dataset.ready)canvas.dataset.ready='true';
          return;
        }catch(e){
          console.warn('Scene renderer stopped',e);render=undefined;delete canvas.dataset.ready;
        }
      }
      if(backup&&simple.current){
        backup(shot);
        simple.current.dataset.active='true';
      }
    }
    function start(){
      cancelAnimationFrame(raf);
      previous=0;
      if(inside&&!document.hidden)raf=requestAnimationFrame(frame);
    }
    function resize(){
      const w=canvas.clientWidth,h=canvas.clientHeight;
      const ratio=scale*Math.min(devicePixelRatio||1,1.6,1920/Math.max(1,w),1450/Math.max(1,h));
      canvas.width=Math.max(1,Math.round(w*ratio));canvas.height=Math.max(1,Math.round(h*ratio));
      if(simple.current){
        simple.current.width=canvas.width;simple.current.height=canvas.height;
      }
      start();
    }
    const size=new ResizeObserver(resize);size.observe(canvas);
    const observer=new IntersectionObserver(([e])=>{inside=e.isIntersecting;start()});
    observer.observe(hero);
    const home=()=>{drag=undefined;px=py=0};
    hero.addEventListener('pointerdown',e=>{
      if((e.target as HTMLElement).closest('button,a,summary'))return;
      drag=e.clientX;origin=x;hero.setPointerCapture(e.pointerId);
    },{signal});
    hero.addEventListener('pointermove',e=>{
      if(drag!==undefined)px=Math.max(-2.7,Math.min(2.7,origin+5*(drag-e.clientX)/hero.clientWidth));
      else if(e.pointerType!=='touch')px=(e.clientX/hero.clientWidth-.5)*1.75;
      py=(e.clientY/hero.clientHeight-.5)*1.55;
    },{signal});
    for(const event of ['pointerleave','pointerup','pointercancel'])hero.addEventListener(event,home,{signal});
    document.addEventListener('visibilitychange',start,{signal});
    canvas.addEventListener('webglcontextlost',e=>{
      e.preventDefault();cancelAnimationFrame(raf);render=undefined;delete canvas.dataset.ready;start();
    },{signal});
    canvas.addEventListener('webglcontextrestored',()=>restore(v=>v+1),{signal});
    redraw.current=start;
    if(name==='new-year'){
      backup=simpleShow(simple.current,signal);
      resize();
    }
    (name==='new-year'?prepareNewYear(canvas,signal):prepareScene(canvas,name,signal)).then(draw=>{
      if(!signal.aborted){render=draw;resize()}
    }).catch(err=>{if(!signal.aborted)console.warn('Winter scene fallback',err)});
    return ()=>{
      controller.abort();cancelAnimationFrame(raf);size.disconnect();observer.disconnect();
      redraw.current=()=>{};
    };
  },[name,version]);
  return <>
    <canvas ref={ref} className="scene-depth"/>
    {name==='new-year'&&<canvas className="simple-show" ref={simple}/>}
    <img className="scene-poster" alt="" src={'/assets/winter/'+name+'.webp'}/>
  </>;
}

export function WinterScenes({index,paused,day,snow}:Props){
  const ref=useRef<HTMLDivElement>(null);
  // A sky tap launches a brief shower of starlight at the touch point.
  useEffect(()=>{
    const root=ref.current,hero=root.closest('section');
    const trails=new Set<HTMLElement>();
    function clear(){for(const el of trails)el.remove();trails.clear()}
    const spark=(event:PointerEvent)=>{
      if(scenes[index].key==='new-year'||paused||event.button!==0||(event.target as Element).closest('button,a'))return;
      const bounds=hero.getBoundingClientRect();
      if(event.clientY-bounds.top>bounds.height*.57)return;
      if(trails.size>25)clear();
      for(let i=0;i<9;i++){
        const el=document.createElement('i');
        const angle=i*2*Math.PI/9,r=i%2?38:68;
        el.className='spark';
        el.style.left=event.clientX-bounds.left+'px';
        el.style.top=event.clientY-bounds.top+'px';
        el.style.setProperty('--x',Math.cos(angle)*r+'px');
        el.style.setProperty('--y',Math.sin(angle)*r+16+'px');
        el.addEventListener('animationend',()=>{el.remove();trails.delete(el)},{once:true});
        root.appendChild(el);trails.add(el);
      }
    };
    hero.addEventListener('pointerdown',spark);
    return ()=>{hero.removeEventListener('pointerdown',spark);clear()};
  },[paused,index]);
  // Keep the outgoing canvas mounted through the dissolve. Recreating it
  // would discard its exact camera pose and fetch the old GLB a second time.
  const [shots,setShots]=useState({current:index,leaving:-1});
  if(shots.current!==index)setShots({current:index,leaving:shots.current});
  const {leaving}=shots;
  useEffect(()=>{
    if(leaving<0)return;
    const timer=setTimeout(()=>setShots({current:index,leaving:-1}),1150);
    return ()=>clearTimeout(timer);
  },[index,leaving]);
  return <div ref={ref} className="winter-scenes" aria-hidden="true">
    <div className="heavens">
      <div className="star-field"/><div className="luna"/>
      {[[9,28],[17,19],[67,9],[87,39],[7,43],[23,41],[93,15],[74,36],[14,33],[35,7],[96,27],[21,13]].map(([x,y],i)=>
        <i key={i} style={{left:x+'%',top:y+'%',width:5+i*13%10,animationDelay:-i*.66+'s'}}/>)}
      <div className="meteor"/>
    </div>
    {scenes.map(({key},i)=>i===index||i===leaving?
      <div key={key} className={'landscape '+key+(i===index?' present':' leaving')}>
        {key==='village'?<ChristmasVillage snowing={false}/>:<Landscape name={key} paused={paused||i!==index} day={day}/>}
      </div>:null)}
    <div className="vignette"/>
    {snow&&scenes[index].key!=='new-year'&&<VillageSnow sceneRef={ref} paused={paused}/>}
  </div>;
}
