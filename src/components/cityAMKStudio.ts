import * as T from "three";
import {mergeGeometries} from "three/addons/utils/BufferGeometryUtils.js";
import {studioSite,studioForecourt,studioPlanters} from "@/lib/cityAMKStudioData";

/** Original AMK studio: limestone fins, forest-green glazing and warm bronze.
 * Existing project lab and desk remain playable; not a replica of an office. */
type Batch="stone"|"solid"|"glass"|"sign"|"plant";
const slate="#344d43",ink="#253b35",bronze="#b9a075",cream="#dccbad",pale="#eee2c9";
function atlas(){
 const c=document.createElement("canvas");c.width=1024;c.height=768;
 const g=c.getContext("2d")!;
 for(let i=0;i<3;i++){
  const y=i*256;g.fillStyle=cream;g.fillRect(0,y,c.width,256);g.fillStyle=ink;g.fillRect(9,y+9,c.width-18,238);
  g.strokeStyle=bronze;g.lineWidth=4;g.strokeRect(20,y+20,984,216);
  g.fillStyle="#f4e7c9";g.textBaseline="middle";
  if(i===0){
   g.textAlign="left";g.font="bold 110px Arial,sans-serif";g.fillText("AMK",50,y+104);
   g.fillStyle=bronze;g.fillRect(58,y+174,220,5);g.fillStyle="#e8d9bb";g.font="bold 43px sans-serif";g.fillText("DESIGN STUDIO",325,y+87);
   g.direction="rtl";g.textAlign="right";g.font="bold 40px Arial,sans-serif";g.fillText("استوديو التصميم والتطوير",970,y+172);g.direction="ltr";
  }else if(i===1){
   g.textAlign="center";g.font="bold 62px Arial,sans-serif";g.fillText("AMK  /  DESIGN · BUILD · TEST",512,y+83,936);
   g.fillStyle=bronze;g.direction="rtl";g.font="bold 44px Arial,sans-serif";g.fillText("تصميم · تطوير · اختبار",512,y+176);g.direction="ltr";
  }else{
   g.textAlign="center";g.font="bold 70px Arial,sans-serif";g.fillText("AMK",512,y+84);
   g.fillStyle=bronze;g.font="bold 37px sans-serif";g.fillText("FROM GAZA TO THE WORLD",512,y+173,930);
  }
 }
 const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=2;return tex;
}
function limestone(){
 const c=document.createElement("canvas");c.width=256;c.height=256;const g=c.getContext("2d")!;
 g.fillStyle="#a59b87";g.fillRect(0,0,256,256);let r=12345;const next=()=>{r=(Math.imul(r,1664525)+1013904223)>>>0;return r/4294967296};
 for(let row=0;row<8;row++)for(let col=-1;col<4;col++){
 const x=col*64+(row%2?32:0),y=row*32,v=213+Math.floor(next()*22);g.fillStyle=`rgb(${v},${v-5},${v-12})`;g.fillRect(x+.8,y+.8,62.4,30.4);g.fillStyle="#ffffff29";g.fillRect(x+1.5,y+1.5,60.8,1);
 for(let i=0;i<16;i++){g.fillStyle=i%2?"#ffffff27":"#756e5f19";g.fillRect(x+2+next()*59,y+3+next()*26,.8+next()*2,1)}
 }
 const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=2;return t;
}
export function addCityAMKStudio(scene:T.Object3D){
 const group=new T.Group();group.name="AMK / original design atelier";scene.add(group);
 const label=atlas(),stone=limestone();
 const mats:Record<Batch,T.MeshStandardMaterial>={
  stone:new T.MeshStandardMaterial({vertexColors:true,map:stone,roughness:.95}),
  solid:new T.MeshStandardMaterial({vertexColors:true,roughness:.87}),
  glass:new T.MeshStandardMaterial({vertexColors:true,roughness:.40,metalness:.10,emissive:"#fbc88a",emissiveIntensity:0}),
  sign:new T.MeshStandardMaterial({vertexColors:true,map:label,roughness:.87}),
  plant:new T.MeshStandardMaterial({vertexColors:true,roughness:.97}),
 };
 const parts:Record<Batch,T.BufferGeometry[]>={stone:[],solid:[],glass:[],sign:[],plant:[]};
 const raw=[new T.BoxGeometry(1,1,1),new T.PlaneGeometry(1,1),new T.IcosahedronGeometry(.5,1)];
 const [cube,plane,leaf]=raw.map(g=>g.index?g.toNonIndexed():g.clone());
 const m=new T.Matrix4(),v=new T.Vector3(),s=new T.Vector3(),q=new T.Quaternion(),e=new T.Euler(),color=new T.Color();
 function add(g:T.BufferGeometry,b:Batch,hex:string,x:number,y:number,z:number,w:number,h:number,d:number,rx=0,ry=0,rz=0,row?:number){
  m.compose(v.set(x,y,z),q.setFromEuler(e.set(rx,ry,rz)),s.set(w,h,d));const k=g.clone().applyMatrix4(m),uv=k.getAttribute("uv"),norm=g.getAttribute("normal"),count=k.getAttribute("position").count;
  color.set(hex);const c=new Float32Array(count*3);for(let i=0;i<count;i++){c.set([color.r,color.g,color.b],i*3);if(row!==undefined)uv.setY(i,(2-row+.018+uv.getY(i)*.964)/3);else if(b==="stone"){const nx=Math.abs(norm.getX(i)),ny=Math.abs(norm.getY(i));uv.setXY(i,uv.getX(i)*(nx>.5?d:w)/2.8,uv.getY(i)*(ny>.5?d:h)/2.8)}}
  k.setAttribute("color",new T.BufferAttribute(c,3));parts[b].push(k);
 }
 const box=(b:Batch,c:string,x:number,y:number,z:number,w:number,h:number,d:number)=>add(cube,b,c,x,y,z,w,h,d);
 const front=studioSite.front,center=studioSite.z;
 const flat=(b:Batch,c:string,x:number,y:number,z:number,w:number,d:number)=>add(plane,b,c,x,y,z,w,d,1,-Math.PI/2);
 const sign=(row:number,x:number,y:number,z:number,w:number,h:number)=>add(plane,"sign","#fff",x,y,z,w,h,1,0,Math.PI/2,0,row);
 // Original shell retains exact collision width and depth. Deep setback in
 // upper cladding, bronze frame, asymmetrical facade fins & shadow lines.
 box("stone","#d5c5a4",-17,4.18,center,11,8.13,11);
 box("solid","#9b8970",-17,.27,center,11.17,.31,11.15);
 box("solid",pale,-17,8.29,center,11.20,.19,11.2);
 box("solid",ink,-17,8.51,center,10.8,.37,10.8);
 box("solid",bronze,-17,8.74,center,11,.10,11);
 // Low top-floor lantern and exterior sun screen; taller mass only overhead.
 box("solid",slate,-17.8,9.10,-34.7,4.3,1.35,3.5);
 for(let i=0;i<7;i++)box("glass","#6b8890",-15.63,9.08,-36.04+i*.43,.04,.91,.33);
 box("solid",pale,-17.8,9.84,-34.7,4.5,.14,3.7);
 for(const z of [-37.95,-28.08])box("stone",pale,front+.045,4.42,z,.14,7.9,.57);
 // Dark lower atelier glazing, bronze mullions, and display windows.
 box("solid",ink,front+.055,1.87,center,.13,3.45,8.86);
 for(const z of [-36.17,-35.12,-30.88,-29.83]){
  box("solid",bronze,front+.128,1.85,z,.12,2.62,1.00);
  box("glass","#4d7470",front+.205,1.85,z,.055,2.40,.84);
  box("solid","#9c997f",front+.235,1.85,z,.035,.045,.84);
 }
 box("solid",bronze,front+.13,1.71,center,.13,2.76,2.01);
 box("solid",slate,front+.215,1.71,center,.075,2.55,1.86);
 box("glass","#587f79",front+.260,2.25,center,.045,1.35,1.62);
 box("solid",bronze,front+.295,1.5,center+.60,.05,.46,.055);
 box("solid",ink,front+.16,3.77,center,.30,.38,5.20);
 // Narrow cantilevered bronze edge casts shade over the project desk.
 box("solid",slate,-10.37,3.77,center,2.30,.20,5.20);
 box("solid",bronze,-9.20,3.68,center,.10,.16,5.24);
 for(let i=0;i<6;i++)box("solid","#a68b62",-10.37,3.66,-35.34+i*.94,2.28,.05,.055);
 // Upper design-lab windows: oversized horizontal glazing broken by
 // offset limestone columns and a perforated bronze-pattern blind.
 box("solid",ink,front+.085,5.57,-34.6,.16,2.22,5.83);
 box("glass","#66847c",front+.183,5.57,-34.6,.045,1.91,5.44);
 for(let i=0;i<5;i++)box("solid","#a99779",front+.221,5.57,-36.78+i*1.09,.065,1.95,.052);
 for(const z of [-29.95,-28.90]){box("solid",slate,front+.10,5.60,z,.18,2.31,.91);for(let i=0;i<8;i++)box("solid",bronze,front+.23,4.61+i*.285,z,.23,.057,.84)}
 box("solid","#8c876b",front+.17,4.31,-34.6,.23,.093,5.78);
 box("solid",ink,front+.12,7.38,center,.16,1.00,8.66);
 sign(0,front+.211,7.38,center,8.40,.91);
 // A lower activity strip, physical sign read at the desk (not floating UI).
 sign(1,front+.238,3.38,center,4.55,.44);
 // Side wall returns: varied vertical clerestory and practical service bays.
 for(const side of [-1,1]){
  const z=center+side*5.51;
  for(const x of [-20.2,-17.0,-13.8]){box("solid",ink,x,5.9,z,1.68,1.83,.14);box("glass","#6c8980",x,5.9,z+side*.091,1.46,1.61,.042);box("solid",bronze,x,5.9,z+side*.13,.06,1.61,.06);}
  box("solid",slate,-17,3.70,z,8.96,.23,.17);
  if(side===1)add(plane,"sign","#fff",-16.4,3.17,z+.094,4.5,.73,1,0,0,0,2);
 }
 const b=studioForecourt;flat("stone","#e2d3b3",(b.minX+b.maxX)/2,.143,(b.minZ+b.maxZ)/2,b.maxX-b.minX,b.maxZ-b.minZ);
 // Planters are the only solid new props outside the existing footprint.
 for(const [i,p] of studioPlanters.entries()){
  box("solid",slate,p.x,.34,p.z,p.w,.43,p.d);box("solid",bronze,p.x,.56,p.z,p.w+.06,.10,p.d+.06);
  box("solid","#827050",p.x,.62,p.z,p.w-.17,.04,p.d-.17);
  for(let j=0;j<6;j++){const a=j*2.399;add(leaf,"plant",["#76916e","#67816a","#9ca47b"][j%3],p.x+Math.cos(a)*.22,.91+(j%2)*.14,p.z+Math.sin(a)*.23,.45,.53,.47,.13,a,.2)}
 }
 let triangles=0,batches=0;
 for(const k of Object.keys(parts) as Batch[]){const array=parts[k],g=mergeGeometries(array,false);array.forEach(v=>v.dispose());if(!g)continue;triangles+=g.getAttribute("position").count/3;const mesh=new T.Mesh(g,mats[k]);mesh.castShadow=k!=="sign";mesh.receiveShadow=true;group.add(mesh);batches++}
 [...raw,cube,plane,leaf].forEach(v=>v.dispose());return{group,textures:[label,stone],windowMaterial:mats.glass,stats:{triangles,batches}};
}
