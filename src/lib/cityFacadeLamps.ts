import {secondaryBuildings,bridges,crossStreets,canals,hills,places,sceneryStops,fragments,crates,spawn,obstacles,heightAt,type CityBuilding} from "./city";
type Bounds={x:number;z:number;w:number;d:number};
export type FacadeLamp={building:CityBuilding;x:number;z:number;y:number;poolX:number;poolZ:number;poolW:number;poolD:number};
const overlap=(a:Bounds,b:Bounds,pad=0)=>Math.abs(a.x-b.x)<(a.w+b.w)/2+pad&&Math.abs(a.z-b.z)<(a.d+b.d)/2+pad;
const ruralAndAuthored=[
 ...places.map(p=>({x:p.x,z:p.z,w:p.w+10,d:p.d+10})),
 ...places.map(p=>({x:p.bay[0],z:p.bay[1],w:7,d:7})),
 ...sceneryStops.map(p=>({x:p.x,z:p.z,w:11,d:11})),
 ...[...fragments,...crates,spawn].map(p=>({x:p.x,z:p.z,w:3.6,d:3.6})),
 {x:56,z:-56,w:13,d:12},{x:63,z:67,w:23,d:21},{x:60,z:-68,w:23,d:22},{x:-61,z:-71,w:25,d:23}
];
export function ordinaryLampBuilding(b:CityBuilding){
 return !b.damaged&&!b.showcase&&b.district!=="memory"&&b.w>=5.8&&b.d>=5.3&&b.h>=4.2&&
 Math.abs(b.x)-b.w/2>=25.5&&Math.abs(b.x)+b.w/2<=82&&Math.abs(b.z)+b.d/2<=115&&
 !(b.x===35&&b.z===65)&&!ruralAndAuthored.some(p=>overlap(b,p,.25))&&heightAt(b.x,b.z)<.01;
}
export function lampPoolClear(p:Bounds){
 if(Math.abs(p.x)-p.w/2<25.5||Math.abs(p.x)+p.w/2>82||Math.abs(p.z)+p.d/2>115)return false;
 if(bridges.some(r=>Math.abs(p.x-r)<p.w/2+(r===0?6:2.75)+.22)||crossStreets.some(r=>Math.abs(p.z-r)<p.d/2+3.15+.22))return false;
 if(canals.some(c=>Math.abs(p.z-c.z)<p.d/2+c.width/2+1.8)||hills.some(h=>Math.abs(p.x-h.x)<h.rx+p.w/2+1&&Math.abs(p.z-h.z)<h.rz+p.d/2+1))return false;
 if(obstacles.some(b=>overlap(p,b,.10))||ruralAndAuthored.some(b=>overlap(p,b,.10)))return false;
 return [-1,0,1].every(i=>[-1,0,1].every(j=>heightAt(p.x+i*p.w/2,p.z+j*p.d/2)<.01));
}
export const facadeLamps:FacadeLamp[]=(()=>{
 const out:FacadeLamp[]=[];
 for(const b of secondaryBuildings){
  if(!ordinaryLampBuilding(b))continue;
  // Two small entry-side fixtures on the architecture's +Z wall, aligned
  // to flat wall rather than an invented street lamp/collision footprint.
  for(const s of [-1,1]){
   const x=b.x+s*Math.min(2.05,b.w*.24),z=b.z+b.d/2;
   const pool={x,z:z+1.44,w:Math.min(2.7,b.w*.40),d:2.55};
   if(!lampPoolClear(pool)||out.some(q=>overlap(pool,{x:q.poolX,z:q.poolZ,w:q.poolW,d:q.poolD},.02)))continue;
   out.push({building:b,x,z,y:2.48,poolX:pool.x,poolZ:pool.z,poolW:pool.w,poolD:pool.d});
  }
 }
 return out;
})();
export const facadeLampLevel=(mode:"morning"|"sunset"|"night")=>mode==="night"?.68:mode==="sunset"?.17:0;
