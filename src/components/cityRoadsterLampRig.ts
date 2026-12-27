import * as T from "three";
import type {RoadsterLampLevels} from "../lib/cityRoadsterSignal";
/** The licensed roadster already has named physical lamp meshes. The rear
 * lights share the original indicator material, so isolate rear lenses
 * before material-preserving mesh batching. No geometry/texture is copied
 * from other game assets and no new asset download is needed. */
export function prepareRoadsterLampRig(root:T.Object3D){
 const front=new Set<T.MeshStandardMaterial>(),rear=new Set<T.MeshStandardMaterial>(),tail=new Set<T.MeshStandardMaterial>();
 const clones=new Map<string,T.MeshStandardMaterial>();let frontMeshes=0,rearMeshes=0,tailMeshes=0;
 root.traverse(o=>{
  if(!(o instanceof T.Mesh))return;
  const name=String(o.userData.name??o.name).toLowerCase().replace(/[^a-z0-9]/g,"");
  const kind=name.includes("glassrearlightsmain")?"rear":name.includes("glassrearlightsdho")?"tail":name.includes("headlightsaho")||name.includes("headlightsmain")?"front":null;
  if(!kind)return;
  const original=Array.isArray(o.material)?o.material:[o.material];
  let matched=false;
  const selected=original.map(m=>{
   if(!(m instanceof T.MeshStandardMaterial))return m;
   matched=true;
   if(kind==="front"){m.emissive.set("#fff2d8");front.add(m);return m}
   const key=kind+":"+m.uuid;
   let clone=clones.get(key);
   if(!clone){clone=m.clone();clone.name="AMK "+kind+" lens";clone.emissive.set("#e5372f");clones.set(key,clone)}
   (kind==="rear"?rear:tail).add(clone);return clone;
  });
  if(!matched)return;
  o.material=Array.isArray(o.material)?selected:selected[0];
  if(kind==="front")frontMeshes++;else if(kind==="rear")rearMeshes++;else tailMeshes++;
 });
 function apply(levels:RoadsterLampLevels){
  front.forEach(m=>{m.emissiveIntensity=levels.front});
  rear.forEach(m=>{m.emissiveIntensity=levels.rear});
  tail.forEach(m=>{m.emissiveIntensity=levels.tail});
 }
 const value=(m:Set<T.MeshStandardMaterial>)=>m.size?Math.min(...[...m].map(v=>v.emissiveIntensity)):null;
 function snapshot(){return {front:value(front),rear:value(rear),tail:value(tail)}}
 return {apply,snapshot,frontMeshes,rearMeshes,tailMeshes,frontMaterials:front.size,rearMaterials:rear.size,tailMaterials:tail.size};
}
