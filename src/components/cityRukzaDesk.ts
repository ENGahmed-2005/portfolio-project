import * as T from "three";
import {mergeGeometries} from "three/addons/utils/BufferGeometryUtils.js";
import {RoundedBoxGeometry} from "three/addons/geometries/RoundedBoxGeometry.js";

type Finish="matte"|"paper"|"metal";
const slate="#294952",blue="#7296a4",wood="#b38b59",ink="#25443e";
export const RUKZA_SCREEN={x:-1.20,y:1.48,z:-5.94,w:1.19,h:.68} as const;
/** Original self-contained study exhibit, not an account or a running timer. */
export function rukzaDeskGeometry(){
 const bins:Record<Finish,T.BufferGeometry[]>={matte:[],paper:[],metal:[]};
 const box=new T.BoxGeometry(1,1,1),rounded=new RoundedBoxGeometry(1,1,1,1,.085),cyl=new T.CylinderGeometry(.5,.5,1,16),arc=new T.TorusGeometry(.5,.075,6,20,Math.PI);
 const matrix=new T.Matrix4(),pos=new T.Vector3(),scale=new T.Vector3(),rot=new T.Quaternion(),euler=new T.Euler(),color=new T.Color();
 function piece(geo:T.BufferGeometry,finish:Finish,tint:string,x:number,y:number,z:number,w:number,h:number,d:number,rx=0,ry=0,rz=0){
  const g=geo.index?geo.toNonIndexed():geo.clone();g.deleteAttribute("uv");g.applyMatrix4(matrix.compose(pos.set(x,y,z),rot.setFromEuler(euler.set(rx,ry,rz)),scale.set(w,h,d)));color.set(tint);
  const n=g.attributes.position.count,values=new Float32Array(n*3);for(let i=0;i<n;i++){values[i*3]=color.r;values[i*3+1]=color.g;values[i*3+2]=color.b}
  g.setAttribute("color",new T.BufferAttribute(values,3));bins[finish].push(g);
 }
 const m=(c:string,x:number,y:number,z:number,w:number,h:number,d:number)=>piece(box,"matte",c,x,y,z,w,h,d);
 const p=(c:string,x:number,y:number,z:number,w:number,h:number,d:number)=>piece(box,"paper",c,x,y,z,w,h,d);
 // Warm wooden drawer casing and blue-grey recessed panels.
 m("#644e39",0,.123,-5.149,4.16,.15,.04);m("#a98760",0,.53,-5.149,4.10,.74,.035);
 for(const x of [-1.38,0,1.38]){m(slate,x,.56,-5.126,1.27,.58,.045);m(blue,x,.56,-5.099,1.13,.048,.025)}
 m("#d0b183",0,.93,-5.12,4.16,.08,.045);
 // Laptop: upright display, hinge, thick keyboard deck, touchpad and shallow keys.
 piece(rounded,"metal","#596c70",-1.20,1.105,-5.56,1.35,.075,.80);
 piece(rounded,"matte",slate,-1.20,1.48,-6.004,1.31,.80,.105);
 piece(cyl,"metal","#657477",-1.20,1.17,-5.96,.09,1.10,.09,0,0,Math.PI/2);
 m("#293d42",-1.20,1.148,-5.66,1.12,.015,.34);
 for(let row=0;row<4;row++)for(let k=0;k<12;k++)m(row%2?"#617477":"#728186",-1.72+k*.094,1.163,-5.79+row*.078,.081,.017,.064);
 m("#a4b1aa",-1.20,1.151,-5.29,.36,.012,.15);
 // Open notebook, ruled pages, a pen, and a closed book beneath.
 piece(rounded,"matte","#52737c",.13,1.105,-5.61,.86,.075,.58);
 p("#e6dbbd",.13,1.15,-5.61,.79,.045,.52);p("#fbf0d7",.13,1.178,-5.61,.79,.018,.52);
 m("#b9a37d",.13,1.194,-5.61,.012,.015,.52);
 for(let j=0;j<5;j++)for(const x of [-.055,.315])p("#a6b1a8",x,1.190,-5.79+j*.073,.30,.009,.012);
 piece(cyl,"metal","#58666b",.61,1.14,-5.48,.028,.34,.028,Math.PI/2,0,.12);
 // Analogue focus timer, physical casing with a printed dial (not a live clock).
 piece(cyl,"matte",slate,1.02,1.36,-5.91,.45,.16,.45,Math.PI/2);
 piece(cyl,"metal","#a4b1ae",1.02,1.36,-5.82,.414,.024,.414,Math.PI/2);
 piece(rounded,"matte","#59747b",1.02,1.104,-5.90,.40,.08,.28);
 // Headphones resting on a small original stand: curved headband and separate pads.
 piece(arc,"matte","#354f54",.83,1.42,-6.30,.50,.50,.39);
 for(const x of [.58,1.08]){piece(rounded,"matte","#30494e",x,1.36,-6.30,.14,.21,.18);piece(rounded,"paper","#9faba5",x,1.36,-6.20,.12,.18,.05)}
 piece(rounded,"matte",wood,.83,1.105,-6.3,.38,.08,.30);m("#546d71",.83,1.27,-6.30,.042,.28,.045);
 const rows=(Object.keys(bins) as Finish[]).map(finish=>{const parts=bins[finish],geometry=mergeGeometries(parts,false);parts.forEach(g=>g.dispose());if(!geometry)throw Error("Rukza desk geometry merge");geometry.computeBoundingBox();geometry.computeBoundingSphere();return {finish,geometry,triangles:geometry.attributes.position.count/3}});
 [box,rounded,cyl,arc].forEach(g=>g.dispose());return rows;
}
export function rukzaDeskFaces(){
 const faces=[{x:0,y:0,w:704,h:400,px:RUKZA_SCREEN.x,py:RUKZA_SCREEN.y,pz:RUKZA_SCREEN.z,width:RUKZA_SCREEN.w,height:RUKZA_SCREEN.h,rx:0},
 {x:704,y:0,w:320,h:320,px:1.02,py:1.36,pz:-5.803,width:.404,height:.404,rx:0},
 {x:0,y:400,w:256,h:112,px:-1.38,py:.56,pz:-5.083,width:.73,height:.32,rx:0}];
 const sources=faces.map(f=>{const g=new T.PlaneGeometry(f.width,f.height),uv=g.attributes.uv;for(let i=0;i<uv.count;i++)uv.setXY(i,(f.x+2+uv.getX(i)*(f.w-4))/1024,1-(f.y+2+(1-uv.getY(i))*(f.h-4))/512);g.translate(f.px,f.py,f.pz);return g});
 const geo=mergeGeometries(sources,false);sources.forEach(g=>g.dispose());if(!geo)throw Error("Rukza desk atlas merge");geo.computeBoundingBox();return geo;
}
export function createRukzaDesk(){
 const root=new T.Group();root.name="AMK original Rukza study desk";const geometry:T.BufferGeometry[]=[],materials:T.Material[]=[],textures:T.Texture[]=[];
 let triangles=0,batches=0,disposed=false,screen:"ready"|"fallback"="fallback";
 const rough={matte:{roughness:.86,metalness:0},paper:{roughness:.97,metalness:0},metal:{roughness:.54,metalness:.30}};
 for(const row of rukzaDeskGeometry()){const mat=new T.MeshStandardMaterial({vertexColors:true,...rough[row.finish]});geometry.push(row.geometry);materials.push(mat);const mesh=new T.Mesh(row.geometry,mat);mesh.receiveShadow=true;mesh.name="Rukza study desk / "+row.finish;root.add(mesh);triangles+=row.triangles;batches++}
 const canvas=document.createElement("canvas");canvas.width=1024;canvas.height=512;const g=canvas.getContext("2d");
 if(g){
  g.fillStyle="#f2ebd8";g.fillRect(0,0,1024,512);g.fillStyle=slate;g.fillRect(0,0,704,400);g.fillStyle=blue;g.fillRect(0,0,704,12);
  g.textBaseline="middle";g.textAlign="left";g.direction="ltr";g.fillStyle="#f1e4c2";g.font="bold 41px Arial";g.fillText("RUKZA",26,48);
  g.font="bold 20px Arial";g.fillStyle="#c0d2cb";g.fillText("FOCUS DEMO",26,92);
  g.direction="rtl";g.textAlign="right";g.fillStyle="#f5e9ca";g.font="bold 43px Arial";g.fillText("رُكزة",679,48);
  g.fillStyle="#1b353a";g.fillRect(24,127,285,210);g.strokeStyle="#91bba8";g.lineWidth=8;g.beginPath();g.arc(166,231,82,0,Math.PI*2);g.stroke();
  g.direction="ltr";g.textAlign="center";g.fillStyle="#e5ca89";g.font="bold 48px monospace";g.fillText("25:00",166,231);g.font="bold 16px Arial";g.fillText("EXAMPLE",166,283);
  for(const [i,label] of ["حدد هدفًا","استراحة مقصودة","استعد للتركيز"].entries()){const y=127+i*72;g.fillStyle=i===0?"#b8d0c5":"#e0dac7";g.fillRect(331,y,348,61);g.direction="rtl";g.textAlign="right";g.fillStyle=ink;g.font="bold 27px Arial";g.fillText(label,660,y+30,305)}
  g.fillStyle="#d5ddcb";g.direction="rtl";g.textAlign="right";g.font="bold 20px Arial";g.fillText("نموذج توضيحي محلي · لا حساب حقيقي",678,374,660);
  // Transparent outside the circular printed dial, so the physical round case remains visible.
  g.clearRect(704,0,320,320);g.fillStyle="#eee7d1";g.beginPath();g.arc(864,160,153,0,Math.PI*2);g.fill();
  g.strokeStyle=slate;g.lineWidth=4;for(let i=0;i<12;i++){const a=i*Math.PI/6;g.beginPath();g.moveTo(864+Math.sin(a)*120,160-Math.cos(a)*120);g.lineTo(864+Math.sin(a)*140,160-Math.cos(a)*140);g.stroke()}
  g.lineWidth=8;g.lineCap="round";g.beginPath();g.moveTo(864,160);g.lineTo(819,96);g.stroke();g.strokeStyle="#b18a4d";g.lineWidth=6;g.beginPath();g.moveTo(864,160);g.lineTo(931,154);g.stroke();
  g.fillStyle=slate;g.beginPath();g.arc(864,160,10,0,Math.PI*2);g.fill();
  g.fillStyle=blue;g.fillRect(0,400,256,112);g.fillStyle="#e5e0c8";g.fillRect(6,406,244,100);g.fillStyle=slate;g.direction="rtl";g.textAlign="center";g.font="bold 50px Arial";g.fillText("رُكزة",128,456,230);
  const atlas=new T.CanvasTexture(canvas);atlas.colorSpace=T.SRGBColorSpace;atlas.anisotropy=2;atlas.name="Rukza original practice atlas";textures.push(atlas);
  const geo=rukzaDeskFaces(),mat=new T.MeshBasicMaterial({map:atlas,alphaTest:.5,toneMapped:false});geometry.push(geo);materials.push(mat);const mesh=new T.Mesh(geo,mat);mesh.name="Rukza illustrative focus labels";root.add(mesh);triangles+=geo.index!.count/3;batches++;screen="ready";
 }
 return {root,triangles,batches,screen,dispose(){if(disposed)return;disposed=true;geometry.forEach(g=>g.dispose());materials.forEach(m=>m.dispose());textures.forEach(t=>t.dispose());root.removeFromParent()}};
}
