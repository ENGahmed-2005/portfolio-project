/** One original, restrained greeting. The clock advances only when a real
 * render occurs, so a slow device still gets visible intermediate poses.
 * No world position, velocity, reward, or simulation clock is touched. */
export const RESIDENT_GREETING_DURATION=1.5;
export type ResidentGreetingPose={outward:number;forward:number;elbow:number};
export type ResidentGreetingClock={elapsed:number;last:number|null};
export const initialResidentGreetingClock:ResidentGreetingClock=Object.freeze({elapsed:0,last:null});
const clamp=(n:number,lo:number,hi:number)=>Math.min(hi,Math.max(lo,n));
const smooth=(x:number)=>{const t=clamp(x,0,1);return t*t*(3-2*t)};
export function advanceResidentGreeting(c:ResidentGreetingClock,now:number):ResidentGreetingClock{
 if(!Number.isFinite(now))return c;
 const dt=c.last===null?0:clamp((now-c.last)/1000,0,.20);
 return {elapsed:Math.min(RESIDENT_GREETING_DURATION,c.elapsed+dt),last:now};
}
export function residentGreetingPose(elapsed:number):ResidentGreetingPose{
 const t=Number.isFinite(elapsed)?clamp(elapsed,0,RESIDENT_GREETING_DURATION):0;
 const e=smooth(t/.32)*(1-smooth((t-1.04)/.46));
 const wave=Math.sin(Math.PI*4.0*(t-.32))*e;
 return {outward:.42*e+.09*wave,forward:.58*e,elbow:1.42*e+.08*wave};
}
