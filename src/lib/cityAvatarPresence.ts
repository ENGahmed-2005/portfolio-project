/** Original bounded upper-body response. Inputs describe the achieved walk,
 * not intended movement; no root transform, foot pose or navigation changes. */
export type AvatarPresence={heading:number;speed:number;pitch:number;roll:number;headYaw:number};
export const avatarPresenceLimits={pitch:.095,roll:.085,headYaw:.24} as const;
const clamp=(n:number,lo:number,hi:number)=>Math.max(lo,Math.min(hi,n));
const shortest=(a:number,b:number)=>Math.atan2(Math.sin(a-b),Math.cos(a-b));
export function neutralAvatarPresence(heading=0,speed=0):AvatarPresence{return {heading:Number.isFinite(heading)?heading:0,speed:Number.isFinite(speed)?Math.abs(speed):0,pitch:0,roll:0,headYaw:0}}
export function stepAvatarPresence(previous:AvatarPresence,input:{heading:number;look:number;speed:number;dt:number;enabled:boolean}):AvatarPresence{
 const {heading,look,speed,dt,enabled}=input;
 if(!enabled||!Number.isFinite(heading)||!Number.isFinite(look)||!Number.isFinite(speed)||!Number.isFinite(dt)||dt<=0)return neutralAvatarPresence(heading,speed);
 const v=clamp(Math.abs(speed),0,8),d=clamp(dt,.008,.18),last=Object.values(previous).every(Number.isFinite)?previous:neutralAvatarPresence(heading,v);
 const moving=v>.12,accel=clamp((v-last.speed)/d,-9,9),turn=clamp(shortest(heading,last.heading)/d,-4,4);
 // Local +X tips the upright torso backward. Gentle forward anticipation
 // at speed and a small inward shoulder roll during turns.
 const pitch=moving?clamp(-v*.009-accel*.004,-avatarPresenceLimits.pitch,avatarPresenceLimits.pitch):0;
 const roll=moving?clamp(turn*v*.005,-avatarPresenceLimits.roll,avatarPresenceLimits.roll):0;
 const headYaw=clamp(shortest(look,heading)*.28,-avatarPresenceLimits.headYaw,avatarPresenceLimits.headYaw)*(moving?.65:1);
 const a=1-Math.exp(-d*9),mix=(x:number,y:number)=>Math.abs(x+(y-x)*a)<.0005?0:x+(y-x)*a;
 return {heading,speed:v,pitch:mix(last.pitch,pitch),roll:mix(last.roll,roll),headYaw:mix(last.headYaw,headYaw)};
}
