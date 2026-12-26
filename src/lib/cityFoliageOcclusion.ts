export type ViewPoint={x:number;y:number;z:number};
export type FoliageBounds={min:ViewPoint;max:ViewPoint};
const finite=(p:ViewPoint)=>Number.isFinite(p.x)&&Number.isFinite(p.y)&&Number.isFinite(p.z);
/** Segment slab test for the actual (already loaded) leaf/crown mesh bounds.
 * Restrict this visual aid to nearby foliage on a camera-to-subject sightline.
 * Hysteresis restores the original canopy once the player/camera clears it.
 */
export function foliageBlocksLine(camera:ViewPoint,subject:ViewPoint,bounds:FoliageBounds,wasHidden=false){
 if(!finite(camera)||!finite(subject)||!finite(bounds.min)||!finite(bounds.max))return false;
 const padding=wasHidden?.34:.12;
 let lo=0,hi=.985;
 for(const axis of ["x","y","z"] as const){
  const low=bounds.min[axis]-padding,high=bounds.max[axis]+padding;
  if(low>=high)return false;
  const a=camera[axis],d=subject[axis]-a;
  if(Math.abs(d)<1e-7){if(a<low||a>high)return false;continue}
  const t1=(low-a)/d,t2=(high-a)/d;lo=Math.max(lo,Math.min(t1,t2));hi=Math.min(hi,Math.max(t1,t2));if(lo>hi)return false;
 }
 // Long distance views do not make unrelated trees disappear.
 const x=Math.max(bounds.min.x-camera.x,0,camera.x-bounds.max.x),z=Math.max(bounds.min.z-camera.z,0,camera.z-bounds.max.z);
 return Math.hypot(x,z)<=7.5+(wasHidden?.5:0);
}
