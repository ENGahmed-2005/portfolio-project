import * as T from "three";
import {mergeGeometries} from "three/addons/utils/BufferGeometryUtils.js";

/**
 * Original fictional canal landmark on the main route (x=0,z=18). Existing
 * grade-level bridge deck and water stay unchanged. Stone arches are open
 * decorative parapet motifs above deck, not a fake navigable underpass.
 */
import {canalCrossingSite,isCanalCrossing,bankSegments,canalCrossingObstacles} from "@/lib/cityCanalCrossingData";
export {canalCrossingSite,isCanalCrossing,canalCrossingObstacles};
type Batch="stone"|"metal"|"wood"|"foliage"|"sign";
const limestone="#d7c5a4",cream="#ebdab8",beige="#b7a58b",jade="#516e65",iron="#40554d";
function signTexture(){
 if(typeof document==="undefined")return null;
 const c=document.createElement("canvas");c.width=512;c.height=224;const ctx=c.getContext("2d");if(!ctx)return null;
 ctx.fillStyle="#e5d3ad";ctx.fillRect(0,0,512,224);ctx.fillStyle="#456960";ctx.fillRect(10,10,492,204);ctx.strokeStyle="#c6ac7a";ctx.lineWidth=3;ctx.strokeRect(19,18,474,188);
 ctx.fillStyle="#f7e8c7";ctx.textAlign="center";ctx.textBaseline="middle";ctx.direction="rtl";ctx.font="bold 62px Arial,sans-serif";ctx.fillText("جسر القناة",256,81);
 ctx.direction="ltr";ctx.font="bold 35px sans-serif";ctx.fillStyle="#dcccaa";ctx.fillText("CANAL CROSSING",256,156);
 const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=2;return t;
}
export function addCityCanalCrossing(scene:T.Object3D){
 const group=new T.Group();group.name="Canal crossing / limestone balustrade";scene.add(group);
 const tex=signTexture(),material:Record<Batch,T.MeshStandardMaterial>={
  stone:new T.MeshStandardMaterial({vertexColors:true,roughness:.95}),
  metal:new T.MeshStandardMaterial({vertexColors:true,roughness:.77,metalness:.18}),
  wood:new T.MeshStandardMaterial({vertexColors:true,roughness:.91}),
  foliage:new T.MeshStandardMaterial({vertexColors:true,roughness:.96}),
  sign:new T.MeshStandardMaterial({vertexColors:true,map:tex,roughness:.88}),
 };
 const pieces:Record<Batch,T.BufferGeometry[]>={stone:[],metal:[],wood:[],foliage:[],sign:[]};
 const raw=[new T.BoxGeometry(1,1,1),new T.CylinderGeometry(.5,.44,1,8),new T.IcosahedronGeometry(.5,0),new T.PlaneGeometry(1,1)];
 const [cube,cyl,leaf,plane]=raw.map(g=>g.index?g.toNonIndexed():g.clone());
 const m=new T.Matrix4(),p=new T.Vector3(),s=new T.Vector3(),q=new T.Quaternion(),e=new T.Euler(),tint=new T.Color();
 function paint(g:T.BufferGeometry,b:Batch,c:string){tint.set(c);const n=g.getAttribute("position").count,a=new Float32Array(n*3);for(let i=0;i<n;i++)a.set([tint.r,tint.g,tint.b],i*3);g.setAttribute("color",new T.BufferAttribute(a,3));pieces[b].push(g);}
 function add(g:T.BufferGeometry,b:Batch,c:string,x:number,y:number,z:number,w:number,h:number,d:number,rx=0,ry=0,rz=0){
  m.compose(p.set(x,y,z),q.setFromEuler(e.set(rx,ry,rz)),s.set(w,h,d));paint(g.clone().applyMatrix4(m),b,c);
 }
 const box=(b:Batch,c:string,x:number,y:number,z:number,w:number,h:number,d:number)=>add(cube,b,c,x,y,z,w,h,d);
 function beam(b:Batch,c:string,a:number[],v:number[],w:number,d=w){
  const first=new T.Vector3(...a),last=new T.Vector3(...v),dir=last.clone().sub(first);m.compose(p.copy(first).add(last).multiplyScalar(.5),q.setFromUnitVectors(new T.Vector3(0,1,0),dir.clone().normalize()),s.set(w,dir.length(),d));paint(cube.clone().applyMatrix4(m),b,c);
 }
 function mesh(b:Batch,c:string,positions:number[]){
  const g=new T.BufferGeometry();g.setAttribute("position",new T.Float32BufferAttribute(positions,3));g.setAttribute("uv",new T.Float32BufferAttribute(new Float32Array(positions.length*2/3),2));g.computeVertexNormals();paint(g,b,c);
 }
 function arch(x:number,z:number,w:number,side:number){
  // A small open arch inset in each bridge parapet; spring line above the deck.
  // Wedge-shaped stone voussoirs have visibly different warm stone tints.
  const r=w/2-.09,ry=.28,N=9,x0=x-.125,x1=x+.125;
  const pos=(a:number,out:boolean,X:number)=>[X,.61+(ry+(out?.105:0))*Math.sin(a),z+(r+(out?.10:0))*Math.cos(a)];
  for(let j=0;j<N;j++){
   const a=j*Math.PI/N+.009,b=(j+1)*Math.PI/N-.009,vertices:number[]=[];
   const quad=(a:number[],b:number[],c:number[],d:number[])=>vertices.push(...a,...b,...c,...a,...c,...d);
   const A=pos(a,false,x0),B=pos(b,false,x0),C=pos(b,true,x0),D=pos(a,true,x0),E=pos(a,false,x1),F=pos(b,false,x1),G=pos(b,true,x1),H=pos(a,true,x1);
   quad(A,D,C,B);quad(E,F,G,H);quad(D,H,G,C);quad(A,B,F,E);quad(A,E,H,D);quad(B,C,G,F);
   mesh("stone",j===4?cream:(j%2?limestone:"#c4b293"),vertices);
  }
  // A narrow iron diamond inset reinforces the open work, not a solid wall.
  const X=x-side*.035;
  const v=[[X,.38,z],[X,.62,z-r*.48],[X,.82,z],[X,.62,z+r*.48]];
  for(let j=0;j<4;j++)beam("metal",jade,v[j],v[(j+1)%4],.025);
 }
 for(const side of [-1,1]){
  const x=side*5.80;
  // Four stone piers and three open arched parapet panels fit on the original
  // deck's outer strips. Exact inward edge 5.625m leaves >5.3 drive opening.
  box("stone",beige,x,.30,18,.35,.14,6.04);
  box("stone",limestone,x,.40,18,.29,.07,5.82);
  for(let j=0;j<5;j++){
   const z=15.15+j*1.425;
   box("stone",limestone,x,.62,z,.29,.47,.32);
   box("stone",cream,x,.89,z,.35,.085,.35);
   if(j===0||j===4){
    box("stone",cream,x,.995,z,.35,.13,.35);
    // End caps carry understated teal ceramic insets.
    box("stone",jade,x-side*.185,.99,z,.024,.08,.18);
   }
   if(j<4)arch(x,z+.7125,1.425,side);
  }
  box("stone",cream,x,.997,18,.35,.072,6.02);
  // Low decorative fascia directly above the waterline, no geometry under
  // the traversable road or spanning the water except the original deck.
  const X=x+side*.18;
  box("stone","#b6a68c",X,.268,18,.07,.09,5.94);
  for(let j=0;j<12;j++)box("stone","#e8d6b4",X+side*.04,.304,15.43+j*.463,.018,.08,.37);
  for(const z of [15.23,20.77]){
   // Slim lanterns, deliberately below 1.8m and directly above bridge piers.
   box("metal",iron,x,1.19,z,.066,.31,.066);
   box("metal","#726d53",x,1.42,z,.20,.17,.20);
   box("stone","#f0d5a0",x,1.43,z,.149,.115,.149);
   box("metal",iron,x,1.53,z,.24,.06,.24);
  }
 }
 if(tex){
  for(const side of [-1,1]){
   const z=side<0?15.16:20.84;
   // Inbound label on the west pier, sized modestly so roadway stays open.
   box("stone",cream,-5.80,1.02,z,.39,.29,.10);
   add(plane,"sign","#ffffff",-5.80,1.02,z+(side<0?-.06:.06),.35,.24,1,0,side<0?Math.PI:0);
  }
 }
 // Bank-edge railings run only between actual road openings. Their pale
 // coping matches the bridge and rests over the existing continuous curb.
 // The negative north bank intentionally breaks around the nearby building.
 for(const bank of bankSegments){
  const {x0,x1,z}=bank,L=x1-x0,n=Math.ceil(L/1.75),segment=L/n;
  box("stone",beige,(x0+x1)/2,.27,z,L,.15,.31);
  box("stone",cream,(x0+x1)/2,.38,z,L+.06,.08,.33);
  for(let i=0;i<=n;i++){
   const x=x0+i*segment,large=i===0||i===n||i%4===0;
   if(large){
    box("stone",limestone,x,.61,z,.29,.44,.31);
    box("stone",cream,x,.88,z,.35,.10,.35);
   } else box("metal",iron,x,.66,z,.054,.52,.053);
   if(i<n){
    const end=x+segment;
    beam("metal",jade,[x,.84,z],[end,.84,z],.064,.052);
    beam("metal",jade,[x,.50,z],[end,.50,z],.039,.044);
    for(let j=1;j<=3;j++){
     const xx=x+segment*j/4;
     box("metal",iron,xx,.67,z,.023,.34,.026);
    }
    // Alternating hand-wrought diagonal insets, a dignified rhythm.
    if(i%2===0){const c=(x+end)/2;
     beam("metal",jade,[c-.24,.67,z],[c,.79,z],.025);
     beam("metal",jade,[c,.79,z],[c+.24,.67,z],.025);
     beam("metal",jade,[c+.24,.67,z],[c,.55,z],.025);
     beam("metal",jade,[c,.55,z],[c-.24,.67,z],.025);
    }
   }
  }
 }
 // Tiny north-bank sitting pocket away from Khotwa's side access and the
 // synthetic fragment at (8,22). Flat paving never alters locomotion.
 box("stone","#cfbd9e",18.9,.155,21.70,5.18,.06,1.58);
 for(const dx of [-.83,.83])box("stone",limestone,17.80+dx,.33,21.66,.27,.35,.52);
 for(let j=0;j<3;j++)box("wood","#9c7e58",17.80,.54,21.47+j*.19,2.18,.085,.16);
 for(const dx of [-.89,.89])box("metal",iron,17.80+dx,.73,21.45,.056,.43,.05);
 box("wood","#a48661",17.80,.91,21.45,2.18,.12,.10);
 box("stone","#b89f7a",20.68,.38,21.62,.80,.42,.70);
 box("stone",cream,20.68,.61,21.62,.88,.08,.78);
 box("stone","#79705b",20.68,.66,21.62,.71,.025,.62);
 for(let i=0;i<5;i++){
  const a=i*2.399,xx=20.68+Math.cos(a)*.18,zz=21.62+Math.sin(a)*.17;
  add(leaf,"foliage",["#73895f","#9d9e68","#62805b"][i%3],xx,.84+(i%2)*.09,zz,.39,.46,.34,.18,a);
 }
 let tri=0,batches=0;
 for(const b of Object.keys(pieces) as Batch[]){
  const list=pieces[b];if(!list.length){material[b].dispose();continue;}const g=mergeGeometries(list);list.forEach(o=>o.dispose());if(!g){material[b].dispose();continue;}
  tri+=g.getAttribute("position").count/3;
  const mesh=new T.Mesh(g,material[b]);mesh.castShadow=b==="stone"||b==="foliage"||b==="metal";mesh.receiveShadow=true;group.add(mesh);batches++;
 }
 [...raw,cube,cyl,leaf,plane].forEach(g=>g.dispose());
 return {group,textures:tex?[tex]:[],stats:{triangles:tri,batches,bankSegments:bankSegments.length},obstacles:canalCrossingObstacles};
}
