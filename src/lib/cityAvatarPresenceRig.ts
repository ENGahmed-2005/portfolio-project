import * as T from "three";
import type {AvatarPresence} from "./cityAvatarPresence";
/** Add only chest and head rotations to the actual animated bones. Restore
 * base mixer output before the next animation tick, preventing accumulation. */
export function createAvatarPresenceRig(root:T.Object3D,body:T.Object3D){
 const chest=root.getObjectByName("Chest"),head=root.getObjectByName("Head");
 if(!(chest instanceof T.Bone)||!(head instanceof T.Bone)||!chest.parent||!head.parent)return null;
 const chestBase=new T.Quaternion(),headBase=new T.Quaternion(),bodyQ=new T.Quaternion(),parentQ=new T.Quaternion(),delta=new T.Quaternion(),axis=new T.Vector3();
 const xAxis=new T.Vector3(1,0,0),yAxis=new T.Vector3(0,1,0),zAxis=new T.Vector3(0,0,1);
 let applied=false;
 function restore(){if(applied){chest!.quaternion.copy(chestBase);head!.quaternion.copy(headBase);applied=false}}
 function rotate(bone:T.Object3D,dir:T.Vector3,angle:number){if(Math.abs(angle)<.00001)return;
  bone.parent!.getWorldQuaternion(parentQ).invert();axis.copy(dir).applyQuaternion(bodyQ).applyQuaternion(parentQ).normalize();
  bone.quaternion.premultiply(delta.setFromAxisAngle(axis,angle)).normalize();
 }
 function apply(pose:AvatarPresence){restore();
  if(!Number.isFinite(pose.pitch)||!Number.isFinite(pose.roll)||!Number.isFinite(pose.headYaw)||Math.abs(pose.pitch)+Math.abs(pose.roll)+Math.abs(pose.headYaw)<.0005)return;
  chestBase.copy(chest!.quaternion);headBase.copy(head!.quaternion);
  body.getWorldQuaternion(bodyQ);rotate(chest!,xAxis,pose.pitch);rotate(chest!,zAxis,pose.roll);rotate(head!,yAxis,pose.headYaw);applied=true;
 }
 return {restore,apply,headAngle:()=>applied?head.quaternion.angleTo(headBase):0};
}
