/** Bounded render-buffer scaling during sustained actual movement.
 * Frame interval and CPU render submission are hints, not a benchmark or FPS
 * claim. Idle/camera/photo frames never trigger a scale decision. */
export type RenderScaleState={lastDraw:number|null;wasMoving:boolean;slow:number;fast:number;lastChange:number};
export const initialRenderScale:RenderScaleState={lastDraw:null,wasMoving:false,slow:0,fast:0,lastChange:-Infinity};
type Sample={now:number;cpuMs:number;moving:boolean;ratio:number;cap:number;floor:number;software:boolean};
export function sampleRenderScale(state:RenderScaleState,s:Sample){
 const {now,cpuMs,moving,ratio,cap,software}=s,floor=Math.min(s.floor,cap);
 if(![now,cpuMs,ratio,cap,floor].every(Number.isFinite))return {state,ratio,reason:"unchanged" as const,interval:0};
 const interval=state.lastDraw===null?0:Math.max(0,now-state.lastDraw);
 let next={...state,lastDraw:now,wasMoving:moving};
 let reason:"unchanged"|"slow-motion"|"recovery"="unchanged",target=ratio;
 if(!moving||!state.wasMoving||interval<=0||interval>3500){next.slow=0;next.fast=0;return {state:next,ratio,reason,interval}}
 if(interval>100||cpuMs>45){next.slow=Math.min(8,state.slow+1);next.fast=0}
 else if(interval<42&&cpuMs<16){next.fast=Math.min(30,state.fast+1);next.slow=0}
 else{next.slow=Math.max(0,state.slow-1);next.fast=0}
 if(next.slow>=4&&now-state.lastChange>=1300&&ratio>floor+.025){
  target=Math.max(floor,Math.round((ratio-.08)*100)/100);reason="slow-motion";
 }else if(!software&&next.fast>=20&&now-state.lastChange>=4500&&ratio<cap-.025){
  target=Math.min(cap,Math.round((ratio+.05)*100)/100);reason="recovery";
 }
 if(reason!=="unchanged")next={...next,lastChange:now,slow:0,fast:0};
 return {state:next,ratio:target,reason,interval};
}
