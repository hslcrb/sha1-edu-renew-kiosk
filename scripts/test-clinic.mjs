import assert from 'node:assert/strict';
import {build} from 'esbuild';

const {outputFiles:[bundle]} = await build({
    entryPoints:['src/clinic/schedule.ts'], format:'esm', write:false
});
const {today,plus,earliest,available,valid} = await import('data:text/javascript;base64,'+Buffer.from(bundle.contents).toString('base64'));
const example=Date.parse('2026-12-30T09:04:00+09:00');
assert.deepEqual([0,1,2,3].map(dept=>earliest(example,dept).time),['09:30','09:30','11:30','10:30']);
const late = Date.parse('2026-12-31T16:59:00+09:00');
assert.equal(today(Date.parse('2026-12-31T15:00Z')), '2027-01-01');
assert.equal(plus('2028-02-28',1),'2028-02-29');
assert.equal(earliest(late,0).time, '17:00');
assert(!available(earliest(late,0),late+60000));
assert.equal(earliest(Date.parse('2027-01-02T13:00:00+09:00'),0).day,'2027-01-04');
for (let d=0;d<4;d++) {
    const v = earliest(late,d);
    assert(valid(v));
    assert(!valid({...v,day:'2027-02-30'}));
    assert(!available(v,late,v));
    assert.notDeepEqual(earliest(late,d,v.doctor,v),v);
}
console.log('Korean midnight, weekends, schedule changes, expired times and stored visit validation passed.');
