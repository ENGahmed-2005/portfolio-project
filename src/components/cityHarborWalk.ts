import * as T from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import {HARBOR_TILE_SIZE,makeHarborFinishTile,type HarborFinishKind} from "../lib/cityHarborFinish";

type DetailBatch = "stone" | "wood" | "bench" | "metal" | "fabric" | "sign";
type Options = { quality?: boolean; minX?: number; coastX?: (z:number)=>number };
const sand="#c5ae86", pale="#d0c6b1", mortar="#a29b8a", wood="#947557", rail="#635f54";
const center=(z:number)=>-131 + .95*Math.sin((z-18)*.06);
const outer=(z:number)=>center(z)-5.7;
const inner=(z:number)=>-125.26;

function labels(): T.Texture|null {
 if(typeof document==="undefined")return null;
 const c=document.createElement("canvas"); c.width=640;c.height=384;
 const g=c.getContext("2d");if(!g)return null;
 [[0,"الميناء","#466b6c"],[192,"سوق السمك","#76634e"]].forEach(([row,title,base])=>{
  const y=Number(row);g.fillStyle=String(base);g.fillRect(0,y,640,192);
  g.strokeStyle="#d6c9a9";g.lineWidth=4;g.strokeRect(12,y+12,616,168);
  g.fillStyle="#f6efde";g.font="bold 83px Arial,sans-serif";g.textAlign="center";g.direction="rtl";g.textBaseline="middle";
  g.fillText(String(title),320,y+95,580);
 });
 const result=new T.CanvasTexture(c);result.colorSpace=T.SRGBColorSpace;result.minFilter=T.LinearFilter;result.generateMipmaps=false;return result;
}

/** A curated fictional waterfront overlooking the existing harbor. All tall
 * props are beyond the playable western edge; the public route and the scenic
 * stop at (-122,44) remain open. No new gameplay obstacles or assets. */
export function addCityHarborWalk(scene:T.Object3D, options:Options={}){
 const group=new T.Group();group.name="Mediterranean harbor promenade";scene.add(group);
 const localTile=(kind:HarborFinishKind)=>{const t=new T.DataTexture(makeHarborFinishTile(kind),HARBOR_TILE_SIZE,HARBOR_TILE_SIZE,T.RGBAFormat);t.colorSpace=T.NoColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter;t.generateMipmaps=true;t.anisotropy=2;t.needsUpdate=true;return t};
 const limestoneTile=localTile("limestone"),cedarTile=localTile("cedar");
 const signTexture=labels(), materials:Record<DetailBatch,T.MeshStandardMaterial>={
  stone:new T.MeshStandardMaterial({vertexColors:true,map:limestoneTile,roughness:.96}),
  bench:new T.MeshStandardMaterial({vertexColors:true,map:cedarTile,roughness:.85}),
  wood:new T.MeshStandardMaterial({vertexColors:true,roughness:.89}),
  metal:new T.MeshStandardMaterial({vertexColors:true,roughness:.81,metalness:.13}),
  fabric:new T.MeshStandardMaterial({vertexColors:true,roughness:1,side:T.DoubleSide}),
  sign:new T.MeshStandardMaterial({color:"#ffffff",vertexColors:true,map:signTexture,roughness:.82}),
 };
 const list:Record<DetailBatch,T.BufferGeometry[]>={stone:[],wood:[],bench:[],metal:[],fabric:[],sign:[]};
 const mat=new T.Matrix4(),q=new T.Quaternion(),a=new T.Euler(),p=new T.Vector3(),s=new T.Vector3(),color=new T.Color();
 const rawBox=new T.BoxGeometry(1,1,1),rawCyl=new T.CylinderGeometry(.5,.5,1,10),rawPlane=new T.PlaneGeometry(1,1),rawTorus=new T.TorusGeometry(.4,.045,5,16);
 const [boxG,cylG,planeG,ringG]=[rawBox,rawCyl,rawPlane,rawTorus].map(g=>g.toNonIndexed());
 const seatG=new RoundedBoxGeometry(.13,.10,1.80,1,.021),backG=new RoundedBoxGeometry(.075,.083,1.79,1,.016);
 let canopyCount=0,benchCount=0,benchSlats=0,marketCount=0,harborCount=0;
 function tint(g:T.BufferGeometry,c:string){
  color.set(c);const n=g.getAttribute("position").count,values=new Float32Array(n*3);
  for(let i=0;i<n;i++){values[i*3]=color.r;values[i*3+1]=color.g;values[i*3+2]=color.b}
  g.setAttribute("color",new T.BufferAttribute(values,3));return g;
 }
 function piece(shape:T.BufferGeometry,batch:DetailBatch,c:string,x:number,y:number,z:number,w:number,h:number,d:number,rx=0,ry=0,rz=0,row?:number){
  const g=shape.clone();p.set(x,y,z);s.set(w,h,d);q.setFromEuler(a.set(rx,ry,rz));mat.compose(p,q,s);g.applyMatrix4(mat);
  if(row!==undefined){
   const uv=g.getAttribute("uv");for(let i=0;i<uv.count;i++)uv.setY(i,(1-row+.035+.93*uv.getY(i))/2);
  }
  list[batch].push(tint(g,c));
 }
 const box=(batch:DetailBatch,c:string,x:number,y:number,z:number,w:number,h:number,d:number,rx=0,ry=0,rz=0)=>piece(boxG,batch,c,x,y,z,w,h,d,rx,ry,rz);
 const cyl=(batch:DetailBatch,c:string,x:number,y:number,z:number,r:number,h:number)=>piece(cylG,batch,c,x,y,z,r*2,h,r*2);
 function beam(batch:DetailBatch,c:string,x1:number,y1:number,z1:number,x2:number,y2:number,z2:number,thick:number){
  p.set((x1+x2)/2,(y1+y2)/2,(z1+z2)/2);const vec=new T.Vector3(x2-x1,y2-y1,z2-z1);q.setFromUnitVectors(new T.Vector3(0,1,0),vec.clone().normalize());
  mat.compose(p,q,s.set(thick,vec.length(),thick));list[batch].push(tint(boxG.clone().applyMatrix4(mat),c));
 }
 function ribbon(from:number,to:number,x1:(z:number)=>number,x2:(z:number)=>number,y:number,c:string){
  const pos:number[]=[],uv:number[]=[],idx:number[]=[];
  const n=Math.max(1,Math.ceil((to-from)/1.5));
  for(let i=0;i<=n;i++){const z=from+(to-from)*i/n;for(const x of [x1(z),x2(z)]){pos.push(x,y,z);uv.push(x/3,z/3)}if(i<n){const a=i*2;idx.push(a,a+2,a+1,a+1,a+2,a+3)}}
  const g=new T.BufferGeometry();g.setAttribute("position",new T.Float32BufferAttribute(pos,3));g.setAttribute("uv",new T.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals();const mesh=g.toNonIndexed();g.dispose();list.stone.push(tint(mesh,c));
 }
 // A pale limestone promenade joins the existing coastal sidewalk. Its
 // deck is segmented into a small plaza, relaxed promenade and market apron.
 // Wide empty view corridor at z=39..49 is deliberately not framed by posts.
 const start=23,end=83;
 ribbon(start,end,outer,inner,.225,pale);
 ribbon(start,end,z=>outer(z)-.20,z=>outer(z),.155,mortar);
 ribbon(start,end,z=>inner(z)-.11,inner,.228,"#e1d3b5");
 for(let z=start+1.1;z<end;z+=1.1){
  const xx=outer(z),length=inner(z)-xx;
  box("stone","#aa9d86",xx+length*.5,.228,z,length-.08,.005,.024);
  if(Math.round(z*10)%3===0)box("stone","#b4a88e",center(z),.230,z+.55,.023,.004,1.00);
 }
 // Soft geometric inlay marks the viewing plaza, rather than road-line grids.
 for(let i=0;i<10;i++){
  const theta=i*Math.PI/5,r=2.4,px=center(44)+Math.cos(theta)*r,pz=44+Math.sin(theta)*r;
  box("stone",i%2?sand:"#a7a493",px,.233,pz,.18,.009,.75,0,-theta,0);
 }
 box("stone","#a59a88",-137.2,.15,34,6.3,.22,5.0);
 // A low seawall with squat limestone piers, unobstructed at pier entrance.
 for(const [from,to] of [[23,30.4],[37.6,54],[56,82]]){
  const steps=Math.ceil((to-from)/2.2);
  for(let i=0;i<steps;i++){
   const a=from+(to-from)*i/steps,b=from+(to-from)*(i+1)/steps,mid=(a+b)/2,dx=outer(mid);
   beam("stone","#aaa08d",outer(a),.34,a,outer(b),.34,b,.35);
   beam("stone","#d6c8af",outer(a),.51,a,outer(b),.51,b,.18);
   if(i%2===0){box("stone","#cfc3aa",dx,.58,mid,.54,.71,.52);box("stone","#e0d3ba",dx,.964,mid,.63,.09,.62);}
   if(mid<39||mid>49){
    beam("metal",rail,outer(a),.88,a,outer(b),.88,b,.055);
    beam("metal",rail,outer(a),1.13,a,outer(b),1.13,b,.052);
    if(i%2===0)box("metal",rail,dx,.92,mid,.065,.40,.065);
   }
  }
 }
 function bench(x:number,z:number,towardWater=true){
  const side=towardWater?1:-1;
  for(const dz of [-.71,.71]){box("stone","#aba294",x,.48,z+dz,.52,.51,.19);box("metal","#605c54",x+side*.23,.76,z+dz,.06,.68,.06);}
  for(let i=0;i<3;i++){
   piece(seatG,"bench",["#927654","#a1835f","#a68a65"][i],x+(i-1)*.145,.765,z,1,1,1);
   piece(backG,"bench",["#9d7b56","#ac8c68","#997a58"][i],x+side*.26,.96+i*.105,z,1,1,1);benchSlats+=2;
  }
  // Flush bolts on the outer slats, remaining inside the existing footprint.
  for(const dz of [-.70,.70])for(const dx of [-.145,.145])cyl("metal","#756d5d",x+dx,.816,z+dz,.014,.009);
  benchCount++;
 }
 for(const z of [39,49,59,77])bench(outer(z)+1.35,z);
 // Local shaded gathering pockets, with curved cloth geometry and no
 // foundations/poles in the player's actual sidewalk.
 function shade(x:number,z:number,w:number,d:number,cream:string,striped:boolean){
  const top=3.44,base=.23,posts=[[-1,-1],[-1,1],[1,-1],[1,1]];
  for(const [xSide,zSide] of posts){const px=x+xSide*w*.49,pz=z+zSide*d*.48;cyl("stone","#c8b89c",px,.40,pz,.21,.36);cyl("wood","#775f4c",px,(top+base)/2,pz,.09,top-base);}
  for(const edge of [-1,1])beam("wood","#b19973",x-w*.49,top,z+edge*d*.48,x+w*.49,top,z+edge*d*.48,.115);
  const n=options.quality?14:8,segments=striped?7:3;
  for(let stripe=0;stripe<segments;stripe++){
   const pos:number[]=[],uv:number[]=[],idx:number[]=[];
   const za=-d/2+stripe*d/segments,zb=za+d/segments;
   for(let j=0;j<=n;j++){
    const t=j/n,xx=(t-.5)*w,yy=top+.31*Math.sin(t*Math.PI);
    pos.push(x+xx,yy+.045*Math.sin(stripe*2+1),z+za,x+xx,yy+.045*Math.sin((stripe+1)*2+1),z+zb);
    uv.push(t,0,t,1);
    if(j<n){const k=j*2;idx.push(k,k+2,k+1,k+1,k+2,k+3);}
   }
   const geo=new T.BufferGeometry();geo.setAttribute("position",new T.Float32BufferAttribute(pos,3));geo.setAttribute("uv",new T.Float32BufferAttribute(uv,2));geo.setIndex(idx);geo.computeVertexNormals();const flat=geo.toNonIndexed();geo.dispose();
   list.fabric.push(tint(flat,striped&&stripe%2?"#a08066":cream));
  }
  canopyCount++;
 }
 shade(-131.4,54.8,5.5,5.8,"#e1d3af",false);
 shade(-130.7,68.1,5.8,6.4,"#e3cfaa",true);
 bench(-132.3,54.8);bench(-132.2,68.0);bench(-128.9,68.0,false);
 function barrel(x:number,y:number,z:number,r=.27){cyl("wood","#967a55",x,y+.26,z,r,.52);for(const dy of [.08,.41])cyl("metal","#777568",x,y+dy,z,r+.02,.045)}
 function stack(x:number,z:number,y=.25,color="#a59c80"){
  box("wood",color,x,y+.16,z,.57,.31,.44);
  box("wood","#6d6c55",x,y+.18,z,.59,.045,.45);
  box("wood","#7f7a65",x,y+.31,z,.59,.048,.46);
  // low produce/fish trays, not the game's tall collectible crates
  for(let j=0;j<3;j++)box("wood","#c0b099",x+(j-1)*.14,y+.34,z,.1,.02,.35);
 }
 // A modest shelter by the port, with work tables and material for everyday fishing life.
 shade(-130.8,26.7,5.4,4.7,"#c8c8b0",true);
 const mx=-131.0,mz=26.8;
 box("wood","#b29264",mx,.98,mz,1.52,.15,2.9);
 for(const dx of [-.6,.6])for(const dz of [-1.12,1.12])box("wood","#80775d",mx+dx,.56,mz+dz,.12,.78,.12);
 for(let j=0;j<4;j++)stack(mx,mz+(j-1.5)*.57,1.055, j%2?"#7d8a7c":"#adaa91");
 for(const dz of [-1.0,1.15])barrel(mx+1.3,.23,mz+dz);
 marketCount++;
 // Existing pier: top at 0.425. Cluster gear at the edges, leave a central
 // walkway down z34 and maintain the line to the already present boats.
 for(const [x,z] of [[-139,32.25],[-149,35.9],[-155,32.1]]){
  stack(x,z,.43,"#a69f89");barrel(x+.7,.43,z,.24);
  piece(ringG,"wood","#8a7756",x+.37,.47,z+.65,.9,.9,.9,Math.PI/2);
  piece(ringG,"wood","#a29273",x+.39,.492,z+.65,.76,.76,.76,Math.PI/2);
  harborCount++;
 }
 for(const z of [31.8,36.2])for(const x of [-132,-142,-152]){
  cyl("metal","#62635b",x,.59,z,.13,.36);cyl("metal","#72736a",x,.785,z,.20,.075);
 }
 function sign(x:number,z:number,row:number){
  if(!signTexture)return;
  const w=1.95,h=.60;
  for(const dx of [-.77,.77])cyl("wood","#88765c",x+dx,1.15,z,.065,1.85);
  box("wood","#d8c6a3",x,1.92,z,w+.12,h+.1,.10);
  piece(planeG,"sign","#ffffff",x,1.92,z+.061,w,h,1,0,0,0,row);
  piece(planeG,"sign","#ffffff",x,1.92,z-.061,w,h,1,0,Math.PI,0,row);
 }
 sign(-134.1,31.0,0);sign(-128.8,24.45,1);
 // A gentle connecting pavement ribbon in the actual player space, purely
 // decorative and below foot elevation, from the central avenue to the coast.
 // Keep the existing road surface undisturbed.
 const walkZ=47.8,axis=options.coastX?.(walkZ)??-106,reach=axis-3.3;
 // The short access path lies just north of the east-west road at z=43.
 // Width and height are decorative, so it cannot block the player.
 if(axis>-115&&reach>-125){
  const pathLength=reach+125;
  box("stone","#d4c1a0",-125+pathLength/2,.107,walkZ,pathLength,.014,1.75);
  for(let xx=-124.4;xx<reach;xx+=.8)box("stone","#b7a88e",xx,.116,walkZ,.020,.005,1.65);
 }
 let drawCalls=0,faces=0;
 for(const batch of Object.keys(list) as DetailBatch[]){
  const gs=list[batch];if(!gs.length){materials[batch].dispose();continue;}
  const merged=mergeGeometries(gs,false);gs.forEach(g=>g.dispose());if(!merged){materials[batch].dispose();continue;}
  // World-scaled stone UVs avoid a different, stretched texture on every
  // narrow joint or long seawall segment. Bench grain runs along each slat.
  if(batch==="stone"||batch==="bench"){
   const pos=merged.getAttribute("position"),normal=merged.getAttribute("normal"),uv=merged.getAttribute("uv");
   for(let i=0;i<pos.count;i++){
    const x=pos.getX(i),y=pos.getY(i),z=pos.getZ(i);
    if(batch==="bench")uv.setXY(i,(x+y*.54)/.24,z/1.6);
    else if(Math.abs(normal.getY(i))>=Math.max(Math.abs(normal.getX(i)),Math.abs(normal.getZ(i))))uv.setXY(i,x/1.25,z/1.25);
    else if(Math.abs(normal.getX(i))>=Math.abs(normal.getZ(i)))uv.setXY(i,z/1.25,y/1.25);
    else uv.setXY(i,x/1.25,y/1.25);
   }
  }
  const mesh=new T.Mesh(merged,materials[batch]);mesh.name="harbor / "+batch;
  mesh.receiveShadow=true;mesh.castShadow=batch==="wood"||batch==="bench"||batch==="fabric"&&Boolean(options.quality);
  group.add(mesh);drawCalls++;faces+=merged.getAttribute("position").count/3;
 }
 for(const g of [boxG,cylG,planeG,ringG,rawBox,rawCyl,rawPlane,rawTorus,seatG,backG])g.dispose();
 return {group,textures:signTexture?[limestoneTile,cedarTile,signTexture]:[limestoneTile,cedarTile],stats:{drawCalls,faces,canopyCount,benchCount,benchSlats,marketCount,harborCount}};
}
