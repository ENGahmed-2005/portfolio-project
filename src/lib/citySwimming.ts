import {boatOnWater,boatSpawn,type BoatPose} from "./cityBoating";
import {clamp} from "./city";
/** Bounded fictional swimming lane, not a real-world swimming or safety guide. */
export const swimSpawn={x:-145.8,z:48.5,yaw:Math.PI,speed:0} as const;
export function swimOnWater(x:number,z:number){
 return x>-147.4&&x<-143.8&&z>46.7&&z<75&&boatOnWater(x,z,.45)&&Math.hypot(x-boatSpawn.x,z-boatSpawn.z)>3.1;
}
export function swimCanReturn(p:BoatPose){return Math.hypot(p.x-swimSpawn.x,p.z-swimSpawn.z)<2.5&&Math.abs(p.speed)<1.2}
export function swimStep(p:BoatPose,throttle:number,steer:number,dt:number):BoatPose{
 dt=clamp(dt,0,.18);throttle=clamp(throttle,-1,1);steer=clamp(steer,-1,1);
 let {x,z,yaw,speed}=p;const wanted=throttle*(throttle<0?1.0:2.15);
 yaw-=steer*dt*1.7;
 const v=wanted-speed;
 speed+=Math.sign(v)*Math.min(Math.abs(v),4.2*dt);
 if(Math.abs(speed)<.035)speed=0;
 const steps=Math.max(1,Math.ceil(Math.abs(speed)*dt/.2));
 for(let i=0;i<steps;i++){const nx=x-Math.sin(yaw)*speed*dt/steps,nz=z-Math.cos(yaw)*speed*dt/steps;if(!swimOnWater(nx,nz)){speed=0;break}x=nx;z=nz;}
 return{x,z,yaw,speed};
}
