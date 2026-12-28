/** Screen-space camera guard for the fictional swimming/boat experiences.
 * Retain the user's near/standard/wide preference; increase the minimum
 * arm only when a narrow canvas needs room for the whole subject. */
export function waterCameraDistance(requested:number,aspect:number,swimming:boolean,fov=58){
 const distance=Number.isFinite(requested)&&requested>0?requested:swimming?7.2:10.8;
 const a=Number.isFinite(aspect)?Math.max(.18,Math.min(4,aspect)):1;
 const vertical=Math.tan((Number.isFinite(fov)?Math.max(30,Math.min(80,fov)):58)*Math.PI/360);
 // A conservative horizontal footprint fits at any orbit angle. Vertical
 // height is already handled by the unchanged elevated follow camera.
 const radius=swimming?1.05:2.65;
 const halfAngle=Math.atan(vertical*a*.80);
 return Math.max(distance,radius/Math.sin(halfAngle));
}
export type WaterFrameBounds={minX:number;maxX:number;minY:number;maxY:number;minZ:number;maxZ:number};
export type WaterFrameGuard="smooth"|"snap-lag"|"snap-frame";
export function waterFrameFits(bounds:WaterFrameBounds){
 return Object.values(bounds).every(Number.isFinite)&&bounds.minX>=-.94&&bounds.maxX<=.94&&bounds.minY>=-.94&&bounds.maxY<=.90&&bounds.minZ>=-1&&bounds.maxZ<=1;
}
export function waterFrameGuard(bounds:WaterFrameBounds,cameraLag:number,lookLag:number,arm:number):WaterFrameGuard{
 if(!waterFrameFits(bounds))return "snap-frame";
 const a=Math.max(1,Number.isFinite(arm)?arm:1);
 if(!Number.isFinite(cameraLag)||!Number.isFinite(lookLag)||cameraLag>Math.max(2,a*.35)||lookLag>Math.max(.8,a*.12))return "snap-lag";
 return "smooth";
}

/** Retain the intended time-domain response when software rendering skips
 * frames. A fixed per-frame lerp is much slower at low frame rates. */
export function waterCameraResponse(elapsedMs:number){
 const seconds=Math.max(0,Math.min(.22,Number.isFinite(elapsedMs)?elapsedMs/1000:1/60));
 return {camera:1-Math.exp(-seconds/.080),look:1-Math.exp(-seconds/.055)};
}
