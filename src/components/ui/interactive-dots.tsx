'use client';

import {useEffect, useRef} from 'react';

export interface InteractiveDotsProps {
  backgroundColor?: string;
  /** Six-digit hex at the colored end of the gradient. */
  dotColor?: string;
  gridSpacing?: number;
  /** Multiplier for the ambient wave. */
  speed?: number;
  className?: string;
}

// Adapted from https://21st.dev/@uilayout.contact/components/dots-pattern
export function InteractiveDots({
  backgroundColor='#000', dotColor='#06aeff', gridSpacing, speed=1, className
}:InteractiveDotsProps = {}){
 const ref = useRef<HTMLCanvasElement>(null);
 useEffect(()=>{
  const canvas = ref.current;
  const host = canvas?.parentElement;
  const ctx = canvas?.getContext('2d');
  if (!canvas || !ctx || !host) return;

  const color = /^#[0-9a-f]{6}$/i.test(dotColor) ? dotColor : '#06aeff';
  const rgb = [1,3,5].map(i=>parseInt(color.slice(i,i+2),16));
  const rate = Number.isFinite(speed) ? Math.max(0,speed) : 1;
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  type Point = {x:number; y:number};
  const dots: (Point & {phase:number; edge:number})[] = [];
  let ripples: (Point & {time:number; intensity:number})[] = [];
  let mouse: Point | null = null;
  let strength = 0, inside = false, visible = false;
  let frame = 0, width = 0, height = 0, spacing = 0, last = 0;

  function point(e:PointerEvent, element:HTMLElement):Point {
    const rect = element.getBoundingClientRect();
    return {x:(e.clientX-rect.left)*width/rect.width,
            y:(e.clientY-rect.top)*height/rect.height};
  }
  const move = (e:PointerEvent) => {
    if (motion.matches || e.pointerType==='touch') return;
    mouse = point(e,host);
    inside = true;
  };
  const leave = () => { inside = false; };
  const press = (e:PointerEvent) => {
    if (motion.matches || e.button!==0 ||
        (e.target instanceof Element && e.target.closest('[data-dots-ignore],button,a,input,textarea,select'))) return;
    ripples = ripples.slice(-7);
    ripples.push({...point(e,host),time:performance.now(),intensity:2});
  };

  const draw = (now:number) => {
    const dt = Math.max(0,now-last);
    last = now;
    strength += (Number(inside)-strength)*(1-Math.exp(-dt/95));
    ripples = ripples.filter(r=>now-r.time<3000);
    ctx.globalAlpha = 1;
    ctx.fillStyle = backgroundColor;
    ctx.fillRect(0,0,width,height);
    const scale = spacing/30;
    const clock = now*rate;
    for (const {x,y,phase,edge} of dots) {
      const hover = mouse ? strength*Math.max(0,1-Math.hypot(x-mouse.x,y-mouse.y)/Math.min(150,width*.42)) : 0;
      let wave = 0;
      for (const r of ripples) {
        const age = Math.max(0,now-r.time)/3000;
        const distance = Math.hypot(x-r.x,y-r.y);
        const band = Math.abs(distance-age*300);
        wave += Math.max(0,1-band/60)*(1-age)*r.intensity;
      }
      const influence = hover+Math.min(2,wave);
      const t = clock*.0003;
      const sweep = x*.029+y*.021+Math.sin(y*.04-clock*.0006)-clock*.0019;
      const pulse = (.5+.5*Math.sin(sweep))**2;
      const radius = Math.min(spacing*.43,scale*(2+6*influence+.5*Math.sin(t+phase)+2.6*pulse));
      const white = .5+.5*Math.cos(sweep*.72+clock*.00035+influence*.6);
      ctx.globalAlpha = Math.min(1,.27+.4*influence+.1*Math.abs(Math.sin(t*.5+phase))+.56*pulse)*(.19+.81*edge);
      ctx.fillStyle = 'rgb('+Math.round(rgb[0]+(255-rgb[0])*white)+','+Math.round(rgb[1]+(255-rgb[1])*white)+','+Math.round(rgb[2]+(255-rgb[2])*white)+')';
      ctx.beginPath();
      ctx.arc(x,y,radius,0,Math.PI*2);
      ctx.fill();
    }
    if (visible && !motion.matches) frame=requestAnimationFrame(draw);
  };
  const refresh = () => {
    cancelAnimationFrame(frame);
    if (!visible || motion.matches) {
      mouse=null;
      inside=false;
      strength=0;
      ripples=[];
    }
    if (visible && dots.length) draw(motion.matches ? 0 : performance.now());
  };
  const resize = new ResizeObserver(()=>{
    width=canvas.clientWidth;
    height=canvas.clientHeight;
    const dpr=Math.min(devicePixelRatio||1,2);
    canvas.width=Math.round(width*dpr);
    canvas.height=Math.round(height*dpr);
    ctx.setTransform(dpr,0,0,dpr,0,0);
    spacing=gridSpacing && Number.isFinite(gridSpacing) ? Math.max(4,gridSpacing) : (width<100?7:14);
    dots.length=0;
    for(let x=spacing/2;x<width;x+=spacing){
      for(let y=spacing/2;y<height;y+=spacing){
        const edge=Math.min(1,((x/width-.5)*2)**4+((y/height-.5)*2.6)**4);
        dots.push({x,y,edge,phase:Math.random()*Math.PI*2});
      }
    }
    refresh();
  });
  const view=new IntersectionObserver(([entry])=>{
    visible=entry.isIntersecting;
    refresh();
  });
  resize.observe(canvas);
  view.observe(canvas);
  host.addEventListener('pointermove',move);
  host.addEventListener('pointerenter',move);
  host.addEventListener('pointerleave',leave);
  host.addEventListener('pointercancel',leave);
  host.addEventListener('pointerdown',press);
  motion.addEventListener('change',refresh);
  return ()=>{
    cancelAnimationFrame(frame);
    resize.disconnect();
    view.disconnect();
    host.removeEventListener('pointermove',move);
    host.removeEventListener('pointerenter',move);
    host.removeEventListener('pointerleave',leave);
    host.removeEventListener('pointercancel',leave);
    host.removeEventListener('pointerdown',press);
    motion.removeEventListener('change',refresh);
  };
 },[backgroundColor,dotColor,gridSpacing,speed]);
 return <canvas ref={ref} className={className} style={{position:"absolute",inset:0,width:"100%",height:"100%",pointerEvents:"none"}} aria-hidden="true"/>;
}

export default InteractiveDots;
