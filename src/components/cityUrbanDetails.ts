import * as T from "three";
import {mergeGeometries} from "three/addons/utils/BufferGeometryUtils.js";
import type {CityBuilding} from "../lib/city";
import {describeStorefront,storeDisplayIndex,storeShutterIndex,storeTileUv} from "../lib/cityStorefront";
import {makeStorefrontAtlas} from "./cityStorefrontAtlas";

type Point={x:number;z:number;radius?:number};
type Options={
 quality?:boolean;
 bounds:{minX:number;maxX:number;minZ:number;maxZ:number};
 bridges:readonly number[];
 crossStreets:readonly number[];
 canals:readonly {z:number;width:number}[];
 protectedPoints?:readonly Point[];
 heightAt?:(x:number,z:number)=>number;
};
type GroupName="solid"|"surface"|"glass"|"signs"|"display";
const signs=[["بقالة","#566a55"],["مخبز","#936e4d"],["مكتبة","#42666e"],["مقهى","#905c49"],["خضار وفواكه","#627249"],["ورشة","#66747c"]] as const;
function rng(n:number){let s=n>>>0;return ()=>{s=(Math.imul(s,1664525)+1013904223)>>>0;return s/4294967296;};}
function makeSigns():T.Texture|null{
 if(typeof document==="undefined")return null;
 const c=document.createElement("canvas");c.width=768;c.height=signs.length*112;
 const ctx=c.getContext("2d");if(!ctx)return null;
 for(let i=0;i<signs.length;i++){
  const [label,color]=signs[i],y=i*112;
  ctx.fillStyle=color;ctx.fillRect(0,y,768,112);
  ctx.strokeStyle="#d6bd8b";ctx.lineWidth=3;ctx.strokeRect(8,y+8,752,96);
  ctx.fillStyle="#fff5df";ctx.font="bold 67px Arial, sans-serif";ctx.textAlign="center";ctx.textBaseline="middle";ctx.direction="rtl";
  ctx.fillText(label,384,y+58,690);
 }
 const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.minFilter=T.LinearFilter;map.magFilter=T.LinearFilter;map.generateMipmaps=false;
 return map;
}
const STORE_COLORS=["#63746c","#9d7657","#b29b73","#647681","#a68875"];
const STREET_COLORS=["#baad98","#c6bba8","#beb4a3","#d1bd9f","#b6aaa0"];
const ground=.125;
export function addCityUrbanDetails(scene:T.Object3D,buildings:readonly CityBuilding[],opts:Options){
 const group=new T.Group();group.name="Coastal streets / storefronts";scene.add(group);
 const atlas=makeSigns(),displays=makeStorefrontAtlas();
 const batches=new Map<string,{kind:GroupName;cellX:number;cellZ:number;parts:T.BufferGeometry[]}>(),cellSize=96;
 const solidMat=new T.MeshStandardMaterial({vertexColors:true,roughness:.91});
 const surfaceMat=new T.MeshStandardMaterial({vertexColors:true,roughness:1});
 const glassMat=new T.MeshStandardMaterial({vertexColors:true,metalness:.1,roughness:.39});
 const signsMat=new T.MeshStandardMaterial({vertexColors:true,color:"#ffffff",map:atlas,roughness:.85});
 const displayMat=new T.MeshStandardMaterial({vertexColors:true,map:displays,roughness:.7,metalness:.025});
 const mats:Record<GroupName,T.MeshStandardMaterial>={solid:solidMat,surface:surfaceMat,glass:glassMat,signs:signsMat,display:displayMat};
 const boxRaw=new T.BoxGeometry(1,1,1),planeRaw=new T.PlaneGeometry(1,1),cylRaw=new T.CylinderGeometry(.5,.5,1,8),dishRaw=new T.SphereGeometry(1,10,5,0,Math.PI*2,0,Math.PI*.49);
 const templates=[boxRaw,planeRaw,cylRaw,dishRaw].map(g=>g.index?g.toNonIndexed():g.clone());
 const [boxG,planeG,cylG,dishG]=templates;
 const mat=new T.Matrix4(),pos=new T.Vector3(),size=new T.Vector3(),rot=new T.Quaternion(),angles=new T.Euler(),color=new T.Color();
 function piece(g:T.BufferGeometry,k:GroupName,c:string,x:number,y:number,z:number,w:number,h:number,d:number,rx=0,ry=0,rz=0,signIndex?:number){
  const geometry=g.clone(),n=geometry.getAttribute("position").count;
  pos.set(x,y,z);size.set(w,h,d);rot.setFromEuler(angles.set(rx,ry,rz));mat.compose(pos,rot,size);geometry.applyMatrix4(mat);
  color.set(c);const colors=new Float32Array(n*3);
  for(let i=0;i<n;i++){colors[i*3]=color.r;colors[i*3+1]=color.g;colors[i*3+2]=color.b;}
  geometry.setAttribute("color",new T.BufferAttribute(colors,3));
  if(signIndex!==undefined){
   const uv=geometry.getAttribute("uv");
   for(let i=0;i<uv.count;i++){if(k==="display"){const [u,v]=storeTileUv(signIndex,uv.getX(i),uv.getY(i));uv.setXY(i,u,v)}else uv.setY(i,(signs.length-signIndex-1+.035+uv.getY(i)*.93)/signs.length);}
  }
  // Geometry retains exact world-space attributes. Group pieces into coarse
  // spatial cells so local and aerial views need not submit city-wide details.
  const cellX=Math.floor(x/cellSize),cellZ=Math.floor(z/cellSize),key=cellX+":"+cellZ+":"+k;
  let batch=batches.get(key);if(!batch){batch={kind:k,cellX,cellZ,parts:[]};batches.set(key,batch)}batch.parts.push(geometry);
 }
 const box=(k:GroupName,c:string,x:number,y:number,z:number,w:number,h:number,d:number,rx=0,ry=0,rz=0)=>piece(boxG,k,c,x,y,z,w,h,d,rx,ry,rz);
 const {bounds,bridges,crossStreets,canals}=opts;
 const nearProtected=(x:number,z:number,rx:number,rz:number)=>opts.protectedPoints?.some(p=>Math.abs(x-p.x)<rx+(p.radius??3)&&Math.abs(z-p.z)<rz+(p.radius??3))??false;
 const nearWater=(z:number,r:number)=>canals.some(c=>Math.abs(z-c.z)<c.width/2+r);
 const level=(x:number,z:number,ext:number)=>[[-ext,0],[ext,0],[0,-ext],[0,ext],[0,0]].every(([dx,dz])=>(opts.heightAt?.(x+dx,z+dz)??0)<.035);
 const overlapsBuilding=(x:number,z:number,rx:number,rz:number)=>buildings.some(p=>Math.abs(p.x-x)<p.w/2+rx+.08&&Math.abs(p.z-z)<p.d/2+rz+.08);
 let curbs=0,stores=0,dishes=0,grilles=0,signCount=0,upgradedStores=0,displayPanels=0,shutterPanels=0;const displayKinds=new Set<number>();
 // Some streets have pavement segments with regular joints, while quiet
 // residential streets retain dusty unpaved margins. Avoid strong grids.
 for(const alongZ of [true,false]){
  const axes=alongZ?bridges:crossStreets,junctions=alongZ?crossStreets:bridges;
  const min=alongZ?bounds.minZ:bounds.minX,max=alongZ?bounds.maxZ:bounds.maxX;
  for(const [axisIndex,axis] of axes.entries()){
   const rand=rng(517+axisIndex*515+(alongZ?0:20040));
   for(let u=min+5;u<max-3;u+=4){
    const half=1.93,roadHalf=alongZ?(axis===0?6:2.75):3.15;
    if(junctions.some(a=>Math.abs(u-a)<half+(alongZ?3.15:a===0?6:2.75)+.8))continue;
    if(!alongZ&&nearWater(axis,4.5)||alongZ&&nearWater(u,half+1))continue;
    for(const side of [-1,1]){
     // Small visual breaks create changing rhythm instead of uniform checkerboard.
     if(Math.abs(axis)>55&&rand()<.24||!alongZ&&rand()<.40)continue;
     const sx=alongZ?axis+side*(roadHalf+.09):u,sz=alongZ?u:axis+side*(roadHalf+.09);
     const rx=alongZ?.1:half,rz=alongZ?half:.1;
     // Keep built-up frontage distinct from open sandy plots and green spaces.
     if(!(alongZ&&axis===0)&&!buildings.some(p=>Math.abs(p.x-sx)<p.w/2+(alongZ?9:6)&&Math.abs(p.z-sz)<p.d/2+(alongZ?6:9)))continue;
     if(nearProtected(sx,sz,rx,rz)||overlapsBuilding(sx,sz,rx,rz)||!level(sx,sz,half))continue;
     const tint=STREET_COLORS[Math.floor(rand()*STREET_COLORS.length)];
     box("surface",tint,sx,.13,sz,alongZ?.18:half*2,.10,alongZ?half*2:.18);
     const px=alongZ?sx+side*.45:sx,pz=alongZ?sz:sz+side*.45;
     if(!overlapsBuilding(px,pz,rx+.55,rz+.55)&&!nearProtected(px,pz,rx+.55,rz+.55))
      box("surface","#c8baa5",px,.07,pz,alongZ?.72:half*2,.065,alongZ?half*2:.72);
     if(rand()<.08){
      // Flush cast-iron drain grille at gutter, never raised collision.
      const dx=alongZ?sx-side*.29:sx,dz=alongZ?sz:sz-side*.29;
      box("surface","#585e57",dx,.164,dz,alongZ?.36:.62,.018,alongZ?.62:.36);
      for(let i=-2;i<=2;i++)box("surface","#adaca2",alongZ?dx:dx+i*.10,.177,alongZ?dz+i*.10:dz,alongZ?.33:.035,.008,alongZ?.035:.33);
     }
     curbs++;
    }
   }
  }
 }
 for(const [i,p] of buildings.entries()){
  if(p.damaged)continue;
  const px=p.x,pz=p.z;
  const descriptor=describeStorefront(p,bridges,crossStreets,opts.protectedPoints),{random,alongX,side,span,depth,signKind,facadeGap,retail,closed,width}=descriptor;
  const perpendicular=alongX?pz:px,parallel=alongX?px:pz;
  function pbox(kind:GroupName,c:string,u:number,y:number,out:number,w:number,h:number,d:number){
   if(alongX)box(kind,c,parallel+u,y,perpendicular+side*(depth/2+out),w,h,d);
   else box(kind,c,perpendicular+side*(depth/2+out),y,parallel+u,d,h,w);
  }
  function panel(kind:GroupName,c:string,u:number,y:number,out:number,w:number,h:number,si?:number){
   if(alongX)piece(planeG,kind,c,parallel+u,y,perpendicular+side*(depth/2+out),w,h,1,0,side===1?0:Math.PI,0,si);
   else piece(planeG,kind,c,perpendicular+side*(depth/2+out),y,parallel+u,w,h,1,0,side*Math.PI/2,0,si);
  }
  const tint=STORE_COLORS[i%STORE_COLORS.length];
  if(retail){
   stores++;
   const door=.83,windowW=(width-door-.18)/2,upgrade=Boolean(displays)&&descriptor.upgrade;
   if(upgrade)upgradedStores++;
   pbox("solid","#ded3bb",0,1.12,.075,width,2.02,.12);
   if(closed){
    if(upgrade){panel("display","#ffffff",0,1.08,.153,width-.20,1.87,storeShutterIndex(i));shutterPanels++;}
    else{panel("solid","#8b9991",0,1.08,.153,width-.20,1.87);
    for(let n=0;n<(opts.quality?17:9);n++)panel("solid","#56645c",0,.24+n*1.68/(opts.quality?17:9),.155,width-.22,.024);}
   }else{
    for(const s of [-1,1]){
     const u=s*(door*.5+.08+windowW*.5);
     panel("solid","#374642",u,1.17,.15,windowW,1.69);
     if(upgrade){panel("display","#ffffff",u,1.17,.155,windowW-.12,1.56,storeDisplayIndex(signKind,s));displayPanels++;displayKinds.add(signKind);}
     else panel("glass",s===1?"#70908a":"#9a9d83",u,1.17,.155,windowW-.12,1.56);
     pbox("solid","#dfd0b3",u,.355,.17,windowW+.06,.16,.14);
     panel("solid","#52645d",u,1.17,.156,.048,1.58);
     if(!upgrade&&(signKind===4||signKind===0))for(let n=0;n<3;n++)panel("solid",["#a0af7c","#b19c6a","#a76350"][n],u+(n-1)*windowW*.21,.66,.16,windowW*.18,.36);
    }
    panel("solid","#465651",0,1.16,.16,door,1.80);
    panel("glass","#748c82",0,1.38,.164,door-.14,1.20);
    pbox("solid","#b79a73",door*.32,.92,.18,.04,.23,.05);
   }
   pbox("solid",tint,0,2.26,.14,width+.22,.40,.18);
   if(atlas){panel("signs","#ffffff",0,2.26,.241,width-.08,.36,signKind);signCount++;}
   if(i%3!==0){
    // Sloped canvas canopy clears the head/vehicle and never adds a pillar.
    const stripes=opts.quality?9:5,w=(width+.27)/stripes;
    const angle=.12;
    for(let n=0;n<stripes;n++){
     const u=(n-(stripes-1)/2)*w,c=n%2?tint:"#d2bc92";
     if(alongX)box("solid",c,parallel+u,2.92,perpendicular+side*(depth/2+.50),w,.075,.96,side*angle);
     else box("solid",c,perpendicular+side*(depth/2+.50),2.92,parallel+u,.96,.075,w,0,0,-side*angle);
    }
    pbox("solid",tint,0,2.80,.98,width+.26,.19,.05);
   }
  }else if(span>=5&&facadeGap<4.8&&i%4===1){
   // Wall-hugging metal grille, not a standalone obstruction.
   const gateW=Math.min(2.35,span*.38),u=span*.18;
   pbox("solid","#706c5a",u,.64,.06,gateW,.12,.11);
   pbox("solid","#706c5a",u,1.38,.07,gateW,.08,.10);
   for(let n=0;n<=8;n++)pbox("solid","#68716a",u-gateW/2+n*gateW/8,.98,.07,.04,.86,.09);
   grilles++;
  }
  // Modest rooftop satellite dish and AC housing appear where occupied;
  // dimensions are small so the existing roof/collision footprint is unchanged.
  if(p.w>=6&&p.d>=6&&p.h>=5.5&&random()<.30){
   const x=p.x+p.w*.28,z=p.z+p.d*.23,y=ground+p.h+.24;
   piece(cylG,"solid","#8d8d7a",x,y+.26,z,.09,.53,.09);
   piece(dishG,"solid","#c6c2b4",x-.10,y+.56,z,.52,.12,.52,Math.PI*.43,random()-.5,0);
   piece(cylG,"solid","#777a72",x+.11,y+.70,z,.035,.28,.035,Math.PI*.18);
   dishes++;
  }
  if(p.h>5&&span>5&&random()<.16){
   pbox("solid","#c1c0b5",-span*.18,2.83,.105,.70,.46,.22);
   for(let k=0;k<4;k++)panel("solid","#797e76",-span*.18,2.72+k*.065,.219,.49,.018);
  }
 }
 let faces=0,drawCalls=0;const materialKinds=new Set<GroupName>(),tiles:{mesh:T.Mesh;bounds:T.Box3;faces:number}[]=[];
 for(const {kind,cellX,cellZ,parts} of batches.values()){
  if(!parts.length)continue;
  const merged=mergeGeometries(parts,false);parts.forEach(g=>g.dispose());if(!merged)continue;
  merged.computeBoundingBox();merged.computeBoundingSphere();const mesh=new T.Mesh(merged,mats[kind]);mesh.name="street props / "+kind+" / "+cellX+":"+cellZ;
  mesh.userData.urbanKind=kind;mesh.castShadow=kind==="solid"&&Boolean(opts.quality);mesh.receiveShadow=true;group.add(mesh);
  const count=merged.getAttribute("position").count/3;faces+=count;drawCalls++;materialKinds.add(kind);tiles.push({mesh,bounds:merged.boundingBox!,faces:count});
 }
 for(const k of Object.keys(mats) as GroupName[])if(!materialKinds.has(k))mats[k].dispose();
 function setVisibility(x:number,z:number,hd:boolean,top:boolean){
  let visibleTriangles=0,visibleBatches=0;
  const reveal=hd?100:75;
  for(const t of tiles){
   const dx=Math.max(t.bounds.min.x-x,0,x-t.bounds.max.x),dz=Math.max(t.bounds.min.z-z,0,z-t.bounds.max.z);
   t.mesh.visible=!top&&Math.hypot(dx,dz)<=reveal;
   if(t.mesh.visible){visibleTriangles+=t.faces;visibleBatches++}
  }
  return {visibleTriangles,visibleBatches}
 }
 for(const g of [...templates,boxRaw,planeRaw,cylRaw,dishRaw])g.dispose();
 return {group,textures:[atlas,displays].filter((v):v is T.Texture=>Boolean(v)),setVisibility,tiles,stats:{curbs,stores,dishes,grilles,signCount,faces,drawCalls,materialBatches:materialKinds.size,upgradedStores,displayPanels,shutterPanels,displayKinds:displayKinds.size}};
}
