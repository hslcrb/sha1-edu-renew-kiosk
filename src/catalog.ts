type Project = {key:string;id:string;title:string;description:string;accent:string;sourcePath:string;isFolder:boolean;stages:{path:string;label:string}[];landingPath?:string};
type Metadata = {title:string;description:string;accent:string;landingPath?:string;labels:Record<string,string>};
export const harugyeolLabels = ['초기안','디자인 개선','편의 개선','완성본'];
const metadata:Record<string,Metadata> = {
  "clinic": {
    title: "바로봄",
    description: "병원 진료 시간을 고르고, 예약을 확인하거나 변경하는 모의 예약 앱.",
    accent: "#00b4a4",
    labels: {"clinic/first.html":"v0 · 초기안", "clinic/index.html":"v1 · 디자인 개선"}
  },
  "kiosk": {
    "title": "다음역, 수원",
    "description": "코레일 승차권 키오스크",
    "accent": "#005bac",
    "labels": {
      "kiosk-01.html": "한눈에 고르는 승차권"
    }
  },
  "harugyeol": {
    "title": "하루결",
    "description": "식단·운동 기록 앱",
    "accent": "#05ad43",
    "landingPath": "harugyeol/index.html",
    "labels": Object.fromEntries(harugyeolLabels.map((label,version)=>[
      'harugyeol/stage-'+(version+1)+'.html', 'v'+version+' · '+label
    ]))
  }
};
const palette = ["#8b5cf6","#0f766e","#b45309","#be185d","#2563eb","#475569","#087f5b","#b91c1c"];
const excluded = new Set(["assets","static","public","node_modules","docs","journal","scripts","tests","fonts","images","img","css","js","_next","dist","build","showroom"]);

function displayName(value:string) {
  return value.replace(/[-_]+/g," ").trim() || value;
}

function stageName(path:string) {
  const name=path.split("/").at(-1).replace(/\.html?$/i,"");
  if(name==="index") return "프로젝트 열기";
  const stage=name.match(/^(?:stage|step|kiosk)[-_]?(\d+)$/i);
  return stage ? `${Number(stage[1])}단계` : displayName(name);
}

function accentFor(id:string) {
  if(Object.hasOwn(metadata,id)) return metadata[id].accent;
  let hash=0;
  for(const char of id) hash=(Math.imul(hash,31)+char.codePointAt(0))>>>0;
  return palette[hash%palette.length];
}

function foregroundFor(hex:string) {
  const rgb=hex.slice(1).match(/../g).map(x=>parseInt(x,16)/255);
  const linear=rgb.map(v=>v<=0.04045?v/12.92:((v+0.055)/1.055)**2.4);
  const luminance=linear[0]*0.2126+linear[1]*0.7152+linear[2]*0.0722;
  return 1.05/(luminance+0.05) >= (luminance+0.05)/0.05 ? "#ffffff" : "#000000";
}

function catalogFromPaths(paths:string[]):Project[] {
  const groups=new Map<string,Project>();
  for(const full of new Set(paths)) {
    if(typeof full!=="string"||!full.startsWith("site/")) continue;
    const path=full.slice(5), parts=path.split("/");
    if(parts.some(part=>!part||part===".."||part.startsWith(".")||part.startsWith("_")||excluded.has(part.toLowerCase())||/[\\\u0000-\u001f]/.test(part))) continue;
    const filename=parts.at(-1);
    if(!/\.html?$/i.test(filename)||/^(?:404|500|error)\.html?$/i.test(filename)||parts.length===1&&/^index\.html?$/i.test(filename)) continue;
    const folder=parts.length>1;
    const id=folder?parts[0]:filename.replace(/\.html?$/i,"").replace(/[-_]\d+$/,"");
    if(!id || id.normalize("NFC")==="하루결") continue;
    const key=(folder?"folder:":"root:")+id;
    const info=Object.hasOwn(metadata,id)?metadata[id]:null;
    if(!groups.has(key)) groups.set(key,{key,id,title:info?.title||displayName(id),description:info?.description||"",accent:accentFor(id),sourcePath:folder?`site/${id}`:"site",isFolder:folder,stages:[]});
    if (info?.landingPath===path) groups.get(key).landingPath=path;
    else groups.get(key).stages.push({path,label:info&&Object.hasOwn(info.labels,path)?info.labels[path]:stageName(path)});
  }
  const collator=new Intl.Collator("ko",{numeric:true,sensitivity:"base"});
  return [...groups.values()].sort((a,b)=>(a.id==="clinic"?-1:b.id==="clinic"?1:a.id==="kiosk"?-1:b.id==="kiosk"?1:collator.compare(a.title,b.title))).map(group=>{
    group.stages.sort((a,b)=>{
      const aIndex=/\/index\.html?$/i.test(a.path), bIndex=/\/index\.html?$/i.test(b.path);
      return aIndex!==bIndex?(aIndex?-1:1):collator.compare(a.path,b.path);
    });
    return group;
  });
}

function catalogFromTree(tree:{truncated:boolean;tree:{type:string;path:string}[]},bundled:string[]=[]) {
  if(!tree||tree.truncated!==false||!Array.isArray(tree.tree)) throw new Error("Incomplete GitHub tree");
  return catalogFromPaths(bundled.concat(tree.tree.filter(entry=>entry.type==="blob" && /^pages\/[^_].*\.tsx$/.test(entry.path)).map(entry=>"site/"+entry.path.slice(6).replace(/\.tsx$/,".html"))));
}

function encodePath(path:string) { return path.split("/").map(encodeURIComponent).join("/"); }

export { catalogFromPaths, catalogFromTree, foregroundFor, encodePath };
