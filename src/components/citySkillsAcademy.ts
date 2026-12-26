import * as T from "three";
import {mergeGeometries} from "three/addons/utils/BufferGeometryUtils.js";
import {academySite,academyForecourt,academyNiches} from "@/lib/citySkillsAcademyData";

/** Original low-draw-call fictional architecture: sheltered entrance, sand
 * masonry, terracotta lattice, bilingual skill displays and roof lantern.
 * All materials are locally drawn, not a real institution or logo claim. */
type Batch="wall"|"solid"|"glass"|"sign"|"plant";
const pale="#f0dfbd",dark="#233a3b",bronze="#a77c54",rust="#b67550",steel="#467e82",green="#718b5d";
function signAtlas(){
 const c=document.createElement("canvas");c.width=1024;c.height=1024;const g=c.getContext("2d")!;
 const base=(row:number,color:string)=>{const y=row*256;g.fillStyle=color;g.fillRect(0,y,1024,256);g.fillStyle="#d4b478";g.fillRect(12,y+12,1000,5);g.fillRect(12,y+239,1000,5);g.fillStyle="#f5e7c7";g.textBaseline="middle";g.textAlign="center";g.direction="ltr";return y};
 let y=base(0,"#233a3b");g.font="bold 71px Arial,sans-serif";g.fillText("AMK · PERN ACADEMY",512,y+78,954);g.direction="rtl";g.fillStyle="#e9c77f";g.font="bold 65px Arial,sans-serif";g.fillText("أكاديمية المهارات",512,y+177,954);
 y=base(1,"#243e42");g.font="bold 62px monospace";g.fillText("REQUEST  →  RESPONSE",512,y+85,950);g.font="bold 44px Arial,sans-serif";g.fillStyle="#9bd2ce";g.fillText("REST · AUTH · CRUD  /  LAB",512,y+177,950);
 y=base(2,"#273a39");g.textAlign="left";g.font="bold 47px monospace";g.fillStyle="#a2d4c7";g.fillText("GET  /profile",58,y+57);g.fillStyle="#f5e7c7";g.fillText("200  OK",58,y+121);g.fillStyle="#edbd7f";g.fillText("401  UNAUTHORIZED",58,y+188);g.fillStyle="#c4d9cc";g.font="26px Arial,sans-serif";g.textAlign="right";g.fillText("FICTIONAL EXAMPLES",955,y+222);
 y=base(3,"#344d42");const stack=[["P","PostgreSQL"],["E","Express.js"],["R","React"],["N","Node.js"]];
 for(let i=0;i<4;i++){const mx=24+i*247,cx=mx+116;g.fillStyle=i%2?"#29413a":"#2c4443";g.fillRect(mx,y+27,232,202);g.fillStyle="#f1d395";g.font="bold 91px Arial,sans-serif";g.fillText(stack[i][0],cx,y+98,211);g.fillStyle="#f5e7c7";g.font="bold 31px Arial,sans-serif";g.fillText(stack[i][1],cx,y+173,214)}
 const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=2;return t;
}
function sandstone(){
 const c=document.createElement("canvas");c.width=c.height=256;const g=c.getContext("2d")!;
 g.fillStyle="#b6aa93";g.fillRect(0,0,256,256);let seed=7871;const rnd=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};
 for(let r=0;r<8;r++)for(let p=-1;p<5;p++){const x=p*64+(r%2?32:0),y=r*32,v=218+Math.floor(rnd()*20);g.fillStyle=`rgb(${v},${v-9},${v-25})`;g.fillRect(x+.9,y+.9,62.2,30.2);g.fillStyle="#fff6df48";g.fillRect(x+1.5,y+1.6,61,.9);for(let i=0;i<18;i++){g.fillStyle=i%2?"#faf1da20":"#90816e17";g.fillRect(x+2+rnd()*59,y+3+rnd()*26,1+rnd()*2,1)}}
 const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=2;return t;
}
export function addCitySkillsAcademy(scene:T.Object3D){
 const root=new T.Group();root.name="AMK / fictional skills academy";scene.add(root);
 const atlas=signAtlas(),stone=sandstone();
 const mats:Record<Batch,T.MeshStandardMaterial>={
  wall:new T.MeshStandardMaterial({vertexColors:true,map:stone,roughness:.94}),
  solid:new T.MeshStandardMaterial({vertexColors:true,roughness:.84}),
  glass:new T.MeshStandardMaterial({vertexColors:true,roughness:.5,metalness:.14,emissive:"#e3bb86",emissiveIntensity:0}),
  sign:new T.MeshStandardMaterial({vertexColors:true,map:atlas,roughness:.86}),
  plant:new T.MeshStandardMaterial({vertexColors:true,roughness:.94})
 };
 const parts:Record<Batch,T.BufferGeometry[]>={wall:[],solid:[],glass:[],sign:[],plant:[]};
 const raw=[new T.BoxGeometry(1,1,1),new T.PlaneGeometry(1,1),new T.IcosahedronGeometry(.5,1),new T.CylinderGeometry(.5,.5,1,10)];
 const [cube,plane,leaf,pot]=raw.map(g=>g.index?g.toNonIndexed():g.clone());const m=new T.Matrix4(),v=new T.Vector3(),scale=new T.Vector3(),q=new T.Quaternion(),e=new T.Euler(),c=new T.Color();
 function add(g:T.BufferGeometry,b:Batch,hex:string,x:number,y:number,z:number,w:number,h:number,d:number,rx=0,ry=0,rz=0,row?:number){
  m.compose(v.set(x,y,z),q.setFromEuler(e.set(rx,ry,rz)),scale.set(w,h,d));const k=g.clone().applyMatrix4(m),uv=k.getAttribute("uv"),norm=k.getAttribute("normal"),n=k.getAttribute("position").count;c.set(hex);const col=new Float32Array(n*3);
  for(let i=0;i<n;i++){col.set([c.r,c.g,c.b],i*3);if(row!==undefined)uv.setY(i,(3-row+.014+uv.getY(i)*.972)/4);else if(b==="wall")uv.setXY(i,uv.getX(i)*(Math.abs(norm.getX(i))>.5?d:w)/3.2,uv.getY(i)*(Math.abs(norm.getY(i))>.5?d:h)/3.2)}
  k.setAttribute("color",new T.BufferAttribute(col,3));parts[b].push(k)
 }
 const box=(b:Batch,c:string,x:number,y:number,z:number,w:number,h:number,d:number)=>add(cube,b,c,x,y,z,w,h,d);
 const flat=(b:Batch,c:string,x:number,y:number,z:number,w:number,d:number)=>add(plane,b,c,x,y,z,w,d,1,-Math.PI/2);
 const sign=(row:number,x:number,y:number,z:number,w:number,h:number)=>add(plane,"sign","#fff",x,y,z,w,h,1,0,-Math.PI/2,0,row);
 const {x,z,front:f}=academySite;
 // Lower shell is physically conservative but visually recessed in its
 // central 5.4m bay to keep the existing visitor desk readable.
 for(const cz of [z-4.6,z+4.6])box("wall","#e2d0b2",x,1.81,cz,12,3.38,3.8);
 box("wall","#d0bb96",57.48,1.79,z,11.04,3.34,5.4);
 box("solid",dark,51.92,1.85,z,.08,3.25,5.38);
 box("wall","#e8d7b6",x,5.92,z,12,4.86,13);
 box("solid","#b9a17d",57,8.51,z,12.16,.34,13.16);
 box("solid",dark,57,8.77,z,12.18,.18,13.18);
 box("solid","#d7b478",57,8.90,z,12.12,.08,13.12);
 // Two masses, an overhead cantilever, and a roof lantern with copper lattice.
 box("solid",dark,49.89,3.29,z,2.20,.32,5.60);
 box("solid","#d5ad73",48.79,3.29,z,.11,.23,5.62);
 for(let i=0;i<12;i++)box("solid",bronze,49.89,3.10,z-2.7+i*.49,2.13,.09,.055);
 box("solid","#344b4a",59.02,9.72,66.92,5.10,1.35,5.88);
 for(let i=0;i<11;i++){box("glass","#63938e",56.45,9.72,64.35+i*.51,.055,1.05,.41);box("solid",bronze,56.40,9.72,64.10+i*.51,.09,1.13,.07)}
 box("wall",pale,59.02,10.47,66.92,5.20,.20,5.98);
 // Tall west-facing classroom glazing, deliberately asymmetric three bays.
 box("solid",dark,f-.05,5.65,z,.10,3.15,11.58);
 const panes=[{z:62.3,w:2.48},{z:66.35,w:4.96},{z:71.3,w:2.84}];
 for(const p of panes){
  box("glass",p.z<65?"#6f9b9b":"#7ca5a2",f-.12,5.65,p.z,.07,2.91,p.w);
  const n=Math.ceil(p.w/.67);
  for(let i=0;i<=n;i++){const tz=p.z-p.w/2+i*p.w/n;box("solid",i%2?bronze:rust,f-.18,5.65,tz,.16,3.12,.075)}
  box("solid",dark,f-.21,5.67,p.z,.15,.065,p.w);
 }
 // Teaching-room lintel and roof band, QR-like original fictional coding displays.
 sign(0,f-.16,7.71,z,10.86,1.15);
 sign(1,51.865,2.95,z,5.20,.77);
 for(const side of [-1,1]){
  const dz=z+side*4.55;
  box("solid",dark,f-.04,1.89,dz,.08,2.72,3.08);
  box("glass","#5d8381",f-.10,1.89,dz,.045,2.48,2.83);
  sign(side===-1?2:3,f-.16,1.95,dz,2.69,.93);
  for(const off of [-1.58,1.58])box("solid",bronze,f-.18,1.89,dz+off,.14,2.85,.12);
  // Vertical pale stone bands anchor the sculpted front.
  box("wall",pale,f-.035,4.34,z+side*6.16,.09,8.24,.54);
 }
 // Side returns, shaded outdoor seats, and inset ceramic forecourt strip.
 for(const side of [-1,1]){
  const zz=z+side*6.515;
  box("solid",dark,x,6.22,zz,10.84,2.12,.09);
  for(let i=0;i<5;i++){const xx=52.6+i*2.18;box("glass","#70908c",xx,6.22,zz+side*.062,1.77,1.85,.036);box("solid",bronze,xx,6.22,zz+side*.101,.06,1.91,.09)}
  box("wall",pale,x,4.65,zz,11.4,.24,.16);
 }
 const b=academyForecourt;flat("wall","#dfd1b5",(b.minX+b.maxX)/2,.160,z,b.maxX-b.minX,b.maxZ-b.minZ);
 for(let i=0;i<9;i++)flat("solid",i%2?"#aa8661":"#b69d79",48.11,.163,61+1.35*i,.16,1.05);
 for(const n of academyNiches){
  box("solid",dark,n.x,.43,n.z,n.w,.58,n.d);
  box("solid",bronze,n.x,.76,n.z,n.w+.06,.13,n.d+.06);
  for(let i=0;i<7;i++)box("solid","#c5a576",n.x,.848,n.z-.92+i*.3,n.w+.06,.045,.26);
  box("solid",dark,n.x+.49,.93,n.z,.12,.28,n.d);
  add(pot,"solid","#9e8260",n.x-.30,1.0,n.z-.69,.43,.34,.43);
  for(let j=0;j<5;j++){const a=j*Math.PI*.4;add(leaf,"plant",j%2?green:"#8b9b63",n.x-.3+Math.sin(a)*.14,1.30+(j%2)*.1,n.z-.69+Math.cos(a)*.15,.34,.36,.34,0,a,.1)}
 }
 let triangles=0,batches=0;for(const k of Object.keys(parts) as Batch[]){const list=parts[k],g=mergeGeometries(list,false);list.forEach(v=>v.dispose());if(!g)continue;triangles+=g.getAttribute("position").count/3;const mesh=new T.Mesh(g,mats[k]);mesh.castShadow=k!=="sign";mesh.receiveShadow=true;root.add(mesh);batches++}
 [...raw,cube,plane,leaf,pot].forEach(v=>v.dispose());return{group:root,textures:[atlas,stone],windowMaterial:mats.glass,stats:{triangles,batches}};
}
