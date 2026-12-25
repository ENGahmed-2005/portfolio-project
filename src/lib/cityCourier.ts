import { places } from "./city";

export const COURIER_STATIONS = ["experience","khotwa","menupilot"] as const;
export type CourierStationId = typeof COURIER_STATIONS[number];
export const COURIER_STAMP_RADIUS = 3;
export type CourierSnapshot = {
  x:number; z:number; travelDistance:number; travelEpoch:number; walking:boolean;
};
export type CourierStartSnapshot = Omit<CourierSnapshot,"walking">&{walking?:boolean};
export type CourierNotice = "started"|"ready"|"stamped"|"completed"|"too-far"|"exit-car"|
  "insufficient-travel"|"invalidated"|"cancelled"|"already-finished";
export type CourierStatus = "active"|"completed"|"cancelled"|"invalidated";
export type CourierStamp = {
  id:CourierStationId;
  x:number;z:number;
  travelDistance:number;
};
export type CourierState = {
  readonly status:CourierStatus;
  readonly notice:CourierNotice;
  readonly reason?:string;
  readonly epoch:number;
  readonly startTravelDistance:number;
  readonly stamps:readonly CourierStamp[];
  readonly snapshot:Readonly<CourierSnapshot>;
};
export type CourierTarget = {
  id:CourierStationId;
  x:number;z:number;
  legMinDistance:number;
};
const EPS=.000001;

const stationPoints = COURIER_STATIONS.map(id=>{
  const station=places.find(p=>p.id===id);
  if(!station)throw new Error("Unknown courier station "+id);
  return {id,x:station.bay[0],z:station.bay[1]};
});
const gap=(a:{x:number;z:number},b:{x:number;z:number})=>Math.hypot(a.x-b.x,a.z-b.z);
const validSnapshot=(s:unknown):s is CourierSnapshot=>{
  if(!s||typeof s!=="object")return false;
  const p=s as CourierSnapshot;
  return Number.isFinite(p.x)&&Number.isFinite(p.z)&&Number.isFinite(p.travelDistance)&&
    p.travelDistance>=0&&Number.isSafeInteger(p.travelEpoch)&&p.travelEpoch>=0&&typeof p.walking==="boolean";
};
function invalidate(state:CourierState,reason:string):CourierState{
  return {...state,status:"invalidated",notice:"invalidated",reason};
}
const invalidOrigin:CourierSnapshot={x:0,z:0,travelDistance:0,travelEpoch:0,walking:false};

/**
 * A fictional, optional portfolio passport circuit. The start is not a
 * stamp and does not award XP. These counters are supplied by the live world
 * engine; neither map browsing nor a planned route advances them.
 */
export function startCourier(snapshot:CourierStartSnapshot):CourierState{
  const normalized = snapshot&&typeof snapshot==="object"?
    {...snapshot,walking:snapshot.walking===undefined?false:snapshot.walking}:invalidOrigin;
  if(!snapshot||typeof snapshot!=="object"||!validSnapshot(normalized)){
    return {status:"invalidated",notice:"invalidated",reason:"invalid-snapshot",epoch:0,startTravelDistance:0,stamps:[],snapshot:invalidOrigin};
  }
  return {status:"active",notice:"started",epoch:normalized.travelEpoch,startTravelDistance:normalized.travelDistance,stamps:[],snapshot:{...normalized}};
}

export function courierTarget(state:CourierState):CourierTarget|null{
  if(state.status!=="active")return null;
  const i=state.stamps.length,current=stationPoints[i];
  if(!current)return null;
  // Walking may take a smaller route than the line distance and a driver
  // may park within the stamp approach radius. Require substantial actual
  // travel, not an excessively rigid odometer matching a planned line.
  const previous=stationPoints[i-1];
  const legMinDistance=previous?Math.max(4,Math.min(gap(previous,current)*.65,18)):0;
  return {...current,legMinDistance};
}

export function courierProgress(state:CourierState){
  const target=courierTarget(state),last=state.stamps[state.stamps.length-1];
  const legTravel=Math.max(0,state.snapshot.travelDistance-(last?.travelDistance??state.startTravelDistance));
  const legRequired=target?.legMinDistance??0;
  const distanceToTarget=target?gap(state.snapshot,target):0;
  const eligible=!!target&&state.snapshot.walking&&distanceToTarget<=COURIER_STAMP_RADIUS+EPS&&legTravel+EPS>=legRequired;
  return {stamps:state.stamps.length,total:COURIER_STATIONS.length,next:target,
    legTravel,legRequired,distanceToTarget,eligible};
}

/**
 * Observe an actual engine snapshot. A teleport/recreation starts a new
 * travel epoch and permanently invalidates the active circuit; the old
 * stamps do not become a completed badge. Snapshot regressions or invalid
 * numeric values fail closed, as do position jumps unexplained by travel.
 */
export function observeCourier(state:CourierState,snapshot:CourierSnapshot):CourierState{
  if(state.status!=="active")return state;
  if(!validSnapshot(snapshot))return invalidate(state,"invalid-snapshot");
  if(snapshot.travelEpoch!==state.epoch)return invalidate(state,"travel-epoch-changed");
  if(snapshot.travelDistance+EPS<state.snapshot.travelDistance)return invalidate(state,"travel-distance-regressed");
  // Entering/exiting the parked car can move the player to its seat or
  // door without increasing the odometer. Allow a small mode-transition
  // relocation; it never counts as travel for a leg.
  const tolerance=snapshot.walking===state.snapshot.walking?.45:6.5;
  const moved=snapshot.travelDistance-state.snapshot.travelDistance;
  if(gap(snapshot,state.snapshot)>moved+tolerance+EPS)return invalidate(state,"unexplained-position-change");
  const retained={...snapshot,travelDistance:Math.max(snapshot.travelDistance,state.snapshot.travelDistance)};
  if(retained.x===state.snapshot.x&&retained.z===state.snapshot.z&&retained.travelDistance===state.snapshot.travelDistance&&retained.walking===state.snapshot.walking)return state;
  return {...state,snapshot:retained};
}

/**
 * Request the single next ordered stamp at the actual bay, on foot and
 * without changing travel epoch. No selection of arbitrary stamp IDs.
 * Completed/cancelled/invalidated states are terminal and replay-safe.
 */
export function confirmCourier(state:CourierState,snapshot:CourierSnapshot):CourierState{
  if(state.status!=="active")return state;
  const current=observeCourier(state,snapshot);
  if(current.status!=="active")return current;
  const progress=courierProgress(current),target=progress.next;
  if(!target)return invalidate(current,"invalid-stamp-order");
  if(progress.distanceToTarget>COURIER_STAMP_RADIUS+EPS)return {...current,notice:"too-far",reason:"target-outside-radius"};
  if(!current.snapshot.walking)return {...current,notice:"exit-car",reason:"stamp-on-foot"};
  if(progress.legTravel+EPS<progress.legRequired)return {...current,notice:"insufficient-travel",reason:"leg-travel-below-minimum"};
  // The first stamp is always ordered and near the origin desk; no leg
  // requirement so a player already at the start can begin immediately.
  const stamp={id:target.id,x:current.snapshot.x,z:current.snapshot.z,travelDistance:current.snapshot.travelDistance};
  const stamps=[...current.stamps,stamp];
  const complete=stamps.length===COURIER_STATIONS.length;
  return {...current,stamps,status:complete?"completed":"active",notice:complete?"completed":"stamped",reason:undefined};
}
export function cancelCourier(state:CourierState):CourierState{
  if(state.status!=="active")return state;
  return {...state,status:"cancelled",notice:"cancelled",reason:undefined};
}

/** Only the first transition into the terminal completed state may be rewarded. */
export function courierJustCompleted(previous:CourierState,next:CourierState){
  return previous.status==="active"&&next.status==="completed"&&
    previous.stamps.length===COURIER_STATIONS.length-1&&
    next.stamps.length===COURIER_STATIONS.length&&
    next.stamps.every((stamp,i)=>stamp.id===COURIER_STATIONS[i])&&
    previous.epoch===next.epoch;
}
