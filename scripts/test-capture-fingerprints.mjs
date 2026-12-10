import fs from 'node:fs';
import assert from 'node:assert/strict';
import {screenFingerprints} from './capture-fingerprints.mjs';
const base=screenFingerprints();
const changed=(file,from,to)=>{
 const source=fs.readFileSync(file,'utf8');assert(source.includes(from),'missing test anchor '+from);
 const next=screenFingerprints(p=>p===file?Buffer.from(source.replace(from,to)):fs.readFileSync(p));
 return next.filter((p,i)=>p.fingerprint!==base[i].fingerprint).map(p=>p.key);
};
assert.equal(base.length,14);
assert.deepEqual(base.filter(p=>p.id==='kiosk').map(p=>p.screen),['configure','options','review','complete']);
assert.deepEqual(changed('pages/kiosk-01.tsx','title="선택한 내용을 확인해 주세요"','title="선택 내용을 다시 확인해 주세요"'),['kiosk:0:review']);
assert.deepEqual(changed('src/harugyeol/app.tsx',"h('h2',null,'식단 기록'),h('div',{className:'form'}","h('h2',null,'식단 입력'),h('div',{className:'form'}"),['harugyeol:0:meal']);
assert.deepEqual(changed('site/assets/kiosk.css','.train-option{','.train-option{outline-offset:2px;'),['kiosk:0:options']);
const shared=changed('src/kiosk/model.ts','fare: 4200','fare: 4300');
assert.equal(shared.length,4);assert(shared.every(x=>x.startsWith('kiosk:')));
const route=changed('scripts/capture-kiosk-fixture.mjs',"destination:'dongdaegu'","destination:'busan'");
assert.deepEqual(route,base.filter(p=>p.id==='kiosk').map(p=>p.key));
console.log('Capture fingerprint tests: screen-local source and CSS, shared app model, normal journey scope.');
