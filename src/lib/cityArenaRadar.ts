/** Pure projection of the fictional digital-glitch arena. No engine writes. */
export type RadarPoint={x:number;z:number};
export type ArenaRadarBot=RadarPoint&{id:number;kind:"tracker"|"runner"|"buffer"|"orbiter";intent:"spawn"|"track"|"warning"|"dash"|"recovery"|"disabled";hp:number;targetX:number;targetZ:number};
export type ArenaRadarPickup=RadarPoint&{id:number;kind:"energy"|"stamina"|"shield"};
export type ArenaRadar={
 center:RadarPoint;radius:number;maxRadius:number;player:RadarPoint;heading:number;pulseRadius:number;pulseReady:boolean;dodgeReady:boolean;phase:"wave"|"intermission";wave:number;energy:number;stamina:number;bots:readonly ArenaRadarBot[];pickups:readonly ArenaRadarPickup[];
};
type Source={
 center:RadarPoint;radius:number;maxRadius:number;player:RadarPoint;heading:number;pulseRadius:number;
 state:{pulseReady:boolean;dodgeReady:boolean;phase:string;wave:number;energy:number;stamina:number;active:boolean};
 bots:readonly (ArenaRadarBot&{alive:boolean})[];pickups:readonly (ArenaRadarPickup&{active:boolean})[];
};
const finite=(p:RadarPoint)=>Number.isFinite(p.x)&&Number.isFinite(p.z);
const round=(n:number)=>Math.round(n*100)/100;
export function makeArenaRadar(s:Source):ArenaRadar|null{
 if(!s.state.active||!finite(s.player)||!finite(s.center)||!Number.isFinite(s.radius)||!Number.isFinite(s.maxRadius)||s.maxRadius<=0)return null;
 return {
  center:{...s.center},radius:Math.max(0,Math.min(s.radius,s.maxRadius)),maxRadius:s.maxRadius,
  player:{x:round(s.player.x),z:round(s.player.z)},heading:Number.isFinite(s.heading)?s.heading:0,pulseRadius:s.pulseRadius,
  pulseReady:s.state.pulseReady,dodgeReady:s.state.dodgeReady,phase:s.state.phase==="intermission"?"intermission":"wave",
  wave:s.state.wave,energy:s.state.energy,stamina:s.state.stamina,
  bots:s.bots.filter(b=>b.alive&&finite(b)).slice(0,9).map(b=>({id:b.id,x:round(b.x),z:round(b.z),kind:b.kind,intent:b.intent,hp:b.hp,targetX:b.targetX,targetZ:b.targetZ})),
  pickups:s.pickups.filter(p=>p.active&&finite(p)).slice(0,3).map(p=>({id:p.id,x:round(p.x),z:round(p.z),kind:p.kind})),
 };
}
export function radarOffset(p:RadarPoint,c:RadarPoint):RadarPoint{ return {x:p.x-c.x,z:p.z-c.z};}
