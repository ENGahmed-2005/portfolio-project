import * as T from "three";
/** Original jump cycle on the original CC-BY character rig; no borrowed jump clip. */
export function makeAvatarJumpClip(idle?:T.AnimationClip){
 const times=[0,.12,.33,.53,.72];
 const motions:Record<string,number[]>={UpperLeg_L:[-.05,-.38,-.48,-.22,0],UpperLeg_R:[-.06,-.30,-.38,-.19,0],LowerLeg_L:[.1,.61,.68,.36,.04],LowerLeg_R:[.09,.46,.55,.30,.04],UpperArm_L:[-.08,-.32,-.40,-.15,0],UpperArm_R:[-.05,-.25,-.35,-.12,0],LowerArm_L:[-.03,-.24,-.30,-.12,0],LowerArm_R:[-.03,-.21,-.27,-.09,0],Spine:[-.03,-.10,-.08,.03,0]};
 const tracks=Object.entries(motions).map(([name,angles])=>{
  const baseTrack=idle?.tracks.find(t=>t.name===name+".quaternion");
  const base=baseTrack?new T.Quaternion().fromArray(Array.from(baseTrack.values)):new T.Quaternion();
  const values:number[]=[];const axis=new T.Vector3(1,0,0);
  for(const angle of angles){const q=base.clone().multiply(new T.Quaternion().setFromAxisAngle(axis,angle));values.push(q.x,q.y,q.z,q.w)}
  return new T.QuaternionKeyframeTrack(name+".quaternion",times,values)
 });
 return new T.AnimationClip("Jump",.72,tracks)
}

/** Original standing helm pose on the same game rig. No real-world control instructions. */
export function makeAvatarHelmClip(idle?:T.AnimationClip){
 const offsets:Record<string,number>={UpperArm_L:-.58,UpperArm_R:-.58,LowerArm_L:-.30,LowerArm_R:-.30,Spine:-.035};
 const tracks=(idle?.tracks??[]).map(t=>{const name=t.name.split(".quaternion")[0],angle=offsets[name];if(angle===undefined||!t.name.endsWith(".quaternion"))return t.clone();
 const q=new T.Quaternion().fromArray(Array.from(t.values)).multiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(1,0,0),angle));return new T.QuaternionKeyframeTrack(t.name,[0,1.2],[q.x,q.y,q.z,q.w,q.x,q.y,q.z,q.w])});
 return new T.AnimationClip("Sail",Math.max(1.2,idle?.duration??1.2),tracks);
}

/** Original looping swim gesture on the same rig, for the fictional water lane. */
export function makeAvatarSwimClip(idle?:T.AnimationClip){
 const times=[0,.25,.5,.75,1.0],tracks:T.KeyframeTrack[]=[];
 const motions:Record<string,number[]>={UpperArm_L:[-1.4,-.6,.2,-.6,-1.4],UpperArm_R:[.2,-.6,-1.4,-.6,.2],LowerArm_L:[-.1,-.55,-.6,-.3,-.1],LowerArm_R:[-.6,-.3,-.1,-.55,-.6],UpperLeg_L:[-.15,.12,.22,-.08,-.15],UpperLeg_R:[.22,-.08,-.15,.12,.22],LowerLeg_L:[.12,.24,.08,.17,.12],LowerLeg_R:[.08,.17,.12,.24,.08]};
 for(const t of idle?.tracks??[]){const n=t.name.split(".quaternion")[0],angles=motions[n];if(!angles||!t.name.endsWith(".quaternion")){tracks.push(t.clone());continue}const base=new T.Quaternion().fromArray(Array.from(t.values)),values:number[]=[];for(const a of angles){const q=base.clone().multiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(1,0,0),a));values.push(q.x,q.y,q.z,q.w)}tracks.push(new T.QuaternionKeyframeTrack(t.name,times,values))}
 return new T.AnimationClip("Swim",Math.max(1,idle?.duration??1),tracks)
}
