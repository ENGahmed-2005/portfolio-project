/**
 * Pure deterministic candidate ordering for a third-person camera arm.
 * The engine owns exact collision/visibility testing via the supplied clear
 * callback, so this helper has no Three.js dependency or scene allocations.
 */
export type CityCameraFramingOptions = {
  x:number; y:number; z:number; view:number;
  distance:number; height:number; walking:boolean;
  /** Wide tests include head & torso sightlines; narrow tests use the
   * engine's safe central ray only. Both should check camera occupancy. */
  clear:(cx:number,cy:number,cz:number,wide:boolean)=>boolean;
};
export type CityCameraFramingKind = "nominal"|"lateral"|"lowered"|"closer"|"raised"|
  "single-ray"|"unresolved"|"invalid";
export type CityCameraFramingResult = {
  x:number; y:number; z:number; arm:number; yawOffset:number;
  kind:CityCameraFramingKind; checks:number;
  /** A callback approved the candidate. Narrow approval does not imply
   * the wider avatar framing is entirely visible. */
  confirmed:boolean; wide:boolean;
};
type Candidate = {arm:number;offset:number;height:number;kind:CityCameraFramingKind};
const MAX_CHECKS=28;
const finite=(v:number)=>Number.isFinite(v);
const safe=(v:number)=>finite(v)?v:0;

export function chooseCityCameraFraming(o:CityCameraFramingOptions):CityCameraFramingResult {
  const {x,y,z,view,distance,height,walking,clear}=o;
  if(![x,y,z,view,distance,height].every(finite)||distance<=0||height<=0||typeof clear!=="function"){
    return {x:safe(x),y:safe(y),z:safe(z),arm:0,yawOffset:0,kind:"invalid",checks:0,confirmed:false,wide:false};
  }
  const minArm=Math.min(distance,2.7),closeArm=Math.max(minArm,distance*.76),shortArm=Math.max(minArm,distance*.52);
  const low=Math.min(height,Math.max(walking?1.90:2.70,height*.68));
  const closeHeight=Math.min(height,Math.max(walking?2.15:3.20,height*.77));
  const slightLift=height+(walking?.48:.75);
  const high=Math.max(height+(walking?1.35:1.5),walking?4.6:7.2);
  const emergencyLift=high+(walking?1.15:1.35);
  const tightArm=Math.min(shortArm,walking?2.35:3.5);const tightHeight=Math.min(height,walking?2.25:3.3);
  let checks=0;
  const tried=new Set<string>();
  function position(c:Candidate){
    const angle=view+c.offset;
    return {x:x+Math.sin(angle)*c.arm,y:y+c.height,z:z+Math.cos(angle)*c.arm,arm:c.arm,yawOffset:c.offset};
  }
  function check(c:Candidate,wide:boolean):CityCameraFramingResult|null{
    if(checks>=MAX_CHECKS)return null;
    const key=[c.arm,c.offset,c.height,wide].join(":");
    if(tried.has(key))return null;
    tried.add(key);
    const p=position(c);checks++;
    if(!clear(p.x,p.y,p.z,wide))return null;
    return {...p,kind:wide?c.kind:"single-ray",checks,confirmed:true,wide};
  }
  const nominal:Candidate={arm:distance,offset:0,height,kind:"nominal"};
  const first=check(nominal,true);
  if(first)return first;

  // Try subtle side steps at the full arm before sacrificing useful framing.
  // Symmetric offsets are interleaved and limited to .4 radians.
  const candidates:Candidate[]=[
    {arm:distance,offset:.18,height,kind:"lateral"},
    {arm:distance,offset:-.18,height,kind:"lateral"},
    {arm:distance,offset:.36,height,kind:"lateral"},
    {arm:distance,offset:-.36,height,kind:"lateral"},
    // Under a portico or low tree canopy, lower before jumping upward.
    {arm:distance,offset:0,height:low,kind:"lowered"},
    {arm:distance,offset:.24,height:low,kind:"lowered"},
    {arm:distance,offset:-.24,height:low,kind:"lowered"},
    {arm:distance,offset:0,height:slightLift,kind:"raised"},
    {arm:distance,offset:.26,height:slightLift,kind:"raised"},
    {arm:distance,offset:-.26,height:slightLift,kind:"raised"},
    {arm:closeArm,offset:0,height:closeHeight,kind:"closer"},
    {arm:closeArm,offset:.28,height:closeHeight,kind:"closer"},
    {arm:closeArm,offset:-.28,height:closeHeight,kind:"closer"},
    {arm:shortArm,offset:0,height:low,kind:"closer"},
    {arm:shortArm,offset:.28,height:low,kind:"closer"},
    {arm:shortArm,offset:-.28,height:low,kind:"closer"},
    // Last wide attempts: a shorter arm with a moderate elevated view.
    {arm:shortArm,offset:0,height:high,kind:"raised"},
    {arm:shortArm,offset:0,height:emergencyLift,kind:"raised"},
    // Real poles and closely spaced trees can block even the normal short arm.
    // A last close shoulder view retains visibility without hiding solid geometry.
    {arm:tightArm,offset:.62,height:tightHeight,kind:"closer"},
    {arm:tightArm,offset:-.62,height:tightHeight,kind:"closer"},
    {arm:tightArm,offset:0,height:tightHeight,kind:"closer"},
    {arm:tightArm,offset:0,height:low,kind:"closer"},
  ];
  for(const candidate of candidates){const candidateResult=check(candidate,true);if(candidateResult)return candidateResult}

  // A narrowly clear sightline is preferable to an unverified position,
  // but only after all wide candidates have failed.
  const single:Candidate[]=[
    nominal,
    {arm:distance,offset:.18,height,kind:"lateral"},
    {arm:distance,offset:-.18,height,kind:"lateral"},
    {arm:distance,offset:0,height:low,kind:"lowered"},
    {arm:shortArm,offset:0,height:low,kind:"closer"},
  ];
  for(const candidate of single){const candidateResult=check(candidate,false);if(candidateResult)return candidateResult}

  // Give the caller a finite fallback but explicitly do NOT assert it is
  // safe. The engine may keep a previously validated pose instead.
  return {...position({arm:shortArm,offset:0,height:low,kind:"unresolved"}),
    kind:"unresolved",checks,confirmed:false,wide:false};
}

/** A valid goal is not enough: a lerped rendered camera may be inside a
 * beam/facade, or trail far behind when frames are skipped. Check the actual
 * blend using the same sightline query, and snap only to a verified goal. */
export type GuardCameraPoint={x:number;y:number;z:number};
export type CameraBlendKind="smooth"|"snap-obstacle"|"snap-lag"|"unresolved";
export function guardCameraBlend(candidate:GuardCameraPoint,goal:GuardCameraPoint,maxLag:number,lookLag:number,clear:(p:GuardCameraPoint)=>boolean):{kind:CameraBlendKind;safe:boolean}{
 const valid=clear(candidate);
 const lag=Math.hypot(candidate.x-goal.x,candidate.y-goal.y,candidate.z-goal.z)>maxLag||lookLag>maxLag*.6;
 if(valid&&!lag)return {kind:"smooth",safe:true};
 if(clear(goal))return {kind:valid?"snap-lag":"snap-obstacle",safe:true};
 return {kind:"unresolved",safe:valid};
}
