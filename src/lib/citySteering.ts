/** Cosmetic steering only. The arcade vehicle solver remains the authority
 * for position, heading and collision. Forward in car-local space is -Z. */
export type CitySteering={left:number;right:number};
export const straightSteering:CitySteering=Object.freeze({left:0,right:0});
const rad=(degrees:number)=>degrees*Math.PI/180;
const bound=(n:number,min:number,max:number)=>Math.min(max,Math.max(min,n));
export function targetSteering(turn:number,speed:number):CitySteering{
 const t=Number.isFinite(turn)?bound(turn,-1,1):0;
 if(Math.abs(t)<.015)return straightSteering;
 const speedFactor=1-.40*bound(Number.isFinite(speed)?Math.abs(speed)/16:0,0,1);
 const inner=-t*rad(26)*speedFactor,outer=-t*rad(20)*speedFactor;
 return t>0?{left:outer,right:inner}:{left:inner,right:outer};
}
export function advanceSteering(previous:CitySteering,turn:number,speed:number,dt:number):CitySteering{
 const desired=targetSteering(turn,speed),step=Number.isFinite(dt)?bound(dt,0,.18)*3.7:0;
 const approach=(v:number,target:number)=>Math.abs(v-target)<=step?target:v+Math.sign(target-v)*step;
 return {left:approach(previous.left,desired.left),right:approach(previous.right,desired.right)};
}
/** Accumulate spin from achieved signed distance, not throttle or elapsed
 * real time. Positive local X rotation would roll toward +Z; invert it. */
export function wheelSpinDelta(speed:number,dt:number){
 return Number.isFinite(speed)&&Number.isFinite(dt)&&dt>0?-speed*Math.min(dt,.18)*2.6:0;
}
