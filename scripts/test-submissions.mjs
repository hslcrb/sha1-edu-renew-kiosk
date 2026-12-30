import assert from 'node:assert/strict';
import {submissionFilename,submissionEntries,submissionFor} from '../src/submissions.mjs';
assert.equal(submissionFilename('30213','키오스크기차발매기',0),'30213_키오스크기차발매기_v0.html');
assert.equal(submissionFilename('30213','식단운동기록앱',2),'30213_식단운동기록앱_v2.html');
assert.throws(()=>submissionFilename('bad','앱',0));
assert.throws(()=>submissionFilename('30213','../앱',0));
assert.throws(()=>submissionFilename('30213','앱',-1));
const entries=submissionEntries();
assert.equal(entries.length,7);
assert.equal(submissionFor('clinic','clinic/index.html').version,1);
assert.deepEqual(entries.filter(e=>e.id==='harugyeol').map(e=>e.version),[0,1,2,3]);
for(const v of [2,3]){
 const entry=submissionFor('harugyeol','harugyeol/stage-'+(v+1)+'.html');
 assert.equal(entry.version,v);
 assert.equal(entry.initialRoute,'stage-'+(v+1));
 assert.equal(entry.bundle,'experience');
 assert.equal(entry.filename,'30213_식단운동기록앱_v'+v+'.html');
}
for(const entry of entries){
 assert.equal(decodeURIComponent(entry.href.split('/').at(-1)),entry.filename);
 assert.equal(submissionFor(entry.id,entry.stagePath).filename,entry.filename);
}
assert.equal(submissionFor('harugyeol','harugyeol/index.html').version,3);
assert.equal(submissionFor('unknown','unknown.html'),undefined);
console.log('Submission naming convention checks passed.');
