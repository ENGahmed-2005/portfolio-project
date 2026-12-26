import {secondaryBuildings,places,collides,canals,bounds,type CityBuilding} from "./city";
/** Approaches to intact ordinary buildings. These are fictional city rooms,
 * not real private addresses or claims about actual buildings in Gaza. */
export type BuildingRoomId=`building-${number}`;
export type BuildingDoor={id:BuildingRoomId;number:number;building:CityBuilding;x:number;z:number;doorX:number;doorZ:number;yaw:number;kind:"shop"|"home";};
function safeApproach(b:CityBuilding,index:number):BuildingDoor|null{
 if(b.damaged)return null;
 const sides=[{dx:1,dz:0,half:b.w/2,span:b.d/2,yaw:Math.PI/2},{dx:-1,dz:0,half:b.w/2,span:b.d/2,yaw:-Math.PI/2},{dx:0,dz:1,half:b.d/2,span:b.w/2,yaw:0},{dx:0,dz:-1,half:b.d/2,span:b.w/2,yaw:Math.PI}];
 // Prefer the street-facing edge, then try the other sides and short lateral
 // offsets. Both the door's approach and its nearby outward corridor are free.
 sides.sort((a,c)=>Math.abs(b.x+a.dx*(a.half+2))-Math.abs(b.x+c.dx*(c.half+2)));
 for(const side of sides)for(const shift of [0,-.46,.46,-.72,.72]){
  const lateral=shift*(side.span-.68),doorX=b.x+side.dx*side.half-side.dz*lateral,doorZ=b.z+side.dz*side.half+side.dx*lateral;
  const x=doorX+side.dx*1.48,z=doorZ+side.dz*1.48;
  if(x<bounds.minX+.5||x>bounds.maxX-.5||z<bounds.minZ+.5||z>bounds.maxZ-.5)continue;
  if(places.some(p=>Math.hypot(p.bay[0]-x,p.bay[1]-z)<2.8))continue;
  if(canals.some(c=>Math.abs(z-c.z)<c.width/2+1))continue;
  if([0,.65,1.3,2].some(d=>collides(x+side.dx*d,z+side.dz*d,.42)))continue;
  return {id:`building-${index+1}`,number:index+1,building:b,x,z,doorX,doorZ,yaw:side.yaw,kind:b.showcase==="shop"||b.district==="market"?"shop":"home"};
 }
 return null;
}
export const buildingDoors=secondaryBuildings.map(safeApproach).filter((d):d is BuildingDoor=>!!d);
export function nearestBuildingDoor(x:number,z:number,r=2.15){let best:BuildingDoor|undefined,d=r;for(const p of buildingDoors){const dist=Math.hypot(x-p.x,z-p.z);if(dist<d){best=p;d=dist}}return best}
export function buildingDoor(id:string){return buildingDoors.find(p=>p.id===id)}

/** Few closest approachable entrances for walking mini-map, not private addresses. */
export function nearbyBuildingDoors(x:number,z:number,r=13.5,limit=5){
 if(!Number.isFinite(x)||!Number.isFinite(z)||!Number.isFinite(r)||r<=0||!Number.isFinite(limit))return [];
 const range=Math.min(15,r),count=Math.max(0,Math.min(6,Math.floor(limit)));
 return buildingDoors.map(door=>({door,d:Math.hypot(door.x-x,door.z-z)})).filter(v=>v.d<=range).sort((a,b)=>a.d-b.d||a.door.number-b.door.number).slice(0,count).map(v=>v.door);
}


/** Session-only fictional map pin, never a real-world address or route. */
export type CityDoorPin=Pick<BuildingDoor,"id"|"number"|"kind"|"x"|"z">;
export function normalizeDoorNumber(value:string){
 const normalized=value.trim().replace(/[٠-٩۰-۹]/g,c=>String(c.charCodeAt(0)-(c.charCodeAt(0)>=0x6f0?0x6f0:0x660)));
 if(!/^\d{1,3}$/.test(normalized))return null;
 const number=Number(normalized);return number>=1&&number<=secondaryBuildings.length?number:null;
}
export function findDoorPin(value:string):CityDoorPin|null{
 const number=normalizeDoorNumber(value),door=number===null?undefined:buildingDoors.find(d=>d.number===number);
 return door?{id:door.id,number:door.number,kind:door.kind,x:door.x,z:door.z}:null;
}
