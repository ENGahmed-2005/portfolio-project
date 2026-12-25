import * as T from "three";
import {mergeGeometries} from "three/addons/utils/BufferGeometryUtils.js";

/** Authored fictional welcome pavilion replaces the Beginning station shell.
 * Coordinates lie inside existing Beginning footprint, except flat approach paving.
 * If the old full building collision is retained, its forecourt stays accessible.
 * To make the shaded interior walkable, replace only Beginning's rectangular
 * obstacle with these narrow structural/furniture footprints. Keep kiosk collision. */
import {welcomePavilionObstacles,welcomePavilionBounds} from "@/lib/cityWelcomePavilionData";
export {welcomePavilionObstacles,welcomePavilionBounds};
type Batch="stone"|"timber"|"metal"|"foliage"|"sign"|"paving";
const cream="#eee0c0",sand="#cbbb98",stone="#d8c6a5",bronze="#a18a64",teal="#42675c",dark="#293f37";

function atlas(){
 if(typeof document==="undefined")return null;
 const c=document.createElement("canvas");c.width=512;c.height=512;
 const ctx=c.getContext("2d");if(!ctx)return null;const g=ctx;g.scale(.5,.5);
 // One original three-panel atlas. It is an in-game portfolio trail marker,
 // not a government passport or a claim of a physical visitor office.
 g.fillStyle="#e8d7b1";g.fillRect(0,0,1024,1024);
 function field(y:number,h:number){g.fillStyle=dark;g.fillRect(12,y+10,1000,h-20);g.strokeStyle="#b69b69";g.lineWidth=4;g.strokeRect(27,y+24,970,h-48);}
 field(0,342);g.textAlign="center";g.textBaseline="middle";
 g.direction="ltr";g.fillStyle="#e5c58c";g.font="bold 96px sans-serif";g.fillText("AMK",512,90);
 g.direction="rtl";g.fillStyle="#f5e9cf";g.font="bold 72px Arial,sans-serif";g.fillText("بداية الرحلة",512,182);
 g.direction="ltr";g.fillStyle="#e6d5ae";g.font="bold 40px sans-serif";g.fillText("CITY PASSPORT  /  01",512,274);
 field(342,340);g.direction="rtl";g.fillStyle="#f3e6cb";g.font="bold 62px Arial,sans-serif";g.fillText("محطّات الرحلة",512,402);
 // A simple four-step route legend, not a geographically accurate city map.
 g.strokeStyle="#bda976";g.lineWidth=7;g.beginPath();g.moveTo(135,500);g.bezierCurveTo(300,460,400,550,530,500);g.bezierCurveTo(690,440,790,560,885,500);g.stroke();
 const points=[135,385,650,885],labels=["01","02","03","04"];
 for(let i=0;i<4;i++){const x=points[i];g.fillStyle=i===0?"#d2aa6b":"#7f9a83";g.beginPath();g.arc(x,500,28,0,Math.PI*2);g.fill();g.fillStyle=dark;g.font="bold 27px sans-serif";g.direction="ltr";g.fillText(labels[i],x,500);}
 g.fillStyle="#d3c09c";g.font="28px Arial,sans-serif";g.fillText("Start · Khotwa · MenuPilot · Rukza",512,607);
 field(682,342);g.direction="rtl";g.fillStyle="#f3e6cb";g.font="bold 64px Arial,sans-serif";g.fillText("من غزة إلى العالم",512,760);
 g.font="36px Arial,sans-serif";g.fillText("اكتشف مشاريع الرحلة",512,829);
 g.direction="ltr";g.fillStyle="#dcc49a";g.font="bold 37px sans-serif";g.fillText("EXPLORE · LEARN · BUILD",512,909);
 g.font="28px sans-serif";g.fillText("AMK CREATIVE CITY  /  PORTFOLIO",512,964);
 const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=2;return tex;
}

export function addCityWelcomePavilion(scene:T.Object3D){
 const group=new T.Group();group.name="AMK beginning / welcome pavilion";scene.add(group);
 const tex=atlas(),material:Record<Batch,T.MeshStandardMaterial>={
  stone:new T.MeshStandardMaterial({vertexColors:true,roughness:.95}),
  timber:new T.MeshStandardMaterial({vertexColors:true,roughness:.88}),
  metal:new T.MeshStandardMaterial({vertexColors:true,roughness:.78,metalness:.15}),
  foliage:new T.MeshStandardMaterial({vertexColors:true,roughness:.95}),
  sign:new T.MeshStandardMaterial({vertexColors:true,map:tex,roughness:.87}),
  paving:new T.MeshStandardMaterial({vertexColors:true,roughness:.99}),
 };
 const pieces:Record<Batch,T.BufferGeometry[]>={stone:[],timber:[],metal:[],foliage:[],sign:[],paving:[]};
 const raw=[new T.BoxGeometry(1,1,1),new T.CylinderGeometry(.5,.42,1,9),new T.IcosahedronGeometry(.5,0),new T.PlaneGeometry(1,1)];
 const [cube,cyl,leaf,plane]=raw.map(g=>g.index?g.toNonIndexed():g.clone());
 const m=new T.Matrix4(),p=new T.Vector3(),s=new T.Vector3(),q=new T.Quaternion(),e=new T.Euler(),tint=new T.Color();
 function add(g:T.BufferGeometry,b:Batch,c:string,x:number,y:number,z:number,w:number,h:number,d:number,rx=0,ry=0,rz=0,row?:number){
  const geom=g.clone();m.compose(p.set(x,y,z),q.setFromEuler(e.set(rx,ry,rz)),s.set(w,h,d));geom.applyMatrix4(m);
  if(row!==undefined){const uv=geom.getAttribute("uv"),low=row===0?682/1024:row===1?342/1024:0,high=row===0?1:row===1?682/1024:342/1024;for(let i=0;i<uv.count;i++)uv.setY(i,low+.012+uv.getY(i)*(high-low-.024));}
  tint.set(c);const n=geom.getAttribute("position").count,colors=new Float32Array(n*3);for(let i=0;i<n;i++)colors.set([tint.r,tint.g,tint.b],i*3);geom.setAttribute("color",new T.BufferAttribute(colors,3));pieces[b].push(geom);
 }
 const box=(b:Batch,c:string,x:number,y:number,z:number,w:number,h:number,d:number,ry=0)=>add(cube,b,c,x,y,z,w,h,d,0,ry);
 const flat=(c:string,x:number,z:number,w:number,d:number,y=.153)=>add(plane,"paving",c,x,y,z,w,d,1,-Math.PI/2);
 function beam(b:Batch,c:string,a:number[],v:number[],w:number,d=w,g=cube){
  const first=new T.Vector3(...a),last=new T.Vector3(...v),dir=last.clone().sub(first);m.compose(p.copy(first).add(last).multiplyScalar(.5),q.setFromUnitVectors(new T.Vector3(0,1,0),dir.clone().normalize()),s.set(w,dir.length(),d));const geom=g.clone().applyMatrix4(m);tint.set(c);const n=geom.getAttribute("position").count,colors=new Float32Array(n*3);for(let i=0;i<n;i++)colors.set([tint.r,tint.g,tint.b],i*3);geom.setAttribute("color",new T.BufferAttribute(colors,3));pieces[b].push(geom);
 }
 // Level forecourt from actual kiosk/bay into the shaded structure, with
 // original bronze geometric inlay. No raised platform or extra collision.
 flat("#b6a17e",-14.98,34,8.69,8.62,.125);
 flat("#d5c4a2",-14.98,34,8.40,8.28,.134);
 flat("#cbb896",-10.15,34,1.42,3.75,.128);
 for(let j=0;j<12;j++){
  const z=30.17+j*.66;flat(j%3?"#c0ad8a":"#b5a181",-14.98,z,8.36,.018,.140);
 }
 for(let j=0;j<8;j++)flat("#c2b08d",-18.79+j*1.07,34,.018,7.93,.140);
 for(const zz of [30.06,37.94])flat("#8f9a7b",-14.96,zz,8.30,.13,.149);
 // The route stripe branches away from the occupied project kiosk: all hard
 // objects stay to either side of center corridor, which is wide and level.
 for(const z of [32.7,35.3]){
  flat("#b7a480",-14.65,z,6.74,.08,.147);
  for(let i=0;i<10;i++)flat(i%2?"#8a9a81":"#dcc79d",-17.7+i*.61,z+.13,.30,.08,.150);
 }
 // Broad masonry back wall anchors the light horizontal canopy. No sealed
 // upper tower; silhouette is a courtyard screen and timber roof.
 box("stone",sand,-18.95,1.61,34,.46,2.95,7.80);
 box("stone",cream,-18.67,2.99,34,.13,.17,7.89);
 box("stone",stone,-18.66,.36,34,.14,.39,7.81);
 for(let z=30.48,j=0;z<37.8;z+=.65,j++){
  for(const yy of [.65,1.12,1.59,2.06,2.53])box("stone","#baa989",-18.706,yy,z+(j%2)*.1,.015,.016,.64);
 }
 // Main display, facing the player and kiosk from the shaded courtyard.
 box("stone",cream,-18.60,1.92,34,.26,1.84,4.32);
 if(tex)add(plane,"sign","#ffffff",-18.449,1.92,34,4.10,1.66,1,0,Math.PI/2,0,0);
 for(const sgn of [-1,1]){
  const z=34+sgn*3.05;
  box("stone",cream,-18.59,1.49,z,.23,1.19,1.72);
  if(tex)add(plane,"sign","#ffffff",-18.46,1.49,z,1.60,1.08,1,0,Math.PI/2,0,sgn<0?1:2);
 }
 // Flat-topped stone and bronze colonnade with timber ribbons and terraced
 // roof edge. Openings between the posts are intentionally 3–6m wide.
 for(const [x,z,w] of [[-11.48,30.52,.42],[-11.48,37.48,.42],[-15.17,30.52,.32],[-15.17,37.48,.32]]){
  box("stone",sand,x,.32,z,w+.10,.37,w+.10);
  box("stone",cream,x,1.87,z,w,2.79,w);
  box("stone",stone,x,3.29,z,w+.11,.17,w+.11);
  for(const zz of [z-w/2,z+w/2])box("stone","#c9b99b",x,1.17,zz,w,.024,.012);
 }
 // Roof on rear half is shaded and broad; front is a horizontal timber
 // screen giving warm diagonal shadows. Lowest underside ~3.2m.
 const roofY=3.45;
 for(const z of [30.50,37.50]){
  box("timber","#977957",-15.14,roofY,z,7.28,.20,.27);
  box("timber","#695a43",-15.14,roofY+.16,z,7.28,.10,.16);
 }
 for(const x of [-18.81,-15.17,-11.48]){
  box("timber","#947556",x,roofY,34,.24,.23,7.44);
 }
 for(let i=0;i<18;i++){
  const x=-18.86+i*.425;
  box("timber",i%3?"#b99a70":"#9c7d56",x,roofY+.19,34,.17,.105,7.74);
  if(i<8)box("timber","#b19a75",x,roofY+.14,34,.22,.07,7.41);
 }
 // Deliberate high fascia with monumental AMK lettering, smaller than
 // original generic building sign and above the kiosk's original badge.
 box("stone",cream,-10.94,3.78,34,.28,.87,3.94);
 box("timber","#8d7350",-10.75,3.32,34,.11,.10,4.08);
 if(tex)add(plane,"sign","#ffffff",-10.78,3.78,34,3.73,.78,1,0,Math.PI/2,0,2);
 // Teal vertical screens at the sides: open slats, not walls across entries.
 for(const side of [-1,1]){
  const z=34+side*3.75;
  for(let i=0;i<8;i++){
   const x=-18.37+i*.27;
   box("timber",i%2?teal:"#77947e",x,2.56,z,.057,1.30,.08);
  }
  box("timber",teal,-17.42,3.23,z,2.20,.075,.10);
  box("timber",teal,-17.42,1.89,z,2.20,.075,.10);
 }
 // Stone benches, away from lane and shaded interior center aisle.
 for(const z of [31.18,36.85]){
  for(const dx of [-.79,.79])box("stone",sand,-16.45+dx,.35,z,.26,.40,.56);
  for(let j=0;j<3;j++)box("timber","#987956",-16.45,.56,z-.20+j*.20,2.20,.09,.16);
  const side=z<34?-1:1;
  for(const dx of [-.82,.82])box("timber","#6f6350",-16.45+dx,.78,z+side*.24,.065,.47,.065);
  for(const dy of [.22,.39])box("timber","#9e835f",-16.45,.55+dy,z+side*.24,2.20,.13,.09);
 }
 // Small ceramic planters: a low olive shrub and warm-leaved companion.
 for(const z of [31.16,36.84]){
  const x=-13.18;
  box("stone","#b8a17b",x,.35,z,.93,.43,.73);
  box("stone",cream,x,.59,z,1.05,.08,.84);
  box("stone","#7c7152",x,.64,z,.83,.025,.61);
  const tree=z<34;
  if(tree){
   const a=[x,.64,z],b=[x-.08,1.49,z+.06];
   beam("timber","#827359",a,b,.18,.18,cyl);
   for(let j=0;j<5;j++){const angle=j*2.399,xx=x+Math.cos(angle)*.34,zz=z+Math.sin(angle)*.30,yy=1.74+(j%2)*.12;
    beam("timber","#8a7659",b,[xx,yy,zz],.066,.066,cyl);
    add(leaf,"foliage",["#71885e","#93a277","#637d5b"][j%3],xx,yy+.15,zz,.70,.62,.65,.17,angle,.10);
   }
  }else for(let j=0;j<5;j++){const a=j*2.399,xx=x+Math.cos(a)*.25,zz=z+Math.sin(a)*.22;
   add(leaf,"foliage",["#829469","#6f8a5f","#b1a47b"][j%3],xx,.87+(j%2)*.13,zz,.45,.61,.44,.19,a);
   if(j%2===0)add(leaf,"foliage","#d7aa6e",xx,1.14,zz,.12,.10,.11,.2,a);
  }
 }
 // Overhead light cylinders are decorative, not point light draw-call cost.
 for(const z of [31.65,34,36.35]){
  box("metal","#685c44",-15.18,3.26,z,.12,.19,.12);
  add(cyl,"metal","#71634d",-15.18,3.10,z,.28,.14,.28);
  add(cyl,"stone","#e6cf9d",-15.18,3.015,z,.22,.085,.22);
 }
 let triangles=0,batches=0;
 for(const b of Object.keys(pieces) as Batch[]){
  const list=pieces[b];if(!list.length){material[b].dispose();continue;}const g=mergeGeometries(list);list.forEach(o=>o.dispose());if(!g){material[b].dispose();continue;}
  triangles+=g.getAttribute("position").count/3;const mesh=new T.Mesh(g,material[b]);mesh.castShadow=b==="stone"||b==="timber"||b==="foliage";mesh.receiveShadow=true;group.add(mesh);batches++;
 }
 [...raw,cube,cyl,leaf,plane].forEach(g=>g.dispose());
 return {group,textures:tex?[tex]:[],stats:{triangles,batches},obstacles:welcomePavilionObstacles};
}
