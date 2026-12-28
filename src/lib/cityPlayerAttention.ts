/** Bounded reciprocal glance toward a nearby visible fictional resident.
 * Head-only visual state, no root, animation, collision, input or progress. */
export type AttentionTarget={id:string;x:number;z:number};
export type PlayerAttention={target:string|null;yaw:number};
export const NEUTRAL_PLAYER_ATTENTION:PlayerAttention={target:null,yaw:0};
export const PLAYER_ATTENTION_LIMIT=.36;
const clamp=(v:number,a:number,b:number)=>Math.min(b,Math.max(a,v));
const smooth=(v:number)=>{const q=clamp(v,0,1);return q*q*(3-2*q)};
const wrap=(v:number)=>Math.atan2(Math.sin(v),Math.cos(v));
export function stepPlayerAttention(previous:PlayerAttention,input:{x:number;z:number;heading:number;look:number;speed:number;dt:number;enabled:boolean;targets:readonly AttentionTarget[]}):PlayerAttention{
 const {x,z,heading,look,speed,dt,enabled,targets}=input;
 if(!enabled||![x,z,heading,look,speed,dt].every(Number.isFinite)||dt<=0)return NEUTRAL_PLAYER_ATTENTION;
 let chosen:AttentionTarget|null=null,desired=0,best=Infinity;
 if(Math.abs(speed)<=.12&&Math.abs(wrap(look-heading))<.7)for(const t of targets){
  const dx=t.x-x,dz=t.z-z,distance=Math.hypot(dx,dz);
  if(!t.id||!Number.isFinite(distance)||distance<.15||distance>=3.8)continue;
  const delta=wrap(Math.atan2(-dx,-dz)-heading);
  if(Math.abs(delta)>=1.35)continue;
  const score=distance-(t.id===previous.target?0.18:0);
  if(score>=best)continue;
  const fade=(1-smooth((distance-1.6)/2.2))*(1-smooth((Math.abs(delta)-.85)/.5));
  desired=clamp(delta,-PLAYER_ATTENTION_LIMIT,PLAYER_ATTENTION_LIMIT)*fade;chosen=t;best=score;
 }
 const old=Number.isFinite(previous.yaw)?clamp(previous.yaw,-PLAYER_ATTENTION_LIMIT,PLAYER_ATTENTION_LIMIT):0;
 const yaw=old+(desired-old)*(1-Math.exp(-Math.min(.18,dt)*(chosen?7:10)));
 return {target:chosen?.id??null,yaw:Math.abs(yaw)<.001?0:yaw};
}
