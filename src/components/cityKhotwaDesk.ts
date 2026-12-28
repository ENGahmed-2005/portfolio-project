import * as T from "three";
import {mergeGeometries} from "three/addons/utils/BufferGeometryUtils.js";
import {RoundedBoxGeometry} from "three/addons/geometries/RoundedBoxGeometry.js";

type Finish="matte"|"paper"|"metal";
export const KHOTWA_DESK_SCREEN={x:-1.42,y:1.52,z:-5.51,w:.93,h:.57} as const;
const navy="#173b59",gold="#d7993e",wood="#9d7950";
export const KHOTWA_DESK_CARDS=[{letter:"أ",x:.55},{letter:"ب",x:1.08},{letter:"ت",x:1.61}] as const;
/** Original fictional educational desk, entirely within the existing counter.
 * No real profile, assessment results, diagnosis, or external data. */
export function khotwaDeskGeometry(){
 const bins:Record<Finish,T.BufferGeometry[]>={matte:[],paper:[],metal:[]};
 const box=new T.BoxGeometry(1,1,1),rounded=new RoundedBoxGeometry(1,1,1,1,.09),cyl=new T.CylinderGeometry(.5,.5,1,10);
 const matrix=new T.Matrix4(),pos=new T.Vector3(),scale=new T.Vector3(),rot=new T.Quaternion(),euler=new T.Euler(),color=new T.Color();
 function piece(geo:T.BufferGeometry,finish:Finish,tint:string,x:number,y:number,z:number,w:number,h:number,d:number,rx=0,ry=0,rz=0){
  const g=geo.index?geo.toNonIndexed():geo.clone();g.deleteAttribute("uv");g.applyMatrix4(matrix.compose(pos.set(x,y,z),rot.setFromEuler(euler.set(rx,ry,rz)),scale.set(w,h,d)));
  color.set(tint);const n=g.attributes.position.count,values=new Float32Array(n*3);for(let i=0;i<n;i++){values[i*3]=color.r;values[i*3+1]=color.g;values[i*3+2]=color.b}
  g.setAttribute("color",new T.BufferAttribute(values,3));bins[finish].push(g);
 }
 const matte=(c:string,x:number,y:number,z:number,w:number,h:number,d:number)=>piece(box,"matte",c,x,y,z,w,h,d);
 const paper=(c:string,x:number,y:number,z:number,w:number,h:number,d:number)=>piece(box,"paper",c,x,y,z,w,h,d);
 // Institutional teacher desk front: warm wood, recessed navy panel and
 // modest gold dividers. All pieces remain inside the existing obstacle.
 matte("#6e5940",0,.12,-5.147,4.18,.12,.042);
 matte("#b0926c",0,.53,-5.149,4.14,.71,.034);
 for(const x of [-1.35,0,1.35]){
  matte(navy,x,.55,-5.124,1.26,.58,.038);
  matte("#b6a27f",x,.55,-5.10,1.14,.036,.018);
 }
 matte(gold,0,.921,-5.126,4.16,.095,.032);
 // Upright tablet used as an illustrated learning-workflow display.
 piece(rounded,"matte",navy,-1.42,1.52,-5.574,1.05,.69,.12);
 piece(rounded,"matte","#d2c7b0",-1.42,1.11,-5.69,.43,.095,.37);
 piece(box,"metal","#7c8b86",-1.42,1.25,-5.69,.13,.24,.13);
 // Clipboard and open sample notebook, no names or student records.
 piece(rounded,"matte",wood,-.48,1.10,-5.47,.49,.075,.46);
 paper("#f1ead6",-.48,1.146,-5.47,.43,.023,.39);
 piece(rounded,"metal","#a7a89b",-.48,1.17,-5.61,.22,.055,.09);
 for(let j=0;j<4;j++)paper("#c0c6bb",-.48,1.162,-5.48+j*.062,.29-j*.025,.008,.012);
 piece(rounded,"matte","#799686",-.05,1.105,-6.05,.44,.08,.43);
 paper("#e6dfc9",-.05,1.15,-6.05,.39,.035,.39);
 paper("#f5ebd1",-.05,1.173,-6.05,.39,.014,.39);
 // Card stands and individually framed letter cards, facing the aisle.
 for(const card of KHOTWA_DESK_CARDS){
  piece(rounded,"matte",wood,card.x,1.10,-5.68,.44,.088,.36);
  matte(navy,card.x,1.365,-5.69,.395,.47,.06);
  paper("#f3ead3",card.x,1.365,-5.653,.35,.425,.009);
  matte(gold,card.x,1.153,-5.625,.37,.035,.075);
 }
 // Small additional stack of unused cards; a pencil and a simple holder.
 for(let i=0;i<4;i++)paper(i%2?"#e2dfc9":"#efdfb7",.62,1.07+i*.022,-6.15,.36,.018,.27);
 piece(rounded,"matte","#829b89",1.98,1.14,-6.04,.24,.16,.24);
 piece(cyl,"matte",gold,1.98,1.26,-6.04,.028,.30,.028);
 piece(cyl,"matte",navy,1.92,1.235,-6.01,.026,.25,.026);
 piece(cyl,"matte","#d7af58",.18,1.078,-5.44,.026,.25,.026,Math.PI/2);
 const rows=(Object.keys(bins) as Finish[]).map(finish=>{
  const source=bins[finish],geometry=mergeGeometries(source,false);source.forEach(g=>g.dispose());
  if(!geometry)throw Error("Original Khotwa desk geometry could not merge");
  geometry.computeBoundingBox();geometry.computeBoundingSphere();return {finish,geometry,triangles:geometry.attributes.position.count/3};
 });
 [box,rounded,cyl].forEach(g=>g.dispose());return rows;
}
type Face={x:number;y:number;w:number;h:number;px:number;py:number;pz:number;width:number;height:number;rx?:number};
export function khotwaDeskFaces(){
 const list:Face[]=[{x:0,y:0,w:640,h:400,px:KHOTWA_DESK_SCREEN.x,py:KHOTWA_DESK_SCREEN.y,pz:KHOTWA_DESK_SCREEN.z,width:KHOTWA_DESK_SCREEN.w,height:KHOTWA_DESK_SCREEN.h},
 ...KHOTWA_DESK_CARDS.map((card,i)=>({x:640+i*128,y:0,w:128,h:160,px:card.x,py:1.365,pz:-5.647,width:.35,height:.425})),
 {x:640,y:160,w:384,h:352,px:-.05,py:1.182,pz:-6.05,width:.38,height:.38,rx:-Math.PI/2},
 {x:0,y:400,w:112,h:112,px:-1.35,py:.55,pz:-5.085,width:.43,height:.43}];
 const geos=list.map(f=>{const g=new T.PlaneGeometry(f.width,f.height),uv=g.attributes.uv;for(let i=0;i<uv.count;i++){uv.setXY(i,(f.x+2+uv.getX(i)*(f.w-4))/1024,1-(f.y+2+(1-uv.getY(i))*(f.h-4))/512)}if(f.rx)g.rotateX(f.rx);g.translate(f.px,f.py,f.pz);return g});
 const geometry=mergeGeometries(geos,false);geos.forEach(g=>g.dispose());if(!geometry)throw Error("Khotwa desk label geometry");geometry.computeBoundingBox();return geometry;
}
export function createKhotwaDesk(initialBrand?:HTMLImageElement|null){
 const root=new T.Group();root.name="AMK original Khotwa learning desk";
 const materials:T.Material[]=[],geometries:T.BufferGeometry[]=[],textures:T.Texture[]=[];
 const finish={matte:{roughness:.86,metalness:0},paper:{roughness:.96,metalness:0},metal:{roughness:.52,metalness:.22}};
 let triangles=0,batches=0,logo:"ready"|"text"="text",closed=false,brand:HTMLImageElement|null=null;
 for(const b of khotwaDeskGeometry()){
  const m=new T.MeshStandardMaterial({vertexColors:true,...finish[b.finish]});materials.push(m);geometries.push(b.geometry);
  const mesh=new T.Mesh(b.geometry,m);mesh.name="Khotwa learning desk / "+b.finish;mesh.receiveShadow=true;root.add(mesh);triangles+=b.triangles;batches++;
 }
 const canvas=document.createElement("canvas");canvas.width=1024;canvas.height=512;const g=canvas.getContext("2d");
 let atlas:T.CanvasTexture|null=null;
 function paint(){
  if(!g||closed)return;
  g.fillStyle="#f5efdf";g.fillRect(0,0,1024,512);g.fillStyle=navy;g.fillRect(0,0,640,400);
  g.fillStyle=gold;g.fillRect(0,0,640,12);
  // Only the existing verified project logo may appear here. Missing or
  // disconnected media has a text-only label, never an invented symbol.
  if(brand&&brand.naturalWidth>0&&brand.naturalHeight>0){
   g.fillStyle="#f5efdf";g.fillRect(22,28,100,100);const r=Math.min(92/brand.naturalWidth,92/brand.naturalHeight);
   g.drawImage(brand,26+(92-brand.naturalWidth*r)/2,32+(92-brand.naturalHeight*r)/2,brand.naturalWidth*r,brand.naturalHeight*r);
  }
  g.direction="ltr";g.textAlign="left";g.textBaseline="middle";g.fillStyle="#f4e9cd";g.font="bold 44px Arial";g.fillText("KHOTWA",140,56,475);
  g.font="bold 20px Arial";g.fillStyle="#e7bd70";g.fillText("FICTIONAL DEMO",142,104,460);
  g.direction="rtl";g.textAlign="right";g.font="bold 37px Arial";g.fillStyle="#f7edcf";g.fillText("خطوة",615,55,180);
  for(const [i,label] of ["الأدلة","مسودة الهدف","مراجعة المختص"].entries()){
   const y=146+i*72;g.fillStyle=i===2?"#dfad58":"#dfe9d9";g.fillRect(22,y,596,59);
   g.fillStyle=navy;g.font="bold 28px Arial";g.fillText(label,594,y+30,440);
   g.direction="ltr";g.textAlign="left";g.font="bold 28px monospace";g.fillText(String(i+1).padStart(2,"0"),39,y+30);g.direction="rtl";g.textAlign="right";
  }
  g.fillStyle="#dce7d8";g.font="bold 20px Arial";g.fillText("للتوضيح فقط · لا بيانات شخصية",616,378,592);
  for(const [i,card] of KHOTWA_DESK_CARDS.entries()){
   const x=640+i*128;g.fillStyle="#f7f0db";g.fillRect(x,0,128,160);g.strokeStyle=gold;g.lineWidth=5;g.strokeRect(x+7,7,114,146);
   g.fillStyle=navy;g.textAlign="center";g.textBaseline="middle";g.direction="rtl";g.font="bold 80px Arial";g.fillText(card.letter,x+64,78);
   g.font="bold 15px Arial";g.fillText("بطاقة تدريب",x+64,136,108);
  }
  g.fillStyle="#e8e2c9";g.fillRect(640,160,384,352);g.strokeStyle="#7b9685";g.lineWidth=4;g.strokeRect(655,175,354,322);
  g.textAlign="center";g.direction="rtl";g.fillStyle=navy;g.font="bold 29px Arial";g.fillText("ملاحظات تدريبية",832,224,330);
  g.font="bold 23px Arial";g.fillText("لا بيانات شخصية",832,276,330);
  for(let i=0;i<4;i++){g.fillStyle="#93a69b";g.fillRect(684,328+i*39,295,3)}
  // Visible identity plaque on the desk front, reusing the exact same
  // original project image and texture. A text-only plaque is the fallback.
  g.fillStyle=gold;g.fillRect(0,400,112,112);g.fillStyle="#f5efdf";g.fillRect(5,405,102,102);
  if(brand&&brand.naturalWidth>0&&brand.naturalHeight>0){
   const r=Math.min(92/brand.naturalWidth,92/brand.naturalHeight);
   g.drawImage(brand,10+(92-brand.naturalWidth*r)/2,410+(92-brand.naturalHeight*r)/2,brand.naturalWidth*r,brand.naturalHeight*r);
  }else{g.fillStyle=navy;g.direction="rtl";g.textAlign="center";g.font="bold 28px Arial";g.fillText("خطوة",56,456,94)}
  if(atlas)atlas.needsUpdate=true;
 }
 function setBrand(next:HTMLImageElement|null|undefined){
  if(closed||!g||!next||next===brand||!next.complete||next.naturalWidth<=0||next.naturalHeight<=0)return false;
  brand=next;logo="ready";paint();return true;
 }
 if(g){
  paint();
  atlas=new T.CanvasTexture(canvas);atlas.colorSpace=T.SRGBColorSpace;atlas.anisotropy=2;atlas.name="Khotwa original fictional learning desk atlas";textures.push(atlas);
  const geo=khotwaDeskFaces(),mat=new T.MeshBasicMaterial({map:atlas,toneMapped:false});geometries.push(geo);materials.push(mat);
  const label=new T.Mesh(geo,mat);label.name="Khotwa practice labels / fictional only";root.add(label);triangles+=geo.index!.count/3;batches++;
  setBrand(initialBrand);
 }
 return {root,triangles,batches,logo:()=>logo,setBrand,dispose(){if(closed)return;closed=true;brand=null;geometries.forEach(g=>g.dispose());materials.forEach(m=>m.dispose());textures.forEach(t=>t.dispose());root.removeFromParent()}};
}
