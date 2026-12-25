import {bridges,crossStreets,heightAt,canals,places,sceneryStops,fragments,crates,obstacles,spawn,hills,collides} from "./city";
import {gradedRoadPatches} from "./cityRoadGrade";

export type GroundPatch={x:number;z:number;w:number;d:number;kind:"sidewalk"|"court";axis:"x"|"z";variant:number};
type Rect={x:number;z:number;w:number;d:number};
const overlaps=(a:Rect,b:Rect,pad=0)=>Math.abs(a.x-b.x)<(a.w+b.w)/2+pad&&Math.abs(a.z-b.z)<(a.d+b.d)/2+pad;
const ordinary=(p:Rect)=>Math.abs(p.x)-p.w/2>=25.5&&Math.abs(p.x)+p.w/2<=82&&p.z-p.d/2>=-115&&p.z+p.d/2<=115;
const roads=[...bridges.map(x=>({x,z:0,w:x===0?12:5.5,d:500})),...crossStreets.map(z=>({x:0,z,w:400,d:6.3}))];
const reserved=[
 ...places.map(p=>({x:p.x,z:p.z,w:p.w+10,d:p.d+10})),
 ...places.map(p=>({x:p.bay[0],z:p.bay[1],w:7,d:7})),
 ...sceneryStops.map(p=>({x:p.x,z:p.z,w:11,d:11})),
 ...[...fragments,...crates,spawn].map(p=>({x:p.x,z:p.z,w:3.6,d:3.6})),
 // Commons, workshop and academy are authored whole lots; no generic ground
 // overlays on their forecourts, or in the digital arena or memory districts.
 {x:56,z:-56,w:13,d:12},
 {x:63,z:67,w:23,d:21},
 {x:60,z:-68,w:23,d:22},
 {x:-61,z:-71,w:25,d:23},
 {x:98,z:154,w:45,d:45},
];
export function isNeighbourhoodGroundEligible(p:Rect){
 if(!ordinary(p)||roads.some(r=>overlaps(p,r,.30))||reserved.some(r=>overlaps(p,r,.12)))return false;
 if(obstacles.some(r=>overlaps(p,r,.20)))return false;
 if(canals.some(c=>Math.abs(p.z-c.z)<c.width/2+p.d/2+1.7))return false;
 if(gradedRoadPatches.some(g=>p.x+p.w/2>g.minX&&p.x-p.w/2<g.maxX&&p.z+p.d/2>g.minZ&&p.z-p.d/2<g.maxZ))return false;
 // Conservative rectangular hill bound also protects the feathered landscape.
 if(hills.some(h=>Math.abs(p.x-h.x)<h.rx+p.w/2+1&&Math.abs(p.z-h.z)<h.rz+p.d/2+1))return false;
 return [-1,0,1].every(i=>[-1,0,1].every(j=>heightAt(p.x+i*p.w/2,p.z+j*p.d/2)<.01&&!collides(p.x+i*p.w/2,p.z+j*p.d/2,.30)));
}
function makeGround(){
 const out:GroundPatch[]=[];
 const add=(p:GroundPatch)=>{if(isNeighbourhoodGroundEligible(p)&&!out.some(q=>overlaps(p,q,.012)))out.push(p)};
 const avenues=bridges.filter(x=>Math.abs(x)>=25.5&&Math.abs(x)<=82);
 const streets=crossStreets.filter(z=>z>=-105&&z<=108);
 for(let ix=0;ix<avenues.length-1;ix++){
  const x0=avenues[ix],x1=avenues[ix+1];if(x0*x1<0)continue;
  for(let iz=0;iz<streets.length-1;iz++){
   const z0=streets[iz],z1=streets[iz+1],l=x0+3.12,r=x1-3.12,b=z0+3.52,t=z1-3.52;
   // Continuous unraised tiled footways on ordinary flat street margins.
   const walkW=1.85;
   for(const side of [-1,1]){
    const x=side<0?l+walkW/2:r-walkW/2;
    const count=Math.floor((t-b)/2.3),step=(t-b)/count;
    for(let k=0;k<count;k++)add({x,z:b+(k+.5)*step,w:walkW,d:step-.024,kind:"sidewalk",axis:"z",variant:(ix+iz+k)%4});
    const z=side<0?b+walkW/2:t-walkW/2,start=l+walkW+.10,end=r-walkW-.10;
    const n=Math.floor((end-start)/2.3),s=(end-start)/n;
    for(let k=0;k<n;k++)add({x:start+(k+.5)*s,z,w:s-.024,d:walkW,kind:"sidewalk",axis:"x",variant:(ix+iz+k+1)%4});
   }
   // A handful of small open courts in clear interior parcels. Flush earth
   // and stone edging only; no props, physical barriers or game rewards.
   for(const [k,fx,fz] of [[0,.26,.27],[1,.75,.70],[2,.50,.50]] as const){
    if((ix+iz+k)%2!==0)continue;
    add({x:l+(r-l)*fx,z:b+(t-b)*fz,w:4.4,d:5.0,kind:"court",axis:"z",variant:(ix+iz+k)%4});
   }
  }
 }
 return out;
}
export const neighbourhoodGround=makeGround();
