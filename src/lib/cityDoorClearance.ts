import type {CityBuilding} from "./city";
import type {BuildingDoor} from "./cityBuildingDoors";
export type DoorClearance={id:string;face:number;center:number;halfWidth:number};
/** Match the actual safe fictional doorway, never infer a new entrance. */
export function doorClearance(door:BuildingDoor):DoorClearance{
 const dx=Math.round(Math.sin(door.yaw)),dz=Math.round(Math.cos(door.yaw));
 const face=dz===-1?0:dz===1?1:dx===-1?2:3;
 return {id:door.id,face,center:face<2?door.doorX-door.building.x:door.doorZ-door.building.z,halfWidth:.66};
}
export function doorClearanceMap(buildings:readonly CityBuilding[],doors:readonly BuildingDoor[]){
 const allowed=new Set(buildings),map=new Map<CityBuilding,DoorClearance>();
 for(const door of doors)if(allowed.has(door.building)&&!door.building.damaged)map.set(door.building,doorClearance(door));
 return map;
}
export function doorwayWindowOverlap(face:number,level:number,center:number,outerWidth:number,opening:DoorClearance|undefined){
 return !!opening&&face===opening.face&&level===0&&Math.abs(center-opening.center)<outerWidth/2+opening.halfWidth;
}
export type RetailFacade={face:number;width:number;retail:boolean;span:number;facadeGap:number};
/** Where the pre-existing shop front projects outside the stone shell, the
 * numbered pedestrian door must sit on that actual front layer, not behind it.
 * No approach/collision changes; non-overlapping and modelled doors unchanged. */
export function doorFacadeOffset(opening:DoorClearance,store:RetailFacade,index:number){
 if(opening.face!==store.face)return 0;
 if(store.retail&&Math.abs(opening.center)<store.width/2+opening.halfWidth+.12)return .19;
 const oldGateWidth=Math.min(2.35,store.span*.38);
 if(!store.retail&&store.span>=5&&store.facadeGap<4.8&&index%4===1&&Math.abs(opening.center-store.span*.18)<oldGateWidth/2+opening.halfWidth)return .12;
 return 0;
}
