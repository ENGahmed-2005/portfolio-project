import type {CityXZ,PedestrianPath,PedestrianState} from "./cityPedestrian";
export const RESIDENT_GLANCE_MAX=.48;
const clamp=(v:number,min:number,max:number)=>Math.min(max,Math.max(min,v));
const smooth=(t:number)=>{const q=clamp(t,0,1);return q*q*(3-2*q)};
const finite=(...values:number[])=>values.every(Number.isFinite);
/** A fleeting, bounded head-only turn toward a passing visitor. The resident
 * keeps walking or yielding on exactly the previous sidewalk path. Never
 * twists to look behind, tracks a visitor at distance, or changes rewards. */
export function residentGlanceTarget(path:PedestrianPath,state:PedestrianState,subject:CityXZ,enabled=true){
 const dx=subject.x-path.x,dz=subject.z-state.z,d=Math.hypot(dx,dz);
 if(!enabled||!finite(dx,dz)||d<.08||d>=4.5)return 0;
 const face=state.direction>0?Math.PI:0,target=Math.atan2(-dx,-dz);
 const delta=Math.atan2(Math.sin(target-face),Math.cos(target-face));
 const peripheral=1-smooth((Math.abs(delta)-1.2)/.7);
 const distance=1-smooth((d-1.5)/3);
 const angle=clamp(delta,-RESIDENT_GLANCE_MAX,RESIDENT_GLANCE_MAX)*peripheral*distance;return angle||0;
}
export function stepResidentGlance(previous:number,path:PedestrianPath,state:PedestrianState,subject:CityXZ,dt:number,enabled:boolean){
 if(!enabled||!finite(dt)||dt<=0)return 0;
 const target=residentGlanceTarget(path,state,subject),old=finite(previous)?clamp(previous,-RESIDENT_GLANCE_MAX,RESIDENT_GLANCE_MAX):0;
 const next=old+(target-old)*(1-Math.exp(-Math.min(.18,dt)*7));
 return Math.abs(next)<.002?0:next;
}
