import * as T from "three";
import {outerGround,type OuterGroundPatch} from "../lib/cityOuterGround";

// One tiny original four-surface atlas and one batched, non-solid mesh.
// Everything is a level overlay on ordinary vacant ground: never add stairs,
// collision, models, network assets, or anything inside existing venues.
function surfaceAtlas(){
 const canvas=document.createElement("canvas");canvas.width=256;canvas.height=256;
 const g=canvas.getContext("2d")!;let seed=12379;
 const rng=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};
 const stone=(x:number,y:number,w:number,h:number,base:number)=>{
  const n=Math.round(base+rng()*14);g.fillStyle="rgb("+n+","+n+","+n+")";g.fillRect(x+0.8,y+.8,w-1.6,h-1.6);
  g.fillStyle="#ffffff33";g.fillRect(x+1,y+1,w-2,.7);g.fillRect(x+1,y+1,.7,h-2);
  g.fillStyle="#4a413024";g.fillRect(x+1,y+h-1.7,w-2,.7);
 };
 g.fillStyle="#b7b1a6";g.fillRect(0,0,128,128);
 // Staggered courses, short side of slab follows the path edge.
 for(let j=0;j<7;j++)for(let i=-1;i<4;i++){
  g.save();g.beginPath();g.rect(0,0,128,128);g.clip();
  stone(i*42.67+(j%2?21.33:0),j*18.29,42.67,18.29,225);g.restore();
 }
 // Larger courtyard flagstones: varied sizes, very low-contrast grout.
 g.fillStyle="#b6afa1";g.fillRect(128,0,128,128);
 for(let j=0;j<10;j++)for(let i=-1;i<9;i++){
  g.save();g.beginPath();g.rect(128,0,128,128);g.clip();
  stone(128+i*16+(j%2?8:0),j*12.8,16,12.8,224);g.restore();
 }
 // Dust and dry planting: subtle stone/grit mottling, no painted grass carpet.
 g.fillStyle="#dfddd4";g.fillRect(0,128,128,128);
 for(let i=0;i<260;i++){
  const px=rng()*128,py=128+rng()*128,r=2+rng()*10;
  g.save();g.beginPath();g.rect(0,128,128,128);g.clip();
  g.fillStyle=i%3?"#77775c11":"#faf8e934";g.beginPath();g.ellipse(px,py,r,r*(.45+rng()*.45),rng()*6.28,0,6.28);g.fill();g.restore();
 }
 for(let i=0;i<850;i++){
  g.fillStyle=i%3?"#625c4714":"#faf6e444";g.fillRect(rng()*127,128+rng()*127,1+rng()*1.9,.6+rng()*1.1);
 }
 // Pale coping stone for chamfered low-profile courtyard borders.
 g.fillStyle="#ded9cb";g.fillRect(128,128,128,128);
 for(let i=0;i<900;i++){
  g.fillStyle=i%2?"#6d624616":"#FFFFFF20";g.fillRect(128+rng()*127,128+rng()*127,1.2,.8);
 }
 const map=new T.CanvasTexture(canvas);map.name="AMK outer stone and dry-ground atlas";map.colorSpace=T.SRGBColorSpace;map.minFilter=T.LinearMipmapLinearFilter;map.magFilter=T.LinearFilter;return map;
}
const tones={
 walk:["#d0c3a8","#c9bba2","#d5c8b1","#c4b498"],
 court:["#c5b697","#ccbea3","#b9ac92","#d1c1a0"],
 dry:["#96a27a","#a8a782","#8f9b78","#b1a987"],
 border:["#cbb896","#d4c2a1","#b7aa91","#c9b894"],
};
type Point={x:number;z:number};
function clipped(p:OuterGroundPatch,inset:number,clip:number):Point[]{
 const l=p.x-p.w/2+inset,r=p.x+p.w/2-inset,b=p.z-p.d/2+inset,t=p.z+p.d/2-inset;
 const c=Math.max(.025,clip-inset*.40);
 return [{x:l+c,z:b},{x:l,z:b+c},{x:l,z:t-c},{x:l+c,z:t},{x:r-c,z:t},{x:r,z:t-c},{x:r,z:b+c},{x:r-c,z:b}];
}
export function addCityOuterGround(scene:T.Object3D){
 const map=surfaceAtlas(),positions:number[]=[],uv:number[]=[],colors:number[]=[],col=new T.Color();
 function v(p:OuterGroundPatch,a:Point,kind:keyof typeof tones,y:number,dark=1){
  let u=(a.x-p.x)/p.w+.5,v=(a.z-p.z)/p.d+.5;
  if(p.axis==="x")[u,v]=[v,u];
  // The CanvasTexture flips Y; atlas top two quadrants therefore use the
  // upper half of UV space. Keep 2 px away from the neighbouring cell.
  const tile=kind==="walk"?[0,1]:kind==="court"?[1,1]:kind==="dry"?[0,0]:[1,0];
  uv.push(tile[0]*.5+.0078+u*.4844,tile[1]*.5+.0078+v*.4844);
  positions.push(a.x,y,a.z);col.set(tones[kind][p.variant]);colors.push(col.r*dark,col.g*dark,col.b*dark);
 }
 function tri(p:OuterGroundPatch,a:Point,b:Point,c:Point,kind:keyof typeof tones,y:number,light=1){
  // Ensure front-face normal points up regardless of polygon winding.
  if((b.z-a.z)*(c.x-a.x)-(b.x-a.x)*(c.z-a.z)<0)[b,c]=[c,b];
  v(p,a,kind,y,light);v(p,b,kind,y,light);v(p,c,kind,y,light);
 }
 for(const p of outerGround){
  if(p.kind==="walk"){
   const l=p.x-p.w/2,r=p.x+p.w/2,b=p.z-p.d/2,t=p.z+p.d/2;
   const a={x:l,z:b},c={x:r,z:b},d={x:r,z:t},e={x:l,z:t};
   tri(p,a,e,c,"walk",.114);tri(p,c,e,d,"walk",.114);
   continue;
  }
  const outer=clipped(p,0,.62),inner=clipped(p,.23,.62),center={x:p.x,z:p.z};
  for(let i=0;i<8;i++){
   const j=(i+1)%8;
   tri(p,outer[i],outer[j],inner[i],"border",.115);
   tri(p,inner[i],outer[j],inner[j],"border",.115);
   tri(p,center,inner[i],inner[j],p.kind,.118,p.kind==="dry"?(.96+.035*Math.sin(i*2.8+p.variant)):1);
  }
 }
 const geo=new T.BufferGeometry();geo.setAttribute("position",new T.Float32BufferAttribute(positions,3));geo.setAttribute("uv",new T.Float32BufferAttribute(uv,2));geo.setAttribute("color",new T.Float32BufferAttribute(colors,3));geo.computeVertexNormals();geo.computeBoundingSphere();
 const mat=new T.MeshStandardMaterial({vertexColors:true,map,roughness:1});const mesh=new T.Mesh(geo,mat);mesh.name="Outer residential courts and limestone walkways";mesh.receiveShadow=true;scene.add(mesh);
 return {textures:[map],triangles:positions.length/9,walks:outerGround.filter(p=>p.kind==="walk").length,courts:outerGround.filter(p=>p.kind==="court").length,dry:outerGround.filter(p=>p.kind==="dry").length,area:Math.round(outerGround.reduce((n,p)=>n+p.w*p.d,0)),batches:1};
}
