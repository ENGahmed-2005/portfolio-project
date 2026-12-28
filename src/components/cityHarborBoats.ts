import * as T from "three";
import {mergeGeometries} from "three/addons/utils/BufferGeometryUtils.js";
import type {HarborBoat} from "@/lib/cityHarborBoatsData";

// Each local authored fallback vessel is one vertex-coloured mesh, not dozens
// of tiny draw calls. It can be hidden independently when an existing HD slot
// loads its licensed replacement. No textures, network, physics or interaction.
type Vec=[number,number,number];
export function createHarborBoat(p:HarborBoat,boatMat:T.MeshStandardMaterial,playerHelm=false){
 const group=new T.Group();group.name="Fishing boat "+p.id;group.position.set(p.x,-.07,p.z);group.rotation.y=p.yaw;
 const chunks:T.BufferGeometry[]=[];const pos:number[]=[],col:number[]=[];
 const tint=new T.Color();const L=p.length,B=p.beam;let detailTriangles=0;
 function tri(a:Vec,b:Vec,c:Vec,color:string){pos.push(...a,...b,...c);tint.set(color);for(let i=0;i<3;i++)col.push(tint.r,tint.g,tint.b)}
 function quad(a:Vec,b:Vec,c:Vec,d:Vec,color:string){tri(a,b,c,color);tri(a,c,d,color)}
 // Clinker-like hull sections, higher pointed bow, square stern and a keel
 // below the water surface. All dimensions describe ordinary small boats.
 const sections=[{z:-.50,w:.34,y:.34},{z:-.30,w:.47,y:.33},{z:.04,w:.50,y:.34},{z:.30,w:.34,y:.40},{z:.50,w:.035,y:.53}];
 const deck="#b7a789",stripe="#e1dfbf",bottom="#30484c",gunwale="#ddcfaa";
 function ring(t:typeof sections[number]):Vec[]{const z=t.z*L,w=t.w*B;return [[-w,t.y,z],[-w*.88,.08,z],[-w*.43,-.23,z],[0,-.30,z],[w*.43,-.23,z],[w*.88,.08,z],[w,t.y,z]]}
 for(let i=0;i+1<sections.length;i++){
  const a=ring(sections[i]),b=ring(sections[i+1]);
  for(let k=0;k<6;k++){
   const color=k===0||k===5?p.hull:bottom;
   quad(a[k],b[k],b[k+1],a[k+1],color);
  }
  // The deck spans the hull at the top, with two narrow light cap rails.
  quad(a[0],a[6],b[6],b[0],deck);
  for(const side of [-1,1]){
   const k=side<0?0:6,ap=a[k],bp=b[k];
   const ai:Vec=[ap[0]*.88,ap[1]+.025,ap[2]],bi:Vec=[bp[0]*.88,bp[1]+.025,bp[2]];
   const ao:Vec=[ap[0],ap[1]+.025,ap[2]],bo:Vec=[bp[0],bp[1]+.025,bp[2]];
   quad(ao,bo,bi,ai,gunwale);
   quad(ap,bp,bo,ao,stripe);
   // Original narrow rubbing strake follows the authored hull facets.
   const inner=side<0?1:5;const railAt=(top:Vec,low:Vec,t:number):Vec=>[top[0]+(low[0]-top[0])*t+side*.006,top[1]+(low[1]-top[1])*t,top[2]];
   quad(railAt(ap,a[inner],.31),railAt(bp,b[inner],.31),railAt(bp,b[inner],.48),railAt(ap,a[inner],.48),"#4e554b");detailTriangles+=2;
  }
 }
 for(const s of [sections[0],sections[sections.length-1]]){
  const a=ring(s),center:Vec=[0,.1,s.z*L];
  for(let k=0;k<6;k++)tri(center,a[k],a[k+1],p.hull);
  tri(center,a[6],a[0],p.hull);
 }
 const shell=new T.BufferGeometry();shell.setAttribute("position",new T.Float32BufferAttribute(pos,3));shell.setAttribute("color",new T.Float32BufferAttribute(col,3));shell.computeVertexNormals();chunks.push(shell);
 const baseBox=new T.BoxGeometry(1,1,1),baseCylinder=new T.CylinderGeometry(1,1,1,8),lifeRing=new T.TorusGeometry(1,.23,6,10);
 const matrix=new T.Matrix4(),q=new T.Quaternion(),euler=new T.Euler(),v=new T.Vector3(),sc=new T.Vector3();
 function part(base:T.BufferGeometry,c:string,x:number,y:number,z:number,w:number,h:number,d:number,rx=0,ry=0,rz=0){
  const g=base.index?base.toNonIndexed():base.clone();g.deleteAttribute("uv");g.applyMatrix4(matrix.compose(v.set(x,y,z),q.setFromEuler(euler.set(rx,ry,rz)),sc.set(w,h,d)));
  const n=g.getAttribute("position").count,a=new Float32Array(n*3);tint.set(c);for(let j=0;j<n;j++){a[j*3]=tint.r;a[j*3+1]=tint.g;a[j*3+2]=tint.b}g.setAttribute("color",new T.BufferAttribute(a,3));chunks.push(g);
 }
 const box=(c:string,x:number,y:number,z:number,w:number,h:number,d:number,rx=0,ry=0,rz=0)=>part(baseBox,c,x,y,z,w,h,d,rx,ry,rz);
 const tube=(c:string,x:number,y:number,z:number,r:number,h:number)=>part(baseCylinder,c,x,y,z,r,h,r);
 function detail(fn:()=>void){const start=chunks.length;fn();for(const g of chunks.slice(start))detailTriangles+=g.getAttribute("position").count/3;}
 // Visible working deck details, no weapons or equipment associated with them.
 // Low open-skiff bench layout, enclosed wheelhouse or modest awning workboat.
 if(p.kind==="cabin"){
  const z=-L*.19,w=B*.62,d=L*.25;
  box("#ece5cf",0,.68,z,w,.66,d);
  box("#426476",0,.78,z+d*.51,w*.82,.26,.025);
  for(const x of [-1,1])box("#456676",x*(w*.51),.79,z,.025,.25,d*.73);
  box("#bfbdac",0,1.04,z,w*1.1,.09,d*1.13);
  box(p.hull,0,1.105,z,w*.82,.055,d*.85);
  tube("#d8d3b9",0,1.35,z,.027,.49);
  box("#c68e43",0,1.60,z,.15,.045,.06);
  for(const x of [-1,1])box("#c0a983",x*B*.15,.37,L*.11,B*.16,.08,L*.21);
  detail(()=>{
   // Subdivided wheelhouse glazing, inset structural frame and roof drip edge.
   box("#d9d1b9",0,.78,z+d*.53,.038,.27,.028);
   for(const off of [-.143,.143])box("#d9d1b9",0,.78+off,z+d*.52,w*.87,.025,.018);
   for(const side of [-1,1])box("#d9d1b9",side*w*.532,.79,z,.021,.27,.035);
   // A small orange life ring mounted to the side facing the water.
   part(lifeRing,"#c76b3d",B*.35,.68,z,.12,.12,.12,0,Math.PI/2,0);
   box("#ead8b5",B*.35,.816,z,.046,.023,.05);box("#ead8b5",B*.35,.544,z,.046,.023,.05);
  });
 }else if(p.kind==="workboat"){
  const z=-L*.13;
  for(const x of [-1,1])for(const k of [-1,1])tube("#695f4b",x*B*.30,.72,z+k*L*.14,.025,.78);
  box("#bda77d",0,1.135,z,B*.78,.08,L*.34);
  box("#846e51",0,.51,z-L*.08,B*.4,.24,L*.16);
  detail(()=>{for(const side of [-1,1])box("#8b7354",side*B*.395,1.085,z,.05,.065,L*.35);});
 }else{
  for(const z of playerHelm?[-L*.25,L*.20]:[-L*.25,0,L*.20])box("#d4c19b",0,.43,z,B*.73,.10,.20);
 }
 // Simple bow deck box, aft storage and short upright mast; each is scaled
 // with boat length/beam and remains inside its own hull footprint.
 box("#b8aa84",0,.50,L*.33,B*.25,.18,L*.12);
 box("#856e52",0,.49,-L*.39,B*.37,.17,L*.12);
 tube("#c3bca4",B*.18,.80,L*.13,.025,.79);
 box("#5d716a",0,.39,L*.19,B*.32,.055,.25);
 detail(()=>{
  // Small stationary deck fittings and rubber fenders: all local authored
  // geometry, inside the existing horizontal boat collision footprint.
  for(const z of [-L*.33,L*.33]){
   box("#8f8978",0,.53,z,.18,.055,.055);box("#a6aa9f",0,.575,z,.24,.038,.055);
  }
  for(const side of [-1,1]){
   const xx=side*B*.445,zz=L*.015;
   tube("#454e49",xx,.19,zz,.067,.27);box("#baab88",xx,.34,zz,.028,.10,.028);
  }
 });
 const geometry=mergeGeometries(chunks,false);chunks.forEach(g=>g.dispose());baseBox.dispose();baseCylinder.dispose();lifeRing.dispose();
 if(!geometry)throw new Error("Harbour boat geometry was not merged");
 geometry.computeBoundingSphere();const mesh=new T.Mesh(geometry,boatMat);mesh.receiveShadow=true;group.add(mesh);
 return {group,triangles:geometry.getAttribute("position").count/3,detailTriangles};
}
