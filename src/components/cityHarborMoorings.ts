import * as T from "three";
import type {HarborBoat} from "../lib/cityHarborBoatsData";

/** Small original float and bow line, entirely within the vessel's existing
 * conservative water exclusion. Decorations only: no new obstruction. */
export const MOORING_RADIUS=.17;
export function harborMooringPosition(spec:HarborBoat){
 const reach=spec.length*.5+.34;
 return {x:spec.x+Math.sin(spec.yaw)*reach,z:spec.z+Math.cos(spec.yaw)*reach,reach};
}
type Vessel={spec:HarborBoat;fallback:T.Group};
export function createHarborMoorings(scene:T.Object3D,boats:readonly HarborBoat[]){
 const bodyGeo=new T.SphereGeometry(1,10,6),capGeo=new T.CylinderGeometry(1,1,1,8),ropeGeo=new T.CylinderGeometry(1,1,1,5,1,true);
 const bodyMat=new T.MeshStandardMaterial({color:"#ffffff",roughness:.85}),capMat=new T.MeshStandardMaterial({color:"#e2d8bb",roughness:.89}),ropeMat=new T.MeshStandardMaterial({color:"#aa9776",roughness:.92});
 const body=new T.InstancedMesh(bodyGeo,bodyMat,boats.length),cap=new T.InstancedMesh(capGeo,capMat,boats.length),rope=new T.InstancedMesh(ropeGeo,ropeMat,boats.length*3);
 body.name="Harbour mooring floats";cap.name="Mooring float collars";rope.name="Harbour bow mooring lines";
 for(const mesh of [body,cap,rope]){mesh.frustumCulled=false;mesh.visible=false;mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);scene.add(mesh)}
 const matrix=new T.Matrix4(),position=new T.Vector3(),scale=new T.Vector3(),rotation=new T.Quaternion(),axis=new T.Vector3(0,1,0);
 const start=new T.Vector3(),bow=new T.Vector3(),mid=new T.Vector3(),end=new T.Vector3(),dir=new T.Vector3();
 const colors=["#be8050","#dfb16b","#bb7867","#e0b35d"];
 for(let i=0;i<boats.length;i++)body.setColorAt(i,new T.Color(colors[i%colors.length]));
 if(body.instanceColor)body.instanceColor.needsUpdate=true;
 const locations=boats.map(harborMooringPosition);
 let key="",transforms=0;
 const triangles=(g:T.BufferGeometry)=>g.index?g.index.count/3:g.attributes.position.count/3;
 const totalTriangles=boats.length*(triangles(bodyGeo)+triangles(capGeo)+triangles(ropeGeo)*3);
 function instance(mesh:T.InstancedMesh,i:number,x:number,y:number,z:number,sx:number,sy:number,sz:number){
  matrix.compose(position.set(x,y,z),rotation.identity(),scale.set(sx,sy,sz));mesh.setMatrixAt(i,matrix);
 }
 function segment(i:number,a:T.Vector3,b:T.Vector3){
  dir.subVectors(b,a);const len=dir.length();
  rotation.setFromUnitVectors(axis,dir.normalize());position.copy(a).addScaledVector(dir,len*.5);
  matrix.compose(position,rotation,scale.set(.023,Math.max(.001,len),.023));rope.setMatrixAt(i,matrix);
 }
 function update(phase:number,show:boolean,vessels:readonly Vessel[]){
  if(!show||!boats.length){body.visible=cap.visible=rope.visible=false;key="";return {floats:0,lines:0,triangles:0,transforms,phase,visible:false}}
  const selected=vessels.map(v=>v.fallback.visible?[1,v.fallback.position.y.toFixed(4),v.fallback.rotation.x.toFixed(4),v.fallback.rotation.z.toFixed(4)].join(":"):"0").join("|");const nextKey=phase.toFixed(4)+":"+selected;
  let count=vessels.reduce((n,v)=>n+Number(v.fallback.visible),0);
  if(nextKey!==key){
   key=nextKey;let line=0;
   for(let i=0;i<boats.length;i++){
    const v=vessels[i],p=locations[i];const y=-.07+.034*Math.sin(phase*1.4+i*.87);
    instance(body,i,p.x,y,p.z,MOORING_RADIUS,.22,MOORING_RADIUS);
    instance(cap,i,p.x,y+.205,p.z,.076,.052,.076);
    // Only connect to the authored local hull's known cleat; do not attach
    // a line to a replacement model's unverified geometry.
    if(!v?.fallback.visible)continue;
    const L=v.spec.length;
    v.fallback.updateMatrixWorld(true);
    start.set(0,.598,L*.33).applyMatrix4(v.fallback.matrixWorld);
    bow.set(0,.572,L*.49).applyMatrix4(v.fallback.matrixWorld);
    end.set(p.x,y+.23,p.z);
    mid.copy(bow).lerp(end,.58);mid.y= Math.max(-.085,mid.y-.10);
    segment(line++,start,bow);segment(line++,bow,mid);segment(line++,mid,end);
   }
   body.count=cap.count=boats.length;rope.count=line;
   body.instanceMatrix.needsUpdate=cap.instanceMatrix.needsUpdate=rope.instanceMatrix.needsUpdate=true;transforms++;
   count=line/3;
  }
  body.visible=cap.visible=true;rope.visible=count>0;
  return {floats:boats.length,lines:count,triangles:boats.length*(triangles(bodyGeo)+triangles(capGeo))+count*3*triangles(ropeGeo),transforms,phase,visible:true}
 }
 return {body,cap,rope,totalTriangles,update};
}
