import * as T from "three";
import {mergeGeometries} from "three/addons/utils/BufferGeometryUtils.js";
import {projectArchiveSite,projectArchiveForecourt,projectArchiveNiches} from "@/lib/cityProjectArchiveData";

/** Fictional case-study museum. Architectural labels are original text,
 * no external imagery; the real screenshots live in the interactive archive. */
type Batch="stone"|"solid"|"window"|"sign"|"plant";
const cream="#eddec3",sand="#c9b393",bronze="#a88153",deep="#203c35",terracotta="#b16a48",teal="#578e88";
function banners(){
 const c=document.createElement("canvas");c.width=c.height=1024;const g=c.getContext("2d")!;
 function strip(row:number,color:string,en:string,ar:string,sub:string){
  const y=row*256;g.fillStyle=color;g.fillRect(0,y,1024,256);g.fillStyle="#e8c993";g.fillRect(14,y+15,996,4);g.fillRect(14,y+237,996,4);g.textAlign="center";g.textBaseline="middle";g.direction="ltr";g.fillStyle="#fff0d3";g.font="bold 58px Arial,sans-serif";g.fillText(en,512,y+60,970);g.direction="rtl";g.font="bold 60px Arial,sans-serif";g.fillText(ar,512,y+135,970);g.direction="ltr";g.fillStyle="#d7d9c4";g.font="bold 31px Arial,sans-serif";g.fillText(sub,512,y+200,965);
 }
 strip(0,"#203c35","AMK · PROJECT ARCHIVE","معرض المشاريع","3 CASE STUDIES · PLAYABLE ARCHIVE");
 strip(1,"#754435","MENUPILOT","قائمة المطعم ولوحة الموظفين","QR MENU / STAFF UI");
 strip(2,"#355a51","KHOTWA","خطوة · التقييم والدعم","ARABIC EDUCATION PROTOTYPE");
 strip(3,"#203c52","RUKZA","رُكزة · التركيز والدراسة","STUDY WORKSPACE / POPUP DESIGN");
 const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=2;return t;
}
function stoneTexture(){
 const c=document.createElement("canvas");c.width=c.height=256;const g=c.getContext("2d")!;g.fillStyle="#b4ad98";g.fillRect(0,0,256,256);
 let seed=277;const rnd=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};
 for(let r=0;r<10;r++)for(let p=-1;p<5;p++){const x=p*64+(r%2?32:0),y=r*25.6,v=221+Math.floor(rnd()*16);g.fillStyle=`rgb(${v},${v-8},${v-20})`;g.fillRect(x+.7,y+.8,62.5,24);g.fillStyle="#f9eccb48";g.fillRect(x+1.5,y+1.6,61,1);for(let i=0;i<12;i++){g.fillStyle=i%2?"#e8dfc722":"#7f725f15";g.fillRect(x+2+rnd()*59,y+3+rnd()*20,1+rnd()*3,1)}}
 const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=2;return t;
}
export function addCityProjectArchive(scene:T.Object3D){
 const root=new T.Group();root.name="AMK / fictional project evidence museum";scene.add(root);
 const atlas=banners(),stone=stoneTexture();
 const mats:Record<Batch,T.MeshStandardMaterial>={
  stone:new T.MeshStandardMaterial({vertexColors:true,map:stone,roughness:.94}),solid:new T.MeshStandardMaterial({vertexColors:true,roughness:.87}),
  window:new T.MeshStandardMaterial({vertexColors:true,roughness:.48,metalness:.12,emissive:"#e8bb84",emissiveIntensity:0}),
  sign:new T.MeshStandardMaterial({vertexColors:true,map:atlas,roughness:.9}),plant:new T.MeshStandardMaterial({vertexColors:true,roughness:.94})
 };
 const parts:Record<Batch,T.BufferGeometry[]>={stone:[],solid:[],window:[],sign:[],plant:[]};
 const raw=[new T.BoxGeometry(1,1,1),new T.PlaneGeometry(1,1),new T.IcosahedronGeometry(.5,1),new T.CylinderGeometry(.5,.5,1,12)];
 const [cube,plane,leaf,cyl]=raw.map(g=>g.index?g.toNonIndexed():g.clone());
 const m=new T.Matrix4(),v=new T.Vector3(),s=new T.Vector3(),q=new T.Quaternion(),e=new T.Euler(),c=new T.Color();
 function add(g:T.BufferGeometry,b:Batch,hex:string,x:number,y:number,z:number,w:number,h:number,d:number,rx=0,ry=0,rz=0,row?:number){
  m.compose(v.set(x,y,z),q.setFromEuler(e.set(rx,ry,rz)),s.set(w,h,d));const k=g.clone().applyMatrix4(m),uv=k.getAttribute("uv"),norm=k.getAttribute("normal"),n=k.getAttribute("position").count;c.set(hex);const col=new Float32Array(n*3);
  for(let i=0;i<n;i++){col.set([c.r,c.g,c.b],i*3);if(row!==undefined)uv.setY(i,(3-row+.012+uv.getY(i)*.976)/4);else if(b==="stone")uv.setXY(i,uv.getX(i)*(Math.abs(norm.getX(i))>.5?d:w)/2.8,uv.getY(i)*(Math.abs(norm.getY(i))>.5?d:h)/2.8)}
  k.setAttribute("color",new T.BufferAttribute(col,3));parts[b].push(k)
 }
 const box=(b:Batch,c:string,x:number,y:number,z:number,w:number,h:number,d:number)=>add(cube,b,c,x,y,z,w,h,d);
 const flat=(b:Batch,c:string,x:number,y:number,z:number,w:number,d:number)=>add(plane,b,c,x,y,z,w,d,1,-Math.PI/2);
 const sign=(i:number,x:number,y:number,z:number,w:number,h:number)=>add(plane,"sign","#fff",x,y,z,w,h,1,0,Math.PI/2,0,i);
 const {x,z,front:f}=projectArchiveSite;
 // Three partly differentiated masonry masses within the existing footprint.
 box("stone","#d6c2a3",x,2.16,z,13,4.10,12);
 box("stone","#e5d4b7",x,6.06,z-3.90,13,3.72,4.2);
 box("stone","#d5c3a8",x,6.12,z+3.90,13,3.84,4.2);
 box("solid",deep,x,6.15,z,13,3.9,3.60);
 box("solid",sand,x,8.20,z,13.13,.24,12.13);
 box("solid",deep,x,8.42,z,13.14,.20,12.14);
 // Central lantern above the foyer, decorative only.
 box("solid","#28483e",-60.68,9.08,z,5.50,1.55,4.85);
 for(let i=0;i<9;i++)box("window","#7ca29b",-57.91,9.08,z-2.1+i*.52,.05,1.2,.45);
 box("stone",cream,-60.68,9.92,z,5.62,.18,4.97);
 // The entrance has a low canopy and visible signs around the physical desk.
 box("solid",deep,f+.065,1.84,z,.13,3.48,5.8);
 box("window","#507d72",f+.15,2.02,z,.055,2.97,3.1);
 box("solid",bronze,f+.20,2.04,z,.07,3.10,.08);
 box("solid",deep,-53.28,3.46,z,2.50,.28,6.30);
 box("solid",bronze,-52.03,3.46,z,.095,.22,6.34);
 for(let i=0;i<13;i++)box("solid",sand,-53.28,3.29,z-2.98+.49*i,2.42,.07,.045);
 // Asymmetric bronze/teal vertical fins shade the upper exhibit gallery.
 box("solid","#26443e",f+.050,5.84,z,.10,2.65,10.84);
 for(const [cz,w] of [[z-3.8,2.75],[z-.12,4.57],[z+3.88,2.53]]){
  box("window","#72978d",f+.123,5.84,cz,.05,2.40,w);
  const n=Math.round(w/.52);
  for(let i=0;i<=n;i++)box("solid",i%2?bronze:teal,f+.18,5.84,cz-w/2+i*w/n,.17,2.61,.065);
 }
 sign(0,f+.29,7.64,z,10.68,1.04);
 // Side panels use all three project names, but never claim live deployments.
 for(const [i,dz,color] of [[1,-4.12,terracotta],[2,4.12,teal]] as const){
  box("solid",deep,f+.040,1.85,z+dz,.08,2.90,2.85);
  box("solid",color,f+.108,1.85,z+dz,.07,2.75,2.70);
  sign(i,f+.153,1.85,z+dz,2.60,1.28);
 }
 sign(3,f+.24,4.12,z,4.92,.64);
 // Sandstone surrounds and side-facing window ribbons.
 for(const side of [-1,1]){
  box("stone",cream,f+.06,4.18,z+side*5.64,.12,7.9,.49);
  const zz=z+side*6.015;box("solid",deep,x,5.95,zz,11.56,2.33,.08);
  for(let i=0;i<5;i++){const xx=-66.0+i*2.51;box("window","#71998c",xx,5.95,zz+side*.07,2.09,2.07,.05);box("solid",bronze,xx,5.95,zz+side*.115,.07,2.12,.07)}
 }
 const b=projectArchiveForecourt;flat("stone","#e3d2b2",(b.minX+b.maxX)/2,.160,z,b.maxX-b.minX,b.maxZ-b.minZ);
 for(let i=0;i<10;i++)flat("solid","#c0a27b",-49.65,.164,z-5.4+i*1.2,.17,.86);
 for(const n of projectArchiveNiches){
  box("solid",deep,n.x,.38,n.z,n.w,.49,n.d);
  box("solid",bronze,n.x,.65,n.z,n.w+.06,.11,n.d+.06);
  for(let i=0;i<8;i++)box("solid","#d1b48b",n.x,.74,n.z-1.04+i*.298,n.w+.04,.045,.25);
  box("solid","#315046",n.x-.46,.86,n.z,.11,.25,n.d);
  add(cyl,"solid","#8b785e",n.x+.22,.91,n.z-.72,.48,.34,.48);
  for(let j=0;j<6;j++){const a=j*Math.PI/3;add(leaf,"plant",j%2?"#789258":"#94a275",n.x+.22+Math.cos(a)*.17,1.20+(j%2)*.1,n.z-.72+Math.sin(a)*.16,.38,.36,.38,0,a,.1)}
 }
 let triangles=0,batches=0;for(const k of Object.keys(parts) as Batch[]){const list=parts[k],g=mergeGeometries(list,false);list.forEach(v=>v.dispose());if(!g)continue;triangles+=g.getAttribute("position").count/3;const mesh=new T.Mesh(g,mats[k]);mesh.castShadow=k!=="sign";mesh.receiveShadow=true;root.add(mesh);batches++}
 [...raw,cube,plane,leaf,cyl].forEach(v=>v.dispose());return{group:root,textures:[atlas,stone],windowMaterial:mats.window,stats:{triangles,batches}};
}
