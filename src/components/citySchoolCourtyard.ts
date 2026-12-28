import * as T from "three";
import {mergeGeometries} from "three/addons/utils/BufferGeometryUtils.js";
import {projectStoneUV,setFacadePbr,type PbrPair} from "./cityFacadePbr";

// Fictional project landmark; not a real school, certification, or claim of
// accessible routing inside the game. Every hard prop outside the shell is
// represented here except the flush paving/ramp and overhead canopy.
import {schoolCourtyardObstacles} from "@/lib/citySchoolCourtyardData";
import {khotwaEntryDoorParts} from "@/lib/cityKhotwaEntryDoor";
export {schoolCourtyardObstacles};

function signage(){
 if(typeof document==="undefined")return null;
 const c=document.createElement("canvas");c.width=1024;c.height=512;
 const g=c.getContext("2d");if(!g)return null;
 g.fillStyle="#edf0dc";g.fillRect(0,0,1024,256);g.fillStyle="#345e54";g.fillRect(10,10,1004,236);
 g.strokeStyle="#d0bc8e";g.lineWidth=4;g.strokeRect(24,24,976,208);
 g.textBaseline="middle";g.textAlign="center";g.fillStyle="#f3e9ce";g.direction="rtl";
 g.font="bold 84px Arial,sans-serif";g.fillText("خطوة",512,82);
 g.font="bold 35px Arial,sans-serif";g.fillText("مختبر التقييم · مشروع تعليمي",512,158);
 g.direction="ltr";g.font="bold 29px sans-serif";g.fillStyle="#d7bc8a";g.fillText("KHOTWA  /  EDUCATIONAL PROJECT",512,208);
 g.fillStyle="#eee1c2";g.fillRect(0,256,1024,256);g.fillStyle="#456e62";g.fillRect(13,268,998,232);
 g.strokeStyle="#dac693";g.strokeRect(28,283,968,202);g.fillStyle="#f7edda";g.direction="rtl";
 g.font="bold 63px Arial,sans-serif";g.fillText("التقييم ← الخطة ← المتابعة",512,338);
 g.direction="ltr";g.font="bold 37px sans-serif";g.fillText("ASSESS · PLAN · REVIEW",512,413);
 g.font="25px sans-serif";g.fillStyle="#dbc59a";g.fillText("SYNTHETIC EXAMPLE  /  DEMO",512,458);
 const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=2;return t;
}

type Batch="stone"|"metal"|"plant"|"label";
export function addCitySchoolCourtyard(scene:T.Object3D){
 const group=new T.Group();group.name="Khotwa / evidence courtyard";scene.add(group);
 const atlas=signage(),materials:Record<Batch,T.MeshStandardMaterial>={
  stone:new T.MeshStandardMaterial({vertexColors:true,roughness:.91}),
  metal:new T.MeshStandardMaterial({vertexColors:true,roughness:.76,metalness:.12}),
  plant:new T.MeshStandardMaterial({vertexColors:true,roughness:1}),
  label:new T.MeshStandardMaterial({vertexColors:true,map:atlas,roughness:.88}),
 };
 const items:Record<Batch,T.BufferGeometry[]>={stone:[],metal:[],plant:[],label:[]};
 const raw=[new T.BoxGeometry(1,1,1),new T.CylinderGeometry(.5,.42,1,8),new T.IcosahedronGeometry(.5,0),new T.PlaneGeometry(1,1)];
 const [cube,cyl,leaf,plane]=raw.map(g=>g.index?g.toNonIndexed():g.clone());
 const m=new T.Matrix4(),p=new T.Vector3(),s=new T.Vector3(),q=new T.Quaternion(),e=new T.Euler(),tint=new T.Color();
 function paint(g:T.BufferGeometry,b:Batch,c:string){tint.set(c);const n=g.getAttribute("position").count,a=new Float32Array(n*3);for(let i=0;i<n;i++)a.set([tint.r,tint.g,tint.b],i*3);g.setAttribute("color",new T.BufferAttribute(a,3));items[b].push(g);}
 function add(g:T.BufferGeometry,b:Batch,c:string,x:number,y:number,z:number,w:number,H:number,d:number,rx=0,ry=0,rz=0,row?:number){
  const geom=g.clone();m.compose(p.set(x,y,z),q.setFromEuler(e.set(rx,ry,rz)),s.set(w,H,d));geom.applyMatrix4(m);
  if(row!==undefined){const uv=geom.getAttribute("uv");for(let i=0;i<uv.count;i++)uv.setY(i,(row===0?.5:0)+.014+uv.getY(i)*.472);}
  paint(geom,b,c);
 }
 const box=(b:Batch,c:string,x:number,y:number,z:number,w:number,H:number,d:number,ry=0)=>add(cube,b,c,x,y,z,w,H,d,0,ry);
 function beam(b:Batch,c:string,a:number[],v:number[],width:number,depth=width){
  const first=new T.Vector3(...a),second=new T.Vector3(...v),direction=second.clone().sub(first);m.compose(p.copy(first).add(second).multiplyScalar(.5),q.setFromUnitVectors(new T.Vector3(0,1,0),direction.clone().normalize()),s.set(width,direction.length(),depth));paint(cube.clone().applyMatrix4(m),b,c);
 }
 const cream="#ebdfc0",limestone="#d4c4a3",teal="#456d60",jade="#729b87",bronze="#a58b63";
 // Vertical facade relief and rhythm: generous stone bands above the window
 // arches frame the school's original teal wall without suppressing its logo.
 for(const z of [24.29,33.71]){box("stone",cream,8.92,3.52,z,.28,6.18,.55);box("stone",limestone,8.81,.68,z,.34,.34,.67);}
 for(const y of [2.82,4.79,6.17]){
  for(const z of [25.49,32.51])box("stone",cream,8.89,y,z,.21,.112,2.34);
 }
 // Uppermost frieze: alternating teal/beige ceramic panels, kept above the
 // earlier sign. Wide projected roof line gives the building a distinct profile.
 box("stone",limestone,8.82,6.51,29,.53,.24,10.04);
 for(let i=0;i<18;i++){
  const z=24.59+.52*i;box("stone",i%3===0?teal:cream,8.52,6.53,z,.08,.17,.47);
 }
 // Flat canopy protects the portal and the single bilingual project panel.
 box("stone",cream,8.63,4.47,29,.86,.13,4.26);
 box("stone",teal,8.16,4.47,29,.09,.13,4.34);
 for(const z of [26.92,31.08])beam("metal","#6e7360",[8.94,4.06,z],[8.37,4.40,z],.075);
 // Layered pilasters and gently curved arch framing only the high central
 // doorway. The desk's original badge (at y2.8) can remain visible in front.
 for(const z of [27.27,30.73]){
  box("stone",cream,8.91,1.42,z,.32,2.12,.26);
  box("stone",limestone,8.82,.45,z,.46,.22,.37);
  box("stone",cream,8.76,2.48,z,.41,.15,.39);
 }
 const archCenter=2.43,R=1.73;
 for(let i=0;i<12;i++){
  const a=Math.PI*i/12,b=Math.PI*(i+1)/12;
  const z1=29+Math.cos(a)*R,z2=29+Math.cos(b)*R;
  const y1=archCenter+Math.sin(a)*.54,y2=archCenter+Math.sin(b)*.54;
  beam("stone",i%2?cream:limestone,[8.80,y1,z1],[8.80,y2,z2],.21,.26);
 }
 // The original slab is still behind the authored visual, so there is no
 // new doorway or collision boundary. The trim uses the existing metal batch.
 for(const v of khotwaEntryDoorParts())add(v.kind==="pull"?cyl:cube,"metal",v.color,v.x,v.y,v.z,v.w,v.h,v.d);
 // One readable bilingual project panel, not a real school crest. The actual
 // project logo on the interactive kiosk remains separate.
 box("stone",cream,8.78,3.75,29,.20,.92,4.94);
 if(atlas)add(plane,"label","#ffffff",8.66,3.75,29,4.77,.83,1,0,-Math.PI/2,0,0);
 // Geometric lattice over glazed bays. Thin diamonds with upright and
 // transom accents reference courtyard screens, rather than generic grids.
 for(const y of [1.75,3.75,5.75])for(const z of [25,27,29,31,33]){
  if(y===1.75&&Math.abs(z-29)<1.2||y===3.75&&Math.abs(z-29)<2.5||y===5.75&&Math.abs(z-29)<.1)continue;
  const x=8.749,half=.47;
  box("metal",teal,x,y,z,.035,.97,.034);
  box("metal",teal,x,y,z,.035,.034,.97);
  for(const [aa,bb] of [[0,1],[1,2],[2,3],[3,0]]){
   const v=[[z,y+half],[z+half,y],[z,y-half],[z-half,y]];
   beam("metal","#729887",[x,v[aa][1],v[aa][0]],[x,v[bb][1],v[bb][0]],.031,.038);
  }
  box("stone",cream,8.82,y-.62,z,.35,.11,1.54);
 }
 // North-facing side entry and access apron, modeled as accessible architecture
 // rather than a second game interaction. The existing main bay is unchanged.
 const northZ=24.0;
 box("stone",cream,13.07,1.54,northZ-.095,1.91,2.48,.17);
 box("metal",teal,13.07,1.43,northZ-.20,1.54,2.13,.10);
 box("metal","#7d9e8d",13.07,1.87,northZ-.27,1.29,1.08,.025);
 box("metal","#dfca9b",13.58,1.0,northZ-.30,.07,.22,.045);
 box("stone",cream,13.07,2.88,northZ-.48,2.35,.13,1.02);
 // Ramp is flush at the low end, 0.26 m rise over 3.2 m, ~1:12.3.
 const a=9.58,b=12.78,z0=22.66,z1=23.85,low=.17,high=.43;
 const v=[a,low,z0,a,low,z1,b,high,z0,b,high,z0,a,low,z1,b,high,z1];
 const ramp=new T.BufferGeometry();ramp.setAttribute("position",new T.Float32BufferAttribute(v,3));ramp.setAttribute("uv",new T.Float32BufferAttribute([0,0,0,1,1,0,1,0,0,1,1,1],2));ramp.computeVertexNormals();paint(ramp,"stone","#d8c7a6");
 // Wedge skirt on exposed edge, and level landing aligned to the side door.
 const vg=[a,low,z0,b,low,z0,b,high,z0],skirt=new T.BufferGeometry();skirt.setAttribute("position",new T.Float32BufferAttribute(vg,3));skirt.setAttribute("uv",new T.Float32BufferAttribute([0,0,1,0,1,1],2));skirt.computeVertexNormals();paint(skirt,"stone",limestone);
 box("stone",cream,13.13,.30,23.25,.74,.26,1.29);
 beam("metal",teal,[a,.86,z0-.10],[b,1.12,z0-.10],.055);
 beam("metal",teal,[a,.62,z0-.10],[b,.88,z0-.10],.043);
 for(let i=0;i<4;i++){const x=a+(b-a)*i/3;box("metal",teal,x,low+(high-low)*i/3+.335,z0-.10,.06,.67,.06);}
 for(let i=0;i<3;i++)box("stone",i===2?cream:limestone,14.36-i*.30,low+.045*(i+1),23.22,.32,.09*(i+1),1.20);
 // Quiet side courtyard notice panel, visible from the north path.
 box("stone",cream,16.55,1.63,23.88,3.48,1.10,.16);
 if(atlas)add(plane,"label","#ffffff",16.55,1.63,23.78,3.27,.95,1,0,Math.PI,0,1);
 // Warm paving threshold and mosaic inset. Kept north/south of kiosk approach.
 for(const z of [25.4,32.7]){
  box("stone","#d5c8ab",8.28,.17,z,1.19,.07,2.30);
  for(let i=0;i<5;i++)box("stone",i%2?teal:cream,8.02,.211,z-.81+i*.40,.15,.011,.37);
 }
 function planter(x:number,z:number,w:number,d:number){
  const h=.48;
  box("stone","#b69e77",x,.17+h/2,z,w,h,d);
  box("stone",cream,x,.17+h+.04,z,w+.07,.08,d+.07);
  box("stone","#74664b",x,.17+h+.085,z,w-.15,.027,d-.15);
  for(let i=0;i<4;i++){const a=i*2.399,xx=x+Math.cos(a)*w*.23,zz=z+Math.sin(a)*d*.25;
   add(leaf,"plant",["#617f55","#81966e","#a3a77a","#55725c"][i],xx,.17+h+.21+(i%2)*.15,zz,Math.min(.47,w*.72),.47,Math.min(.48,d*.72),.22,a,.1);}
 }
 {planter(8.54,25.12,.60,.60);planter(8.54,33.03,.60,.60);planter(11.24,34.63,1.20,.67);planter(16.20,34.68,1.32,.70);}
 // Classroom-style roof parapet accents and a small covered roof ventilator.
 for(const x of [13.6,15.0,16.4])box("stone",jade,x,6.68,33.88,1.03,.32,.20);
 box("stone",cream,19.4,7.42,32.0,1.56,.13,1.19);
 box("metal","#789684",19.4,7.13,32.0,1.29,.48,.95);
 let triangles=0,batches=0;
 for(const key of Object.keys(items) as Batch[]){
  const list=items[key];if(!list.length){materials[key].dispose();continue;}
  const g=mergeGeometries(list);list.forEach(o=>o.dispose());if(!g){materials[key].dispose();continue;}
  if(key==="stone")projectStoneUV(g);triangles+=g.getAttribute("position").count/3;
  const mesh=new T.Mesh(g,materials[key]);mesh.castShadow=key==="stone"||key==="plant";mesh.receiveShadow=true;group.add(mesh);batches++;
 }
 [...raw,cube,cyl,leaf,plane].forEach(g=>g.dispose());
 return {group,textures:atlas?[atlas]:[],stats:{triangles,batches},obstacles:schoolCourtyardObstacles,setPbr(stone:PbrPair|null){setFacadePbr(materials.stone,stone,.91,.46)}};
}
