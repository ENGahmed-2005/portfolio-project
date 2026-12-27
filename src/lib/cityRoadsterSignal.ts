/** Fictional player-vehicle lamp response derived from achieved simulation
 * movement, not a model of real vehicle electronics or a driving aid. */
export type RoadsterSignal={speed:number;hold:number;braking:boolean;pending?:boolean};
export const idleRoadsterSignal:RoadsterSignal={speed:0,hold:0,braking:false};
export function stepRoadsterSignal(previous:RoadsterSignal,speed:number,input:number,dt:number,driving:boolean):RoadsterSignal{
 if(!driving||!Number.isFinite(speed)||!Number.isFinite(input)||!Number.isFinite(dt)||dt<=0)return idleRoadsterSignal;
 const last=Number.isFinite(previous.speed)?previous.speed:0;
 const opposing=(last>.35&&input<-.12)||(last<-.35&&input>.12);
 const coast=Math.abs(input)<.10&&Math.abs(last)>.70&&(Math.abs(last)-Math.abs(speed))/dt>2.20;
 const base=Number.isFinite(previous.hold)?Math.max(0,previous.hold):0;
 const hold=(opposing||coast) ? .24 : Math.max(0,base-dt);
 return {speed,hold,braking:hold>0,pending:Boolean(previous.pending||hold>0)};
}
/** Preserve a brief simulation cue across skipped GPU frames. Consume only
 * on an actual rendered frame; request a following frame for the tail reset. */
export function takeRoadsterFrame(signal:RoadsterSignal,driving:boolean){
 const braking=driving&&(signal.braking||Boolean(signal.pending));
 return {braking,next:driving?{...signal,pending:false}:idleRoadsterSignal,needsReset:braking&&!signal.braking};
}
export type RoadsterLampLevels={front:number;tail:number;rear:number;center:number};
export function roadsterLampLevels(light:"morning"|"sunset"|"night",braking:boolean):RoadsterLampLevels{
 const front=light==="night"?2.05:light==="sunset"?.82:.26;
 const tail=light==="night"?.82:light==="sunset"?.36:.12;
 const rear=braking?(light==="night"?2.60:2.10):tail;
 return {front,tail,rear,center:braking?(light==="night"?2.60:2.10):.04};
}
