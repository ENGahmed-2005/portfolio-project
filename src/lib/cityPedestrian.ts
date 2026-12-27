/** Calm ambient fictional passers-by: not combatants, objectives or hit targets.
 * These paths are on actual sampled sidewalks, not arbitrary NPC teleports. */
export type PedestrianPath={id:string;x:number;minZ:number;maxZ:number;startZ:number;direction:1|-1;shirt:string};
export const pedestrianPaths:readonly PedestrianPath[]=[
 {id:"central-west",x:-8.9,minZ:68,maxZ:82,startZ:72,direction:1,shirt:"#8d8f75"},
 {id:"central-east",x:8.9,minZ:65,maxZ:82,startZ:76,direction:-1,shirt:"#65879a"},
 {id:"market-west",x:-83.35,minZ:24.2,maxZ:38.1,startZ:34.5,direction:1,shirt:"#ba8e66"},
 {id:"market-east",x:-75.7,minZ:23.9,maxZ:38.4,startZ:29.8,direction:-1,shirt:"#839578"},
 {id:"harbour",x:-121.2,minZ:24,maxZ:51,startZ:42,direction:1,shirt:"#b0966d"},
 // Additional sampled pedestrian lanes beside the professional districts.
 {id:"library-west",x:-8.9,minZ:-16,maxZ:6,startZ:-10,direction:1,shirt:"#879a83"},
 {id:"studio-west",x:-8.9,minZ:-41,maxZ:-30,startZ:-39,direction:1,shirt:"#84788e"},
 {id:"academy-east",x:48.5,minZ:60,maxZ:73,startZ:71.5,direction:-1,shirt:"#7794a4"},
 {id:"archive-east",x:-49,minZ:-74,maxZ:-57,startZ:-63,direction:1,shirt:"#ae9275"},
 {id:"workshop-east",x:49,minZ:-74,maxZ:-52,startZ:-58.5,direction:-1,shirt:"#8f9868"},
] as const;
export type PedestrianState={z:number;direction:1|-1;speed:number;yielding:boolean};
export type CityXZ={x:number;z:number};
const finite=(p:CityXZ)=>Number.isFinite(p.x)&&Number.isFinite(p.z);
export type ParkedCityPose=CityXZ&{yaw?:number};
// Conservative envelope of both local roadster and scaled 4.25m HD model.
const carHalfWidth=1.10,carHalfLength=2.25,residentClearance=.42;
const validParking=(p:ParkedCityPose)=>finite(p)&&Number.isFinite(p.yaw??0);
/** Distance from the resident's centre to the actual oriented car envelope.
 * This is a visual separation guard, not a solid or damage-causing NPC. */
export function residentParkingGap(car:ParkedCityPose,person:CityXZ){
 if(!validParking(car)||!finite(person))return 0;
 const a=car.yaw??0,c=Math.cos(a),s=Math.sin(a),dx=person.x-car.x,dz=person.z-car.z;
 return Math.hypot(Math.max(0,Math.abs(c*dx-s*dz)-carHalfWidth),Math.max(0,Math.abs(s*dx+c*dz)-carHalfLength));
}
export function parkingClearOfResidents(car:ParkedCityPose,people:readonly CityXZ[]){
 return validParking(car)&&people.every(person=>finite(person)&&residentParkingGap(car,person)>=residentClearance-.000001);
}
/** Intersect a sidewalk's fixed X with the oriented parked-car envelope
 * expanded by resident clearance. A turn across the lane is handled just
 * as safely as a north/south car; the resident need not change lanes. */
export function parkedLaneInterval(path:PedestrianPath,car:ParkedCityPose|undefined):readonly[number,number]|null{
 if(!car||!validParking(car)||!Number.isFinite(path.x))return null;
 const a=car.yaw??0,c=Math.cos(a),s=Math.sin(a),dx=path.x-car.x;
 let lo=-Infinity,hi=Infinity;
 const restrict=(slope:number,offset:number,half:number)=>{
  if(Math.abs(slope)<1e-7)return Math.abs(offset)<=half;
  const t0=(-half-offset)/slope,t1=(half-offset)/slope;
  lo=Math.max(lo,Math.min(t0,t1));hi=Math.min(hi,Math.max(t0,t1));return lo<=hi;
 };
 if(!restrict(-s,c*dx,carHalfWidth+residentClearance)||!restrict(c,s*dx,carHalfLength+residentClearance))return null;
 return [car.z+lo,car.z+hi];
}

export function startPedestrian(path:PedestrianPath):PedestrianState{return {z:path.startZ,direction:path.direction,speed:0,yielding:false}}
const clamp=(v:number,min:number,max:number)=>Math.min(max,Math.max(min,v));
function distanceToPath(path:PedestrianPath,p:CityXZ){return Math.hypot(p.x-path.x,p.z-clamp(p.z,path.minZ,path.maxZ))}
/** At most two ordinary resident identities; selection is by route distance, not a
 * global crowd, so even a fast jump between districts never renders all. */
export function selectPedestrianPaths(p:CityXZ,enabled:boolean,max=2,range=37){
 if(!enabled||!finite(p))return [];
 return pedestrianPaths.map(path=>({path,d:distanceToPath(path,p)})).filter(v=>v.d<range)
  .sort((a,b)=>a.d-b.d||a.path.id.localeCompare(b.path.id)).slice(0,Math.min(2,Math.max(0,Math.floor(max)))).map(v=>v.path);
}
/** Voluntary yielding in front of a nearby character or parked car. Non-solid
 * scenery: the player can still proceed and never loses progress or takes damage. */
export function stepPedestrian(path:PedestrianPath,state:PedestrianState,dt:number,subject:CityXZ,parked?:ParkedCityPose,reduced=false):PedestrianState{
 if(reduced||!Number.isFinite(dt)||dt<=0)return state;
 const step=Math.min(.18,dt),dir=state.direction===-1?-1:1;
 const z=clamp(Number.isFinite(state.z)?state.z:path.startZ,path.minZ,path.maxZ);
 const close=(p:CityXZ|undefined,lateral:number,ahead:number)=>{
  if(!p||!finite(p)||Math.abs(p.x-path.x)>=lateral)return false;
  const front=(p.z-z)*dir;
  return front>-.4&&front<ahead;
 };
 const interval=parkedLaneInterval(path,parked);
 // Stop before the expanded car edge, not its centre. The extra half metre
 // is sufficient for the maximum step and gradual deceleration.
 const carYield=Boolean(interval&&(dir===1?z<=interval[1]+.025&&interval[0]-z<.55:z>=interval[0]-.025&&z-interval[1]<.55));
 const yielding=close(subject,1.4,2.05)||carYield;
 // Pause early then use a smooth acceleration when the lane clears.
 const target=yielding?0:1.18;
 const current=clamp(Number.isFinite(state.speed)?state.speed:0,0,1.18);
 const speed=yielding?Math.max(0,current-step*4.8):Math.min(target,current+step*1.65);
 let next=z+dir*speed*step,newDir:1|-1=dir,newSpeed=speed;
 if(interval){
  if(dir===1&&z<=interval[0]-.012&&next>interval[0]-.012){next=interval[0]-.012;newSpeed=0}
  if(dir===-1&&z>=interval[1]+.012&&next<interval[1]+.012){next=interval[1]+.012;newSpeed=0}
 }
 if(next>=path.maxZ){next=path.maxZ;newDir=-1;newSpeed=0}
 if(next<=path.minZ){next=path.minZ;newDir=1;newSpeed=0}
 return {z:next,direction:newDir,speed:newSpeed,yielding};
}

/** Facing is visual only: a talking resident stays in the same path position. */
export function pedestrianFacingYaw(path:PedestrianPath,state:PedestrianState,subject:CityXZ,engaged=false){
 const normal=state.direction>0?Math.PI:0,dx=subject.x-path.x,dz=subject.z-state.z;
 if(!engaged||!finite(subject)||!Number.isFinite(state.z)||Math.hypot(dx,dz)<.08||Math.hypot(dx,dz)>3.4)return normal;
 return Math.atan2(-dx,-dz);
}
