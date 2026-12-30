import MarkdownIt from 'markdown-it';
import {posix as path} from 'node:path';
import {ORIGINS} from '../src/domains.mjs';

export const repository='https://github.com/hslcrb/sha1-edu-renew-kiosk';
export const urlPath=key=>key.split('/').map(encodeURIComponent).join('/');
const rootNames=['GOVERNANCE.md','THIRD_PARTY_NOTICES.md','CONTRIBUTING.md','CODING_CONSTITUTION.md'];
const folders={project:'기획',decisions:'설계 결정',brand:'브랜드',validation:'검증',screens:'검증'};
const artwork=/^docs\/(?:images|screens)\/[^\\]+?\.(?:png|jpe?g|webp|avif|gif)$/i;
export function identify(file){
  const match=file.match(/^docs\/development\/(\d{4}-\d\d-\d\d)-([a-z0-9]+(?:-[a-z0-9]+)*)\.md$/);
  if(match){
    const [,date,part]=match;
    if(!Number.isFinite(Date.parse(date))||new Date(date).toISOString().slice(0,10)!==date)
      throw Error('Invalid publication date '+file);
    const topic=/clinic/.test(part)?'바로봄':/harugyeol/.test(part)?'하루결':/kiosk|korail|prototype|preparation/.test(part)?'키오스크':
      /winter|night-train|carousel|christmas|launcher|theme|hanbom-mark/.test(part)?'전시 디자인':'개발과 배포';
    return {kind:'journal',slug:date+'-'+part,topic,date};
  }
  if(/^docs\/development\/[^/]+\.md$/i.test(file))
    throw Error('Expected YYYY-MM-DD-lowercase-slug.md for '+file);
  if(rootNames.includes(file))return {kind:'docs',slug:file.slice(0,-3).toLowerCase().replaceAll('_','-'),topic:'운영'};
  const spec=file.match(/^docs\/(project|brand|decisions|validation|screens)\/([a-z0-9_-]+)\.md$/i);
  if(spec && folders[spec[1]])return {kind:'docs',slug:(spec[1]+'-'+spec[2]).toLowerCase(),topic:folders[spec[1]]};
  return null;
}
export function redact(s){
  return s.replace(/\b\d{5}_(?=[가-힣])/g,'학번_').replace(/hslcrb\/iris-the-private/gi,'아이리스 원본');
}
const md=new MarkdownIt({html:false,linkify:false,typographer:false});
const plain=tokens=>tokens.map(t=>t.type==='image'?t.content:t.children?plain(t.children):['text','code_inline','code_block','fence'].includes(t.type)?t.content:' ').join('').replace(/\s+/g,' ').trim();

function resolveLink(src,image,ctx){
  const {file,files,ref,published,assets}=ctx;
  const fail=()=>{throw Error('Invalid document reference in '+file+' to '+src)};
  if(!src||/^(\/\/|\\)|[\x00-\x1f]/.test(src))fail();
  if(/^[a-z][a-z0-9.+-]*:/i.test(src)){
    if(image||!/^https?:\/\//i.test(src))fail();
    const url=new URL(src);
    if(url.username||url.password)fail();
    return ORIGINS.includes(url.origin)&&url.pathname!=='/'&&!url.pathname.startsWith('//')?url.pathname+url.search+url.hash:url.href;
  }
  if(src.startsWith('#')&&!image)return src;
  const [,raw,suffix]=src.match(/^([^?#]*)(.*)$/);
  const name=decodeURIComponent(raw);
  if(/[\\\0]/.test(name)||name.startsWith('//'))fail();
  if(name.startsWith('/')&&!image)return src;
  const target=name.startsWith('/')?path.normalize(name.slice(1)):path.join(path.dirname(file),name);
  if(target==='..'||target.startsWith('../')||!files.has(target))fail();
  if(published.has(target)&&!image)return published.get(target).href+suffix;
  if(artwork.test(target)){
    assets.add(target);
    return '/docs/figures/'+urlPath(target.slice(5))+suffix;
  }
  if(image)fail();
  return repository+'/blob/'+ref+'/'+urlPath(target)+suffix;
}
export function renderDocument(source,ctx){
  const tokens=md.parse(redact(source).replace(/^\uFEFF/,''),{});
  if(tokens[0]?.type!=='heading_open'||tokens[0].tag!=='h1')throw Error('Missing opening H1 '+ctx.file);
  const title=plain(tokens[1].children).replace(/^\d{4}-\d\d-\d\d\s*(?:·\s*)?/,'');
  tokens.splice(0,3);
  if(!title||!tokens.length)throw Error('Empty document '+ctx.file);
  const headings=[],ids=new Set(),paragraphs=[];
  for(const [i,t] of tokens.entries()){
    if(t.type==='heading_open'){
      if(t.tag==='h1')throw Error('Use one H1 in '+ctx.file);
      const name=plain(tokens[i+1].children);
      const base=name.toLowerCase().replace(/[^\p{L}\p{N}\s_-]/gu,'').trim().replace(/\s+/g,'-')||'section';
      let id=base,n=0;
      while(ids.has(id))id=base+'-'+(++n);
      ids.add(id);
      t.attrSet('id',id);
      if(t.tag==='h2'||t.tag==='h3')headings.push({id,title:name,level:Number(t.tag[1])});
    }
    if(t.type==='paragraph_open')paragraphs.push(plain(tokens[i+1].children));
    for(const c of t.children||[]){
      if(c.type==='link_open')c.attrSet('href',resolveLink(c.attrGet('href'),false,ctx));
      if(c.type==='image'){
        c.attrSet('src',resolveLink(c.attrGet('src'),true,ctx));
        c.attrSet('loading','lazy');
      }
    }
  }
  const text=plain(tokens).replace(/\s+/g,' ').trim();
  const lead=paragraphs.find(s=>s.length>=24&&!/^(기준일|대상|2026[-.]|https?:|범위[ :])/.test(s))||text;
  const summary=lead.length>84?lead.slice(0,80).trimEnd()+'…':lead;
  const html=md.renderer.render(tokens,md.options,{}).replace(/<table>/g,'<div class="table-wrap" tabindex="0"><table>').replace(/<\/table>/g,'</table></div>');
  return {title,headings,summary,html,text,minutes:Math.max(1,Math.ceil(text.length/570))};
}
