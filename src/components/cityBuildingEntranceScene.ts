import * as T from "three";
import {buildingDoors,type BuildingDoor} from "@/lib/cityBuildingDoors";
import {heightAt} from "@/lib/city";
/** Original static portal markers, batched into a few GPU draw calls.
 * A small illuminated marker identifies the valid doorway when exploring. */
export function addBuildingEntranceMarkers(scene:T.Scene){
 const transform=new T.Object3D();
 function instances(color:string,w:number,h:number,d:number,y:number,offset:number,paint?: (p:BuildingDoor)=>T.Color,laterals:readonly number[]=[0]){
  const geo=new T.BoxGeometry(w,h,d),mat=new T.MeshStandardMaterial({color,roughness:.84,emissive:color,emissiveIntensity:.07});
  const mesh=new T.InstancedMesh(geo,mat,buildingDoors.length*laterals.length);mesh.castShadow=false;mesh.receiveShadow=true;
  for(const [i,p] of buildingDoors.entries())for(const [j,lateral] of laterals.entries()){
   const dx=Math.sin(p.yaw),dz=Math.cos(p.yaw);
   transform.position.set(p.doorX+dx*offset+dz*lateral,heightAt(p.building.x,p.building.z)+y,p.doorZ+dz*offset-dx*lateral);transform.rotation.set(0,p.yaw,0);transform.updateMatrix();const index=i*laterals.length+j;mesh.setMatrixAt(index,transform.matrix);
   if(paint)mesh.setColorAt(index,paint(p));
  }
  mesh.instanceMatrix.needsUpdate=true;mesh.computeBoundingSphere();scene.add(mesh);return mesh;
 }
 // Recessed-looking panel and matte brass door header, distinguishable
 // across multiple facade types without new textures or network assets.
 instances("#ffffff",1.1,2.15,.06,1.075,.045,p=>new T.Color(p.kind==="shop"?"#4c5042":"#584634"));
 // A shallow raised frame, recessed panels and metal lever give each safe
 // doorway a readable physical entrance. Instancing preserves draw budget.
 instances("#b9ac8d",.078,2.1,.075,1.052,.082,undefined,[-.53,.53]);
 instances("#c6b488",1.27,.13,.085,2.13,.075);
 instances("#8f836c",1.07,.09,.095,.055,.083);
 instances("#ffffff",.77,.62,.031,1.64,.083,p=>new T.Color(p.kind==="shop"?"#78958b":"#6c5741"));
 instances("#ffffff",.77,.63,.031,.59,.083,p=>new T.Color(p.kind==="shop"?"#405955":"#6c5741"));
 instances("#c8b480",.17,.047,.072,1.06,.125,undefined,[.35]);
 instances("#ffffff",.26,.12,.09,1.98,.104,p=>new T.Color(p.kind==="shop"?"#d1ad70":"#80a98e"));
 const guide=new T.Mesh(new T.RingGeometry(.35,.47,24),new T.MeshBasicMaterial({color:"#e8c980",transparent:true,opacity:.9,side:T.DoubleSide,depthWrite:false}));guide.rotation.x=-Math.PI/2;guide.visible=false;scene.add(guide);
 function highlight(door?:BuildingDoor){guide.visible=!!door;if(door)guide.position.set(door.x,heightAt(door.x,door.z)+.16,door.z)}
 return {highlight,count:buildingDoors.length,detail:"framed-v1" as const};
}
