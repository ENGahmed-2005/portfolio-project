import * as T from "three";
import {mergeGeometries} from "three/addons/utils/BufferGeometryUtils.js";
import {coastalFinishMeters} from "@/lib/cityCoastalFinish";
import {harbourSails,sailGrid,sailPoint,buildSailRibbons,type SailSpec} from "@/lib/cityCanopyFabric";
import {buildStreetTreeGeometry} from "./cityStreetTreeGeometry";
import type {makeStreetTreeMaterials} from "./cityStreetTree";

import {arcadeZ,piers,islands,coastalPlazaObstacles,coastalPlazaBounds} from "@/lib/cityCoastalPlazaData";
export {coastalPlazaObstacles,coastalPlazaBounds};
type Batch="surface"|"paving"|"stone"|"timber"|"cloth"|"plant"|"sign";
type Vec={x:number;z:number};
const pale="#e1d1b0",honey="#c3ad89",light="#eee0c1",warm="#ad966f",teal="#607a72";

function plaque(){
 if(typeof document==="undefined")return null;
 const c=document.createElement("canvas");c.width=768;c.height=240;
 const g=c.getContext("2d");if(!g)return null;
 g.fillStyle="#e4d7b6";g.fillRect(0,0,768,240);g.fillStyle="#3e655e";g.fillRect(9,9,750,222);
 g.strokeStyle="#bca479";g.lineWidth=3;g.strokeRect(19,19,730,202);
 g.textAlign="center";g.textBaseline="middle";g.direction="rtl";g.fillStyle="#f7e9ca";g.font="bold 80px Arial,sans-serif";g.fillText("ساحة الميناء",384,90);
 g.direction="ltr";g.font="bold 32px sans-serif";g.fillStyle="#daca9e";g.fillText("HARBOUR COURTYARD",384,179);
 const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=2;return tex;
}
/** Small original, seamless linen weave. Shared between the three sails;
 * local canvas texture, not an image downloaded by Lite clients. */
function linenWeave(){
 if(typeof document==="undefined")return null;
 const canvas=document.createElement("canvas");canvas.width=canvas.height=64;
 const c=canvas.getContext("2d");if(!c)return null;
 const pix=c.createImageData(64,64);
 for(let y=0;y<64;y++)for(let x=0;x<64;x++){
  const i=(y*64+x)*4,u=x%4,v=y%4,warp=((x>>2)+(y>>2))%2===0;
  const grey=warp?236+Math.round(11*Math.sin(u*Math.PI/2))-Math.round(3*Math.sin(v*Math.PI/2)):236+Math.round(11*Math.sin(v*Math.PI/2))-Math.round(3*Math.sin(u*Math.PI/2));
  pix.data[i]=pix.data[i+1]=pix.data[i+2]=grey;pix.data[i+3]=255;
 }
 c.putImageData(pix,0,0);
 const tex=new T.CanvasTexture(canvas);tex.name="AMK original harbour linen";tex.colorSpace=T.SRGBColorSpace;tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.anisotropy=4;return tex;
}
function random(seed=136523){let s=seed>>>0;return()=>{s=(Math.imul(s,1664525)+1013904223)>>>0;return s/4294967296}}

export function addCityCoastalPlaza(scene:T.Object3D,treeMaterials:ReturnType<typeof makeStreetTreeMaterials>,quality:boolean){
 const group=new T.Group();group.name="Harbour courtyard / coastal plaza";scene.add(group);
 const labels=plaque(),linen=linenWeave(),rng=random(),materials:Record<Batch,T.MeshStandardMaterial>={
  surface:new T.MeshStandardMaterial({vertexColors:true,roughness:1}),
  paving:new T.MeshStandardMaterial({vertexColors:true,roughness:1}),
  stone:new T.MeshStandardMaterial({vertexColors:true,roughness:.95}),
  timber:new T.MeshStandardMaterial({vertexColors:true,roughness:.9}),
  cloth:new T.MeshStandardMaterial({vertexColors:true,map:linen,roughness:1,side:T.DoubleSide}),
  plant:new T.MeshStandardMaterial({vertexColors:true,roughness:.95}),
  sign:new T.MeshStandardMaterial({vertexColors:true,map:labels,roughness:.9}),
 };
 const pieces:Record<Batch,T.BufferGeometry[]>={surface:[],paving:[],stone:[],timber:[],cloth:[],plant:[],sign:[]};
 const raw=[new T.BoxGeometry(1,1,1),new T.CylinderGeometry(.5,.43,1,8),new T.IcosahedronGeometry(.5,0),new T.PlaneGeometry(1,1)];
 const [cube,cyl,leaf,plane]=raw.map(g=>g.index?g.toNonIndexed():g.clone());
 const foliageVolumes=new T.IcosahedronGeometry(.5,1);const smoothBush=foliageVolumes.index?foliageVolumes.toNonIndexed():foliageVolumes.clone();
 const shrubCards:T.BufferGeometry[]=[];let shrubCardCount=0,sailTriangles=0,sailBindingTriangles=0;
 const plantsRandom=random(648294);
 function shrubSprays(x:number,y:number,z:number,plant:number){
  if(!treeMaterials.leaves)return;
  const n=quality?7:5;
  for(let i=0;i<n;i++){
   const a=i*2.399+plant*.77,outer=i===n-1?0:.18+plantsRandom()*.08;
   const card=plane.clone();
   const uv=card.getAttribute("uv"),tile=(i+plant)%2;
   for(let j=0;j<uv.count;j++)uv.setX(j,(uv.getX(j)+tile)/2);
   const az=a+Math.PI/2,tilt=-.24+(plantsRandom()-.5)*.55;
   matrix.compose(p.set(x+Math.cos(a)*outer,y+.035+plantsRandom()*.14,z+Math.sin(a)*outer),
    q.setFromEuler(e.set(tilt,az,(plantsRandom()-.5)*.38)),s.set(.42,.48+plantsRandom()*.09,1));
   card.applyMatrix4(matrix);const c=new T.Color(["#f4f1dc","#e8f0dd","#fff7df","#e2eace"][((i+plant)%4)]);
   const nverts=card.getAttribute("position").count,colors=new Float32Array(nverts*3);
   for(let j=0;j<nverts;j++){colors[j*3]=c.r;colors[j*3+1]=c.g;colors[j*3+2]=c.b;}
   card.setAttribute("color",new T.BufferAttribute(colors,3));shrubCards.push(card);shrubCardCount++;
  }
 }
 const matrix=new T.Matrix4(),p=new T.Vector3(),s=new T.Vector3(),q=new T.Quaternion(),e=new T.Euler(),tint=new T.Color();
 function paint(g:T.BufferGeometry,b:Batch,c:string,variance=0){
  tint.set(c);const n=g.getAttribute("position").count,a=new Float32Array(n*3);
  for(let i=0;i<n;i+=3){const v=1+(rng()-.5)*variance;for(let k=i;k<Math.min(i+3,n);k++){a[k*3]=tint.r*v;a[k*3+1]=tint.g*v;a[k*3+2]=tint.b*v;}}
  g.setAttribute("color",new T.BufferAttribute(a,3));pieces[b].push(g);
 }
 function add(g:T.BufferGeometry,b:Batch,c:string,x:number,y:number,z:number,w:number,h:number,d:number,rx=0,ry=0,rz=0,variance=0){
  matrix.compose(p.set(x,y,z),q.setFromEuler(e.set(rx,ry,rz)),s.set(w,h,d));paint(g.clone().applyMatrix4(matrix),b,c,variance);
 }
 const box=(b:Batch,c:string,x:number,y:number,z:number,w:number,h:number,d:number,ry=0)=>add(cube,b,c,x,y,z,w,h,d,0,ry);
 function beam(b:Batch,c:string,a:number[],v:number[],w:number,d=w,g=cube){
  const first=new T.Vector3(...a),last=new T.Vector3(...v),dir=last.clone().sub(first);
  matrix.compose(p.copy(first).add(last).multiplyScalar(.5),q.setFromUnitVectors(new T.Vector3(0,1,0),dir.clone().normalize()),s.set(w,dir.length(),d));
  paint(g.clone().applyMatrix4(matrix),b,c,.03);
 }
 function triangles(b:Batch,c:string,verts:number[],variance=0){
  const g=new T.BufferGeometry();g.setAttribute("position",new T.Float32BufferAttribute(verts,3));const uv=new Float32Array(verts.length*2/3);
  for(let i=0;i<verts.length/3;i++){uv[i*2]=verts[i*3]*(b==="surface"?1/coastalFinishMeters.pavers:.2);uv[i*2+1]=verts[i*3+2]*(b==="surface"?1/coastalFinishMeters.pavers:.2);}
  g.setAttribute("uv",new T.BufferAttribute(uv,2));g.computeVertexNormals();paint(g,b,c,variance);
 }
 function polygon(b:Batch,color:string,ring:Vec[],y:number,variance=0){
  const cx=ring.reduce((a,v)=>a+v.x,0)/ring.length,cz=ring.reduce((a,v)=>a+v.z,0)/ring.length;
  const vertices:number[]=[];
  for(let i=0;i<ring.length;i++){const a=ring[i],v=ring[(i+1)%ring.length];const cross=(a.z-cz)*(v.x-cx)-(a.x-cx)*(v.z-cz);
   vertices.push(cx,y,cz,...(cross>0?[a.x,y,a.z,v.x,y,v.z]:[v.x,y,v.z,a.x,y,a.z]));}
  triangles(b,color,vertices,variance);
 }
 // An oblique, chamfered piazzetta, connected by the existing sidewalk.
 const outline=[{x:-101.05,z:49.05},{x:-99.2,z:47.22},{x:-89.25,z:47.17},{x:-84.30,z:49.22},{x:-84.45,z:55.95},{x:-86.12,z:57.66},{x:-99.80,z:57.60},{x:-100.91,z:55.56}];
 polygon("surface",warm,outline,.117,.045);
 const inset=outline.map(v=>({x:-92.9+(v.x+92.9)*.955,z:52.45+(v.z-52.45)*.93}));
 polygon("surface","#d6c5a3",inset,.126,.045);
 // Stone paving bands in an accent tone; seams are decorative, flush and
 // deliberately spaced in irregular lengths rather than a city-wide grid.
 for(let i=0;i<outline.length;i++){
  const a=outline[i],b=outline[(i+1)%outline.length];beam("paving",pale,[a.x,.133,a.z],[b.x,.133,b.z],.095,.18);
 }
 for(let z=47.95,j=0;z<57.15;z+=.74,j++){
  const minX=z<49?-99.2-(z-47.2):z>55.5?-100.8+(z-55.5)*.9:-100.78;
  const maxX=z<49.2?-89.1+(z-47.2)*2.2:z>55.95?-84.56-(z-55.95)*.9:-84.55;
  // break the bands at the central medallion and on the side entry axes
  for(let x=minX+.22;x<maxX-.32;x+=1.16+(j%3)*.15){
   const seg=.65+rng()*.53;
   if(Math.hypot(x+.34+94.1,z-52.0)<2.25)continue;
   box("paving",j%3?"#b5a382":"#bfad8b",x+seg*.5,.131,z,Math.min(seg,maxX-x-.06),.007,.026);
   if((j+Math.floor(x*9))%3===0)box("paving","#c2af8b",x,.131,z+.32,.024,.007,.55);
  }
 }
 // Woven radial limestone medallion: 12 diamond petals, sea-green center.
 // Tiny geometric inlay sits level; wheelchairs and gameplay movement do not
 // meet a threshold or raised sculpture.
 const cx=-94.1,cz=52.0,ring=(r:number,n=36)=>Array.from({length:n},(_,i)=>({x:cx+r*Math.cos(i*Math.PI*2/n),z:cz+r*Math.sin(i*Math.PI*2/n)}));
 polygon("paving","#9c8867",ring(2.06),.14);
 polygon("paving","#e6d8bc",ring(1.94),.144);
 polygon("paving","#beab88",ring(1.63),.148);
 for(let i=0;i<12;i++){
  const a=i*Math.PI/6,point=(angle:number,r:number)=>({x:cx+r*Math.cos(angle),z:cz+r*Math.sin(angle)});
  polygon("paving",i%2?"#6c8175":"#d7c39e",[point(a,1.57),point(a+.15,1.00),point(a,.37),point(a-.15,1.00)],.152);
 }
 polygon("paving","#45685e",ring(.34,12),.156);
 // Low curved entrance-side planter seats. Ring edges are built as angular
 // limestone blocks with a rounded overall silhouette, not cylinders.
 function island(o:typeof islands[number],index:number){
  const N=14,coord=(a:number,rx:number,rz:number)=>({x:o.x+Math.cos(a)*rx,z:o.z+Math.sin(a)*rz});
  const ang=Array.from({length:N+1},(_,i)=>i*2*Math.PI/N+o.theta);
  for(let i=0;i<N;i++){
   const a=ang[i],b=ang[i+1],outerA=coord(a,o.rx,o.rz),outerB=coord(b,o.rx,o.rz),innerA=coord(a,o.rx-.18,o.rz-.18),innerB=coord(b,o.rx-.18,o.rz-.18);
   beam("stone",i%3?honey:"#ccb995",[outerA.x,.29,outerA.z],[outerB.x,.29,outerB.z],.34,.25);
   const top=[outerA,outerB,innerB,innerA];
   polygon("stone",i%2?pale:light,top,.492);
   // curved timber seating slats only on two selected facing segments
   if(index<2&&Math.sin((a+b)*.5)<-.35)beam("timber","#866f51",[innerA.x,.53,innerA.z],[innerB.x,.53,innerB.z],.054,.13);
   // inner soil face is not transparent through the ring
  }
  polygon("stone","#877758",ang.slice(0,N).map(a=>coord(a,o.rx-.18,o.rz-.18)),.46,.10);
  if(index!==0){
   for(let j=0;j<7;j++){
    const a=j*2.399,xx=o.x+Math.cos(a)*o.rx*.46,zz=o.z+Math.sin(a)*o.rz*.43;
    const yy=.69+(j%3)*.065;
    add(smoothBush,"plant",["#68815b","#859268","#a1a777","#71906e"][j%4],xx,yy,zz,.45,.49,.43,.3,a,.2,.09);
    shrubSprays(xx,yy,zz,index*7+j);
    if(j%2===0){for(let k=0;k<3;k++){const aa=a+k*2.094;add(smoothBush,"plant","#d9aa63",xx+Math.cos(aa)*.09,yy+.24,zz+Math.sin(aa)*.09,.058,.056,.058,.12,aa);}}
   }
  }
 }
 islands.forEach(island);
 // Original sculpted branch geometry and olive leaf-spray material, shared
 // with street vegetation. Fit to the raised planter, not a new obstacle.
 const planter=islands[0],oliveBaseY=.46;
 const oliveGeometry=buildStreetTreeGeometry(planter.x,planter.z,quality);
 const geometryBounds=oliveGeometry.solid.boundingBox!.clone().union(oliveGeometry.leaves.boundingBox!);
 const envelope=geometryBounds.getSize(new T.Vector3());
 const radius=Math.max(Math.abs(geometryBounds.min.x),Math.abs(geometryBounds.max.x),Math.abs(geometryBounds.min.z),Math.abs(geometryBounds.max.z));
 const fit=Math.min(2.42/envelope.y,1.25/radius);
 const oliveGroup=new T.Group();oliveGroup.name="Courtyard olive / original foliage";oliveGroup.position.set(planter.x,oliveBaseY-geometryBounds.min.y*fit,planter.z);oliveGroup.scale.setScalar(fit);group.add(oliveGroup);
 const oliveSolid=new T.Mesh(oliveGeometry.solid,treeMaterials.solid);oliveSolid.castShadow=true;oliveSolid.receiveShadow=true;oliveGroup.add(oliveSolid);
 let oliveLeaves:T.Mesh|undefined;
 if(treeMaterials.leaves){oliveLeaves=new T.Mesh(oliveGeometry.leaves,treeMaterials.leaves);oliveLeaves.castShadow=false;oliveLeaves.receiveShadow=true;oliveGroup.add(oliveLeaves)}else oliveGeometry.leaves.dispose();
 oliveGroup.updateMatrixWorld(true);
 const canopyBounds=oliveGeometry.canopy.clone().applyMatrix4(oliveGroup.matrixWorld);
 const oliveFoliage={node:oliveSolid,leafMesh:oliveLeaves,full:oliveGeometry.solid,trunk:oliveGeometry.trunk,bounds:{min:{x:canopyBounds.min.x,y:canopyBounds.min.y,z:canopyBounds.min.z},max:{x:canopyBounds.max.x,y:canopyBounds.max.y,z:canopyBounds.max.z}},hidden:false};
 const oliveTriangles=(oliveGeometry.solid.getAttribute("position").count+(oliveLeaves?oliveLeaves.geometry.getAttribute("position").count:0))/3;
 const olive={group:oliveGroup,foliage:oliveFoliage,x:planter.x,z:planter.z,baseY:oliveBaseY,triangles:oliveTriangles,cards:oliveLeaves?oliveGeometry.cards:0};

 // Back retaining seat-wall framing the low arcaded breezeway. The back is
 // closed only here: front and both side entrances remain open.
 box("stone","#b5a17c",-92.55,.34,57.38,15.28,.43,.37);
 box("stone",pale,-92.55,.585,57.38,15.31,.10,.43);
 for(let i=0;i<18;i++)box("stone",i%2?"#b3a181":"#b7a586",-99.78+i*.846,.35,57.155,.032,.34,.013);
 for(const x of piers){
  box("stone",honey,x,.31,arcadeZ,.64,.38,.76);
  box("stone","#ded0b1",x,1.285,arcadeZ,.47,1.78,.52);
  box("stone",pale,x,2.19,arcadeZ,.62,.18,.69);
  for(const yy of [.78,1.41,1.99])box("stone","#bead93",x,yy,arcadeZ-.269,.48,.02,.021);
 }
 function arch(x0:number,x1:number,index:number){
  // Radial wedge stones; different bay spans retain irregular, authored rhythm.
  const mid=(x0+x1)/2,rx=(x1-x0)/2-.17,ry=1.02+(index%2)*.12,n=14;
  const Z0=arcadeZ-.29,Z1=arcadeZ+.29;
  const v=(a:number,outer:boolean,z:number)=>[mid+(rx+(outer?.28:0))*Math.cos(a),2.20+(ry+(outer?.27:0))*Math.sin(a),z];
  for(let i=0;i<n;i++){
   const a=i*Math.PI/n+.007,b=(i+1)*Math.PI/n-.007;const verts:number[]=[];
   const quad=(a:number[],b:number[],c:number[],d:number[])=>verts.push(...a,...b,...c,...a,...c,...d);
   const A=v(a,false,Z0),B=v(b,false,Z0),C=v(b,true,Z0),D=v(a,true,Z0);
   const E=v(a,false,Z1),F=v(b,false,Z1),G=v(b,true,Z1),H=v(a,true,Z1);
   // outward-facing front, back, inner and outer curved facets
   quad(A,B,C,D);quad(E,H,G,F);quad(D,C,G,H);quad(A,E,F,B);quad(A,D,H,E);quad(B,F,G,C);
   triangles("stone",i===6||i===7?light:[pale,honey,"#d9c7a6"][i%3],verts,.025);
  }
 }
 for(let i=0;i<piers.length-1;i++)arch(piers[i],piers[i+1],i);
 // Segment the top edge, unlike a sealed continuous building façade.
 for(let i=0;i<piers.length-1;i++){
  const x0=piers[i],x1=piers[i+1];
  box("stone",pale,(x0+x1)/2,3.63+(i%2)*.07,arcadeZ,x1-x0-.08,.18,.65);
  box("stone",honey,(x0+x1)/2,3.47+(i%2)*.07,arcadeZ,x1-x0-.15,.12,.43);
 }
 // Shade canvas is deliberately irregular: open south/east view, a bow in
 // the middle and differently sized patches attached to the existing arcade.
 for(const [x,z] of [[-100.02,54.28],[-92.15,54.35],[-88.28,54.22]]){
  box("stone",honey,x,.19,z,.27,.16,.28);
  add(cyl,"timber","#796b53",x,1.57,z,.13,2.76,.13);
  box("timber","#bda27a",x,2.98,z,.20,.12,.20);
 }
 function sail(spec:SailSpec){
  const {n,m}=sailGrid,verts:number[]=[],normal:number[]=[],uv:number[]=[];
  const v=(i:number,j:number)=>sailPoint(spec,i/n,j/m);
  const point=(i:number,j:number)=>{
   const a=v(i,j),du=new T.Vector3(...v(i+.001,j)).sub(new T.Vector3(...v(i-.001,j)));
   const dt=new T.Vector3(...v(i,j+.001)).sub(new T.Vector3(...v(i,j-.001)));
   const norm=du.cross(dt).normalize();
   verts.push(...a);normal.push(norm.x,norm.y,norm.z);uv.push(a[0]*2,a[2]*2);
  };
  for(let j=0;j<m;j++)for(let i=0;i<n;i++){point(i,j);point(i+1,j);point(i+1,j+1);point(i,j);point(i+1,j+1);point(i,j+1);}
  const cloth=new T.BufferGeometry();cloth.setAttribute("position",new T.Float32BufferAttribute(verts,3));cloth.setAttribute("normal",new T.Float32BufferAttribute(normal,3));cloth.setAttribute("uv",new T.Float32BufferAttribute(uv,2));paint(cloth,"cloth",spec.color,.012);
  sailTriangles+=verts.length/9;
  beam("timber","#8f7758",[...v(0,0)],[...v(n,0)],.065);
 }
 for(const spec of harbourSails)sail(spec);
 // Plaque bridging the two center piers above the arch, clear of the walk.
 box("stone",pale,-94.22,3.74,56.26,3.0,.89,.26);
 if(labels)add(plane,"sign","#ffffff",-94.22,3.74,56.11,2.83,.78,1,0,Math.PI);
 // Small quiet bench and lanterns on the inner edge, no route barriers.
 for(const ox of [-.70,.70])box("stone",honey,-96.42+ox,.31,55.85,.19,.39,.54);
 for(let j=0;j<3;j++)box("timber","#997d59",-96.42,.54,55.64+j*.19,1.78,.075,.145);
 for(const x of [-99.45,-92.65,-85.6]){
  box("timber","#665a46",x,2.1,56.225,.12,.08,.14);
  box("timber","#8a7a5b",x,1.96,56.10,.16,.32,.15);
  box("stone","#e3c68b",x,1.97,56.005,.12,.21,.028);
 }
 // Reinforced cloth binding uses the same original linen and the existing
 // cloth batch. Added only after previous geometry so authored variation is unchanged.
 for(const spec of harbourSails)for(const ribbon of buildSailRibbons(spec)){
  const g=new T.BufferGeometry();g.setAttribute("position",new T.Float32BufferAttribute(ribbon.positions,3));g.setAttribute("uv",new T.Float32BufferAttribute(ribbon.uv,2));g.computeVertexNormals();paint(g,"cloth",ribbon.color);sailBindingTriangles+=ribbon.triangles;
 }
 let batches=oliveLeaves?2:1,count=oliveTriangles;
 if(shrubCards.length&&treeMaterials.leaves){
  const g=mergeGeometries(shrubCards);shrubCards.forEach(card=>card.dispose());
  if(g){const m=new T.Mesh(g,treeMaterials.leaves);m.receiveShadow=true;group.add(m);count+=g.getAttribute("position").count/3;batches++;}
 }
 for(const b of Object.keys(pieces) as Batch[]){
  const list=pieces[b];if(!list.length){materials[b].dispose();continue;}
  const g=mergeGeometries(list);list.forEach(item=>item.dispose());if(!g){materials[b].dispose();continue;}
  count+=g.getAttribute("position").count/3;
  const mesh=new T.Mesh(g,materials[b]);mesh.castShadow=b==="stone"||b==="cloth"||b==="plant";mesh.receiveShadow=true;group.add(mesh);batches++;
 }
 [...raw,cube,cyl,leaf,plane,foliageVolumes,smoothBush].forEach(g=>g.dispose());
 return {group,olive,surfaceMaterial:materials.surface,textures:[labels,linen].filter((t):t is T.CanvasTexture=>Boolean(t)),stats:{triangles:count,batches,arches:piers.length-1,planters:islands.length,shrubCards:shrubCardCount,sailTriangles,sailBindingTriangles,linen:Boolean(linen)},obstacles:coastalPlazaObstacles};
}
