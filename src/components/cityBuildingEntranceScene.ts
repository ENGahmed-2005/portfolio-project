import * as T from "three";
import {mergeGeometries} from "three/addons/utils/BufferGeometryUtils.js";
import {buildingDoors,type BuildingDoor} from "@/lib/cityBuildingDoors";
import {heightAt} from "@/lib/city";
/** Original static portal markers, batched into a few GPU draw calls.
 * A small illuminated marker identifies the valid doorway when exploring. */
export function addBuildingEntranceMarkers(scene:T.Scene,offsets:ReadonlyMap<string,number>=new Map()){
 const transform=new T.Object3D();
 function instances(color:string,w:number,h:number,d:number,y:number,offset:number,paint?: (p:BuildingDoor)=>T.Color,laterals:readonly number[]=[0]){
  const geo=new T.BoxGeometry(w,h,d),mat=new T.MeshStandardMaterial({color,roughness:.84,emissive:color,emissiveIntensity:.07});
  const mesh=new T.InstancedMesh(geo,mat,buildingDoors.length*laterals.length);mesh.castShadow=false;mesh.receiveShadow=true;
  for(const [i,p] of buildingDoors.entries())for(const [j,lateral] of laterals.entries()){
   const dx=Math.sin(p.yaw),dz=Math.cos(p.yaw),out=offset+(offsets.get(p.id)??0);
   transform.position.set(p.doorX+dx*out+dz*lateral,heightAt(p.building.x,p.building.z)+y,p.doorZ+dz*out-dx*lateral);transform.rotation.set(0,p.yaw,0);transform.updateMatrix();const index=i*laterals.length+j;mesh.setMatrixAt(index,transform.matrix);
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
 instances("#ffffff",.42,.18,.09,1.98,.104,p=>new T.Color(p.kind==="shop"?"#d1ad70":"#80a98e"));
 // Original local door-number atlas. The number matches the exact existing
 // fictional entrance ID; no real address names or image downloads.
 const columns=16,rows=Math.ceil(buildingDoors.length/columns),cellW=64,cellH=32,plateCanvas=document.createElement("canvas");
 plateCanvas.width=columns*cellW;plateCanvas.height=rows*cellH;
 const ctx=plateCanvas.getContext("2d");let plateTexture:T.CanvasTexture|null=null,numberCount=0;
 if(ctx){
  const geometries:T.BufferGeometry[]=[];
  ctx.font="bold 23px Arial";ctx.textAlign="center";ctx.textBaseline="middle";
  for(const [i,p] of buildingDoors.entries()){
   const column=i%columns,row=Math.floor(i/columns),px=column*cellW,py=row*cellH;
   ctx.fillStyle=p.kind==="shop"?"#d1ad70":"#80a98e";ctx.fillRect(px,py,cellW,cellH);
   ctx.strokeStyle="#d8d0b6";ctx.lineWidth=1.2;ctx.strokeRect(px+1,py+1,cellW-2,cellH-2);
   ctx.fillStyle="#1b2e26";ctx.fillText(String(p.number),px+cellW/2,py+cellH/2+.5);
   const g=new T.PlaneGeometry(.39,.157),uv=g.attributes.uv;
   for(let j=0;j<uv.count;j++)uv.setXY(j,(column+.04+.92*uv.getX(j))/columns,(rows-row-1+.04+.92*uv.getY(j))/rows);
   const dx=Math.sin(p.yaw),dz=Math.cos(p.yaw),out=.154+(offsets.get(p.id)??0);
   g.rotateY(p.yaw);g.translate(p.doorX+dx*out,heightAt(p.building.x,p.building.z)+1.98,p.doorZ+dz*out);
   geometries.push(g);numberCount++;
  }
  plateTexture=new T.CanvasTexture(plateCanvas);plateTexture.colorSpace=T.SRGBColorSpace;plateTexture.anisotropy=2;
  const merged=mergeGeometries(geometries,false);geometries.forEach(g=>g.dispose());
  if(merged){const mat=new T.MeshStandardMaterial({map:plateTexture,roughness:.87,emissive:"#ffffff",emissiveMap:plateTexture,emissiveIntensity:.16});const mesh=new T.Mesh(merged,mat);mesh.name="fictional door number atlas";mesh.castShadow=false;mesh.receiveShadow=true;scene.add(mesh)}else{plateTexture.dispose();plateTexture=null;numberCount=0}
 }
 const guide=new T.Mesh(new T.RingGeometry(.35,.47,24),new T.MeshBasicMaterial({color:"#e8c980",transparent:true,opacity:.9,side:T.DoubleSide,depthWrite:false}));guide.rotation.x=-Math.PI/2;guide.visible=false;scene.add(guide);
 function highlight(door?:BuildingDoor){guide.visible=!!door;if(door)guide.position.set(door.x,heightAt(door.x,door.z)+.16,door.z)}
 return {highlight,count:buildingDoors.length,detail:"framed-v2-numbered" as const,numberCount,offsetCount:offsets.size,textures:plateTexture?[plateTexture]:[]};
}
