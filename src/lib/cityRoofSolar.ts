import {secondaryBuildings,type CityBuilding} from "./city";
type Rect={x:number;z:number;w:number;d:number};
export type RoofSolar={building:CityBuilding;x:number;z:number;y:number;w:number;d:number;tilt:number;panelCount:number};
const overlap=(a:Rect,b:Rect,pad=0)=>Math.abs(a.x-b.x)<(a.w+b.w)/2+pad&&Math.abs(a.z-b.z)<(a.d+b.d)/2+pad;
export function roofSolarCandidate(b:CityBuilding){
 return !b.damaged&&!b.showcase&&b.district!=="memory"&&b.w>=6&&b.d>=6&&b.h>=4.5&&Math.abs(b.x)-b.w/2>=25.5&&Math.abs(b.x)+b.w/2<=82&&Math.abs(b.z)+b.d/2<=115&&!(b.x===35&&b.z===65);
}
export function roofSolarClear(b:CityBuilding,p:Rect){
 if(Math.abs(p.x-b.x)+p.w/2>b.w/2-.38||Math.abs(p.z-b.z)+p.d/2>b.d/2-.38)return false;
 // Existing architecture's stair room, worst-case two tanks and optional
 // dish footprint. Leave visible maintenance clearance from each.
 const roomW=Math.min(2,b.w*.34),roomD=Math.min(1.8,b.d*.35);
 const room={x:b.x-b.w*.23,z:b.z+b.d*.23,w:roomW+.14,d:roomD+.14};
 const r=Math.min(.43,b.w*.11),tankWidth=r*2+.12,tx=b.x+b.w*.22,step=Math.min(.9,b.w*.17);
 const tanks=[{x:tx,z:b.z-b.d*.22,w:tankWidth,d:tankWidth},{x:tx-step,z:b.z-b.d*.22,w:tankWidth,d:tankWidth}];
 const dish={x:b.x+b.w*.28-.1,z:b.z+b.d*.23,w:.72,d:.72};
 return ![room,...tanks,dish].some(q=>overlap(p,q,.26));
}
export const roofSolar:RoofSolar[]=secondaryBuildings.flatMap(b=>{
 if(!roofSolarCandidate(b))return [];
 // A selection of ordinary homes, not an assertion about any real address.
 const panelCount=b.w>=8.5?3:2,w=panelCount*.84+.10,d=1.50,x=b.x-b.w*.25,z=b.z-b.d*.24;
 if(!roofSolarClear(b,{x,z,w,d}))return [];
 const roof=.115+b.h+.18,y=roof+.41;
 return [{building:b,x,z,y,w,d,tilt:Math.PI/10,panelCount}];
});
