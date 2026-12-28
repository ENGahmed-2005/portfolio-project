import * as T from "three";
import {clamp} from "../lib/city";

/** Visual response only: derive wheel travel from the heading actually
 * achieved by the fictional boat. No change to its separation or navigation. */
export function helmWheelStep(previous:number,oldHeading:number,newHeading:number,dt:number){
 if(![previous,oldHeading,newHeading,dt].every(Number.isFinite)||dt<0)return 0;
 if(dt===0)return clamp(previous,-.40,.40);
 const turn=Math.atan2(Math.sin(newHeading-oldHeading),Math.cos(newHeading-oldHeading))/dt;
 const target=clamp(turn*.34,-.40,.40);
 const next=clamp(previous+(target-previous)*(1-Math.exp(-8*Math.min(dt,.18))),-.40,.40);
 return Math.abs(next)<.0005?0:next;
}

/** Align the rendered avatar to the exact rigid transform of the hull. The
 * model faces local -Z whereas the hull's bow is +Z. The player's logical
 * ground coordinates and camera target are deliberately not changed. */
const facing=new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),Math.PI);
export const helmDeckAnchor=new T.Vector3(0,.365,-.18);
export function alignHelmOperator(person:T.Group,hull:T.Group){
 hull.updateWorldMatrix(true,false);
 person.position.copy(helmDeckAnchor).applyMatrix4(hull.matrixWorld);
 person.quaternion.copy(hull.quaternion).multiply(facing);
 person.updateWorldMatrix(true,true);
}

type Arm={upper:T.Object3D;lower:T.Object3D;end:T.Object3D;side:number};
type Saved={bone:T.Object3D;rotation:T.Quaternion};
export function createHelmGrip(arms:readonly Arm[]){
 const saved:Saved[]=arms.flatMap(a=>[a.upper,a.lower]).map(bone=>({bone,rotation:new T.Quaternion()}));
 const target=new T.Vector3(),from=new T.Vector3(),to=new T.Vector3(),end=new T.Vector3(),delta=new T.Quaternion(),identity=new T.Quaternion();
 const worldShoulder=new T.Vector3(),worldElbow=new T.Vector3(),shoulderToHand=new T.Vector3(),elbowToHand=new T.Vector3(),bend=new T.Vector3();
 let applied=false;
 function restore(){if(!applied)return;for(const s of saved)s.bone.quaternion.copy(s.rotation);applied=false}
 function pointJoint(joint:T.Object3D,tip:T.Object3D,wanted:T.Vector3,limit:number){
  joint.updateWorldMatrix(true,true);tip.getWorldPosition(end);
  from.copy(end);joint.worldToLocal(from);to.copy(wanted);joint.worldToLocal(to);
  if(from.lengthSq()<1e-8||to.lengthSq()<1e-8)return;
  delta.setFromUnitVectors(from.normalize(),to.normalize());
  const angle=delta.angleTo(identity);
  if(angle>limit)delta.slerp(identity,1-limit/angle);
  joint.quaternion.multiply(delta).normalize();
 }
 // The wheel is a real scene node, with three spokes. Its two points move
 // together as it turns. Use a bent-elbow initial estimate, then a small
 // fixed number of local rotational corrections for the existing rigs.
 function apply(wheel:T.Object3D,radius=.185){
  restore();for(const s of saved)s.rotation.copy(s.bone.quaternion);applied=true;
  const errors:number[]=[];
  for(const a of arms){
   // Match the correct side via the measured shoulder in wheel space. The
   // original HD rig flips its local axes relative to the low-data model.
   a.upper.getWorldPosition(worldShoulder);const side=wheel.worldToLocal(worldShoulder.clone()).x<0?-1:1;
   target.set(side*radius,0,-.015);wheel.localToWorld(target);
   a.upper.getWorldPosition(worldShoulder);a.lower.getWorldPosition(worldElbow);a.end.getWorldPosition(end);
   const l1=worldElbow.distanceTo(worldShoulder),l2=end.distanceTo(worldElbow);
   shoulderToHand.copy(target).sub(worldShoulder);const d=Math.max(.001,shoulderToHand.length());
   const u=shoulderToHand.normalize(),reach=clamp(d,Math.abs(l1-l2)+.001,l1+l2-.001);
   const along=(l1*l1-l2*l2+reach*reach)/(2*reach),perp=Math.sqrt(Math.max(0,l1*l1-along*along));
   // Elbows fall toward the deck and slightly outwards, not through the chest.
   bend.set(side*.35,-1,0).applyQuaternion(wheel.getWorldQuaternion(new T.Quaternion()));
   bend.addScaledVector(u,-bend.dot(u)).normalize();
   elbowToHand.copy(worldShoulder).addScaledVector(u,along).addScaledVector(bend,perp);
   pointJoint(a.upper,a.lower,elbowToHand,Math.PI);
   pointJoint(a.lower,a.end,target,Math.PI);
   for(let i=0;i<6;i++){pointJoint(a.upper,a.end,target,.28);pointJoint(a.lower,a.end,target,.32)}
   a.end.getWorldPosition(end);errors.push(end.distanceTo(target));
  }
  return errors;
 }
 return {apply,restore};
}
export function createSkinnedHelmGrip(root:T.Group){
 const arms:Arm[]=[];
 for(const [side,tag] of [[-1,"L"],[1,"R"]] as const){
  const upper=root.getObjectByName("UpperArm_"+tag),lower=root.getObjectByName("LowerArm_"+tag),end=root.getObjectByName("Hand_"+tag);
  if(!upper||!lower||!end)return null;arms.push({upper,lower,end,side});
 }
 return createHelmGrip(arms);
}
