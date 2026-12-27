import * as T from "three";
import type {ResidentGreetingPose} from "./cityResidentGreeting";
/** The existing generic CC0 human has right-arm bones. Apply a small
 * body-oriented additive gesture and restore the exact mixer base before
 * each frame or cache disposal. The root and other bones are untouched. */
export function createResidentGreetingRig(root:T.Object3D,body:T.Object3D){
 const upper=root.getObjectByName("UpperArm_R"),lower=root.getObjectByName("LowerArm_R");
 if(!(upper instanceof T.Bone)||!(lower instanceof T.Bone)||!upper.parent||!lower.parent)return null;
 const uBase=new T.Quaternion(),lBase=new T.Quaternion(),bodyQ=new T.Quaternion(),parentQ=new T.Quaternion(),delta=new T.Quaternion(),axis=new T.Vector3(),p=new T.Vector3();
 const xAxis=new T.Vector3(1,0,0),zAxis=new T.Vector3(0,0,1);
 let active=false;
 const side=body.worldToLocal(upper.getWorldPosition(p)).x<0?-1:1;
 function restore(){if(active){upper!.quaternion.copy(uBase);lower!.quaternion.copy(lBase);active=false}}
 function rotate(bone:T.Bone,dir:T.Vector3,angle:number){
  if(Math.abs(angle)<.00001)return;
  bone.parent!.getWorldQuaternion(parentQ).invert();
  axis.copy(dir).applyQuaternion(bodyQ).applyQuaternion(parentQ).normalize();
  bone.quaternion.premultiply(delta.setFromAxisAngle(axis,angle)).normalize();
 }
 function apply(pose:ResidentGreetingPose){
  restore();
  if(!Object.values(pose).every(Number.isFinite)||Math.abs(pose.outward)+Math.abs(pose.forward)+Math.abs(pose.elbow)<.0005)return {upper:0,lower:0};
  uBase.copy(upper!.quaternion);lBase.copy(lower!.quaternion);
  body.getWorldQuaternion(bodyQ);
  rotate(upper as T.Bone,zAxis,side*pose.outward);
  rotate(upper as T.Bone,xAxis,pose.forward);
  rotate(lower as T.Bone,xAxis,pose.elbow);
  active=true;
  return {upper:upper!.quaternion.angleTo(uBase),lower:lower!.quaternion.angleTo(lBase)};
 }
 return {restore,apply};
}
