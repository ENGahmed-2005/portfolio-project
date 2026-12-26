/** Small original idle motions for the local rig. Pure sampled pose: no new
 * frame scheduling, no change to collision, floor, camera or limb pivots. */
export function cityIdlePose(seconds:number,enabled:boolean){
 if(!enabled||!Number.isFinite(seconds))return {breath:0,look:0,tilt:0};
 const phase=Math.max(0,seconds);
 return {
  breath:.013*(1-Math.cos(phase*Math.PI/2.1)),
  look:.115*Math.sin(phase*Math.PI/4.5),
  tilt:.022*Math.sin(phase*Math.PI/5.6)
 };
}
