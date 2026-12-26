export type WaterClock={seconds:number;last:number|null};
export const initialWaterClock:WaterClock={seconds:0,last:null};
/** Bound elapsed time after a suspended tab. Retain a stable pose in Photo Mode/reduced motion. */
export function advanceWaterClock(clock:WaterClock,now:number,active:boolean):WaterClock{
 if(!Number.isFinite(now))return clock;
 const elapsed=clock.last===null?0:Math.max(0,(now-clock.last)/1000);
 return {seconds:clock.seconds+(active?Math.min(elapsed,.30):0),last:now};
}
