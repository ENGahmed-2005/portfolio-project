/** Fictional AMK physics training props. The digital glitch nodes are abstract
 * game effects, not weapons, mines, or representations of real incidents. */
export type Vec2={x:number;z:number};
export type PushBody={id:string;x:number;z:number;vx:number;vz:number;radius:number};
export function createPushBodies(points:readonly (Vec2&{id:string;radius:number})[]):PushBody[]{return points.map(p=>({...p,vx:0,vz:0}))}
export type BlockCheck=(x:number,z:number,r:number)=>boolean;
const distance=(a:Vec2,b:Vec2)=>Math.hypot(a.x-b.x,a.z-b.z);
function free(b:PushBody,x:number,z:number,bodies:readonly PushBody[],blocked:BlockCheck){return !blocked(x,z,b.radius)&&!bodies.some(o=>o!==b&&Math.hypot(o.x-x,o.z-z)<o.radius+b.radius)}
/** A local bump moves a training cube only if its destination is free. */
export function pushAt(bodies:PushBody[],target:Vec2,delta:Vec2,r:number,blocked:BlockCheck,dt:number){
 const mover=Math.hypot(delta.x,delta.z);if(mover<1e-6)return !bodies.some(b=>distance(b,target)<b.radius+r);
 for(const b of bodies){
  const d=distance(b,target),min=b.radius+r;
  if(d>=min)continue;
  const dx=b.x-target.x,dz=b.z-target.z,n=Math.hypot(dx,dz),ux=n>.001?dx/n:delta.x/mover,uz=n>.001?dz/n:delta.z/mover;
  if(ux*delta.x+uz*delta.z<-.015)return false;
  const step=min-d+.016,x=b.x+ux*step,z=b.z+uz*step;
  if(!free(b,x,z,bodies,blocked))return false;
  b.x=x;b.z=z;const speed=Math.min(3.3,Math.max(.15,step/Math.max(.015,dt)*.55));b.vx=ux*speed;b.vz=uz*speed;
 }
 return !bodies.some(b=>distance(b,target)<b.radius+r-.003);
}
export function driftBodies(bodies:PushBody[],dt:number,blocked:BlockCheck,player:Vec2){
 let moved=false;dt=Math.max(0,Math.min(.15,dt));
 for(const b of bodies){
  const f=Math.exp(-dt*4.4);b.vx*=f;b.vz*=f;if(Math.hypot(b.vx,b.vz)<.03){b.vx=0;b.vz=0;continue}
  const x=b.x+b.vx*dt,z=b.z+b.vz*dt;
  if(free(b,x,z,bodies,blocked)&&Math.hypot(x-player.x,z-player.z)>b.radius+.32){b.x=x;b.z=z;moved=true}else{b.vx=0;b.vz=0}
 }
 return moved;
}
export type PracticeProp={id:string;x:number;z:number;kind:"tip"|"glitch";radius:number;activatedAt:number|null;angle:number};
export function tickPracticeProps(props:PracticeProp[],player:Vec2,now:number,onActivate:(p:PracticeProp)=>void){
 let changed=false;
 for(const p of props){
  if(p.activatedAt===null&&distance(p,player)<p.radius){p.activatedAt=now;changed=true;onActivate(p)}
  if(p.activatedAt!==null&&now-p.activatedAt>7.5&&distance(p,player)>p.radius+.8){p.activatedAt=null;changed=true}
 }
 return changed;
}
export function practiceTilt(p:PracticeProp,now:number,reduced=false){
 if(p.kind!=="tip"||p.activatedAt===null)return 0;const t= Math.max(0,Math.min(1,(now-p.activatedAt)/.85));return reduced?Math.PI/2:Math.PI/2*(t*t*(3-2*t))
}

/** The dedicated fictional physics yard next to the AMK garage. */
export const physicsCubeStarts=[{id:"cube-1",x:10,z:85,radius:.51},{id:"cube-2",x:14,z:84,radius:.51},{id:"cube-3",x:10,z:79,radius:.51}] as const;
export const physicsPracticeStarts:readonly PracticeProp[]=[{id:"tip-tree",x:8,z:81,kind:"tip",radius:1.05,activatedAt:null,angle:0},{id:"code-glitch",x:14,z:81,kind:"glitch",radius:1.02,activatedAt:null,angle:0}];

/** A props-only reset must not place a cube or practice marker under a
 * player/parked car or into an occupied starting footprint. */
export function practiceResetClear(occupants:readonly (Vec2&{radius:number})[],blocked:BlockCheck){
 const props=[...physicsCubeStarts,...physicsPracticeStarts];
 if(occupants.some(o=>![o.x,o.z,o.radius].every(Number.isFinite)||o.radius<0))return false;
 return !props.some(p=>occupants.some(o=>distance(p,o)<p.radius+o.radius+.15)||blocked(p.x,p.z,p.radius));
}
