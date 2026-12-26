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
export function followCameraRequest(preset:FollowCameraPreset,walking:boolean,studioFocus:number,constrainedFocus:number,pitch:number,jump:number){
 const f=clamp(finite(studioFocus),0,1),c=clamp(finite(constrainedFocus),0,1),p=finite(pitch),j=Math.max(0,finite(jump));
 let distance=walking?9.2+f*4:16.2;
 let height=walking?3.9+f*.9:7;
 let ahead=walking?2.05:4.6;
 switch(normalizeFollowCamera(preset)){
  case "near":distance=walking?6.5+f*3:11.2;height=walking?3.0+f*.8:5.0;ahead=walking?1.55:3.2;break;
  case "wide":distance=walking?14+f*3:22;height=walking?5.8+f*.9:9.3;ahead=walking?2.8:5.7;break;
 }
 return {distance,height:Math.max(1.8,height+p+j*.7),ahead,lookHeight:(walking?1.4+f*.9+c:1.15)+j*.6};
}
