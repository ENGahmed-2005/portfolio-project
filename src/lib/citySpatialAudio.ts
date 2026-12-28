import {canals,coastalShoreX,kioskPosition,places,type CityId} from "./city";

/** Local fictional-world audio only. Gain is a normalized strength, pan is
 * relative to the walker view or the car body; no real location data. */
export type CityAudioField={
 waterLevel:number;waterPan:number;typingLevel:number;typingPan:number;typingSource:CityId|null
};
export const neutralAudioField:CityAudioField=Object.freeze({waterLevel:0,waterPan:0,typingLevel:0,typingPan:0,typingSource:null});
const kiosks=places.map(p=>{const [x,z]=kioskPosition(p);return {id:p.id,x,z}});
const cap=(v:number,lo:number,hi:number)=>Math.min(hi,Math.max(lo,v));
// Normalize negative zero at the center of a stereo field so exact neutral
// values stay stable as a nearby overlapping source moves across the center.
const rounded=(v:number)=>{const n=Math.round(v*1000)/1000;return Object.is(n,-0)?0:n};
/** Bounded smoothstep falloff: both near and far boundaries have zero slope. */
export function soundFalloff(distance:number,near:number,far:number){
 if(!Number.isFinite(distance)||!Number.isFinite(near)||!Number.isFinite(far)||far<=near)return 0;
 const t=cap((distance-near)/(far-near),0,1);return 1-t*t*(3-2*t);
}
/** Car forward is -Z at heading zero. A small centre dead-space avoids
 * left/right flips when crossing a source or standing directly on it. */
export function soundPan(dx:number,dz:number,heading:number|undefined,spread:number){
 if(!Number.isFinite(dx)||!Number.isFinite(dz)||!Number.isFinite(heading)||!Number.isFinite(spread))return 0;
 const h=heading??0;return cap((dx*Math.cos(h)-dz*Math.sin(h))/Math.max(3,Math.hypot(dx,dz)),-1,1)*cap(spread,0,1);
}
export function cityAudioField(x:number,z:number,heading:number|undefined,world:boolean):CityAudioField{
 if(!world||!Number.isFinite(x)||!Number.isFinite(z))return neutralAudioField;
 // Coastal promenade is initially 16–25m from the actual sand/water edge.
 // Multiple banks crossfade continuously rather than switching at thresholds.
 const sea=coastalShoreX(z)-x;
 const shoreLevel=soundFalloff(Math.abs(sea),20,70);
 let dry=1-shoreLevel,waterWeight=shoreLevel*shoreLevel,waterPan=waterWeight*soundPan(sea,0,heading,.72);
 for(const canal of canals){
  const dz=canal.z-z,level=.78*soundFalloff(Math.max(0,Math.abs(dz)-canal.width/2),1.5,25),w=level*level;
  dry*=1-level;waterWeight+=w;waterPan+=w*soundPan(0,dz,heading,.72);
 }
 // The loudest workstation determines cadence, but overlapping stations
 // blend their directional contribution so the stereo mix doesn't jump.
 let typingLevel=0,typingSource:CityId|null=null,typingWeight=0,typingPan=0;
 for(const kiosk of kiosks){
  const dx=kiosk.x-x,dz=kiosk.z-z,level=soundFalloff(Math.hypot(dx,dz),2,18);
  if(level>typingLevel){typingLevel=level;typingSource=kiosk.id}
  const w=level*level;typingWeight+=w;typingPan+=w*soundPan(dx,dz,heading,.85);
 }
 return {waterLevel:rounded(cap(1-dry,0,1)),waterPan:rounded(cap(waterWeight?waterPan/waterWeight:0,-.72,.72)),
  typingLevel:rounded(typingLevel),typingPan:rounded(cap(typingWeight?typingPan/typingWeight:0,-.85,.85)),typingSource};
}

/** Original movement sound mix. Fictional boat/swim effects never play the car engine. */
export type WaterTravel="boat"|"swim";
export function cityMovementAudio(speed:number,walking:boolean|undefined,waterTravel:WaterTravel|undefined,effects:boolean|undefined){
 const v=Number.isFinite(speed)?Math.abs(speed):0,enabled=effects!==false;
 const footPace=enabled&&walking&&!waterTravel?Math.min(1,v/4.8):0;
 const carPace=enabled&&!walking&&!waterTravel?Math.min(1,v/14):0;
 const waterPace=enabled&&waterTravel?Math.min(1,v/(waterTravel==="swim"?2.15:5.6)):0;
 return {footPace,carPace,waterPace,footGain:footPace>.0333?.48:0,carGain:enabled&&!walking&&!waterTravel?.5:0,waterGain:waterPace>.045?.28+.12*waterPace:0};
}

export type TrafficAudioSource={x:number;z:number;speed:number;visible?:boolean};
export type TrafficAudioField={level:number;pan:number;pace:number};
export const neutralTrafficAudio:TrafficAudioField=Object.freeze({level:0,pan:0,pace:0});
/** One bounded directional wash of local fictional road noise. Weighted
 * by actual vehicle speed/distance; stationary or off-screen vehicles are
 * silent, so paused/reduced-motion scenes cannot play phantom traffic. */
export function cityTrafficAudioField(x:number,z:number,heading:number|undefined,vehicles:readonly TrafficAudioSource[]|undefined,active:boolean):TrafficAudioField{
 if(!active||!Number.isFinite(x)||!Number.isFinite(z)||!vehicles?.length)return neutralTrafficAudio;
 let total=0,weight=0,pan=0,pace=0;
 for(const v of vehicles){
  if(v.visible===false||!Number.isFinite(v.x)||!Number.isFinite(v.z)||!Number.isFinite(v.speed))continue;
  const speed=cap(Math.abs(v.speed)/4.4,0,1);
  if(speed<.04)continue;
  const dx=v.x-x,dz=v.z-z,distance=Math.hypot(dx,dz),strength=soundFalloff(distance,3,26)*Math.min(1,speed*1.35);
  const w=strength*strength;
  total=Math.max(total,strength);weight+=w;pan+=w*soundPan(dx,dz,heading,.82);pace+=w*speed;
 }
 if(weight<.000001)return neutralTrafficAudio;
 return {level:rounded(total),pan:rounded(cap(pan/weight,-.82,.82)),pace:rounded(cap(pace/weight,0,1))};
}
