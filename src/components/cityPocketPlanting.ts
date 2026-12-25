import * as T from "three";
import {pocketPlantings} from "@/lib/cityPocketPlantingData";
/** Low, solid planted beds with original small olive-like trees and scrub.
 * One authored footprint per bed, shared by physics/camera/navigation. */
export function addCityPocketPlanting(scene:T.Object3D){
 const count=pocketPlantings.length,box=new T.BoxGeometry(1,1,1),branch=new T.CylinderGeometry(.065,.12,1,7),leaf=new T.IcosahedronGeometry(1,1),scrub=new T.IcosahedronGeometry(1,0);
 const stone=new T.InstancedMesh(box,new T.MeshStandardMaterial({color:"#ffffff",roughness:.95}),count*5);
 const trunks=new T.InstancedMesh(branch,new T.MeshStandardMaterial({color:"#77614c",roughness:1}),count*4);
 const crowns=new T.InstancedMesh(leaf,new T.MeshStandardMaterial({color:"#ffffff",roughness:.94}),count*7);
 const brush=new T.InstancedMesh(scrub,new T.MeshStandardMaterial({color:"#ffffff",roughness:1}),count*6);
 const o=new T.Object3D(),tint=new T.Color();
 function put(m:T.InstancedMesh,i:number,x:number,y:number,z:number,sx:number,sy:number,sz:number,rx=0,ry=0,rz=0,color?:string){
  o.position.set(x,y,z);o.scale.set(sx,sy,sz);o.rotation.set(rx,ry,rz);o.updateMatrix();m.setMatrixAt(i,o.matrix);if(color)m.setColorAt(i,tint.set(color));
 }
 for(const [i,p] of pocketPlantings.entries()){
  const s=p.scale,{x,z,w,d}=p,base=.115,wall=.27,edge=.16;
  put(stone,i*5,x,base+.10,z,w-.09,.20,d-.09,0,0,0,"#766b4e");
  for(const [j,sign] of [-1,1].entries()){
   put(stone,i*5+1+j,x,base+wall/2,z+sign*(d/2-edge/2),w,wall,edge,0,0,0,"#b4a58a");
   put(stone,i*5+3+j,x+sign*(w/2-edge/2),base+wall/2,z,edge,wall,d-.32,0,0,0,"#c5b69c");
  }
  const soil=base+.19;
  put(trunks,i*4,x,soil+.87*s,z,s,1.74*s,s,0,p.turn,.035);
  for(let k=0;k<3;k++){
   const a=p.turn+k*2.094;put(trunks,i*4+1+k,x+Math.cos(a)*.29*s,soil+1.41*s,z+Math.sin(a)*.29*s,.65*s,.93*s,.65*s,Math.sin(a)*.53,0,-Math.cos(a)*.53);
  }
  for(let k=0;k<7;k++){
   const a=p.turn+k*2.399,rr=k===6?0:.54*s;put(crowns,i*7+k,x+Math.cos(a)*rr,soil+(1.85+(k%3)*.18)*s,z+Math.sin(a)*rr,(.60+(k%3)*.09)*s,(.49+(k%2)*.13)*s,.58*s,.15,a,.08,["#667e52","#809566","#97a67a"][k%3]);
  }
  for(let k=0;k<6;k++){
   const side=k%2?-1:1,ox=side*(.75+(k%3)*.15),oz=(Math.floor(k/2)-1)*.50;
   put(brush,i*6+k,x+ox,soil+.16,z+oz,.25,.21+(k%2)*.06,.24,.2,k*2.4,.08,["#82966a","#9fa476","#667b51"][k%3]);
  }
 }
 for(const [m,name] of [[stone,"Ordinary low planting beds"],[trunks,"Ordinary olive branches"],[crowns,"Ordinary olive crowns"],[brush,"Ordinary planted scrub"]] as const){m.name=name;m.computeBoundingSphere();m.castShadow=m!==brush;m.receiveShadow=true;scene.add(m)}
 const tris=(g:T.BufferGeometry)=>(g.index?.count??g.attributes.position.count)/3;
 return {count,triangles:stone.count*tris(box)+trunks.count*tris(branch)+crowns.count*tris(leaf)+brush.count*tris(scrub)};
}
