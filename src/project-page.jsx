import React, {useEffect} from 'react';
import Head from 'next/head';
import parse from 'html-react-parser';
import catalog from './generated-catalog.json';

export async function getStaticPaths() {
 return {paths:Object.keys(catalog).filter(k=>k!=='').map(k=>({params:{route:k.split('/')}})),fallback:false};
}
export async function getStaticProps({params}={}) {
 const key=(params?.route||[]).join('/');
 return {props:{page:catalog[key]}};
}
export default function ProjectPage({page}) {
 useEffect(()=>{
  let stopped=false;
  for(const [key,value] of Object.entries(page.bodyAttrs)) document.body.setAttribute(key,value);
  const scripts=[];
  (async()=>{
   for(const item of page.scripts){
    if(stopped) return;
    const el=document.createElement('script');
    for(const [key,value] of Object.entries(item.attrs)) if(key!=='defer'&&key!=='async') el.setAttribute(key,value);
    el.async=false;
    if(item.code) el.textContent=item.code;
    scripts.push(el);
    if(el.src||el.type==='module') await new Promise((resolve,reject)=>{el.onload=resolve;el.onerror=reject;document.body.appendChild(el);});
    else document.body.appendChild(el);
   }
  })().catch(error=>console.error('Project script load failed',error));
  return ()=>{stopped=true;scripts.forEach(el=>el.remove());};
 },[page]);
 return <><Head>{parse(page.head)}</Head><div style={{display:'contents'}} dangerouslySetInnerHTML={{__html:page.body}} /></>;
}
