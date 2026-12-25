import * as T from "three";
import {mergeGeometries} from "three/addons/utils/BufferGeometryUtils.js";
import {librarySite,libraryForecourt,libraryNiches} from "@/lib/cityRukzaLibraryData";

/** Original geometry and word signage inspired by Rukza's real dark navy /
 * turquoise study UI. The building itself is fictional. No external assets. */
type Batch="stone"|"solid"|"window"|"sign"|"plant";
const ivory="#ece1c9",warm="#c6b496",navy="#183846",deep="#132d38",teal="#60bdb7",wood="#b48c5c";
function labels(){
 const c=document.createElement("canvas");c.width=1024;c.height=768;const g=c.getContext("2d")!;
 const line=(y:number)=>{g.fillStyle="#14303c";g.fillRect(0,y,1024,256);g.fillStyle="#61bdb7";g.fillRect(18,y+20,6,216);g.fillRect(1000,y+20,6,216);g.fillRect(42,y+232,940,4)};
 for(let i=0;i<3;i++)line(i*256);
 g.textBaseline="middle";g.textAlign="left";g.fillStyle="#8dddd4";g.font="bold 100px Arial,sans-serif";g.fillText("RUKZA",56,106);
 g.fillStyle="#e8dfc8";g.font="bold 42px Arial,sans-serif";g.fillText("FOCUS LIBRARY",60,185);
 g.direction="rtl";g.textAlign="right";g.font="bold 67px Arial,sans-serif";g.fillText("مكتبة رُكزة",967,97);g.fillStyle="#8dddd4";g.font="bold 38px Arial,sans-serif";g.fillText("مساحة هادئة للدراسة",965,183);
 g.direction="ltr";g.textAlign="center";g.fillStyle="#e8dfc8";g.font="bold 57px Arial,sans-serif";g.fillText("FOCUS · PAUSE · RETURN",512,337,950);
 g.direction="rtl";g.fillStyle="#8dddd4";g.font="bold 48px Arial,sans-serif";g.fillText("ركّز · استرح · عُد إلى هدفك",512,434,940);
 g.direction="ltr";g.fillStyle="#e8dfc8";g.font="bold 64px Arial,sans-serif";g.fillText("RUKZA  /  STUDY TOOLS",512,595,950);
 g.direction="rtl";g.fillStyle="#8dddd4";g.font="bold 43px Arial,sans-serif";g.fillText("مختبر التركيز",512,696,940);
 const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=2;return t;
}
function masonry(){
 const c=document.createElement("canvas");c.width=c.height=256;const g=c.getContext("2d")!;
 g.fillStyle="#b0a999";g.fillRect(0,0,256,256);
 let seed=1948;const rnd=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};
 for(let row=0;row<8;row++)for(let col=-1;col<4;col++){
  const x=col*64+(row%2?32:0),y=row*32,v=215+Math.floor(rnd()*25);
  g.fillStyle=`rgb(${v},${v-5},${v-15})`;g.fillRect(x+.7,y+.8,62.5,30.3);
  g.fillStyle="#fff5dd45";g.fillRect(x+1.4,y+1.5,61,1.1);
  for(let j=0;j<25;j++){g.fillStyle=j%2?"#e9e6d82c":"#746b5520";g.fillRect(x+2+rnd()*59,y+3+rnd()*26,.5+rnd()*2.5,1)}
 }
 const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=2;return t;
}
export function addCityRukzaLibrary(scene:T.Object3D){
 const root=new T.Group();root.name="Rukza / fictional reading pavilion";scene.add(root);
 const atlas=labels(),stone=masonry();
 const mats:Record<Batch,T.MeshStandardMaterial>={
  stone:new T.MeshStandardMaterial({vertexColors:true,map:stone,roughness:.94}),
  solid:new T.MeshStandardMaterial({vertexColors:true,roughness:.89}),
  window:new T.MeshStandardMaterial({vertexColors:true,roughness:.54,metalness:.07,emissive:"#eab77e",emissiveIntensity:0}),
  sign:new T.MeshStandardMaterial({vertexColors:true,map:atlas,roughness:.88}),
  plant:new T.MeshStandardMaterial({vertexColors:true,roughness:.96}),
 };
 const parts:Record<Batch,T.BufferGeometry[]>={stone:[],solid:[],window:[],sign:[],plant:[]};
 const raw=[new T.BoxGeometry(1,1,1),new T.PlaneGeometry(1,1),new T.IcosahedronGeometry(.5,1),new T.CylinderGeometry(.5,.5,1,10)];
 const [cube,plane,leaf,cylinder]=raw.map(g=>g.index?g.toNonIndexed():g.clone());
 const m=new T.Matrix4(),v=new T.Vector3(),size=new T.Vector3(),q=new T.Quaternion(),e=new T.Euler(),c=new T.Color();
 function add(g:T.BufferGeometry,b:Batch,hex:string,x:number,y:number,z:number,w:number,h:number,d:number,rx=0,ry=0,rz=0,row?:number){
  m.compose(v.set(x,y,z),q.setFromEuler(e.set(rx,ry,rz)),size.set(w,h,d));const k=g.clone().applyMatrix4(m),uv=k.getAttribute("uv"),n=g.getAttribute("normal"),count=k.getAttribute("position").count;
  c.set(hex);const colors=new Float32Array(count*3);for(let i=0;i<count;i++){colors.set([c.r,c.g,c.b],i*3);if(row!==undefined)uv.setY(i,(2-row+.018+uv.getY(i)*.964)/3);else if(b==="stone"){uv.setXY(i,uv.getX(i)*(Math.abs(n.getX(i))>.5?d:w)/2.6,uv.getY(i)*(Math.abs(n.getY(i))>.5?d:h)/2.6)}}
  k.setAttribute("color",new T.BufferAttribute(colors,3));parts[b].push(k);
 }
 const box=(kind:Batch,c:string,x:number,y:number,z:number,w:number,h:number,d:number)=>add(cube,kind,c,x,y,z,w,h,d);
 const flat=(kind:Batch,c:string,x:number,y:number,z:number,w:number,d:number)=>add(plane,kind,c,x,y,z,w,d,1,-Math.PI/2);
 const sign=(i:number,x:number,y:number,z:number,w:number,h:number)=>add(plane,"sign","#fff",x,y,z,w,h,1,0,Math.PI/2,0,i);
 const {x,z,front:f}=librarySite;
 // Limestone mass, with dark upper band and generous reading-room apertures.
 box("stone","#e1d4bb",x,3.72,z,11,7.26,10);
 box("solid",warm,x,.26,z,11.12,.29,10.12);
 box("solid",deep,x,7.41,z,11.12,.34,10.12);
 box("solid",teal,x,7.61,z,11.15,.08,10.15);
 // Rooftop lantern set back from the perimeter; small sun screen under a flat roof.
 box("solid",navy,-18.6,8.37,-5.7,5.35,1.45,5.22);
 for(let i=0;i<9;i++){
  box("window","#527e82",-15.89,8.33,-7.84+i*.52,.045,.98,.43);
  box("solid",wood,-15.85,8.31,-8.08+i*.52,.11,1.12,.055);
 }
 box("solid",ivory,-18.6,9.18,-5.7,5.42,.21,5.35);
 // Protruding character of the ground façade is bounded by data collision strip.
 box("solid",deep,f+.075,1.77,z,.15,3.29,8.86);
 for(const dz of [-4.63,4.63])box("stone",ivory,f+.052,2.10,z+dz,.11,4.00,.33);
 // Deep reading display cases: books have real varied geometry, not a baked photo.
 const bookColors=["#c7a16d","#6ba9a1","#d5d1b6","#397381","#b87e63","#85947c"];
 for(const cz of [z-2.85,z+2.85]){
  box("solid","#102b37",f+.134,1.86,cz,.08,2.45,2.44);
  box("solid",wood,f+.193,1.86,cz,.050,2.50,2.52);
  box("window","#355866",f+.224,1.86,cz,.028,2.29,2.30);
  for(let row=0;row<3;row++){
   const yy=.88+row*.64;box("solid","#d0b283",f+.254,yy,cz,.10,.047,2.26);
   for(let i=0;i<9;i++){const bw=.14+((i+row)%3)*.027,bh=.29+((i*5+row)%4)*.065;
    box("solid",bookColors[(i+row)%bookColors.length],f+.29,yy+.035+bh/2,cz-1.015+i*.225,.10,bh,bw);
    if(i%3===0)box("solid","#e8d4af",f+.344,yy+.10+bh*.35,cz-1.015+i*.225,.015,.035,bw*.75);
   }
  }
  for(const dz of [-1.25,1.25])box("solid",navy,f+.279,1.86,cz+dz,.12,2.56,.10);
 }
 // Tall turquoise door, genuinely shaded center, canopy without ground columns.
 box("solid",teal,f+.18,1.51,z,.12,2.98,1.94);
 box("solid",navy,f+.252,1.51,z,.065,2.81,1.77);
 box("window","#426f77",f+.291,1.98,z,.039,1.66,1.52);
 box("solid",ivory,f+.318,1.20,z+.63,.04,.41,.055);
 box("solid",deep,f+.14,3.37,z,.28,.24,5.50);
 box("solid",navy,-10.25,3.38,z,2.60,.19,5.50);
 box("solid",teal,-8.96,3.35,z,.09,.12,5.53);
 for(let i=0;i<10;i++)box("solid",wood,-10.23,3.25,z-2.50+i*.55,2.57,.08,.065);
 // Asymmetric tall upper window bays and vertical timber sun fins.
 box("solid",navy,f+.06,5.01,z,.12,2.31,8.89);
 for(const [cz,span] of [[z-2.65,3.10],[z+.95,3.71],[z+3.51,1.05]]){
  box("solid",wood,f+.123,5.01,cz,.11,2.18,span);
  box("window","#729fa2",f+.187,5.01,cz,.042,1.97,span-.18);
  const count=Math.max(2,Math.floor(span/.50));
  for(let i=0;i<=count;i++)box("solid","#a88b66",f+.238,5.01,cz-span/2+.10+i*(span-.2)/count,.105,2.05,.063);
  box("solid",navy,f+.272,4.45,cz,.075,.055,span-.08);
 }
 sign(0,f+.161,6.72,z,8.76,.93);
 sign(1,f+.307,3.02,z,4.24,.44);
 // Side returns vary the windows and give the building a recognizable identity.
 for(const side of [-1,1]){
  const zz=z+side*5.015;box("solid",deep,x,5.19,zz,8.98,2.20,.085);
  for(const xx of [-20.35,-18.1,-15.8,-13.6]){
   box("window","#668c8b",xx,5.20,zz+side*.064,1.68,1.87,.044);
   box("solid",wood,xx,5.19,zz+side*.10,.07,1.91,.07);
  }
  box("stone",ivory,x,3.82,zz,9.15,.25,.18);
  if(side===1)add(plane,"sign","#fff",-16.8,2.42,zz+.062,5.42,.89,1,0,0,0,2);
 }
 // Flat open paver lane, side reading benches and books inside collision bounds.
 const b=libraryForecourt;flat("stone","#e4d8be",(b.minX+b.maxX)/2,.157,(b.minZ+b.maxZ)/2,b.maxX-b.minX,b.maxZ-b.minZ);
 for(let i=0;i<libraryNiches.length;i++){
  const n=libraryNiches[i],zz=n.z;
  box("solid",navy,n.x,.38,zz,n.w,.43,n.d);
  box("solid",wood,n.x,.63,zz,n.w+.04,.12,n.d+.04);
  for(let j=0;j<5;j++)box("solid","#d0b188",n.x,.703,zz-.73+j*.36,n.w+.02,.035,.30);
  box("solid",deep,n.x-.47,.86,zz,.12,.44,n.d+.05);
  box("solid",teal,n.x+.05,.76,zz+.64,.35,.065,.31);
  box("solid","#e7dcbb",n.x+.05,.81,zz+.64,.33,.035,.29);
  // Two built-in potted olive sprays on the wall-side end.
  add(cylinder,"solid","#a89978",n.x-.29,.82,zz-.69,.32,.32,.32);
  for(let j=0;j<5;j++)add(leaf,"plant",["#728d70","#64877b","#98a387"][j%3],n.x-.29+Math.cos(j*2.4)*.13,1.03+(j%2)*.09,zz-.69+Math.sin(j*2.4)*.12,.31,.34,.31,0,j*.7,.1);
 }
 let triangles=0,batches=0;
 for(const k of Object.keys(parts) as Batch[]){const list=parts[k],g=mergeGeometries(list,false);list.forEach(v=>v.dispose());if(!g)continue;triangles+=g.getAttribute("position").count/3;const mesh=new T.Mesh(g,mats[k]);mesh.castShadow=k!=="sign";mesh.receiveShadow=true;root.add(mesh);batches++}
 [...raw,cube,plane,leaf,cylinder].forEach(v=>v.dispose());return{group:root,textures:[atlas,stone],windowMaterial:mats.window,stats:{triangles,batches}};
}
