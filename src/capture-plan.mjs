import {submissionEntries} from './submissions.mjs';
export const DOCUMENT_FIT=Object.freeze({width:336,height:264});
const journalScreens=Object.freeze(['home','meal','food','exercise','weight','history']);
export const CAPTURE_SCREENS=Object.freeze({
 'clinic:0':['welcome','slots','review','booked'],
 'clinic:1':['welcome','slots','review','booked','change','cancel'],
 kiosk:['configure','options','review','complete'],
 'harugyeol:0':['meal','exercise','weight','history'],
 'harugyeol:1':journalScreens,
 'harugyeol:2':journalScreens,
 'harugyeol:3':journalScreens
});
// Bump only a relevant scope for an intentional manual recapture.
export const CAPTURE_REVISIONS={global:1,apps:{kiosk:2,harugyeol:1},versions:{},screens:{}};
export function capturePlan(){
 return submissionEntries().flatMap(entry=>{
  const screens=CAPTURE_SCREENS[entry.id+':'+entry.version]||CAPTURE_SCREENS[entry.id];
  if(!screens)throw Error('Missing screen plan '+entry.id+':'+entry.version);
  return screens.map((screen,index)=>{
   const key=entry.id+':'+entry.version+':'+screen;
   const stem=entry.filename.replace(/\.html$/,'')+'_'+String(index+1).padStart(2,'0')+'-'+screen;
   return {...entry,submissionFilename:entry.filename,submissionHref:entry.href,key,screen,index:index+1,filename:stem+'.png',href:'/screenshots/'+encodeURIComponent(stem+'.png'),originalFilename:stem+'-original.png',originalHref:'/screenshots/'+encodeURIComponent(stem+'-original.png')};
  });
 });
}
