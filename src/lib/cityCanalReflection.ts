/** Bounded, analytic reflection of coarse, original building boxes. This is
 * intentionally not full scene ray tracing: it does not reflect doors, people,
 * moving cars or interiors and only operates in HD on built canals. */
export const CANAL_REFLECTION_LIMIT=8;
export const CANAL_REFLECTION_RANGE=48;
type Point={x:number;z:number};
export type CanalReflectionBox={min:readonly[number,number,number];max:readonly[number,number,number];color:string;id:string};
type Structure=Point&{w:number;d:number;h:number;color:string;damaged?:boolean;showcase?:string;id?:string};
export function canalReflectionBoxes(structures:readonly Structure[],channel:{z:number;width:number}):CanalReflectionBox[]{
 const bank=channel.width/2;
 return structures.flatMap((b,i)=>{
  if(![b.x,b.z,b.w,b.d,b.h].every(Number.isFinite)||b.w<=0||b.d<=0||b.h<=0||b.damaged||b.showcase)return [];
  const gap=Math.abs(b.z-channel.z)-b.d/2-bank;
  if(gap<.45||gap>CANAL_REFLECTION_RANGE*.7)return [];
  return [{min:[b.x-b.w/2,.17,b.z-b.d/2] as const,max:[b.x+b.w/2,b.h+.17,b.z+b.d/2] as const,color:b.color,id:b.id??`building-${i}`}];
 });
}
export function selectCanalReflectionBoxes(boxes:readonly CanalReflectionBox[],camera:Point,channelZ:number):CanalReflectionBox[]{
 if(!Number.isFinite(camera.x)||!Number.isFinite(camera.z)||Math.abs(camera.z-channelZ)>24)return [];
 // Prioritize spatially nearby banks; maintain a stable order and cap the
 // shader work. Use distance to the box, rather than distant roof center.
 const distance=(b:CanalReflectionBox)=>Math.hypot(Math.max(0,b.min[0]-camera.x,camera.x-b.max[0]),Math.max(0,b.min[2]-channelZ,channelZ-b.max[2]));
 return boxes.map(b=>({b,d:distance(b)})).filter(r=>r.d<CANAL_REFLECTION_RANGE).sort((a,b)=>a.d-b.d||a.b.id.localeCompare(b.b.id)).slice(0,CANAL_REFLECTION_LIMIT).map(r=>r.b);
}
/** Reference for the bounded GLSL slab test, tested against degenerate rays. */
export function reflectRayBox(origin:readonly[number,number,number],direction:readonly[number,number,number],box:CanalReflectionBox,max=CANAL_REFLECTION_RANGE){
 let lo=.04,hi=max;
 for(let i=0;i<3;i++){
  const d=direction[i],o=origin[i];if(!Number.isFinite(d)||!Number.isFinite(o))return null;
  if(Math.abs(d)<1e-6){if(o<box.min[i]||o>box.max[i])return null;continue}
  const a=(box.min[i]-o)/d,b=(box.max[i]-o)/d;lo=Math.max(lo,Math.min(a,b));hi=Math.min(hi,Math.max(a,b));if(hi<lo)return null;
 }
 return lo;
}
