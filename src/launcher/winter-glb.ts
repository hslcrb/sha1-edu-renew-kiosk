// Reader for this project's Blender GLB export: Y-up, dense indexed triangles.
type MeshFile = {
 materials:{name:string}[];
 nodes:{name:string;mesh?:number;translation?:number[];rotation?:number[]}[];
 meshes:{primitives:{attributes:{POSITION:number};indices:number;material:number}[]}[];
 accessors:{bufferView:number;byteOffset?:number;componentType:number;count:number}[];
 bufferViews:{byteOffset?:number;byteStride?:number}[];
};
export function landscapeData(data:ArrayBuffer){
 const dv=new DataView(data);
 if(dv.getUint32(0,true)!==0x46546c67||dv.getUint32(4,true)!==2||dv.getUint32(8,true)!==data.byteLength)throw Error('Invalid GLB');
 const size=dv.getUint32(12,true);
 const file:MeshFile=JSON.parse(new TextDecoder().decode(new Uint8Array(data,20,size)));
 const offset=28+size;
 function accessor(id:number){
  const a=file.accessors[id], v=file.bufferViews[a.bufferView];
  if(v.byteStride)throw Error('Expected packed buffer');
  return {...a,start:offset+(v.byteOffset||0)+(a.byteOffset||0)};
 }
 const list=file.nodes.flatMap(node=>node.mesh===undefined?[]:
  file.meshes[node.mesh].primitives.map(p=>({node,mat:Number(file.materials[p.material].name),pos:accessor(p.attributes.POSITION),idx:accessor(p.indices)})));
 const result=new Float32Array(list.reduce((n,p)=>n+4*p.idx.count,0));
 let cursor=0;
 for(const {node,mat,pos,idx} of list){
  if(pos.componentType!==5126||![5123,5125].includes(idx.componentType))throw Error('Unexpected format');
  const points=new Float32Array(data,pos.start,pos.count*3);
  const index=idx.componentType===5123?new Uint16Array(data,idx.start,idx.count):new Uint32Array(data,idx.start,idx.count);
  const [a,b,c,w]=node.rotation||[0,0,0,1], [dx,dy,dz]=node.translation||[0,0,0];
  const material=(node.name==='Express'?32:0)+mat;
  if(!Number.isFinite(material))throw Error('Unknown material');
  for(let i=0;i<index.length;i++){
   const j=index[i]*3,x=points[j],y=points[j+1],z=points[j+2];
   const u=2*(b*z-c*y),v=2*(c*x-a*z),q=2*(a*y-b*x);
   result[cursor++]=x+w*u+b*q-c*v+dx;
   result[cursor++]=-(z+w*q+a*v-b*u+dz);
   result[cursor++]=y+w*v+c*u-a*q+dy;
   result[cursor++]=material;
  }
 }
 return result;
}
