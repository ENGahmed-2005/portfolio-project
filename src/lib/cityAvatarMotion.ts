export type AvatarMotion="Idle"|"Walk"|"Run"|"Jump"|"Sail"|"Swim";
export function avatarCadence(name:AvatarMotion,speed:number){
 if(!Number.isFinite(speed))return 1;
 const v=Math.abs(speed);
 if(name==="Walk")return Math.max(.55,Math.min(1.75,v/2.05));
 if(name==="Swim")return .65+Math.min(1,v/2.15)*.65;
 if(name==="Run")return Math.max(.85,Math.min(1.6,v/4.7));
 return 1;
}
/** A restrained original local pose while airborne; physics stays unchanged. */
export function airbornePose(height:number,velocity:number){
 if(!Number.isFinite(height)||height<=0)return {leg:0,arm:0,knee:0};
 const tuck=Math.min(1,Math.max(0,height/.63)),descending=velocity<0;
 return {leg:.22+.35*tuck,arm:.25+.4*tuck,knee:descending?.22+.38*tuck:.45+.40*tuck};
}
