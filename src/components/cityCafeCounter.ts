import * as T from "three";
import {mergeGeometries} from "three/addons/utils/BufferGeometryUtils.js";
import {RoundedBoxGeometry} from "three/addons/geometries/RoundedBoxGeometry.js";

/** Original fictional MenuPilot set, not an image of a real café. Geometry is
 * confined to the existing service counter's collision rectangle. Each of the
 * three material finishes is merged into a single local mesh. */
type Finish="matte"|"steel"|"ceramic";
export const CAFE_SCREEN={x:-1.48,y:1.49,z:-5.504,w:.79,h:.435} as const;
export function cafeCounterGeometry(){
 const bins:Record<Finish,T.BufferGeometry[]>={matte:[],steel:[],ceramic:[]};
 const box=new T.BoxGeometry(1,1,1),rounded=new RoundedBoxGeometry(1,1,1,1,.075),cyl=new T.CylinderGeometry(.5,.5,1,12),ring=new T.TorusGeometry(1,.22,6,14);
 const cup=new T.LatheGeometry([
  new T.Vector2(0,0),new T.Vector2(.052,0),new T.Vector2(.068,.015),new T.Vector2(.088,.125),new T.Vector2(.088,.136),
  new T.Vector2(.080,.136),new T.Vector2(.078,.124),new T.Vector2(.059,.024),new T.Vector2(0,.024)
 ],14);
 const matrix=new T.Matrix4(),pos=new T.Vector3(),scale=new T.Vector3(),rot=new T.Quaternion(),euler=new T.Euler(),color=new T.Color();
 function piece(geo:T.BufferGeometry,finish:Finish,tint:string,x:number,y:number,z:number,w=1,h=1,d=1,rx=0,ry=0,rz=0){
  const g=geo.index?geo.toNonIndexed():geo.clone();g.deleteAttribute("uv");
  g.applyMatrix4(matrix.compose(pos.set(x,y,z),rot.setFromEuler(euler.set(rx,ry,rz)),scale.set(w,h,d)));
  color.set(tint);const n=g.getAttribute("position").count,colors=new Float32Array(n*3);
  for(let i=0;i<n;i++){colors[i*3]=color.r;colors[i*3+1]=color.g;colors[i*3+2]=color.b}
  g.setAttribute("color",new T.BufferAttribute(colors,3));bins[finish].push(g);
 }
 const matte=(c:string,x:number,y:number,z:number,w:number,h:number,d:number)=>piece(box,"matte",c,x,y,z,w,h,d);
 const steel=(c:string,x:number,y:number,z:number,w:number,h:number,d:number)=>piece(rounded,"steel",c,x,y,z,w,h,d);
 // Warm timber face: an inset plinth, narrow fluted sections and slim trim.
 matte("#392e24",0,.12,-5.149,4.18,.12,.042);
 matte("#644332",0,.52,-5.148,4.13,.65,.036);
 for(let i=0;i<22;i++)matte(i%5===0?"#a88253":i%3===0?"#916a45":"#9e754b",-1.96+i*.186,.52,-5.125,.14,.59,.036);
 matte("#b86c4c",0,.905,-5.127,4.15,.145,.038);
 matte("#c4a676",0,.981,-5.11,4.21,.027,.022);
 // Small register with a bevelled frame, a physical stand and card reader.
 piece(rounded,"matte","#263b35",-1.48,1.49,-5.562,.90,.55,.11);
 steel("#848c82",-1.48,1.19,-5.60,.13,.29,.12);
 piece(rounded,"matte","#2b3734",-1.48,1.087,-5.62,.38,.064,.32);
 piece(rounded,"matte","#35443e",-1.00,1.115,-5.36,.22,.11,.27,.15);
 matte("#aab8a7",-1.00,1.169,-5.39,.14,.014,.095);
 // A simple blank sample ticket and holder (no actual order/customer data).
 matte("#735d49",-.62,1.075,-5.36,.28,.04,.30);
 matte("#f4ead4",-.62,1.101,-5.37,.21,.012,.25);
 for(let i=0;i<4;i++)matte("#b9ad97",-.62,1.108,-5.45+i*.045,.13-i*.014,.007,.008);
 // A compact espresso counter model: open serving recess, rounded steel
 // housing, visible drip tray, ceramic cups and purely decorative controls.
 const mx=.85,mz=-5.91;
 piece(rounded,"matte","#3a423e",mx,1.125,mz,1.18,.14,.86);
 matte("#303c3a",mx,1.35,mz-.27,1.06,.46,.15);
 for(const s of [-1,1])steel("#b6b1a7",mx+s*.50,1.41,mz,.17,.54,.68);
 steel("#d1ccc1",mx,1.73,mz,1.16,.29,.70);
 piece(rounded,"matte","#293b37",mx,1.65,mz+.361,1.05,.18,.032);
 for(const x of [mx-.35,mx-.15,mx+.05,mx+.25])piece(cyl,"steel","#c7bd96",x,1.674,mz+.39,.052,.022,.052,Math.PI/2);
 matte("#89a18b",mx+.39,1.67,mz+.391,.055,.034,.015);
 for(let j=0;j<6;j++)matte("#969e90",mx,1.206,mz+.07+j*.052,.86,.014,.024);
 for(const x of [mx-.24,mx+.24]){
  piece(cyl,"steel","#999b92",x,1.515,mz+.23,.14,.085,.14);
  piece(cyl,"steel","#d2c9b2",x,1.44,mz+.25,.041,.084,.041);
  matte("#36413b",x-.08,1.49,mz+.35,.07,.055,.17);
 }
 function mug(x:number,y:number,z:number,tint:string){
  piece(cup,"ceramic",tint,x,y,z);
  piece(ring,"ceramic",tint,x+.101,y+.081,z,.045,.043,.045);
 }
 mug(mx-.24,1.215,mz+.24,"#e6e0d0");mug(mx+.24,1.215,mz+.24,"#d6c3a3");
 // Two empty cups and a small opaque grinder on the same countertop.
 mug(1.73,1.06,-5.39,"#e2d7c1");mug(2.01,1.06,-5.41,"#aebeb2");
 piece(rounded,"matte","#45524c",1.87,1.205,-6.07,.32,.29,.33);
 piece(cyl,"matte","#5c665a",1.87,1.46,-6.07,.29,.29,.29);
 piece(cyl,"steel","#d1bd8d",1.87,1.63,-6.07,.32,.045,.32);
 const results=(Object.keys(bins) as Finish[]).map(finish=>{
  const rows=bins[finish],geometry=mergeGeometries(rows,false);rows.forEach(g=>g.dispose());
  if(!geometry)throw Error("Original café geometry merge failed");
  geometry.computeBoundingBox();geometry.computeBoundingSphere();return {finish,geometry,triangles:geometry.getAttribute("position").count/3};
 });
 [box,rounded,cyl,ring,cup].forEach(g=>g.dispose());return results;
}
export function createCafeCounter(){
 const root=new T.Group();root.name="AMK original MenuPilot café counter";
 const materials:T.Material[]=[],geometries:T.BufferGeometry[]=[],textures:T.Texture[]=[];
 const finish={matte:{roughness:.82,metalness:0},steel:{roughness:.40,metalness:.28},ceramic:{roughness:.47,metalness:0}};
 let triangles=0,batches=0;
 for(const b of cafeCounterGeometry()){
  const m=new T.MeshStandardMaterial({vertexColors:true,...finish[b.finish]});materials.push(m);geometries.push(b.geometry);
  const mesh=new T.Mesh(b.geometry,m);mesh.receiveShadow=true;mesh.name="MenuPilot / "+b.finish;root.add(mesh);triangles+=b.triangles;batches++;
 }
 // Locally drawn instructional display, explicitly a demo, table number is
 // the same fictional table as the existing playable MenuPilot lab.
 const canvas=document.createElement("canvas");canvas.width=512;canvas.height=288;const g=canvas.getContext("2d");
 let screen:"ready"|"fallback"="fallback";
 if(g){
  g.fillStyle="#1c3731";g.fillRect(0,0,512,288);g.fillStyle="#d2b479";g.fillRect(0,0,512,10);
  g.textBaseline="middle";g.textAlign="left";g.direction="ltr";g.fillStyle="#f6e9c8";
  g.font="bold 44px Arial";g.fillText("MENUPILOT",24,49,465);g.font="bold 21px Arial";g.fillStyle="#b1cbb5";g.fillText("LOCAL DEMO",25,94);
  g.fillStyle="#436257";g.fillRect(24,120,464,4);g.fillStyle="#e3d6b8";g.font="bold 26px Arial";g.fillText("TABLE 04",26,157);
  g.textAlign="right";g.direction="rtl";g.fillText("طاولة ٤",487,157);
  g.fillStyle="#d4b67f";g.fillRect(24,194,464,65);g.fillStyle="#273b32";g.font="bold 26px Arial";g.fillText("طلب تجريبي",472,227);
  g.direction="ltr";g.textAlign="left";g.font="bold 20px Arial";g.fillText("AWAITING SAMPLE",42,227,240);
  const t=new T.CanvasTexture(canvas);t.colorSpace=T.SRGBColorSpace;t.anisotropy=2;textures.push(t);
  const geo=new T.PlaneGeometry(CAFE_SCREEN.w,CAFE_SCREEN.h),mat=new T.MeshBasicMaterial({map:t,toneMapped:false});
  materials.push(mat);geometries.push(geo);const pane=new T.Mesh(geo,mat);pane.name="Fictional MenuPilot status display";pane.position.set(CAFE_SCREEN.x,CAFE_SCREEN.y,CAFE_SCREEN.z);root.add(pane);triangles+=2;batches++;screen="ready";
 }
 return {root,triangles,batches,screen,dispose(){for(const g of geometries)g.dispose();for(const m of materials)m.dispose();for(const t of textures)t.dispose();root.removeFromParent()}};
}
