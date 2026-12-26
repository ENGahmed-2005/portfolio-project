/** Personal follow-camera preference, separate from game progress, the
 * physics solver, photo camera and aerial overview. */
export const FOLLOW_CAMERA_KEY="amk-city-follow-camera-v1";
export const followCameraPresets=["near","standard","wide"] as const;
export type FollowCameraPreset=typeof followCameraPresets[number];
export function normalizeFollowCamera(value:unknown):FollowCameraPreset{
 return value==="near"||value==="wide"||value==="standard"?value:"standard";
}
export function nextFollowCamera(value:FollowCameraPreset):FollowCameraPreset{
 const i=followCameraPresets.indexOf(normalizeFollowCamera(value));return followCameraPresets[(i+1)%followCameraPresets.length];
}
const finite=(n:number,fallback=0)=>Number.isFinite(n)?n:fallback;
const clamp=(n:number,lo:number,hi:number)=>Math.min(hi,Math.max(lo,n));
/** Requested arm and eye height go through the existing camera collision
 * solver. This is not a promise that a wide arm fits a narrow street. */
export const FOLLOW_ZOOM_MIN=.72,FOLLOW_ZOOM_MAX=1.45;
export function normalizeFollowZoom(value:number){return clamp(finite(value,1),FOLLOW_ZOOM_MIN,FOLLOW_ZOOM_MAX)}
/** Wheel deltas are normalized across pixel, line and page wheel modes. */
export function advanceFollowZoom(value:number,deltaY:number,deltaMode=0){
 const pixels=clamp(finite(deltaY)*(deltaMode===1?16:deltaMode===2?160:1),-450,450);
 return normalizeFollowZoom(normalizeFollowZoom(value)*Math.exp(pixels*.0015));
}
export function followCameraRequest(preset:FollowCameraPreset,walking:boolean,studioFocus:number,constrainedFocus:number,pitch:number,jump:number,zoom=1){
 const f=clamp(finite(studioFocus),0,1),c=clamp(finite(constrainedFocus),0,1),p=finite(pitch),j=Math.max(0,finite(jump));
 let distance=walking?9.2+f*4:16.2;
 let height=walking?3.9+f*.9:7;
 let ahead=walking?2.05:4.6;
 switch(normalizeFollowCamera(preset)){
  case "near":distance=walking?6.5+f*3:11.2;height=walking?3.0+f*.8:5.0;ahead=walking?1.55:3.2;break;
  case "wide":distance=walking?14+f*3:22;height=walking?5.8+f*.9:9.3;ahead=walking?2.8:5.7;break;
 }
 const z=normalizeFollowZoom(zoom);
 return {distance:distance*z,height:Math.max(1.8,height*(1+(z-1)*.65)+p+j*.7),ahead:ahead*(1+(z-1)*.4),lookHeight:(walking?1.4+f*.9+c:1.15)+j*.6};
}

export const LOOK_SENSITIVITY_KEY="amk-city-look-sensitivity-v1";
export type LookSensitivity="slow"|"standard"|"fast";
export function normalizeLookSensitivity(v:unknown):LookSensitivity{return v==="slow"||v==="fast"?v:"standard";}
export function lookSensitivityScale(v:LookSensitivity){return v==="slow"?.55:v==="fast"?1.55:1;}

/** Interior lens and arm requests, clamped again by the existing room bounds. */
export function interiorFollowRequest(preset:FollowCameraPreset,zoom=1,pitch=0){
 const mode=normalizeFollowCamera(preset),z=normalizeFollowZoom(zoom),p=clamp(finite(pitch),-2,2);
 const base=mode==="near"?{distance:3.6,height:2.7,fov:55}:mode==="wide"?{distance:6.9,height:3.65,fov:69}:{distance:5.1,height:3.15,fov:62};
 return {distance:base.distance*z,height:clamp(base.height+(z-1)*.7+p*.18,2.55,3.95),fov:base.fov};
}
