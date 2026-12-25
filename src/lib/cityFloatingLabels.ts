/** A floating interface label must not cover the avatar/vehicle. No removal
 * of the physical object or hitbox, and all station links remain accessible. */
export type LabelPoint={x:number;z:number};
export type LabelDecision="show"|"photo"|"camera-near"|"subject-occluded";
export function cityFloatingLabel(camera:LabelPoint,subject:LabelPoint,marker:LabelPoint,width:number,subjectWidth:number,top=false,photo=false):LabelDecision{
 if(photo)return "photo";
 if(top)return "show";
 if(![camera.x,camera.z,subject.x,subject.z,marker.x,marker.z,width,subjectWidth].every(Number.isFinite))return "camera-near";
 const mx=marker.x-camera.x,mz=marker.z-camera.z,dx=subject.x-camera.x,dz=subject.z-camera.z;
 const len2=dx*dx+dz*dz;
 if(Math.hypot(mx,mz)<4.2)return "camera-near";
 if(len2<.001)return "show";
 const t=(mx*dx+mz*dz)/len2;
 // Through the chase-camera corridor: hide billboard only if in front of
 // the subject, not when beyond it or visibly off to either side.
 const lateral=Math.abs(dx*mz-dz*mx)/Math.sqrt(len2);
 if(t>0&&t<1.10&&lateral<Math.max(.35,width*.5)+Math.max(.18,subjectWidth*.42)*Math.min(1,t))return "subject-occluded";
 return "show";
}
