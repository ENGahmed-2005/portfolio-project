import {coastalShoreX,clamp} from "./city";
import {harborBoats} from "./cityHarborBoatsData";
export type BoatPose={x:number;z:number;yaw:number;speed:number};
export const boatPier={x:-132,z:44,yaw:Math.PI/2} as const;
export const boatSpawn={x:-145.6,z:43.4,yaw:Math.PI,speed:0} as const;
export const boatPierObstacles=[{x:-143,z:34,w:34,d:5.5},{x:-159,z:52,w:4,d:35}] as const;
export const boatBounds={minX:-214,minZ:-186,maxZ:186} as const;
export const boatCanBoard=(x:number,z:number,walking:boolean)=>walking&&Math.hypot(x-boatPier.x,z-boatPier.z)<3.2;
export function boatOnWater(x:number,z:number,r=1.5){return Number.isFinite(x)&&Number.isFinite(z)&&x>boatBounds.minX+r&&x<coastalShoreX(z)-r-2.3&&z>boatBounds.minZ+r&&z<boatBounds.maxZ-r&&!boatPierObstacles.some(b=>Math.abs(x-b.x)<b.w/2+1.15&&Math.abs(z-b.z)<b.d/2+1.15)&&!harborBoats.some(b=>Math.hypot(x-b.x,z-b.z)<b.length*.5+.75)}
export function boatCanDock(p:BoatPose){return Math.hypot(p.x-boatSpawn.x,p.z-boatSpawn.z)<5.2&&Math.abs(p.speed)<2.1}
export function boatStep(p:BoatPose,throttle:number,steer:number,dt:number):BoatPose{
 dt=clamp(dt,0,.18);throttle=clamp(throttle,-1,1);steer=clamp(steer,-1,1);
 let {x,z,yaw,speed}=p;
 const max=10.5,accel=2.7;
 speed=throttle!==0?clamp(speed+throttle*accel*dt,-3.6,max):speed*Math.exp(-dt*.55);
 if(Math.abs(speed)<.035)speed=0;
 if(Math.abs(speed)>.12)yaw-=steer*dt*(.48+Math.min(.90,Math.abs(speed)/7))*Math.sign(speed);
 const steps=Math.max(1,Math.ceil(Math.abs(speed)*dt/.33));
 for(let i=0;i<steps;i++){const nx=x-Math.sin(yaw)*speed*dt/steps,nz=z-Math.cos(yaw)*speed*dt/steps;if(!boatOnWater(nx,nz)){speed*=.18;break}x=nx;z=nz}
 return {x,z,yaw,speed}
}
export function boatBob(x:number,z:number,timeSeconds:number,reduced=false){if(reduced)return {y:0,pitch:0,roll:0};const wave=(timeSeconds*1.8)+(x*.13+z*.07);return {y:Math.sin(wave)*.12,pitch:Math.sin(wave*.83)*.025,roll:Math.cos(wave*1.15)*.032}}
