/** A fictional, non-violent debugging arena. Bots are computer glitches,
 * not people. The arena is deliberately separate from the memorial district. */
export const arenaSite={x:98,z:154,radius:13};
export type ArenaSnapshot={active:boolean;wave:number;energy:number;remaining:number;score:number;status:"idle"|"playing"|"won"|"lost";pulseReady:boolean};
export type Glitch={id:number;x:number;z:number;alive:boolean;phase:number};
export const initialArena:ArenaSnapshot={active:false,wave:1,energy:100,remaining:0,score:0,status:"idle",pulseReady:true};
export function createArena(){
 let state={...initialArena},bots:Glitch[]=[],cooldown=0,clock=0;
 const spawn=(wave:number)=>{bots=Array.from({length:3+wave*2},(_,i)=>{const n=3+wave*2,a=(i/n)*Math.PI*2+.4;return{id:i,x:arenaSite.x+Math.cos(a)*10.8,z:arenaSite.z+Math.sin(a)*10.8,alive:true,phase:i*.91}});state.remaining=bots.length;clock=0};
 return {
  get state(){return state}, get bots(){return bots},get radius(){return Math.max(5.5,arenaSite.radius-Math.max(0,clock-13)*.12)},
  start(){state={...initialArena,active:true,status:"playing"};cooldown=0;spawn(1)},
  stop(){state={...initialArena};bots=[];cooldown=0;clock=0},
  update(dt:number,x:number,z:number){if(state.status!=="playing")return;clock+=dt;cooldown=Math.max(0,cooldown-dt);state.pulseReady=cooldown<=0;const radius=Math.max(5.5,arenaSite.radius-Math.max(0,clock-13)*.12);if(Math.hypot(x-arenaSite.x,z-arenaSite.z)>radius)state.energy-=dt*10;for(const b of bots){if(!b.alive)continue;const dx=x-b.x,dz=z-b.z,d=Math.hypot(dx,dz);if(d>1.2){const v=(1.5+state.wave*.42)*dt;b.x+=dx/d*v;b.z+=dz/d*v}else state.energy-=dt*(3.5+state.wave*1.1)}
   state.energy=Math.max(0,state.energy);if(state.energy<=0){state.status="lost";state.active=false}
  },
  pulse(x:number,z:number){if(state.status!=="playing"||cooldown>0)return false;cooldown=.9;state.pulseReady=false;for(const b of bots){if(b.alive&&Math.hypot(x-b.x,z-b.z)<4.1){b.alive=false;state.remaining--;state.score+=25}}if(state.remaining===0){if(state.wave===3){state.status="won";state.active=false}else{state.wave++;state.energy=Math.min(100,state.energy+22);spawn(state.wave)}}return true}
 }
}
