import type {HarborBoat} from "./cityHarborBoatsData";
export const HARBOR_MOTION_RANGE=64;
export function harborMotionNear(boats:readonly HarborBoat[],x:number,z:number){return boats.some(b=>Math.hypot(b.x-x,b.z-z)<HARBOR_MOTION_RANGE)}
/** Pure, small bounded displacement of anchored vessels. No navigation or collision change. */
export function harborPose(boat:HarborBoat,phase:number){
 const offset=boat.id*1.73, wave=phase*1.52+offset,roll=phase*1.04+offset*.8;
 return {height:.075*Math.sin(wave)+.027*Math.sin(wave*.61),pitch:.023*Math.cos(wave*.97),roll:.047*Math.sin(roll)};
}
export function harborMotionPhase(phase:number,elapsed:number,enabled:boolean){return enabled?phase+Math.min(.28,Math.max(0,elapsed)):phase}
