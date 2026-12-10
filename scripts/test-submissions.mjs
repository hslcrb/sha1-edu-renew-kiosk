import assert from 'node:assert/strict';
import {submissionFilename,submissionEntries,submissionFor} from '../src/submissions.mjs';
assert.equal(submissionFilename('30213','키오스크기차발매기',0),'30213_키오스크기차발매기_v0.html');
assert.equal(submissionFilename('30213','식단운동기록앱',2),'30213_식단운동기록앱_v2.html');
assert.throws(()=>submissionFilename('bad','앱',0));
assert.throws(()=>submissionFilename('30213','../앱',0));
assert.throws(()=>submissionFilename('30213','앱',-1));
const entries=submissionEntries();
assert.equal(entries.length,3);
for(const entry of entries){
 assert.equal(decodeURIComponent(entry.href.split('/').at(-1)),entry.filename);
 assert.equal(submissionFor(entry.id,entry.stagePath).filename,entry.filename);
}
assert.equal(submissionFor('harugyeol','harugyeol/index.html').version,1);
assert.equal(submissionFor('unknown','unknown.html'),undefined);
console.log('Submission naming convention checks passed.');
