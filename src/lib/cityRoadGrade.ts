import {bounds,hills,bridges,crossRoadSpans,heightAt} from "./city";

export type GradePatch={minX:number;maxX:number;minZ:number;maxZ:number;axis:"cross"|"avenue";center:number};
const apron=.75;
const intersect=(a:number,b:number,c:number,d:number)=>a<d&&b>c;
function gradePatches():GradePatch[]{
 const patches:GradePatch[]=[];
 for(const h of hills){
  const x0=Math.max(bounds.minX,h.x-h.rx-apron),x1=Math.min(bounds.maxX,h.x+h.rx+apron);
  const z0=Math.max(bounds.minZ,h.z-h.rz-apron),z1=Math.min(bounds.maxZ,h.z+h.rz+apron);
  const cross:GradePatch[]=[];
  for(const road of crossRoadSpans){
   if(!intersect(road.z-3.15,road.z+3.15,h.z-h.rz,h.z+h.rz)||!intersect(x0,x1,road.start,road.end))continue;
   cross.push({minX:Math.max(x0,road.start),maxX:Math.min(x1,road.end),minZ:road.z-3.15,maxZ:road.z+3.15,axis:"cross",center:road.z});
  }
  patches.push(...cross);
  for(const x of bridges.filter(x=>x!==-106)){
   const half=x===0?6:2.75;
   if(!intersect(x-half,x+half,h.x-h.rx,h.x+h.rx))continue;
   let spans:[number,number][]=[[z0,z1]];
   for(const r of cross){
    if(!intersect(x-half,x+half,r.minX,r.maxX))continue;
    spans=spans.flatMap(([a,b])=>!intersect(a,b,r.minZ,r.maxZ)?[[a,b]]:[
     ...(a<r.minZ?[[a,Math.min(b,r.minZ)] as [number,number]]:[]),
     ...(b>r.maxZ?[[Math.max(a,r.maxZ),b] as [number,number]]:[])
    ]);
   }
   patches.push(...spans.filter(([a,b])=>b-a>.01).map(([a,b])=>({minX:x-half,maxX:x+half,minZ:a,maxZ:b,axis:"avenue" as const,center:x})));
  }
 }
 return patches;
}
export const gradedRoadPatches=gradePatches();
export const isGradedRoad=(x:number,z:number)=>gradedRoadPatches.some(p=>x>=p.minX&&x<=p.maxX&&z>=p.minZ&&z<=p.maxZ);
export const gradedRoadHeight=(x:number,z:number)=>heightAt(x,z)+.150;
export const gradedPaintHeight=(x:number,z:number)=>heightAt(x,z)+.173;
