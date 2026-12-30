import fs from 'node:fs';
import {createHash} from 'node:crypto';
import ts from 'typescript';
import postcss from 'postcss';
import {capturePlan,CAPTURE_REVISIONS,DOCUMENT_FIT} from '../src/capture-plan.mjs';
const defaultRead=file=>fs.readFileSync(file);
const hash=parts=>{const h=createHash('sha256');for(const part of parts){const b=Buffer.isBuffer(part)?part:Buffer.from(String(part));h.update(String(b.length)+':');h.update(b)}return h.digest('hex')};

// Narrow only known, screen-local selectors. Unknown selectors stay conservative.
const kioskClasses=['route-choice','route-place','destination-fieldset','station-grid','station-button','trip-options','date-input','counter','counter-button','field-label','field-note','selection-strip','train-list','train-option','train-name','train-tag','train-times','time-connector','arrival-label','train-price','review-ticket','ticket-route','ticket-details','ticket-total','review-note','success-detail','status-note'];
const haruClasses=['overview','rings','ring-wrap','ring','quick','dashboard','mini-grid','weight-glance','mealrow','add','chips','chip','weight-steps','formline','history-summary','screen-intro','metric','modern','simple','focus'];
function includesToken(text,token){return new RegExp('(?:^|[^A-Za-z0-9_-])'+token+'(?:$|[^A-Za-z0-9_-])').test(text)}
function cssFor(css,screen,version,isKiosk,source){
 const known=new Set(isKiosk?kioskClasses:haruClasses);
 const present=t=>!isKiosk&&t==='modern'?version!==0:!isKiosk&&t==='simple'?version===0:!isKiosk&&t==='focus'?screen!=='home':includesToken(source,t);
 const mayApply=selector=>{
  if(['\\','[',']','(',')'].some(c=>selector.includes(c)))return true;
  return selector.split(',').some(branch=>![...branch.matchAll(/\.([A-Za-z_][\w-]*)/g)].some(m=>known.has(m[1])&&!present(m[1])));
 };
 const pieces=[];
 function walk(nodes,context=[]){for(const n of nodes||[]){
  if(n.type==='comment')continue;
  if(n.type==='rule'){if(mayApply(n.selector))pieces.push([...context,n.toString()].join('\n'));continue}
  if(n.type==='atrule'&&['media','supports','layer','container'].includes(n.name)&&n.nodes){walk(n.nodes,[...context,'@'+n.name+' '+n.params]);continue}
  pieces.push([...context,n.toString()].join('\n'));
 }}
 walk(postcss.parse(css).nodes);return pieces;
}

export function screenFingerprints(read=defaultRead){
 const text=p=>String(read(p));
 const parse=(file)=>{const sf=ts.createSourceFile(file,text(file),ts.ScriptTarget.Latest,true,ts.ScriptKind.TSX);if(sf.parseDiagnostics.length)throw Error('Cannot parse capture source '+file);return sf};
 const main=(sf,name)=>{const f=sf.statements.find(s=>ts.isFunctionDeclaration(s)&&s.name?.text===name);if(!f?.body)throw Error('Missing capture component '+name);return f};
 const statement=(body,name)=>body.statements.find(s=>ts.isFunctionDeclaration(s)&&s.name?.text===name||ts.isVariableStatement(s)&&s.declarationList.declarations.some(d=>ts.isIdentifier(d.name)&&d.name.text===name));
 const declar=(s,name)=>s&&ts.isVariableStatement(s)?s.declarationList.declarations.find(d=>ts.isIdentifier(d.name)&&d.name.text===name):undefined;
 const kiosk=parse('pages/kiosk-01.tsx'),kf=main(kiosk,'Korail'),kc=statement(kf.body,'content'),ka=statement(kf.body,'actions');
 const ksw=kc?.body?.statements.find(ts.isSwitchStatement),kobj=declar(ka,'actions')?.initializer;
 if(!ksw||!kobj||!ts.isObjectLiteralExpression(kobj))throw Error('Kiosk capture structure changed');
 const kcommon=[...kiosk.statements.filter(s=>s!==kf),...kf.body.statements.filter(s=>s!==kc&&s!==ka)].map(n=>n.getText(kiosk));
 const haru=parse('src/harugyeol/app.tsx'),hf=main(haru,'HarugyeolApp'),hc=statement(hf.body,'contents'),expr=declar(hc,'contents')?.initializer;
 if(!expr)throw Error('Harugyeol contents missing');
 // Only known screen-local declarations may be omitted from a screen's dependency closure.
 // Unrecognized declarations and effects are shared conservatively.
 const localNames=new Set(['mealSelect','mealForm','exerciseForm','weightForm','summary','presetMoves','mealCard','moveCard','weightCard','jump','intro','history','home','basicMeal','basicMove','basicWeight','addMeal','addMove','addWeight']);
 const locals=new Map(),hcommon=[];
 const topLocalNames=new Set(['FOODS','ACTIVITIES','Ring']);
 for(const s of haru.statements){if(s===hf)continue;const n=ts.isFunctionDeclaration(s)?s.name?.text:ts.isVariableStatement(s)&&s.declarationList.declarations.length===1&&ts.isIdentifier(s.declarationList.declarations[0].name)?s.declarationList.declarations[0].name.text:undefined;if(n&&topLocalNames.has(n))locals.set(n,s);else hcommon.push(s)}
 for(const s of hf.body.statements){
  if(s===hc)continue;
  const n=ts.isFunctionDeclaration(s)?s.name?.text:ts.isVariableStatement(s)&&s.declarationList.declarations.length===1&&ts.isIdentifier(s.declarationList.declarations[0].name)?s.declarationList.declarations[0].name.text:undefined;
  if(n&&localNames.has(n))locals.set(n,s);else hcommon.push(s);
 }
 function select(node,screen,modern){
  while(ts.isParenthesizedExpression(node))node=node.expression;
  if(!ts.isConditionalExpression(node))return node;
  const cond=node.condition.getText(haru).replace(/\s+/g,'');
  let value;
  if(cond==='modern')value=modern;else if(cond==='!modern')value=!modern;
  else {const m=cond.match(/^view===['"]([^'"]+)['"]$/);if(m)value=screen===m[1]}
  // Unknown predicate: retain full subtree and dependencies, never guess.
  return value===undefined?node:select(value?node.whenTrue:node.whenFalse,screen,modern);
 }
 function localClosure(roots){
  const seen=new Set();
  function visit(n){if(ts.isIdentifier(n)&&locals.has(n.text)&&!seen.has(n.text)){seen.add(n.text);visit(locals.get(n.text))}ts.forEachChild(n,visit)}
  roots.forEach(visit);return [...seen].sort().map(n=>locals.get(n).getText(haru));
 }
 const pkg=JSON.parse(text('package.json'));
 // Actual bundled runtime and renderer settings affect every capture, not README or launcher.
 const global=hash([JSON.stringify(DOCUMENT_FIT),String(CAPTURE_REVISIONS.global),text('scripts/build-submissions.mjs'),text('scripts/capture-screens.mjs'),text('scripts/capture-fingerprints.mjs'),JSON.stringify({react:pkg.dependencies.react,reactDom:pkg.dependencies['react-dom'],esbuild:pkg.devDependencies.esbuild,chromium:pkg.devDependencies['@sparticuz/chromium'],typescript:pkg.devDependencies.typescript,postcss:pkg.devDependencies.postcss})]);
 const kioskShared=hash([...kcommon,read('src/kiosk/model.ts'),read('scripts/capture-kiosk-fixture.mjs'),read('site/assets/brand/koraillogo.svg'),read('site/assets/fonts/KORAIL2007.ttf'),read('out/assets/fonts/PretendardGOVVariable-1.3.9.woff2')]);
 const haruShared=hash([read('src/harugyeol/records.ts'),read('src/domain-link.ts'),read('src/domains.mjs'),...hcommon.map(n=>n.getText(haru)),read('out/assets/fonts/PretendardGOVVariable-1.3.8.woff2')]);
 // The new editions share one interaction model and illustrations, separate
 // from the archived stages. A change here should not invalidate v0 or v1.
 const experienceShared=hash([
  read('src/harugyeol/experience.tsx'),read('src/harugyeol/experience-art.tsx'),
  read('src/harugyeol/records.ts'),read('src/domain-link.ts'),read('src/domains.mjs'),
  read('site/assets/harugyeol-experience.css'),read('out/assets/fonts/PretendardGOVVariable-1.3.8.woff2')
 ]);
 const bundles=new Map();
 return capturePlan().map(p=>{
  let specific,shared,scope;
  if(p.id==='kiosk'){
   const c=ksw.caseBlock.clauses.find(c=>ts.isCaseClause(c)&&ts.isStringLiteral(c.expression)&&c.expression.text===p.screen);
   const a=kobj.properties.find(a=>a.name?.getText(kiosk).replace(/['"]/g,'')===p.screen);
   if(!c||!a)throw Error('Missing kiosk screen '+p.screen);
   specific=[c.getText(kiosk),a.getText(kiosk)];shared=kioskShared;scope=cssFor(text('site/assets/kiosk.css'),p.screen,p.version,true,[...kcommon,...specific].join('\n'));
  }else if(p.bundle==='experience'||p.bundle==='clinic'){
   // Include the actual per-edition bundle to catch indirect helper changes.
   if(!bundles.has(p.submissionFilename))bundles.set(p.submissionFilename,hash([read('out/submission/'+p.submissionFilename)]));
   shared=p.bundle==='clinic'?'clinic':experienceShared;specific=[p.initialRoute,bundles.get(p.submissionFilename)];scope=[];
  }else{
   const selected=select(expr,p.screen,p.version!==0);
   specific=[selected.getText(haru),...localClosure([...hcommon,selected]),read('pages/'+p.stagePath.replace(/\.html$/,'.tsx'))];shared=haruShared;scope=cssFor(text('site/assets/harugyeol-stage.css'),p.screen,p.version,false,[...hcommon.map(n=>n.getText(haru)),...specific].join('\n'));
  }
  const fingerprint=hash([global,shared,p.key,p.filename,JSON.stringify(CAPTURE_REVISIONS.apps[p.id]??0),JSON.stringify(CAPTURE_REVISIONS.versions[p.id+':'+p.version]??0),JSON.stringify(CAPTURE_REVISIONS.screens[p.key]??0),...specific,...scope]);
  return {...p,fingerprint};
 });
}
