import * as T from "three";
import {mergeGeometries} from "three/addons/utils/BufferGeometryUtils.js";
import {marketBounds,marketStalls} from "../lib/cityCoastalMarketData";
import {oliveCrateStock,oliveOilBottleProfile,oliveOilBottles,oliveLeafMesh} from "../lib/cityOliveMarketStock";
import {marketGoodsPixels,goodsTileUv,foldedClothMesh,textileFolds,textileRolls,GOODS_TILES} from "../lib/cityMarketGoods";

/** Small hand-authored scene, all original geometry/textures. Batched by
 * material; canvas atlas has Arabic/English labels, no external image. */
type Batch="ground"|"frame"|"goods"|"cloth"|"sign";
const ivory="#ead9b8",edge="#ad9b78";
function random(seed:number){let s=seed>>>0;return()=>{s=(Math.imul(s,1664525)+1013904223)>>>0;return s/4294967296}}
function atlas(){
 const c=document.createElement("canvas");c.width=768;c.height=640;const g=c.getContext("2d")!;
 const labels=[...marketStalls.map(s=>({ar:s.label,en:s.en,color:s.cloth})),{ar:"سوق الساحل",en:"COASTAL MARKET",color:"#385d50"}];
 for(let i=0;i<labels.length;i++){
  const l=labels[i],y=i*160;g.fillStyle=ivory;g.fillRect(0,y,768,160);g.fillStyle=l.color;g.fillRect(7,y+7,754,146);
  g.strokeStyle="#e3c892";g.lineWidth=3;g.strokeRect(15,y+15,738,130);
  g.fillStyle="#fff2d5";g.textAlign="center";g.textBaseline="middle";
  g.direction="rtl";g.font="bold 77px Arial,sans-serif";g.fillText(l.ar,384,y+55,680);
  g.direction="ltr";g.font="bold 31px sans-serif";g.fillText(l.en,384,y+120,710);
 }
 const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=2;return t;
}
function paving(){
 const c=document.createElement("canvas");c.width=c.height=256;const g=c.getContext("2d")!,r=random(1971);g.fillStyle="#9d9077";g.fillRect(0,0,256,256);
 for(let row=0;row<8;row++)for(let col=-1;col<4;col++){
  const x=col*64+((row&1)?32:0),y=row*32,v=201+r()*25|0;
  g.fillStyle=`rgb(${v},${v-5},${v-15})`;g.fillRect(x+1,y+1,62,30);
  g.fillStyle="#f2e4c74a";g.fillRect(x+2,y+2,60,1);
  for(let k=0;k<12;k++){g.fillStyle=k%2?"#ffffff24":"#6b604520";g.fillRect(x+2+r()*57,y+3+r()*26,1+r()*1.8,1)}
 }
 const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=2;return t;
}
export function addCityCoastalMarket(scene:T.Object3D){
 const group=new T.Group();group.name="Coastal market / original artisan promenade";scene.add(group);
 const labels=atlas(),floor=paving(),r=random(13845);let colorRand=r;
 const goodsPixels=marketGoodsPixels(),goodsMap=new T.DataTexture(goodsPixels.rgba,goodsPixels.width,goodsPixels.height);
 goodsMap.colorSpace=T.SRGBColorSpace;goodsMap.magFilter=T.LinearFilter;goodsMap.minFilter=T.LinearMipmapLinearFilter;goodsMap.generateMipmaps=true;goodsMap.needsUpdate=true;
 const material:Record<Batch,T.MeshStandardMaterial>={
  ground:new T.MeshStandardMaterial({vertexColors:true,map:floor,roughness:.98}),
  frame:new T.MeshStandardMaterial({vertexColors:true,roughness:.9}),
  goods:new T.MeshStandardMaterial({vertexColors:true,map:goodsMap,roughness:.86}),
  cloth:new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:1}),
  sign:new T.MeshStandardMaterial({vertexColors:true,map:labels,side:T.FrontSide,roughness:.9}),
 };
 const batches:Record<Batch,T.BufferGeometry[]>={ground:[],frame:[],goods:[],cloth:[],sign:[]};
 const raw:T.BufferGeometry[]=[new T.BoxGeometry(1,1,1),new T.PlaneGeometry(1,1),new T.CylinderGeometry(.5,.46,1,8),new T.IcosahedronGeometry(.5,0),new T.LatheGeometry([new T.Vector2(0,0),new T.Vector2(.31,0),new T.Vector2(.42,.15),new T.Vector2(.45,.55),new T.Vector2(.32,.83),new T.Vector2(.24,.9),new T.Vector2(.26,1),new T.Vector2(.15,1),new T.Vector2(.15,.87)],10)];
 // Distinct shallow bowls and tall storage jars reuse the original ten-segment
 // lathe budget; woven cloth is a chamfered, gently tapered folded solid.
 const profile=(points:number[][])=>new T.LatheGeometry(points.map(p=>new T.Vector2(p[0],p[1])),10);
 raw.push(profile([[0,0],[.27,0],[.34,.22],[.43,.55],[.48,.82],[.48,.96],[.42,1],[.365,.94],[.30,.61]]),
  profile([[0,0],[.28,0],[.35,.12],[.39,.54],[.24,.78],[.19,.91],[.23,1],[.14,1],[.14,.81]]),
  new T.CircleGeometry(.5,10));
 const [cube,plane,cylinder,fruit,pot,bowl,jar,disc]=raw.map(g=>g.index?g.toNonIndexed():g.clone());
 // Smooth radial normals soften the olive facets without more geometry.
 const olivePos=fruit.attributes.position,oliveNormals=fruit.attributes.normal,oliveN=new T.Vector3();
 for(let i=0;i<olivePos.count;i++){oliveN.fromBufferAttribute(olivePos,i).normalize();oliveNormals.setXYZ(i,oliveN.x,oliveN.y,oliveN.z);}
 const bottleRaw=new T.LatheGeometry(oliveOilBottleProfile.map(p=>new T.Vector2(p[0],p[1])),7),bottle=bottleRaw.toNonIndexed();
 const leafData=oliveLeafMesh(),leaf=new T.BufferGeometry();leaf.setAttribute("position",new T.BufferAttribute(leafData.position,3));leaf.setAttribute("uv",new T.BufferAttribute(leafData.uv,2));leaf.computeVertexNormals();
 const foldData=foldedClothMesh(),fold=new T.BufferGeometry();
 fold.setAttribute("position",new T.BufferAttribute(foldData.position,3));fold.setAttribute("uv",new T.BufferAttribute(foldData.uv,2));fold.computeVertexNormals();
 const m=new T.Matrix4(),p=new T.Vector3(),s=new T.Vector3(),q=new T.Quaternion(),e=new T.Euler(),rgb=new T.Color();
 function addColor(g:T.BufferGeometry,b:Batch,hex:string,variance=0){rgb.set(hex);const n=g.getAttribute("position").count,a=new Float32Array(n*3);
  for(let i=0;i<n;i+=3){const v=1+(colorRand()-.5)*variance;for(let k=i;k<Math.min(i+3,n);k++){a[k*3]=rgb.r*v;a[k*3+1]=rgb.g*v;a[k*3+2]=rgb.b*v;}}
  g.setAttribute("color",new T.BufferAttribute(a,3));batches[b].push(g);
 }
 function shape(g:T.BufferGeometry,b:Batch,hex:string,x:number,y:number,z:number,w:number,h:number,d:number,rx=0,ry=0,rz=0,variance=0,row?:number,goodsTile=0,glazed=false){
  m.compose(p.set(x,y,z),q.setFromEuler(e.set(rx,ry,rz)),s.set(w,h,d));const k=g.clone().applyMatrix4(m),uv=k.getAttribute("uv");
  if(b==="ground"){const pos=k.getAttribute("position");for(let i=0;i<uv.count;i++)uv.setXY(i,pos.getX(i)/2.6,pos.getZ(i)/2.6);}
  if(row!==undefined)for(let i=0;i<uv.count;i++)uv.setY(i,(3-row+.016+uv.getY(i)*.968)/4);
  if(b==="goods")for(let i=0;i<uv.count;i++){const [u,v]=goodsTileUv(goodsTile,uv.getX(i),uv.getY(i));uv.setXY(i,u,v)}
  addColor(k,b,hex,variance);
  if(glazed){const src=g.attributes.position,colors=k.attributes.color;for(let i=0;i<src.count;i++){
   const height=src.getY(i),tint=height>=.90?.73:height>=.50&&height<=.60?1.10:1;
   colors.setXYZ(i,colors.getX(i)*tint,colors.getY(i)*tint,colors.getZ(i)*tint);
  }}
 }
 const box=(b:Batch,hex:string,x:number,y:number,z:number,w:number,h:number,d:number)=>shape(cube,b,hex,x,y,z,w,h,d);
 const flat=(b:Batch,hex:string,x:number,y:number,z:number,w:number,d:number)=>shape(plane,b,hex,x,y,z,w,d,1,-Math.PI/2);
 function beam(b:Batch,hex:string,a:number[],z:number[],w:number,d=w){
  const A=new T.Vector3(...a),B=new T.Vector3(...z),dir=B.clone().sub(A);
  m.compose(p.copy(A).add(B).multiplyScalar(.5),q.setFromUnitVectors(new T.Vector3(0,1,0),dir.clone().normalize()),s.set(w,dir.length(),d));
  addColor(cube.clone().applyMatrix4(m),b,hex,.025);
 }
 function triangle(b:Batch,c:string,vertices:number[]){const g=new T.BufferGeometry();g.setAttribute("position",new T.Float32BufferAttribute(vertices,3));g.setAttribute("uv",new T.Float32BufferAttribute(new Float32Array(vertices.length/3*2),2));g.computeVertexNormals();addColor(g,b,c,.02);}
 function quad(b:Batch,c:string,a:number[],v:number[],z:number[],d:number[]){triangle(b,c,[...a,...v,...z,...a,...z,...d]);}
 // Walk-level pavers beside the apartment, a continuous 2m+ clear lane.
 const {minX,maxX,minZ,maxZ}=marketBounds;
 flat("ground","#e6d5ae",(minX+maxX)/2,.145,(minZ+maxZ)/2,maxX-minX,maxZ-minZ);
 for(const x of [minX+.065,maxX-.065])box("frame",edge,x,.151,(minZ+maxZ)/2,.115,.020,maxZ-minZ-.08);
 for(const z of [minZ+.055,maxZ-.055])box("frame",edge,(minX+maxX)/2,.151,z,maxX-minX,.020,.10);
 // Subtle threshold inlay at the two ends and a little olive-branch motif.
 for(const z of [23.54,38.91])for(let i=0;i<7;i++){
  const x=-84.96+i*.25;flat("frame",i%2?"#9aab8a":"#8b7756",x,.154,z,.17,.28);
 }
 for(const [idx,o] of marketStalls.entries()){
  const {x,z,w,d}=o,back=x-w/2+.12,front=x+w/2-.12;
  // Broad wooden counter with real slatted legs, front plank infill and
  // visible stock rather than a closed colored cube.
  box("frame","#6f5943",x,.21,z,w-.17,.18,d-.22);
  box("frame",o.wood,x,.97,z,w-.08,.14,d-.18);
  for(const u of [back,front])for(const v of [z-d/2+.18,z+d/2-.18])box("frame","#665642",u,.57,v,.13,.75,.13);
  for(let i=0;i<12;i++)box("frame",i%4===0?"#ad9670":"#8b7154",front+.04,.55,z-d/2+.30+i*(d-.58)/11,.075,.61,.16);
  box("frame","#ba9e73",front+.05,.87,z,.11,.10,d-.24);
  // Open back rack, shelves and goods within the movement footprint.
  for(const v of [z-d/2+.12,z+d/2-.12])box("frame","#6a5943",back,1.45,v,.14,2.70,.13);
  for(const y of [1.47,1.98])box("frame","#ac9270",back+.22,y,z,.52,.09,d-.30);
  const canopyStart=-88.40,canopyEdge=-84.38,half=(d+.34)/2;
  const cy=(u:number)=>3.05-.58*u+.12*Math.sin(Math.PI*u);
  // Cantilevered seamed awnings; no invisible posts in the walking corridor.
  for(let j=0;j<9;j++){
   const za=z-half+j*(2*half/9),zb=z-half+(j+1)*(2*half/9),color=j%2?o.accent:o.cloth;
   for(let k=0;k<5;k++){
    const a=k/5,b=(k+1)/5,xa=canopyStart+(canopyEdge-canopyStart)*a,xb=canopyStart+(canopyEdge-canopyStart)*b;
    quad("cloth",color,[xa,cy(a),za],[xb,cy(b),za],[xb,cy(b),zb],[xa,cy(a),zb]);
   }
   const yy=cy(1),mid=(za+zb)/2;
   quad("cloth",color,[canopyEdge,yy,za],[canopyEdge,yy,zb],[canopyEdge,yy-.16,zb],[canopyEdge,yy-.16,za]);
   triangle("cloth",color,[canopyEdge,yy-.16,za,canopyEdge,yy-.16,zb,canopyEdge,yy-.24,mid]);
  }
  for(const side of [-1,1]){
   const zz=z+side*half;
   beam("frame","#665c47",[canopyStart,3.03,zz],[canopyEdge,2.45,zz],.055);
   beam("frame","#76654b",[back,2.08,z+side*(d/2-.24)],[canopyEdge-.1,2.45,zz],.065);
  }
  beam("frame","#675b44",[canopyEdge,2.45,z-half],[canopyEdge,2.45,z+half],.06);
  // Sign mounted high under the front edge, readable from the lane.
  box("frame","#d0b78b",front,2.22,z,.11,.48,d-.46);
  shape(plane,"sign","#ffffff",front+.061,2.22,z,d-.50,.44,1,0,Math.PI/2,0,0,idx);
  if(o.kind==="produce"){
   for(let i=0;i<4;i++){
    const zz=z-1.18+i*.76,xx=x+.20;
    box("frame","#a68a5f",xx,1.09,zz,.69,.15,.65);
    for(const vv of [-.32,.32])box("frame","#816748",xx,1.16,zz+vv,.72,.24,.07);
    for(const uu of [-.34,.34])box("frame","#816748",xx+uu,1.16,zz,.07,.24,.65);
    // Distinct green, black and cured olive palettes, with a small upper
    // pile rather than identical cubic-looking fruit rows. Keep other stalls
    // and the frame RNG byte-identical to the existing market.
    colorRand=random(19437+i*13);
    const stock=oliveCrateStock(xx,zz,i);
    for(const a of stock)shape(fruit,"goods",a.color,a.x,a.y,a.z,a.w,a.h,a.d,a.rx,a.ry,a.rz,.035);
    for(const a of stock.slice(-2))shape(leaf,"goods","#59734b",a.x,a.y+.083,a.z,.14,.10,.13,.13,a.ry,0,.05);
    colorRand=r;for(let n=0;n<12*fruit.attributes.position.count/3;n++)r();
   }
   // One small set of olive-oil bottles on the counter in front of the
   // existing trays. Label and cap are vertex-coloured bands in the same
   // opaque goods batch, not separate draw calls or a brand texture.
   colorRand=random(4328);
   for(const a of oliveOilBottles(x,z)){
    shape(bottle,"goods",a.color,a.x,a.y,a.z,a.w,a.h,a.w,0,a.rotation,0,.045);
    const mesh=batches.goods[batches.goods.length-1],c=mesh.attributes.color,src=bottle.attributes.position;
    for(let j=0;j<src.count;j+=3){
     const h=(src.getY(j)+src.getY(j+1)+src.getY(j+2))/3;
     if(h>=.27&&h<.54)rgb.set("#d8cca0");else if(h>=.87)rgb.set("#b69b58");else continue;
     for(let k=j;k<j+3;k++)c.setXYZ(k,rgb.r,rgb.g,rgb.b);
    }
   }
   colorRand=r;for(let n=0;n<5*pot.attributes.position.count/3;n++)r();
  }else if(o.kind==="pottery"){
   for(let j=0;j<7;j++){
    const xx=j%2?x+.41:x-.19,zz=z-1.27+j*.40,k=.40+(j%3)*.1;
    const vessel=[bowl,jar,pot][j%3],height=j%3===0?.22+(j%2)*.025:j%3===1?.47+(j%2)*.04:.31+(j%4)*.045;
    shape(vessel,"goods",["#b97755","#c9ac7f","#6e8b83","#a76348"][j%4],xx,1.045,zz,k,height,k,0,j*.3,0,.075,undefined,0,true);
   }
   for(let j=0;j<5;j++)shape(j%2?jar:bowl,"goods",j%2?"#bd835d":"#bfbaa0",back+.23,1.525,z-1.28+j*.64,.36,j%2?.34:.19,.36,0,j*.25,0,.075,undefined,0,true);
   for(let j=0;j<4;j++)shape(j%2?bowl:pot,"goods",j%2?"#748e84":"#d8b787",back+.25,2.04,z-1.06+j*.71,.33,j%2?.16:.24,.33,0,0,0,.03,undefined,0,true);
  }else{
   // New folds vary their placement and thickness. A separate colour stream
   // keeps all pre-existing stall/awning/sign colours exactly deterministic.
   colorRand=random(94173);
   for(const f of textileFolds(x,z))shape(fold,"goods",f.color,f.x,f.y,f.z,f.w,f.h,f.d,0,f.rotation,0,.026,undefined,f.tile);
   for(const roll of textileRolls(back,z)){
    shape(cylinder,"goods",roll.color,roll.x,roll.y,roll.z,roll.diameter,roll.length,roll.diameter,0,0,Math.PI/2,.025,undefined,roll.tile);
    shape(disc,"goods","#d3bf9e",roll.x+roll.length/2+.002,roll.y,roll.z,roll.diameter*.91,roll.diameter*.91,1,0,Math.PI/2,0,0,undefined,7);
   }
   colorRand=r;
   const oldFaces=28*cube.attributes.position.count/3+4*cylinder.attributes.position.count/3;
   for(let n=0;n<oldFaces;n++)r();
  }
 }
 // Entrance blade sign is attached to the final stall (within footprint);
 // faces both directions, never a giant wall across the passage.
 box("frame","#72634d",-87.19,2.95,38.37,2.3,.68,.17);
 for(const side of [-1,1])shape(plane,"sign","#ffffff",-87.19,2.95,38.37+side*.091,2.26,.64,1,0,side<0?Math.PI:0,0,0,3);
 for(const x of [-88.13,-86.25])beam("frame","#72634d",[x,2.28,37.82],[x,2.95,38.37],.09);
 let triangles=0,drawBatches=0;
 for(const b of Object.keys(batches) as Batch[]){
  const list=batches[b];if(!list.length){material[b].dispose();continue}
  const geo=mergeGeometries(list,false);list.forEach(g=>g.dispose());if(!geo)continue;
  triangles+=geo.getAttribute("position").count/3;const mesh=new T.Mesh(geo,material[b]);mesh.castShadow=b!=="ground"&&b!=="sign";mesh.receiveShadow=true;group.add(mesh);drawBatches++;
 }
 [...raw,cube,plane,cylinder,fruit,pot,bowl,jar,disc,fold,bottleRaw,bottle,leaf].forEach(g=>g.dispose());
 return {group,textures:[labels,floor,goodsMap],stats:{triangles,batches:drawBatches,stalls:marketStalls.length,goodsAtlas:GOODS_TILES,produce:"olive-oil-v1" as const}};
}
