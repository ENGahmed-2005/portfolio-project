import * as T from "three";
/** The existing anatomical model uses symmetric upper-arm bones with
 * parent-local Z as the lateral swing axis. Relax the near-vertical
 * standing pose by six degrees away from the ribs. The original skin,
 * skeleton, animation timings, face, feet and all other tracks stay intact.
 * This is an authored idle-clip variation, not a per-frame deformation. */
export const IDLE_ARM_CLEARANCE=6*Math.PI/180;
export function relaxAvatarIdle(clip:T.AnimationClip){
 if(clip.name!=="Idle")return clip;
 const names=["UpperArm_L.quaternion","UpperArm_R.quaternion"];
 if(!names.every(name=>clip.tracks.some(track=>track.name===name&&track instanceof T.QuaternionKeyframeTrack)))return clip;
 const axis=new T.Vector3(0,0,1),q=new T.Quaternion();
 const tracks=clip.tracks.map(track=>{
  const side=names.indexOf(track.name);if(side<0)return track.clone();
  const delta=new T.Quaternion().setFromAxisAngle(axis,side===0?IDLE_ARM_CLEARANCE:-IDLE_ARM_CLEARANCE);
  const copy=track.clone();
  // Quaternion sign is naturally continuous because the same fixed unit
  // rotation is applied to every key; no extra keys or root motion.
  for(let i=0;i<copy.values.length;i+=4){q.fromArray(Array.from(track.values.slice(i,i+4))).premultiply(delta).normalize();q.toArray(copy.values,i)}
  return copy;
 });
 return new T.AnimationClip(clip.name,clip.duration,tracks,clip.blendMode);
}
