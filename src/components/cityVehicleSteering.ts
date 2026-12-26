import * as T from "three";
import type {CitySteering} from "@/lib/citySteering";

export const roadsterFrontBrakeNames=["TR.DEF-WheelBrake.Ft.R","TR.DEF-WheelBrake.Ft.L"] as const;
export type SteeringPivot={pivot:T.Object3D;axis:T.Vector3;side:"left"|"right"};
export type SpinPivot={wheel:T.Object3D;sign:1|-1};
export type RoadsterSteeringRig={front:SteeringPivot[];spin:SpinPivot[];brakes:number};
const nameOf=(o:T.Object3D)=>String(o.userData.name??o.name);
const wx=new T.Vector3(1,0,0),up=new T.Vector3(0,1,0);
export function applySteering(pivots:readonly SteeringPivot[],angles:CitySteering){
 for(const p of pivots)p.pivot.quaternion.setFromAxisAngle(p.axis,angles[p.side]);
}
export function steeringAngle(p:SteeringPivot){
 const q=p.pivot.quaternion;
 return 2*Math.atan2(q.x*p.axis.x+q.y*p.axis.y+q.z*p.axis.z,q.w);
}
/** Preserve the imported model, local axle direction, and exact neutral
 * transforms. The brake caliper is a sibling: it steers with the wheel but
 * does not spin with it. Verify the expected named hierarchy before editing. */
export function makeRoadsterSteeringRig(root:T.Object3D,wheels:readonly T.Object3D[]):RoadsterSteeringRig|null{
 const names=new Map<string,T.Object3D>();let duplicate=false;
 for(const w of wheels){const n=nameOf(w);if(names.has(n))duplicate=true;names.set(n,w)}
 const fronts=["TR.DEF-Wheel.Ft.R","TR.DEF-Wheel.Ft.L"].map(n=>names.get(n));
 const backs=["TR.DEF-Wheel.Bk.R","TR.DEF-Wheel.Bk.L"].map(n=>names.get(n));
 if(duplicate||wheels.length!==4||fronts.some(w=>!w)||backs.some(w=>!w))return null;
 const brakes=new Map<string,T.Object3D>();root.traverse(o=>{const n=nameOf(o);if((roadsterFrontBrakeNames as readonly string[]).includes(n)){if(brakes.has(n))duplicate=true;brakes.set(n,o)}});
 if(duplicate||brakes.size!==2)return null;
 root.updateWorldMatrix(true,true);
 const rootQ=root.getWorldQuaternion(new T.Quaternion()),rootRight=wx.clone().applyQuaternion(rootQ),rootUp=up.clone().applyQuaternion(rootQ);
 const worldPoint=(w:T.Object3D)=>root.worldToLocal(w.getWorldPosition(new T.Vector3()));
 const frontPos=fronts.map(w=>worldPoint(w!)),backPos=backs.map(w=>worldPoint(w!));
 if(!frontPos.every(v=>Number.isFinite(v.x)&&Number.isFinite(v.z))||
    !backPos.every(v=>Number.isFinite(v.x)&&Number.isFinite(v.z))||
    Math.max(frontPos[0].z,frontPos[1].z)>=Math.min(backPos[0].z,backPos[1].z)||
    Math.abs(frontPos[0].x-frontPos[1].x)<.1)return null;
 const midpoint=(frontPos[0].x+frontPos[1].x)/2;
 const plans: {wheel:T.Object3D;brake:T.Object3D;parent:T.Object3D;axis:T.Vector3;side:"left"|"right"}[]=[];
 for(let i=0;i<2;i++){
  const wheel=fronts[i]!,brake=brakes.get(roadsterFrontBrakeNames[i]),parent=wheel.parent;
  if(!brake||!parent||brake.parent!==parent||!brake.children.length)return null;
  // Nonuniform scale would warp a rotated pivot. The licensed model's
  // original parent is uniform, as is the enclosing fitted car group.
  const scale=parent.getWorldScale(new T.Vector3()),max=Math.max(scale.x,scale.y,scale.z),min=Math.min(scale.x,scale.y,scale.z);
  if(min<=0||max/min>1.001)return null;
  const axis=rootUp.clone().applyQuaternion(parent.getWorldQuaternion(new T.Quaternion()).invert()).normalize();
  plans.push({wheel,brake,parent,axis,side:frontPos[i].x<midpoint?"left":"right"});
 }
 const spin:SpinPivot[]=[];
 for(const wheel of wheels){
  const axle=wx.clone().applyQuaternion(wheel.getWorldQuaternion(new T.Quaternion())).normalize();
  const alignment=axle.dot(rootRight);if(Math.abs(alignment)<.98)return null;
  spin.push({wheel,sign:alignment>0?1:-1});
 }
 const front:SteeringPivot[]=[];
 // Only after all six expected nodes have been validated, move them to
 // identity pivots relative to their original common parent.
 for(const plan of plans){
  const {wheel,brake,parent,axis,side}=plan;const p=new T.Group(),centre=wheel.position.clone();p.name="AMK front steering / "+side;p.position.copy(centre);parent.add(p);
  p.add(wheel);wheel.position.sub(centre);p.add(brake);brake.position.sub(centre);
  front.push({pivot:p,axis,side});
 }
 root.updateWorldMatrix(true,true);
 return {front,spin,brakes:2};
}
