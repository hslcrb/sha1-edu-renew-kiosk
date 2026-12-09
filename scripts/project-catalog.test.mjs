import { test } from "node:test";
import assert from "node:assert/strict";
import { catalogFromPaths, catalogFromTree, foregroundFor, encodePath } from "../site/assets/project-catalog.mjs";

const paths = [
  "site/index.html",
  "site/kiosk-01.html",
  "site/harugyeol/stage-2.html",
  "site/harugyeol/stage-1.html",
  "site/assets/demo.html",
  "site/new-project/index.html",
  "site/new-project/stage-10.html",
  "site/new-project/stage-2.html",
  "site/new-project/assets/hidden.html",
  "site/.private/index.html",
  "site/404.html",
  "docs/index.html",
  "site/new-project/stage-2.html"
];
test("discovers folder projects and legacy flat files, filters assets and deduplicates", () => {
  const projects = catalogFromPaths(paths);
  assert.equal(projects.length, 3);
  assert.equal(projects[0].id, "kiosk");
  assert.deepEqual(projects.find(p=>p.id==="harugyeol").stages.map(s=>s.path), ["harugyeol/stage-1.html","harugyeol/stage-2.html"]);
  assert.deepEqual(projects.find(p=>p.id==="new-project").stages.map(s=>s.path), ["new-project/index.html","new-project/stage-2.html","new-project/stage-10.html"]);
});
test("known brand accents and readable foregrounds", () => {
  assert.equal(catalogFromPaths(paths).find(p=>p.id==="harugyeol").accent, "#05ad43");
  assert.equal(foregroundFor("#05ad43"),"#000000");
  assert.equal(foregroundFor("#005bac"),"#ffffff");
});
test("stable colors for new folders and safe URL encoding", () => {
  const [a] = catalogFromPaths(["site/new-project/index.html"]);
  const [b] = catalogFromPaths(["site/new-project/stage-2.html"]);
  assert.equal(a.accent,b.accent);
  assert.equal(encodePath("한글 #/stage 1.html"),"%ED%95%9C%EA%B8%80%20%23/stage%201.html");
});
test("only complete tree blob lists are authoritative", () => {
  assert.deepEqual(catalogFromTree({truncated:false,tree:[]}), []);
  assert.deepEqual(catalogFromTree({truncated:false,tree:[{type:"tree",path:"site/a.html"}]}), []);
  assert.throws(()=>catalogFromTree({truncated:true,tree:[]}));
  assert.throws(()=>catalogFromTree({tree:[]}));
});
test("filters malformed paths and handles inherited object keys", () => {
  assert.deepEqual(catalogFromPaths(["site/../x.html","site/a\\b.html","site/a/\u0000.html"]),[]);
  assert.equal(catalogFromPaths(["site/constructor/index.html"])[0].title,"constructor");
});

test("canonical Harugyeol landing is not an extra stage and alias is excluded",()=>{
  const projects=catalogFromPaths([...paths,"site/harugyeol/index.html","site/하루결/index.html"]);
  assert.equal(projects.length,3);
  const h=projects.find(p=>p.id==="harugyeol");
  assert.equal(h.landingPath,"harugyeol/index.html");
  assert.equal(h.stages.length,2);
});
