import {partner} from './domains.mjs';
import {mergeDays,parseDays} from './harugyeol/records';

export const THEME='ax-hanbom:launcher-theme:v2';
const REV=THEME+':revision';
const themes=['light','dark','system','christmas'];
const channelName='hanbom-local-v1';
export type Key=typeof THEME|'harugyeol-stage-1'|'harugyeol-stage-2'|'harugyeol-stage-3'|'harugyeol-stage-4';
export type Status='local'|'pending'|'linked'|'blocked'|'error';
export type Link={save:(raw:string)=>void;close:()=>void};

function read(key:Key){
  const value=localStorage.getItem(key);
  if(key===THEME){
    const stamp=Number(localStorage.getItem(REV));
    return JSON.stringify({value:themes.includes(value)?value:null,stamp:Number.isSafeInteger(stamp)?stamp:0});
  }
  const raw=value??'{}';
  parseDays(raw);
  return raw;
}

function combine(key:Key,incoming:string){
  const current=read(key);
  if(key===THEME){
    const a=JSON.parse(current),b=JSON.parse(incoming);
    if(b&&themes.includes(b.value)&&Number.isSafeInteger(b.stamp)&&
      (!a.value||b.stamp>a.stamp||(b.stamp===a.stamp&&b.value>a.value))){
      localStorage.setItem(REV,String(b.stamp));
      localStorage.setItem(key,b.value);
    }
    return read(key);
  }
  const next=JSON.stringify(mergeDays(parseDays(current),parseDays(incoming)));
  if(next!==current)localStorage.setItem(key,next);
  return next;
}

// This entry point runs only in the tiny peer frame. Never grant access to
// arbitrary localStorage keys. Neither URL nor network requests carry records.
export function servePartner(){
  const expected=partner(location.origin);
  if(!expected||window===parent||parent!==top)return;
  window.addEventListener('message',event=>{
    if(event.source!==parent||event.data?.protocol!==channelName||event.ports.length!==1)return;
    // Some browsers report an IDN in Unicode, others in ASCII.
    try{if(new URL(event.origin).origin!==expected)return}catch{return}
    const key=event.data.key;
    if(key!==THEME&&key!=='harugyeol-stage-1'&&key!=='harugyeol-stage-2'&&key!=='harugyeol-stage-3'&&key!=='harugyeol-stage-4')return;
    const port=event.ports[0];
    port.onmessage=({data})=>{
      if(typeof data!=='string')return;
      try{port.postMessage(combine(key,data))}
      catch{port.postMessage(null)}
    };
  });
}

// Persist locally first. If the other host is blocked, the journal stays usable.
// An exact targetOrigin plus a private MessagePort binds replies to this frame.
export function connect(key:Key,apply:(value:string)=>void,status:(s:Status)=>void):Link {
  const peer=window===top?partner(location.origin):null;
  let frame:HTMLIFrameElement,port:MessagePort,timer:number;
  function display(raw:string){
    const value=key===THEME?JSON.parse(raw).value:raw;
    if(value!==null)apply(value);
  }
  function stop(){
    clearTimeout(timer);port?.close();port=undefined;
    frame?.remove();frame=undefined;
  }
  function unavailable(){stop();status('blocked')}
  function send(){
    try{if(port)port.postMessage(read(key))}
    catch{status('error')}
  }
  function link(){
    if(!peer)return;
    stop();
    status('pending');
    frame=document.createElement('iframe');
    frame.hidden=true;frame.tabIndex=-1;
    frame.title='같은 브라우저의 한봄 주소 연결';
    frame.referrerPolicy='no-referrer';
    frame.onload=()=>{
      port?.close();
      const pair=new MessageChannel();
      port=pair.port1;
      port.onmessage=({data})=>{
        clearTimeout(timer);
        if(typeof data!=='string'){unavailable();return}
        try{
          const merged=combine(key,data);
          display(merged);
          status('linked');
          if(merged!==data)send();
        }catch{status('error')}
      };
      frame.contentWindow.postMessage({protocol:channelName,key},peer,[pair.port2]);
      send();
    };
    timer=window.setTimeout(unavailable,7500);
    frame.src=peer+'/hanbom-local/';
    document.body.appendChild(frame);
  }
  function changed(event:StorageEvent){
    if(event.key!==key)return;
    try{display(read(key));send()}catch{status('error')}
  }
  function resume(){if(peer&&!frame)link();else send()}
  window.addEventListener('storage',changed);
  window.addEventListener('pageshow',resume);
  window.addEventListener('online',resume);
  link();
  return {
    save(raw:string){
      try{
        if(key===THEME){
          if(!themes.includes(raw))return;
          const old=JSON.parse(read(key));
          localStorage.setItem(REV,String(Math.max(Date.now(),old.stamp+1)));
          localStorage.setItem(key,raw);
        }else{
          const result=combine(key,raw);
          if(result!==raw)display(result);
        }
        send();
      }catch{status('error')}
    },
    close(){
      window.removeEventListener('storage',changed);
      window.removeEventListener('pageshow',resume);
      window.removeEventListener('online',resume);
      stop();
    }
  };
}
