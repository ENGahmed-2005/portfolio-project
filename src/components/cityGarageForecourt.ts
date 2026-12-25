import {garageForecourtObstacles,garageForecourtView} from "../lib/cityGarageForecourtData";
import * as T from "three";
import {mergeGeometries} from "three/addons/utils/BufferGeometryUtils.js";

/** Fictional AMK garage on a verified empty parcel near the starting avenue.
 * It is a scenic vehicle display forecourt: no transaction or repair logic,
 * real workshop affiliation, or proprietary car branding.
 * Copy these obstacle footprints into city data when integrating. */
type Batch="stone"|"metal"|"glass"|"paving"|"foliage"|"sign";
const cream="#ead9b8",stone="#d7c4a0",sand="#c1ac8b",teal="#45665d",deep="#354942",bronze="#b39261";
function makeAtlas(){
 if(typeof document==="undefined")return null;
 const c=document.createElement("canvas");c.width=768;c.height=384;const ctx=c.getContext("2d");if(!ctx)return null;const g=ctx;
 // Original monogram, not a vehicle badge. Atlas top main board, bottom pair
 // of fictional scenic bay placards.
 g.fillStyle="#e0d0ab";g.fillRect(0,0,768,384);
 for(const [y,h] of [[0,192],[192,192]]){g.fillStyle=deep;g.fillRect(8,y+8,752,h-16);g.strokeStyle="#b6a071";g.lineWidth=3;g.strokeRect(17,y+17,734,h-34);}
 g.fillStyle="#b99160";g.beginPath();g.roundRect(42,38,146,113,13);g.fill();
 g.fillStyle=deep;g.font="bold 53px sans-serif";g.textAlign="center";g.textBaseline="middle";g.fillText("AMK",115,94);
 g.fillStyle="#f2e6cd";g.font="bold 68px sans-serif";g.direction="ltr";g.fillText("GARAGE",473,71);
 g.direction="rtl";g.fillStyle="#d9c59e";g.font="bold 47px Arial,sans-serif";g.fillText("مرآب المدينة",473,134);
 g.fillStyle="#e0d0ab";g.fillRect(279,202,210,172);g.fillStyle=deep;g.fillRect(285,208,198,160);
 g.direction="ltr";g.font="bold 45px sans-serif";g.fillStyle="#f1e7cf";g.fillText("PHOTO",384,235);
 g.font="bold 34px sans-serif";g.fillText("BAY",384,276);
 g.direction="rtl";g.font="bold 32px Arial,sans-serif";g.fillStyle="#d8c39c";g.fillText("مساحة عرض",384,320);
 g.direction="ltr";g.font="23px sans-serif";g.fillText("AMK CITY",384,350);
 const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=2;return t;
}
export function addCityGarageForecourt(scene:T.Object3D){
 const group=new T.Group();group.name="AMK garage / scenic display forecourt";scene.add(group);
 const atlas=makeAtlas(),mats:Record<Batch,T.MeshStandardMaterial>={
  stone:new T.MeshStandardMaterial({vertexColors:true,roughness:.95}),
  metal:new T.MeshStandardMaterial({vertexColors:true,roughness:.73,metalness:.20}),
  glass:new T.MeshStandardMaterial({vertexColors:true,roughness:.35,metalness:.06}),
  paving:new T.MeshStandardMaterial({vertexColors:true,roughness:1}),
  foliage:new T.MeshStandardMaterial({vertexColors:true,roughness:.95}),
  sign:new T.MeshStandardMaterial({vertexColors:true,map:atlas,roughness:.87}),
 };
 const pieces:Record<Batch,T.BufferGeometry[]>={stone:[],metal:[],glass:[],paving:[],foliage:[],sign:[]};
 const raw=[new T.BoxGeometry(1,1,1),new T.CylinderGeometry(.5,.43,1,9),new T.IcosahedronGeometry(.5,0),new T.PlaneGeometry(1,1)];
 const [cube,cyl,leaf,plane]=raw.map(g=>g.index?g.toNonIndexed():g.clone());
 const m=new T.Matrix4(),p=new T.Vector3(),s=new T.Vector3(),q=new T.Quaternion(),e=new T.Euler(),tint=new T.Color();
 function color(g:T.BufferGeometry,b:Batch,c:string){tint.set(c);const n=g.getAttribute("position").count,colors=new Float32Array(n*3);for(let i=0;i<n;i++)colors.set([tint.r,tint.g,tint.b],i*3);g.setAttribute("color",new T.BufferAttribute(colors,3));pieces[b].push(g);}
 function add(g:T.BufferGeometry,b:Batch,c:string,x:number,y:number,z:number,w:number,h:number,d:number,rx=0,ry=0,rz=0,row?:number){
  const geom=g.clone();m.compose(p.set(x,y,z),q.setFromEuler(e.set(rx,ry,rz)),s.set(w,h,d));geom.applyMatrix4(m);
  if(row!==undefined){const uv=geom.getAttribute("uv");for(let i=0;i<uv.count;i++){uv.setY(i,(row===0?.5:0)+.014+uv.getY(i)*.472);if(row===1)uv.setX(i,.365+uv.getX(i)*.270);}}
  color(geom,b,c);
 }
 const box=(b:Batch,c:string,x:number,y:number,z:number,w:number,h:number,d:number)=>add(cube,b,c,x,y,z,w,h,d);
 const flat=(c:string,x:number,z:number,w:number,d:number,y=.144)=>add(plane,"paving",c,x,y,z,w,d,1,-Math.PI/2);
 function beam(b:Batch,c:string,a:number[],v:number[],w:number,d=w,g=cube){
  const first=new T.Vector3(...a),last=new T.Vector3(...v),dir=last.clone().sub(first);m.compose(p.copy(first).add(last).multiplyScalar(.5),q.setFromUnitVectors(new T.Vector3(0,1,0),dir.clone().normalize()),s.set(w,dir.length(),d));color(g.clone().applyMatrix4(m),b,c);
 }
 // Warm apron with subtle slab joints. A broad flush entry on the avenue side
 // meets existing city ground without curb, threshold or extra obstacles.
 flat("#b7ac97",15.25,87.12,10.10,8.78,.116);
 flat("#d0c0a2",15.40,87.12,9.53,8.35,.126);
 flat("#b5a992",15.26,87.12,8.89,7.86,.132);
 for(let i=0;i<8;i++)flat("#a89c85",10.90+i*1.17,87.12,.014,7.82,.138);
 for(let j=0;j<8;j++)flat("#a89c85",15.27,83.39+j*1.07,8.78,.014,.138);
 // Two subdued parking rectangles, one kept as scenic pose. Both open from
 // west and are oriented along x, which matches the garage's west-facing bays.
 for(const z of [85.05,88.95]){
  flat("#a9a08b",15.24,z,4.82,2.80,.142);
  for(const dz of [-1.34,1.34])flat("#dcd2b6",15.24,z+dz,4.79,.075,.149);
  flat("#dcd2b6",17.59,z,.075,2.71,.149);
  // Short ochre registration line at entrance, not a vehicle collision.
  flat("#b29865",12.88,z,.095,1.20,.148);
 }
 // A single muted compass-like detail between the two display bays.
 for(let i=0;i<4;i++){
  const xx=12.12+i*.24;flat(i%2?"#7c8173":"#d4c4a4",xx,87.05,.19,.12,.147);
 }
 // Low shell with offset parapet rim; its form evokes an independent
 // neighbourhood workshop, not a replica of any automotive company.
 box("stone",sand,20.20,.26,87,3.80,.26,8.86);
 box("stone",stone,20.20,1.72,87,3.67,2.90,8.72);
 box("stone",cream,20.20,3.22,87,3.80,.28,8.86);
 box("metal",teal,20.20,3.43,87,3.74,.18,8.81);
 box("stone",stone,20.20,3.63,87,3.61,.24,8.65);
 box("stone",cream,20.20,3.81,87,3.77,.12,8.77);
 // Split, closed roller doors with small framed transom glazing and visible
 // horizontal ribs. Display scene remains exterior, not a fake drive-in.
 const fx=18.31;
 for(const z of [85.00,88.98]){
  box("stone",cream,fx,1.66,z,.17,2.62,3.42);
  box("metal",deep,fx-.103,1.58,z,.09,2.37,3.12);
  box("metal","#85938a",fx-.155,1.57,z,.055,2.26,2.98);
  for(let i=0;i<13;i++){
   const yy=.52+i*.17;box("metal",i%2?"#6d7e74":"#74837a",fx-.188,yy,z,.028,.029,2.92);
  }
  for(const dz of [-1.39,1.39])box("metal",teal,fx-.204,1.57,z+dz,.045,2.26,.055);
  box("metal","#52665d",fx-.205,.49,z,.043,.12,2.92);
  box("metal","#bac2af",fx-.235,.76,z,.048,.10,.31);
  box("metal",deep,fx-.116,2.86,z,.10,.31,3.10);
  box("glass","#78948d",fx-.177,2.86,z,.035,.21,2.92);
  for(let i=0;i<4;i++)box("metal",deep,fx-.203,2.86,z-1.10+i*.73,.032,.24,.054);
 }
 // Sandstone facade columns and small brass sconces complement the
 // industrial shades, making the storefront readable from the avenue.
 for(const z of [82.78,86.99,91.22]){
  box("stone",cream,18.26,1.75,z,.25,2.75,.40);
  box("stone",sand,18.16,.42,z,.37,.33,.50);
  if(z===86.99){box("metal",bronze,18.07,2.37,z,.12,.38,.21);box("stone","#f0d3a1",17.99,2.39,z,.035,.24,.15);}
 }
 // Lightweight canopy over inner half of the apron. Two posts sit at outer
 // corners, so the entire center remains driveable. Steel color, narrow fascia.
 const roofY=3.18;
 box("metal",deep,17.43,roofY,87.0,2.11,.18,8.62);
 for(let i=0;i<17;i++){
  const z=82.89+i*.513;box("metal",i%2?"#a98d64":"#8d816b",17.40,roofY+.111,z,2.14,.065,.095);
 }
 box("metal",bronze,16.35,roofY,87.0,.11,.20,8.67);
 for(const z of [82.89,91.10]){
  box("stone",sand,16.58,.26,z,.40,.28,.44);
  box("metal",deep,16.58,1.66,z,.14,2.56,.14);
  beam("metal",teal,[16.58,2.66,z],[17.16,3.09,z],.080);
 }
 // Original illuminated-style fascia, no real logo or brand claims.
 box("stone",cream,18.17,3.67,87,.22,.83,5.68);
 if(atlas)add(plane,"sign","#ffffff",18.047,3.67,87,5.43,.72,1,0,-Math.PI/2,0,0);
 box("metal",teal,18.15,1.69,86.99,.16,1.05,.78);
 if(atlas)add(plane,"sign","#ffffff",18.055,1.69,86.99,.73,.91,1,0,-Math.PI/2,0,1);
 // Small hooded task lights: only decorative surfaces, not extra dynamic
 // point lights. Warm panels facing the garage foreground.
 for(const z of [85.00,88.98]){
  box("metal",deep,17.30,3.055,z,.86,.11,.27);
  box("stone","#f3deb2",17.30,2.989,z,.73,.018,.18);
 }
 // Shallow north-side tool stand with safe illustrative wrench-like accent,
 // never a working object. All hard parts are within exported collision.
 const tx=17.82,tz=83.45;
 for(const dx of [-.29,.29])for(const dz of [-.23,.23])add(cyl,"metal","#4e574f",tx+dx,.19,tz+dz,.13,.12,.13,Math.PI/2);
 box("metal","#a27b56",tx,.55,tz,.75,.60,.60);
 box("metal",deep,tx,.87,tz,.82,.07,.69);
 for(let i=0;i<3;i++){
  box("metal","#7b7056",tx-.39,.42+i*.15,tz,.025,.13,.55);
  box("metal","#d0bb94",tx-.411,.42+i*.15,tz,.026,.027,.31);
 }
 box("metal","#b6b6a1",tx,.93,tz+.09,.22,.04,.055);
 add(cyl,"metal","#b6b6a1",tx+.10,.94,tz+.09,.10,.04,.10);
 // Northern planter softens the low shed, outside vehicle lines.
 box("stone",sand,12.35,.37,83.15,1.34,.43,.78);
 box("stone",cream,12.35,.61,83.15,1.42,.08,.86);
 box("stone","#77745a",12.35,.66,83.15,1.19,.025,.65);
 for(let i=0;i<6;i++){
  const a=i*2.399,x=12.35+Math.cos(a)*.43,z=83.15+Math.sin(a)*.24;
  add(leaf,"foliage",["#688961","#8f9e72","#5e795c"][i%3],x,.89+(i%2)*.10,z,.47,.60,.46,.25,a);
 }
 // Rooftop passive vent and short utility duct preserve industrial profile
 // while remaining under the chosen scenic camera building height.
 box("metal","#8f9382",21.20,4.05,90.06,1.22,.34,.74);
 box("metal","#b3b3a2",21.20,4.26,90.06,1.35,.10,.86);
 box("metal","#788377",21.38,1.42,91.39,.93,.44,.18);
 for(let i=0;i<5;i++)box("metal","#a8a99a",21.06+i*.15,1.42,91.50,.038,.30,.025);
 box("stone",sand,20.90,.28,91.32,1.62,.22,.37);
 // Rear clerestory and one small north-facing utility window: the garage
 // reads from the routes on both sides, not as an untextured stage prop.
 for(const z of [84.4,87.0,89.6]){
  box("metal",deep,22.04,2.46,z,.08,.62,1.50);
  box("glass","#8ea79b",22.09,2.46,z,.015,.49,1.34);
 }
 let triangles=0,batches=0;
 for(const b of Object.keys(pieces) as Batch[]){
  const list=pieces[b];if(!list.length){mats[b].dispose();continue;}const g=mergeGeometries(list);list.forEach(o=>o.dispose());if(!g){mats[b].dispose();continue;}
  triangles+=g.getAttribute("position").count/3;const mesh=new T.Mesh(g,mats[b]);mesh.castShadow=b==="stone"||b==="metal"||b==="foliage";mesh.receiveShadow=true;group.add(mesh);batches++;
 }
 [...raw,cube,cyl,leaf,plane].forEach(g=>g.dispose());
 return {group,textures:atlas?[atlas]:[],stats:{triangles,batches},obstacles:garageForecourtObstacles,view:garageForecourtView};
}
