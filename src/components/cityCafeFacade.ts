import * as T from "three";
import {mergeGeometries} from "three/addons/utils/BufferGeometryUtils.js";
import {projectStoneUV,setFacadePbr,type PbrPair} from "./cityFacadePbr";

/** Authored shallow architectural treatment of the fictional café's original
 * west face. No new footprint, real venue, downloaded texture or brand mark. */
export function cafeFacadeGeometry(){
 const pieces:T.BufferGeometry[]=[],raw=new T.BoxGeometry(1,1,1),unit=raw.toNonIndexed(),tint=new T.Color();raw.dispose();
 function box(color:string,x:number,y:number,z:number,w:number,h:number,d:number){
  const g=unit.clone().scale(w,h,d).translate(x,y,z);g.deleteAttribute("uv");tint.set(color);
  const n=g.attributes.position.count,colors=new Float32Array(n*3);for(let i=0;i<n;i++){colors[i*3]=tint.r;colors[i*3+1]=tint.g;colors[i*3+2]=tint.b}g.setAttribute("color",new T.BufferAttribute(colors,3));pieces.push(g);
 }
 const pale="#ddc7a1",shadow="#9b8067",warm="#cbb294";
 // Layered limestone stringcourses above the original sign; the roof cap stays.
 box(shadow,11.454,4.395,0,.10,.085,9.72);
 box(pale,11.390,4.445,0,.15,.085,9.76);
 box(warm,11.425,5.235,0,.12,.075,9.74);
 box(pale,11.382,5.295,0,.19,.09,9.78);
 // Two framed corner pilasters; all details remain wall-hugging.
 for(const side of [-1,1]){
  const z=side*4.79;
  box(shadow,11.410,2.36,z,.12,3.72,.28);
  box(pale,11.348,2.36,z,.10,3.55,.19);
  box(warm,11.300,.51,z,.21,.25,.32);
  box(pale,11.274,.665,z,.23,.11,.36);
  box(shadow,11.355,4.19,z,.14,.095,.30);
  box(pale,11.304,4.265,z,.21,.12,.36);
  box(warm,11.325,4.39,z,.17,.08,.40);
 }
 // Narrow decorative ventilation grilles are deliberately below the roof.
 // Each opening has a dark inset, cream surround and actual slats.
 for(const z of [-2.86,2.86]){
  box(shadow,11.452,4.83,z,.11,.36,1.12);
  box("#715646",11.385,4.83,z,.06,.255,.97);
  for(const off of [-.165,.165])box(pale,11.365,4.83+off,z,.09,.052,1.17);
  for(const off of [-.555,.555])box(warm,11.353,4.83,z+off,.10,.28,.065);
  for(let i=0;i<4;i++)box("#937b62",11.334,4.736+i*.061,z,.055,.025,.91);
 }
 // Small central stone inset, no fictional advertisement or logo.
 box(shadow,11.452,4.83,0,.09,.315,1.30);
 box(warm,11.396,4.83,0,.065,.24,1.22);
 for(const z of [-.44,0,.44])box(pale,11.355,4.83,z,.045,.14,.065);
 const trim=mergeGeometries(pieces,false);pieces.forEach(g=>g.dispose());unit.dispose();if(!trim)throw Error("Café facade trim merge");trim.computeBoundingBox();projectStoneUV(trim);
 // One shared local atlas: long terracotta field and a shaded glazing tile.
 const faces=[
  {x:11.482,y:4.838,z:0,w:9.57,h:.78,u0:2/1024,u1:766/1024},
  ...[-3.03,3.03].map(z=>({x:11.137,y:1.84,z,w:2.84,h:2.00,u0:770/1024,u1:1022/1024}))
 ].map(f=>{
  const g=new T.PlaneGeometry(f.w,f.h),uv=g.attributes.uv;
  for(let i=0;i<uv.count;i++)uv.setXY(i,f.u0+uv.getX(i)*(f.u1-f.u0),.008+uv.getY(i)*.984);
  g.rotateY(-Math.PI/2).translate(f.x,f.y,f.z);return g;
 });
 const surface=mergeGeometries(faces,false);faces.forEach(g=>g.dispose());if(!surface)throw Error("Café facade surface merge");surface.computeBoundingBox();
 return {trim,surface,triangles:trim.attributes.position.count/3+surface.index!.count/3};
}
function facadeAtlas(){
 if(typeof document==="undefined")return null;
 const canvas=document.createElement("canvas");canvas.width=1024;canvas.height=256;const c=canvas.getContext("2d");if(!c)return null;
 let seed=80229;const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};
 // Small warm bricks and plaster variations painted entirely locally.
 c.fillStyle="#98715e";c.fillRect(0,0,768,256);
 for(let row=0;row<5;row++)for(let col=-1;col<18;col++){
  const x=col*48+(row%2?24:0),y=row*51.2,k=random()-.5;
  c.fillStyle="rgb("+Math.round(172+k*26)+","+Math.round(108+k*16)+","+Math.round(82+k*14)+")";c.fillRect(x+1.4,y+1.6,45.8,48.4);
  c.fillStyle="#e4ba9840";c.fillRect(x+2.5,y+2.5,43,1.1);c.fillStyle="#6f453f36";c.fillRect(x+2.5,y+48,43,.9);
  for(let j=0;j<10;j++){c.fillStyle=j%2?"#efd5b719":"#61433415";c.fillRect(x+4+random()*39,y+4+random()*42,.7+random()*2,.6+random()*1.3)}
 }
 // Stylised light reflection, not transparent glazing or a fabricated inside.
 const grad=c.createLinearGradient(768,0,1024,256);grad.addColorStop(0,"#8aa6a0");grad.addColorStop(.33,"#53736e");grad.addColorStop(.68,"#3e5a53");grad.addColorStop(1,"#263f3b");c.fillStyle=grad;c.fillRect(768,0,256,256);
 c.fillStyle="#e1ecda1d";c.beginPath();c.moveTo(771,0);c.lineTo(816,0);c.lineTo(954,178);c.lineTo(920,178);c.closePath();c.fill();
 c.fillStyle="#b7d0c51f";c.beginPath();c.moveTo(944,0);c.lineTo(1007,0);c.lineTo(1024,73);c.lineTo(1002,122);c.closePath();c.fill();
 c.fillStyle="#1f34394a";c.fillRect(768,211,256,45);
 const texture=new T.CanvasTexture(canvas);texture.name="AMK original café terracotta and glazing";texture.colorSpace=T.SRGBColorSpace;texture.anisotropy=2;return texture;
}
export function createCafeFacade(){
 const root=new T.Group();root.name="AMK Café exterior material details";
 const {trim,surface,triangles}=cafeFacadeGeometry(),atlas=facadeAtlas();
 const trimMaterial=new T.MeshStandardMaterial({vertexColors:true,roughness:.92});const trimMesh=new T.Mesh(trim,trimMaterial);trimMesh.name="Original café limestone trim";trimMesh.receiveShadow=true;trimMesh.castShadow=false;root.add(trimMesh);
 let material:T.MeshStandardMaterial|null=null;
 if(atlas){
  material=new T.MeshStandardMaterial({map:atlas,roughness:.63,metalness:.02});
  const mesh=new T.Mesh(surface,material);mesh.name="Original café material atlas surfaces";mesh.receiveShadow=true;root.add(mesh);
 }else surface.dispose();
 return {root,textures:atlas?[atlas]:[],triangles:atlas?triangles:triangles-6,batches:atlas?2:1,detail:atlas?"material-detail-v1":"trim-fallback",setPbr(finish:PbrPair|null,stone:PbrPair|null){setFacadePbr(trimMaterial,stone,.92,.55);if(material)setFacadePbr(material,finish,.63,.80)}};
}
