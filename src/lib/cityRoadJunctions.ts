import {bounds,bridges,canals,crossRoadSpans,heightAt,coastalAvenueX} from "./city";
import {isGradedRoad,gradedRoadPatches} from "./cityRoadGrade";
type Mark={x:number;z:number;w:number;d:number;kind:"dash"|"crossing"|"stop"};
type Junction={x:number;z:number;crossing:boolean};
const standardAvenues=bridges.filter(x=>x!==0&&x!==-106);
const markedHalf=3.15;
const flat=(x:number,z:number,w:number,d:number)=>[-1,0,1].every(i=>[-1,0,1].every(j=>{const px=x+i*w/2,pz=z+j*d/2;return heightAt(px,pz)<.01&&!isGradedRoad(px,pz)}));
const ordinaryArea=(x:number,z:number)=>!(x>85&&z<-116||x<-85&&z>120);
function eligible(x:number,z:number){return ordinaryArea(x,z)&&flat(x,z,13,13)&&!gradedRoadPatches.some(p=>x+6.5>p.minX&&x-6.5<p.maxX&&z+6.5>p.minZ&&z-6.5<p.maxZ)&&!canals.some(c=>Math.abs(c.z-z)<c.width/2+6.7)}
/** Only ordinary flat junctions; keep curved shore, main avenue authored
 * crossings, canal bridges and V46 graded terrain completely separate. */
export const cityJunctions:Junction[]=crossRoadSpans.flatMap((r,i)=>standardAvenues.filter(x=>x>=r.start+6.5&&x<=r.end-6.5&&eligible(x,r.z)).map((x,j)=>({x,z:r.z,crossing:(i+j*2)%4===0||x===45&&r.z===-79})));
export const isOrdinaryJunction=(x:number,z:number)=>cityJunctions.some(p=>p.x===x&&p.z===z);
export function skipsOldAvenueDash(x:number,z:number){return cityJunctions.some(p=>p.x===x&&Math.abs(p.z-z)<(p.crossing?5.9:4.25))}
export function avenueEdgeSpans(x:number){
 const breaks=cityJunctions.filter(p=>p.x===x).map(p=>[p.z-markedHalf,p.z+markedHalf] as const).sort((a,b)=>a[0]-b[0]);
 const spans:[number,number][]=[];let start=bounds.minZ;
 for(const [a,b] of breaks){if(a>start)spans.push([start,a]);start=Math.max(start,b)}
 if(start<bounds.maxZ)spans.push([start,bounds.maxZ]);return spans;
}
function addMark(m:Mark,out:Mark[]){if(ordinaryArea(m.x,m.z)&&flat(m.x,m.z,m.w,m.d))out.push(m)}
export const cityJunctionMarks:Mark[]=(()=>{
 const out:Mark[]=[];
 // Cross-street centre dashes, with clear junction/bridge/grade gaps.
 for(const road of crossRoadSpans){
  if(canals.some(c=>Math.abs(road.z-c.z)<c.width/2+4))continue;
  for(let x=road.start+2;x<=road.end-2;x+=5.25){
   const occupied=bridges.some(b=>{
    const bx=b===-106?coastalAvenueX(road.z):b,j=cityJunctions.find(p=>p.x===b&&p.z===road.z);
    return Math.abs(bx-x)<(b===0?7.8:j?.crossing?6.4:4.3);
   });
   if(!occupied)addMark({x,z:road.z,w:1.45,d:.115,kind:"dash"},out);
  }
 }
 for(const j of cityJunctions){
  const {x,z}=j;
  if(j.crossing){
   // Four zebra approaches, each outside the junction box, with room for
   // vehicles and the original road edge marking. Small centre gap.
   for(const s of [-1,1]){
    for(const off of [-2.05,-1.25,-.45,.45,1.25,2.05])addMark({x:x+off,z:z+s*4.1,w:.42,d:1.05,kind:"crossing"},out);
    for(const off of [-2.45,-1.60,-.75,.75,1.60,2.45])addMark({x:x+s*3.95,z:z+off,w:1.0,d:.43,kind:"crossing"},out);
    // Half-lane stop line, ahead of each pedestrian approach, not a full-width bar.
    addMark({x:x+s*1.36,z:z+s*5.0,w:2.1,d:.16,kind:"stop"},out);
    addMark({x:x+s*4.75,z:z-s*1.60,w:.16,d:2.3,kind:"stop"},out);
   }
  }else{
   for(const s of [-1,1]){
    addMark({x:x+s*1.36,z:z+s*3.75,w:2.0,d:.15,kind:"stop"},out);
    addMark({x:x+s*3.35,z:z-s*1.60,w:.15,d:2.3,kind:"stop"},out);
   }
  }
 }
 return out;
})();
