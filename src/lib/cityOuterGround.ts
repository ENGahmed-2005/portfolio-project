import {bounds,bridges,crossStreets,canals,heightAt,hills,obstacles,secondaryBuildings,places,sceneryStops,fragments,crates,spawn,collides} from "./city";
import {gradedRoadPatches} from "./cityRoadGrade";

// Visual-only finishing for ordinary fictional eastern/southern streets.
// Keep the city navigation, building/venue access, protected sites and
// quiet memory district entirely owned by their existing data.
type Rect={x:number;z:number;w:number;d:number};
export type OuterGroundPatch=Rect&{kind:"walk"|"court"|"dry";axis:"x"|"z";variant:number};
const overlap=(a:Rect,b:Rect,pad=0)=>Math.abs(a.x-b.x)<(a.w+b.w)/2+pad&&Math.abs(a.z-b.z)<(a.d+b.d)/2+pad;
const protectedPlots:Rect[]=[
 {x:98,z:154,w:46,d:46}, // arena and its apron
 {x:133.5,z:155,w:37,d:34}, // full authored olive garden
 ...places.map(p=>({x:p.x,z:p.z,w:p.w+14,d:p.d+14})),
 ...places.map(p=>({x:p.bay[0],z:p.bay[1],w:8,d:8})),
 ...sceneryStops.map(p=>({x:p.x,z:p.z,w:12,d:12})),
 ...[...fragments,...crates,spawn].map(p=>({x:p.x,z:p.z,w:4,d:4})),
];
const roadReserve:Rect[]=[
 ...bridges.map(x=>({x,z:0,w:x===0?13.6:7.3,d:500})),
 ...crossStreets.map(z=>({x:0,z,w:500,d:8.1})),
];
const validDistrict=(r:Rect)=>{
 const l=r.x-r.w/2,f=r.z-r.d/2;
 // Stay outside the already finished inner city and the memory district.
 return l>=84.8&&f>=-112||l>=27.0&&f>=119.5;
};
export function isOuterGroundEligible(r:Rect){
 if(![r.x,r.z,r.w,r.d].every(Number.isFinite)||r.w<=0||r.d<=0||!validDistrict(r))return false;
 if(r.x+r.w/2>bounds.maxX-1.4||r.z+r.d/2>bounds.maxZ-1.4||r.x-r.w/2<bounds.minX+1.4||r.z-r.d/2<bounds.minZ+1.4)return false;
 if(roadReserve.some(p=>overlap(r,p,.12))||protectedPlots.some(p=>overlap(r,p,.25))||obstacles.some(p=>overlap(r,p,.65)))return false;
 if(canals.some(c=>Math.abs(r.z-c.z)<c.width/2+r.d/2+2.2))return false;
 if(hills.some(h=>Math.abs(r.x-h.x)<h.rx+r.w/2+1.5&&Math.abs(r.z-h.z)<h.rz+r.d/2+1.5))return false;
 if(gradedRoadPatches.some(p=>r.x+r.w/2>p.minX&&r.x-r.w/2<p.maxX&&r.z+r.d/2>p.minZ&&r.z-r.d/2<p.maxZ))return false;
 // Corners, center and the clearance along every outer edge use the same
 // underlying collision model. These planes never add a collision volume.
 const nx=Math.max(1,Math.ceil(r.w/2.2)),nz=Math.max(1,Math.ceil(r.d/2.2));
 for(let i=0;i<=nx;i++)for(let j=0;j<=nz;j++){
  const x=r.x-r.w/2+r.w*i/nx,z=r.z-r.d/2+r.d*j/nz;
  if(heightAt(x,z)>.009||collides(x,z,.3))return false;
 }
 return true;
}
function designGround(){
 const out:OuterGroundPatch[]=[];
 const add=(p:OuterGroundPatch)=>{
  if(isOuterGroundEligible(p)&&!out.some(q=>overlap(p,q,.018))){out.push(p);return true}
  return false;
 };
 const xs=[25.5,45,82,116,151,168],zs=[-105,-79,-46,-20,11,43,78,108,139,171,195,209];
 for(let ix=0;ix<xs.length-1;ix++)for(let iz=0;iz<zs.length-1;iz++){
  const x0=xs[ix],x1=xs[ix+1],z0=zs[iz],z1=zs[iz+1];
  if(x0<82&&z0<108)continue;
  // On the two edge blocks the lot terminates before the map boundary.
  const l=x0+3.9,r=x1-(x1===168?1.1:3.9),b=z0+4.3,t=z1-(z1===209?1.0:4.3);
  const width=1.72,variant=(ix+iz)%4;
  // Coursed stone strips sit behind the old kerb, not upon the traffic lane.
  // Their slight tile joints are deliberate and never physically raised.
  for(const side of [-1,1]){
   if(side<0||x1!==168){
    const n=Math.ceil((t-b)/3.1),step=(t-b)/n;
    for(let k=0;k<n;k++)add({x:side<0?l+width/2:r-width/2,z:b+(k+.5)*step,w:width,d:step-.026,kind:"walk",axis:"z",variant:(variant+k)%4});
   }
   if(side<0||z1!==209){
    const z=side<0?b+width/2:t-width/2,start=l+width+.15,end=r-width-.15,n=Math.max(1,Math.ceil((end-start)/3.1)),step=(end-start)/n;
    for(let k=0;k<n;k++)add({x:start+(k+.5)*step,z,w:step-.026,d:width,kind:"walk",axis:"x",variant:(variant+k+1)%4});
   }
  }
  // Generous little courts or dry garden surfaces: choose largest legal
  // rectangle first; subdivide only where a building/reservation conflicts.
  // A modest margin between parcels leaves the original dusty paths open.
  const interior={l:l+width+.95,r:r-width-.95,b:b+width+.95,t:t-width-.95};
  function parcel(left:number,right:number,back:number,front:number,depth:number,seed:number){
   const w=right-left,d=front-back;if(w<4.0||d<4.0)return;
   const inset=.32;
   if(Math.max(w,d)<=13.2&&add({x:(left+right)/2,z:(back+front)/2,w:w-inset*2,d:d-inset*2,kind:seed%5<2?"dry":"court",axis:w>=d?"x":"z",variant:seed%4}))return;
   if(depth>=4)return;
   if(w>=d&&w>8.9){
    const m=left+w*(.47+(seed%3)*.03);
    parcel(left,m-.32,back,front,depth+1,seed+1);parcel(m+.32,right,back,front,depth+1,seed+3);
   }else if(d>8.9){
    const m=back+d*(.47+(seed%3)*.03);
    parcel(left,right,back,m-.32,depth+1,seed+1);parcel(left,right,m+.32,front,depth+1,seed+4);
   }
  }
  parcel(interior.l,interior.r,interior.b,interior.t,0,ix*17+iz*7);
 }
 // The residential frontage seen from the olive garden is spacious, but
 // the generic recursive split leaves a few long thin gaps around buildings.
 // These authored choices remain ordinary candidates, never override the
 // eligibility checks or intrude on the protected garden/arena.
 for(const p of [
  {x:132.4,z:129,w:10.2,d:5.5,kind:"court",axis:"x",variant:1},
  {x:124.7,z:120.5,w:3.6,d:10,kind:"dry",axis:"z",variant:0},
  {x:124.8,z:130,w:3.9,d:4.3,kind:"dry",axis:"z",variant:2},
  {x:162.2,z:130.5,w:8,d:2.8,kind:"court",axis:"x",variant:2},
 ] as const)add(p);
 // A single paved entrance apron for other ordinary intact residences,
 // wherever a vacant strip actually exists. Keep the original thresholds
 // and existing street/door surfaces; no furniture or new walls.
 for(const [i,p] of secondaryBuildings.entries()){
  if(p.damaged||p.showcase||!validDistrict({x:p.x,z:p.z,w:0,d:0}))continue;
  const depth=2.7,offset=.82+depth/2,choices:OuterGroundPatch[]=[
   {x:p.x,z:p.z+p.d/2+offset,w:Math.min(10,p.w+.4),d:depth,kind:"court",axis:"x",variant:i%4},
   {x:p.x,z:p.z-p.d/2-offset,w:Math.min(10,p.w+.4),d:depth,kind:"court",axis:"x",variant:i%4},
   {x:p.x+p.w/2+offset,z:p.z,w:depth,d:Math.min(10,p.d+.4),kind:"court",axis:"z",variant:i%4},
   {x:p.x-p.w/2-offset,z:p.z,w:depth,d:Math.min(10,p.d+.4),kind:"court",axis:"z",variant:i%4},
  ];
  for(const c of choices)if(add(c))break;
 }
 return out;
}
export const outerGround=designGround();
