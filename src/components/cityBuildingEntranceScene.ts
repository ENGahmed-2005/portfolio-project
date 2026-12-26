import * as T from "three";
import {buildingDoors,type BuildingDoor} from "@/lib/cityBuildingDoors";
import {heightAt} from "@/lib/city";
/** Original static portal markers, batched into a few GPU draw calls.
 * A small illuminated marker identifies the valid doorway when exploring. */
export function addBuildingEntranceMarkers(scene:T.Scene){
 const transform=new T.Object3D();
 function instances(color:string,w:number,h:number,d:number,y:number,offset:number,paint?: (p:BuildingDoor)=>T.Color){
  const geo=new T.BoxGeometry(w,h,d),mat=new T.MeshStandardMaterial({color,roughness:.84,emissive:color,emissiveIntensity:.07});
  const mesh=new T.InstancedMesh(geo,mat,buildingDoors.length);mesh.castShadow=false;mesh.receiveShadow=true;
  for(const [i,p] of buildingDoors.entries()){
   const dx=Math.sin(p.yaw),dz=Math.cos(p.yaw);
   transform.position.set(p.doorX+dx*offset,heightAt(p.building.x,p.building.z)+y,p.doorZ+dz*offset);transform.rotation.set(0,p.yaw,0);transform.updateMatrix();mesh.setMatrixAt(i,transform.matrix);
   if(paint)mesh.setColorAt(i,paint(p));
  }
  mesh.instanceMatrix.needsUpdate=true;mesh.computeBoundingSphere();scene.add(mesh);return mesh;
 }
 // Recessed-looking panel and matte brass door header, distinguishable
 // across multiple facade types without new textures or network assets.
 instances("#3a4037",1.1,2.15,.06,1.075,.045);
 instances("#c6b488",1.27,.13,.085,2.13,.075);
 instances("#5b9d81",.26,.12,.09,1.91,.092, p=>new T.Color(p.kind==="shop"?"#c39d60":"#6cb293"));
 const guide=new T.Mesh(new T.RingGeometry(.35,.47,24),new T.MeshBasicMaterial({color:"#e8c980",transparent:true,opacity:.9,side:T.DoubleSide,depthWrite:false}));guide.rotation.x=-Math.PI/2;guide.visible=false;scene.add(guide);
 function highlight(door?:BuildingDoor){guide.visible=!!door;if(door)guide.position.set(door.x,heightAt(door.x,door.z)+.16,door.z)}
 return {highlight,count:buildingDoors.length};
}
