import * as T from "three";
import {cityJunctionMarks,cityJunctions} from "@/lib/cityRoadJunctions";
/** Flat, original painted road detail in one compact road-surface batch. */
export function addCityJunctionMarks(scene:T.Object3D){
 const pos:number[]=[],color:number[]=[];const tint=new T.Color();
 for(const [i,m] of cityJunctionMarks.entries()){
  const l=m.x-m.w/2,r=m.x+m.w/2,b=m.z-m.d/2,f=m.z+m.d/2,y=.171;
  pos.push(l,y,b,l,y,f,r,y,b,r,y,b,l,y,f,r,y,f);
  tint.set(m.kind==="dash"?"#cfc3a7":m.kind==="stop"?"#ded3bc":i%5===0?"#d7cbb3":"#e7ddc6");
  for(let k=0;k<6;k++)color.push(tint.r,tint.g,tint.b);
 }
 const geo=new T.BufferGeometry();geo.setAttribute("position",new T.Float32BufferAttribute(pos,3));geo.setAttribute("color",new T.Float32BufferAttribute(color,3));geo.computeVertexNormals();geo.computeBoundingSphere();
 const mesh=new T.Mesh(geo,new T.MeshStandardMaterial({vertexColors:true,roughness:.96}));mesh.name="Ordinary city road junction markings";mesh.receiveShadow=true;scene.add(mesh);
 return {triangles:pos.length/9,junctions:cityJunctions.length,crossings:cityJunctions.filter(p=>p.crossing).length};
}
