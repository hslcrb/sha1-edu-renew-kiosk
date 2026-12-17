import {test} from 'node:test';
import assert from 'node:assert/strict';
import {build} from 'esbuild';
import {identify,renderDocument} from './document-markdown.mjs';

const file='docs/development/2026-12-17-test.md';
const peer='docs/development/2026-12-11-old.md';
const image='docs/images/snow.png';
const ref='a'.repeat(40);
function render(input){
  const context={file,files:new Set([file,peer,image,'src/catalog.ts']),ref,assets:new Set(),published:new Map([[peer,{href:'/journal/2026-12-11-old'}]])};
  return renderDocument('# 2026-12-17 · 시험 원고\n\n'+input,context);
}

test('publication scope and stable identifiers',()=>{
  assert.equal(identify(file).slug,'2026-12-17-test');
  assert.equal(identify('docs/decisions/0007-journal.md').kind,'docs');
  for(const other of ['AGENTS.md','.tmp/test.md','docs/report/README.md','local-chats/chat.md','docs/prompts/example.md','docs/development/private/notes.md','skills/example/SKILL.md']){
    assert.equal(identify(other),null);
  }
  assert.throws(()=>identify('docs/development/2026-02-31-invalid.md'));
  assert.throws(()=>identify('docs/development/no-date.md'));
  assert.throws(()=>render('# second heading'));
});
test('Korean section links, tables, Markdown references and media',()=>{
  const {html,title,headings}=render('## 같은 제목\n\n[이전](2026-12-11-old.md#test) [소스](../../src/catalog.ts)\n\n## 같은 제목\n\n![설경](../images/snow.png)\n\n| 항목 | 값 |\n| --- | --- |\n|1|2|');
  assert.equal(title,'시험 원고');
  assert.deepEqual(headings.map(h=>h.id),['같은-제목','같은-제목-1']);
  assert.match(html,/<table>/);
  assert(html.includes('href="/journal/2026-12-11-old#test"'));
  assert(html.includes('/blob/'+ref+'/src/catalog.ts'));
  assert(html.includes('src="/docs/figures/images/snow.png"'));
});
test('escape raw input and reject missing files, path escapes and remote images',()=>{
  const {html,text}=render('<script>alert(1)</script>\n\n[bad](javascript:alert) 12345_식단');
  assert(!html.includes('<script>'));
  assert(!html.includes('href="javascript:'));
  assert(!text.includes('12345_식단'));
  for(const target of ['not-present.md','../../../src/catalog.ts','//other.example.org','https://u:p@example.org']){
    assert.throws(()=>render('[bad]('+target+')'));
  }
  assert.throws(()=>render('![external](https://example.org/photo.png)'));
});
test('journal, docs and showroom stay out of the live project list',async()=>{
  const {outputFiles:[mod]}=await build({entryPoints:['src/catalog.ts'],format:'esm',write:false});
  const {catalogFromTree}=await import('data:text/javascript;base64,'+Buffer.from(mod.contents).toString('base64'));
  const tree=['pages/index.tsx','pages/journal/index.tsx','pages/journal/[slug].tsx','pages/docs/index.tsx','pages/docs/[slug].tsx','pages/showroom/kiosk.tsx','pages/harugyeol/index.tsx','pages/harugyeol/stage-1.tsx','pages/kiosk-01.tsx'].map(path=>({path,type:'blob'}));
  assert.deepEqual(catalogFromTree({tree,truncated:false}).map(e=>e.id),['kiosk','harugyeol']);
});
