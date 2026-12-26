import * as T from "three";
import {mergeGeometries} from "three/addons/utils/BufferGeometryUtils.js";
import {contactTowerSite,contactTowerUpper} from "@/lib/cityContactTowerData";

/** Original AMK contact pavilion: local geometry, signage and a soft roof lantern. */
type Batch="solid"|"glass"|"sign"|"lantern";
function signage(){
 const c=document.createElement("canvas");c.width=1024;c.height=512;const ctx=c.getContext("2d")!;
 const sections=[["AMK · CONTACT","برج التواصل","CV   /   PORTFOLIO   /   LET'S TALK"],["AMK","الفصل القادم","A NEW CHAPTER"]];
 for(let i=0;i<2;i++){const y=256*i;ctx.fillStyle="#233e36";ctx.fillRect(0,y,1024,256);ctx.fillStyle="#bd9e64";ctx.fillRect(18,y+18,988,4);ctx.fillRect(18,y+234,988,4);
  ctx.textAlign="center";ctx.textBaseline="middle";ctx.direction="ltr";ctx.fillStyle="#f2e6cf";ctx.font=i?"bold 106px Arial":"bold 70px Arial";ctx.fillText(sections[i][0],512,y+76,950);
  ctx.font="bold 52px Arial";ctx.direction="rtl";ctx.fillText(sections[i][1],512,y+148,950);ctx.direction="ltr";ctx.font="bold 25px Arial";ctx.fillStyle="#dbca9e";ctx.fillText(sections[i][2],512,y+208,950);
 }
 const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=2;return t;
}
export function addCityContactTower(scene:T.Object3D){
 const root=new T.Group();root.name="AMK original fictional contact tower";scene.add(root);
 const atlas=signage(),materials:Record<Batch,T.MeshStandardMaterial>={
  solid:new T.MeshStandardMaterial({vertexColors:true,roughness:.82}),
  glass:new T.MeshStandardMaterial({vertexColors:true,roughness:.28,metalness:.12,emissive:"#edbd81",emissiveIntensity:0}),
  sign:new T.MeshStandardMaterial({vertexColors:true,map:atlas,roughness:.85,emissive:"#ffffff",emissiveMap:atlas,emissiveIntensity:.26}),
  lantern:new T.MeshStandardMaterial({vertexColors:true,roughness:.38,emissive:"#f5c46b",emissiveIntensity:.18}),
 };
 const parts:Record<Batch,T.BufferGeometry[]>={solid:[],glass:[],sign:[],lantern:[]};
 const src=[new T.BoxGeometry(1,1,1),new T.PlaneGeometry(1,1),new T.CylinderGeometry(.5,.5,1,16)];
 const [cube,plane,cyl]=src.map(g=>g.index?g.toNonIndexed():g.clone());
 const m=new T.Matrix4(),v=new T.Vector3(),s=new T.Vector3(),q=new T.Quaternion(),e=new T.Euler(),color=new T.Color();
 function add(g:T.BufferGeometry,b:Batch,hex:string,x:number,y:number,z:number,w:number,h:number,d:number,rx=0,ry=0,rz=0,row?:number){
  m.compose(v.set(x,y,z),q.setFromEuler(e.set(rx,ry,rz)),s.set(w,h,d));
  const k=g.clone().applyMatrix4(m),n=k.getAttribute("position").count,uv=k.getAttribute("uv"),arr=new Float32Array(n*3);color.set(hex);
  for(let i=0;i<n;i++){arr.set([color.r,color.g,color.b],i*3);if(row!==undefined)uv.setY(i,(1-row+.01+uv.getY(i)*.98)/2)}
  k.setAttribute("color",new T.BufferAttribute(arr,3));parts[b].push(k);
 }
 const box=(b:Batch,c:string,x:number,y:number,z:number,w:number,h:number,d:number)=>add(cube,b,c,x,y,z,w,h,d);
 const sign=(row:number,x:number,y:number,z:number,w:number,h:number,rotation=-Math.PI/2)=>add(plane,"sign","#ffffff",x,y,z,w,h,1,0,rotation,0,row);
 const {x,z,front:f}=contactTowerSite;
 const cream="#e4d2b1",sand="#bba58a",dark="#2b433b",teal="#446e6f",bronze="#b99b64",glass="#7aabae";
 // Clean low podium, dark entrance, punched windows and stone string courses.
 box("solid","#d4c09d",x,.24,z,12.2,.24,11.2);
 box("solid",cream,x,3.75,z,12,6.80,11);
 box("solid",dark,x,7.14,z,12.3,.30,11.3);
 box("solid",cream,x,6.82,z,12.14,.18,11.14);
 box("solid",dark,f-.06,2.07,z,.12,3.80,5.10);
 box("glass",glass,f-.135,2.08,z,.06,3.40,4.70);
 for(const dz of [-2.35,-.62,.62,2.35])box("solid",bronze,f-.178,2.08,z+dz,.10,3.55,.075);
 box("solid",dark,11.47,3.57,z,1.0,.25,5.7);box("solid",bronze,10.955,3.57,z,.11,.19,5.72);
 for(let i=0;i<5;i++)box("lantern","#b99b64",11.47,3.428,z-2+i,0.64,.035,.14);
 sign(0,f-.23,5.73,z,9.9,1.35);
 // Lower facade pairs flanking the entrance and lateral horizontal window strips.
 for(const dz of [-4.0,4.0]){
  box("solid",sand,f-.04,2.08,z+dz,.10,3.0,2.64);box("glass",teal,f-.12,2.08,z+dz,.055,2.72,2.33);
  box("solid",bronze,f-.16,2.08,z+dz,.07,2.85,.075);
 }
 for(const side of [-1,1]){
  const zz=z+side*5.52;box("solid",dark,x,4.88,zz,10.9,1.9,.1);
  for(let i=0;i<5;i++){const xx=x-4.2+i*2.1;box("glass",glass,xx,4.88,zz+side*.085,1.84,1.67,.05);box("solid",bronze,xx+.92,4.88,zz+side*.12,.08,1.9,.08)}
 }
 // Slender setback tower, vertical ribs and four recessed bands of glazed offices.
 const u=contactTowerUpper,ux=u.x,uz=u.z,b=u.bottom;
 box("solid",teal,ux,b+u.h/2,uz,u.w,u.h,u.d);
 const wallX=ux-u.w/2,sideX=ux+u.w/2;
 for(let j=0;j<4;j++){
  const y=b+1.1+j*1.88;
  for(const xx of [wallX-.022,sideX+.022]){box("solid",dark,xx,y,uz,.07,1.5,5.96);box("glass",glass,xx+(xx<ux?-.052:.052),y,uz,.045,1.29,5.72)}
  for(const side of [-1,1]){const zz=uz+side*(u.d/2+.02);box("solid",dark,ux,y,zz,6.10,1.50,.08);box("glass",glass,ux,y,zz+side*.055,5.88,1.29,.045)}
  box("solid",dark,ux,y+.94,uz,u.w+.18,.17,u.d+.17);
 }
 for(let i=0;i<9;i++){const zz=uz-2.88+i*.72;for(const sx of [-1,1])box("solid",i%3===0?bronze:cream,ux+sx*(u.w/2+.07),b+u.h/2,zz,.16,u.h,.065)}
 for(let i=0;i<9;i++){const xx=ux-2.96+i*.74;for(const sz of [-1,1])box("solid",i%3===0?bronze:cream,xx,b+u.h/2,uz+sz*(u.d/2+.07),.07,u.h,.16)}
 box("solid",dark,ux,15.63,uz,7.1,.46,6.9);
 // Crown logo on main roof-facing elevation, then restrained lantern at the top.
 sign(1,ux-3.58,14.72,uz,5.88,1.05);
 box("solid",bronze,ux,15.89,uz,3.16,.15,3.16);
 box("lantern","#e0bb7b",ux,16.18,uz,2.72,.42,2.72);
 box("solid",dark,ux,16.55,uz,3.15,.21,3.15);
 for(const dx of [-1.36,1.36])for(const dz of [-1.36,1.36])box("solid",bronze,ux+dx,16.18,uz+dz,.14,.60,.14);
 // Subtle civic paving within the same site approach, below ground clearance.
 add(cube,"solid","#d8c5a3",11.45,.18,z,.88,.035,5.95);
 for(let i=0;i<5;i++)add(cube,"solid","#b99b64",11.45,.201,z-2.4+i*1.2,.72,.018,.13);
 let triangles=0,batches=0;
 for(const k of Object.keys(parts) as Batch[]){const g=mergeGeometries(parts[k],false);parts[k].forEach(v=>v.dispose());if(!g)continue;triangles+=g.getAttribute("position").count/3;const mesh=new T.Mesh(g,materials[k]);mesh.castShadow=k==="solid";mesh.receiveShadow=true;root.add(mesh);batches++}
 [...src,cube,plane,cyl].forEach(g=>g.dispose());
 return {group:root,textures:[atlas],windowMaterial:materials.glass,lanternMaterial:materials.lantern,signMaterial:materials.sign,stats:{triangles,batches}};
}
