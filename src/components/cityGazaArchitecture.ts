import * as T from "three";
import type {CityBuilding} from "../lib/city";
import {storefrontOpeningOverlap} from "../lib/cityStorefront";
import {doorwayWindowOverlap,type DoorClearance} from "../lib/cityDoorClearance";
import {createWindowAtlasPixels,windowStyle,windowAtlasUv,WINDOW_ATLAS_COUNT} from "../lib/cityWindowAtlas";
import {roofTankRibGeometry} from "./cityRoofTankRibs";

type BatchName="stone"|"concrete"|"solid"|"metal"|"glass";
type Rng=()=>number;
/** Stream the same non-indexed vertices into each cell/material buffer.
 * This avoids thousands of temporary cloned geometries and a second merge
 * over their attributes. Keep Float32 rounding and piece order identical. */
class ArchitectureBatch {
 private count=0;
 private positions=new Float32Array(256*3);
 private normals=new Float32Array(256*3);
 private colors=new Float32Array(256*3);
 private uvs=new Float32Array(256*2);
 private position=new T.Vector3();
 private normal=new T.Vector3();
 private normalMatrix=new T.Matrix3();
 private reserve(needed:number){
  if(needed<=this.positions.length/3)return;
  let size=this.positions.length/3;while(size<needed)size*=2;
  const grow=(old:Float32Array,length:number)=>{const next=new Float32Array(length);next.set(old);return next};
  this.positions=grow(this.positions,size*3);this.normals=grow(this.normals,size*3);
  this.colors=grow(this.colors,size*3);this.uvs=grow(this.uvs,size*2);
 }
 append(source:T.BufferGeometry,matrix:T.Matrix4,color:T.Color,batch:BatchName,w:number,h:number,d:number,windowTile:number){
  const position=source.getAttribute("position"),normal=source.getAttribute("normal"),uv=source.getAttribute("uv");
  this.reserve(this.count+position.count);this.normalMatrix.getNormalMatrix(matrix);
  for(let i=0;i<position.count;i++){
   const j=(this.count+i)*3,k=(this.count+i)*2;
   this.position.fromBufferAttribute(position,i).applyMatrix4(matrix);
   this.normal.fromBufferAttribute(normal,i).applyNormalMatrix(this.normalMatrix);
   this.positions[j]=this.position.x;this.positions[j+1]=this.position.y;this.positions[j+2]=this.position.z;
   this.normals[j]=this.normal.x;this.normals[j+1]=this.normal.y;this.normals[j+2]=this.normal.z;
   this.colors[j]=color.r;this.colors[j+1]=color.g;this.colors[j+2]=color.b;
   let u=uv.getX(i),v=uv.getY(i);
   if(batch==="stone"||batch==="concrete"){
    const sx=Math.abs(normal.getX(i))>.5?d:w,sy=Math.abs(normal.getY(i))>.5?d:h;
    u=u*sx/3;v=v*sy/3;
   }else if(batch==="glass"){[u,v]=windowAtlasUv(windowTile,u,v)}
   this.uvs[k]=u;this.uvs[k+1]=v;
  }
  this.count+=position.count;
 }
 finish(){
  const g=new T.BufferGeometry();
  g.setAttribute("position",new T.BufferAttribute(this.positions.slice(0,this.count*3),3));
  g.setAttribute("normal",new T.BufferAttribute(this.normals.slice(0,this.count*3),3));
  g.setAttribute("uv",new T.BufferAttribute(this.uvs.slice(0,this.count*2),2));
  g.setAttribute("color",new T.BufferAttribute(this.colors.slice(0,this.count*3),3));
  return g;
 }
}

function seeded(x:number,z:number):Rng {
 let s=(Math.imul(Math.round(x*10),73856093)^Math.imul(Math.round(z*10),19349663)^0x5f3461c3)>>>0;
 return ()=>{s=(Math.imul(s,1664525)+1013904223)>>>0;return s/4294967296};
}
function texture(stone:boolean){
 const size=128, data=new Uint8Array(size*size*4),rand=seeded(71,stone?2:47);
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){
  const row=Math.floor(y/16),mortar=stone&&(y%16===0||(x+row%2*16)%32===0);
  const patch=7*Math.sin(x*.09+y*.069)+5*Math.sin(y*.177-x*.04);
  const v=Math.round(Math.max(120,Math.min(255,221+patch+(rand()-.5)*32-(mortar?32:0))));
  const i=(y*size+x)*4;
  data[i]=v;data[i+1]=v;data[i+2]=v;data[i+3]=255;
 }
 const map=new T.DataTexture(data,size,size);
 map.colorSpace=T.SRGBColorSpace;map.wrapS=map.wrapT=T.RepeatWrapping;
 map.magFilter=T.LinearFilter;map.minFilter=T.LinearMipmapLinearFilter;
 map.generateMipmaps=true;map.needsUpdate=true;
 return map;
}
const limestone=["#d5c6ae","#cfbb9d","#bcad93","#e3d5be","#c7bca9","#d4c1a2"];
const plaster=["#c4b19e","#ddd0b4","#cbb8a4","#b7b9b1","#d8c5a2","#c7c1ae"];
const rail="#5e625d", shadow="#4e4b45", slab="#b5afa2", trim="#eadcc4", window="#748d90";
const ground=.115;
/** Raised front ring and four inward-facing reveals. One instanced geometry
 * shared across building tiles; vertices are original, not copied assets. */
function windowFrameGeometry(){
 const position:number[]=[],uv:number[]=[];
 const quad=(a:number[],b:number[],c:number[],d:number[])=>{position.push(...a,...b,...c,...a,...c,...d);uv.push(0,0,1,0,1,1,0,0,1,1,0,1)};
 const outer=[[-.5,-.5,.5],[.5,-.5,.5],[.5,.5,.5],[-.5,.5,.5]],inner=[[-.43,-.44,.5],[.43,-.44,.5],[.43,.44,.5],[-.43,.44,.5]];
 for(let i=0;i<4;i++){const j=(i+1)%4,a=outer[i],b=outer[j],c=inner[j],d=inner[i];quad(a,b,c,d);quad(d,c,[c[0],c[1],-.5],[d[0],d[1],-.5]);}
 const g=new T.BufferGeometry();g.setAttribute("position",new T.Float32BufferAttribute(position,3));g.setAttribute("uv",new T.Float32BufferAttribute(uv,2));g.computeVertexNormals();g.computeBoundingSphere();return g;
}

/**
 * Builds a stylized, regionally inspired residential streetscape, not a map
 * of actual homes. Damage is a fixed, quiet architectural condition, not a
 * player action/target or a recreation of an event. All added debris is
 * contained inside the supplied collision footprints.
 */
export function addGazaArchitecture(scene:T.Object3D,buildings:readonly CityBuilding[],options:{quality?:boolean;storefronts?:ReadonlyMap<CityBuilding,{face:number;width:number}>;entranceOpenings?:ReadonlyMap<CityBuilding,DoorClearance>}={}){
 const group=new T.Group();group.name="Gaza-inspired architecture";scene.add(group);
 const stoneMap=texture(true),concreteMap=texture(false);
 const glazing=createWindowAtlasPixels();
 function glazingTexture(data:Uint8Array<ArrayBuffer>,colorSpace:T.ColorSpace=T.SRGBColorSpace){
  const map=new T.DataTexture(data,glazing.width,glazing.height);map.colorSpace=colorSpace;
  map.wrapS=map.wrapT=T.ClampToEdgeWrapping;map.magFilter=T.LinearFilter;map.minFilter=T.LinearMipmapLinearFilter;
  map.generateMipmaps=true;map.needsUpdate=true;return map;
 }
 const glazingMap=glazingTexture(glazing.rgba),glazingEmission=glazingTexture(glazing.emission),glazingRoughness=glazingTexture(glazing.roughness,T.NoColorSpace);
 const windowMaterial=new T.MeshStandardMaterial({vertexColors:true,map:glazingMap,emissiveMap:glazingEmission,roughness:.55,metalness:.06,emissive:"#ffc995",emissiveIntensity:0});
 const materials:Record<BatchName,T.MeshStandardMaterial>={
  stone:new T.MeshStandardMaterial({vertexColors:true,map:stoneMap,roughness:1}),
  concrete:new T.MeshStandardMaterial({vertexColors:true,map:concreteMap,roughness:.96}),
  solid:new T.MeshStandardMaterial({vertexColors:true,roughness:.87}),
  metal:new T.MeshStandardMaterial({vertexColors:true,roughness:.72,metalness:.12}),
  glass:windowMaterial,
 };
 const pending=new Map<string,{batch:BatchName;cellX:number;cellZ:number;vertices:ArchitectureBatch}>();const cellSize=72;
 const windowFrames=new Map<string,{mat:T.Matrix4;color:T.Color}[]>(),tankDetails=new Map<string,{mat:T.Matrix4;color:T.Color}[]>();
 const frameGeometry=windowFrameGeometry(),frameMaterial=new T.MeshStandardMaterial({roughness:.72,metalness:.12});
 const tankGeometry=roofTankRibGeometry(),tankMaterial=new T.MeshStandardMaterial({roughness:.79,metalness:.04});
 const frameMatrix=new T.Matrix4(),framePos=new T.Vector3(),frameScale=new T.Vector3(),frameQuat=new T.Quaternion(),frameEuler=new T.Euler();
 function frameAt(px:number,y:number,pz:number,w:number,h:number,angle:number,tint:string){
  const key=Math.floor(px/cellSize)+":"+Math.floor(pz/cellSize);let list=windowFrames.get(key);if(!list){list=[];windowFrames.set(key,list)}
  frameMatrix.compose(framePos.set(px,y,pz),frameQuat.setFromEuler(frameEuler.set(0,angle,0)),frameScale.set(w,h,.072));
  list.push({mat:frameMatrix.clone(),color:new T.Color(tint)});
 }
 const matrix=new T.Matrix4(),pos=new T.Vector3(),scale=new T.Vector3(),quat=new T.Quaternion(),euler=new T.Euler(),color=new T.Color();
 const unitBox=new T.BoxGeometry(1,1,1),unitCylinder=new T.CylinderGeometry(.5,.5,1,10),unitPlane=new T.PlaneGeometry(1,1);
 const balconyLeaf=new T.IcosahedronGeometry(.5,0);
 const boxGeo=unitBox.toNonIndexed(), cylinderGeo=unitCylinder.toNonIndexed(), planeGeo=unitPlane.toNonIndexed();
 function piece(source:T.BufferGeometry,batch:BatchName,tint:string,x:number,y:number,z:number,w:number,h:number,d:number,rx=0,ry=0,rz=0,windowTile=0){
  if(Math.min(w,h,d)<=0)return;
  pos.set(x,y,z);scale.set(w,h,d);quat.setFromEuler(euler.set(rx,ry,rz));
  matrix.compose(pos,quat,scale);
  color.set(tint);
  const cellX=Math.floor(x/cellSize),cellZ=Math.floor(z/cellSize),key=`${cellX}:${cellZ}:${batch}`;let tile=pending.get(key);if(!tile){tile={batch,cellX,cellZ,vertices:new ArchitectureBatch()};pending.set(key,tile)}
  tile.vertices.append(source,matrix,color,batch,w,h,d,windowTile);

 }
 const box=(batch:BatchName,tint:string,x:number,y:number,z:number,w:number,h:number,d:number,rx=0,ry=0,rz=0)=>piece(boxGeo,batch,tint,x,y,z,w,h,d,rx,ry,rz);
 const tank=(tint:string,x:number,y:number,z:number,r:number,h:number)=>piece(cylinderGeo,"solid",tint,x,y,z,r*2,h,r*2);
 function tankDetail(tint:string,x:number,y:number,z:number,r:number,h:number){
  const key=Math.floor(x/cellSize)+":"+Math.floor(z/cellSize);let list=tankDetails.get(key);if(!list){list=[];tankDetails.set(key,list)}
  frameMatrix.compose(framePos.set(x,y,z),frameQuat.identity(),frameScale.set(r*2,h,r*2));
  list.push({mat:frameMatrix.clone(),color:new T.Color(tint).multiplyScalar(.86)});
 }
 const solid=(c:string,x:number,y:number,z:number,w:number,h:number,d:number)=>box("solid",c,x,y,z,w,h,d);
 let damagedCount=0,windowsCount=0,retailOpenings=0,balconyPlanters=0,balconyFabric=0,entryWindowClears=0,entryLegacyClears=0;const windowStyleCounts=new Array<number>(WINDOW_ATLAS_COUNT).fill(0);
 for(const [index,p] of buildings.entries()){
  const rand=seeded(p.x,p.z),int=(n:number)=>Math.floor(rand()*n);
  const masonry=rand()>.43,batch=masonry?"stone":"concrete";
  const tone=(masonry?limestone:plaster)[int(limestone.length)];
  const h=p.h,w=p.w,d=p.d,x=p.x,z=p.z;
  // Open, damaged upper floor and scattered stone; not interactive and
  // never used for landmarks, rewards, objectives, or obstruction mechanics.
  const floors=Math.max(1,Math.round(h/2.65)),floorH=h/floors;
  const damaged=p.damaged===true&&floors>1;
  solid("#bba995",x,ground+.10,z,w-.04,.20,d-.04);
  if(damaged){
   damagedCount++;
   // Several open upper storeys and uneven surviving masonry, as seen in
   // the visual references. All parts remain static and inside the footprint.
   const intact=Math.max(1,Math.floor(floors*.40)),lower=intact*floorH;
   box(batch,tone,x,ground+lower/2,z,w,lower,d);
   for(let level=intact;level<floors;level++){
    const y=ground+level*floorH;
    const width=w*(level===floors-1?.57:.90),depth=d*(level===floors-1?.65:.91);
    box("concrete",slab,x-w*.08,y,z-d*.10,width,.24,depth,0,0,level===floors-1?.045:0);
    for(const side of [-1,1])for(const back of [-1,1]){
     if(level===floors-1&&side===1&&back===1)continue;
     const ch=floorH*(.56+rand()*.39);
     box("concrete","#9c968e",x+side*(w/2-.37),y+ch/2,z+back*(d/2-.37),.48,ch,.46);
    }
    // A damaged facade is visibly open from several viewpoints.
    for(const side of [-1,1]){
     const rem=floorH*(.35+rand()*.42);
     box(batch,tone,x+side*(w/2-.16),y+rem/2,z-d*.28,.32,rem,d*.31,0,0,side*.04);
    }
    box(batch,tone,x-w*.21,y+floorH*.27,z+d/2-.16,w*.36,floorH*.54,.32,0,0,.07);
    for(let j=0;j<16;j++){
     const rw=.27+rand()*1.12,rh=.12+rand()*.38,rd=.26+rand()*.9;
     const px=x-w*.08+(rand()-.5)*Math.max(1,width-1.5),pz=z-d*.10+(rand()-.5)*Math.max(1,depth-1.5);
     box("concrete",limestone[int(limestone.length)],px,y+.16+rh/2,pz,rw,rh,rd,rand()*.52,rand()*3.14,rand()*.4);
    }
   }
   // Large broken slabs lean against the surviving ground-level shell.
   for(const side of [-1,1]){
    box("concrete","#969189",x+side*w*.32,ground+.65,z+d*.34,w*.30,.31,d*.30,.20,side*.22,.43*side);
    for(let j=0;j<18;j++){
     const px=x+side*(w*.5+.14+rand()*.62),pz=z+(rand()-.5)*(d-.8);
     const rw=.18+rand()*.63,rh=.13+rand()*.4,rd=.20+rand()*.63;
     box("concrete",limestone[int(limestone.length)],px,ground+rh*.45,pz,rw,rh,rd,rand()*.5,rand()*3.14,rand()*.5);
    }
   }
  }else{
   box(batch,tone,x,ground+h/2,z,w,h,d);
   // Flat concrete roof, low rendered parapet walls, corner piers.
   solid(slab,x,ground+h+.09,z,w+.08,.18,d+.08);
   for(const side of [-1,1]){
    solid(tone,x+side*(w/2-.10),ground+h+.42,z,.20,.56,d);
    solid(trim,x+side*(w/2-.10),ground+h+.72,z,.25,.08,d);
    solid(tone,x,ground+h+.42,z+side*(d/2-.10),w-.35,.56,.20);
    solid(trim,x,ground+h+.72,z+side*(d/2-.10),w,.08,.25);
   }
   // Stair-room with little awning, one or two domestic water tanks.
   const roomW=Math.min(2,w*.34),roomD=Math.min(1.8,d*.35);
   box(batch,tone,x-w*.23,ground+h+.70,z+d*.23,roomW,1.24,roomD);
   solid(slab,x-w*.23,ground+h+1.36,z+d*.23,roomW+.14,.13,roomD+.14);
   box("solid",shadow,x-w*.23,ground+h+.71,z+d*.23+roomD/2+.01,.63,.94,.06);
   const count=w>7&&rand()>.35?2:1;
   for(let i=0;i<count;i++){
    const tx=x+w*.22-i*Math.min(.9,w*.17),tz=z-d*.22,r=Math.min(.43,w*.11),th=.90;
    solid(slab,tx,ground+h+.23,tz,r*2+.12,.19,r*2+.12);
    const tankTone=i%2?"#bcb6a0":(index%3?"#414b47":"#d8d5c5");tank(tankTone,tx,ground+h+.32+th/2,tz,r,th);tankDetail(tankTone,tx,ground+h+.32+th/2,tz,r,th);
    tank("#b8b6aa",tx,ground+h+.32+th+.03,tz,r*.92,.08);
   }
  }
  const levels=damaged?Math.max(1,Math.floor(floors*.40)):floors;
  // Structural slab bands and exposed patchy stone/render on exterior walls.
  for(let level=1;level<levels;level++){
   const y=ground+floorH*level;
   for(const side of [-1,1]){
    solid(slab,x,y,z+side*d/2,w,.15,.09);
    solid(slab,x+side*w/2,y,z,.09,.15,d);
   }
  }
  // Transform local face coordinates into world positions. Each face uses an
  // independent window rhythm; shaded windows sit just behind the frame.
  for(const face of [0,1,2,3]){
   const alongX=face<2,side=face%2?1:-1;
   const span=alongX?w:d;
   const dep=alongX?d:w;
   const across=alongX?x:z,perp=alongX?z:x;
   function patch(category:BatchName,c:string,u:number,y:number,offset:number,width:number,height:number,depth:number,windowTile=0){
    // Shaded frame, glass and surface stains are shallow textured planes,
    // not six-sided boxes: keep balconies volumetric without heavy window meshes.
    if(category==="glass"||c===shadow||depth<.05){
     if(alongX)piece(planeGeo,category,c,across+u,y,perp+side*(dep/2+offset),width,height,1,0,side===1?0:Math.PI,0,windowTile);
     else piece(planeGeo,category,c,perp+side*(dep/2+offset),y,across+u,width,height,1,0,side*Math.PI/2,0,windowTile);
    }else if(alongX)box(category,c,across+u,y,perp+side*(dep/2+offset),width,height,depth);
    else box(category,c,perp+side*(dep/2+offset),y,across+u,depth,height,width);
   }
   const bays=Math.min(options.quality?5:3,Math.max(1,Math.floor(span/2.0)));
   const bay=span/(bays+0.4),ww=Math.min(1.16,bay*.6),wh=Math.min(1.38,floorH*.51);
   for(let i=0;i<bays;i++){
    const u=(i-(bays-1)/2)*bay;
    for(let level=0;level<levels;level++){
     const y=ground+floorH*(level+.58);
     const opening=options.storefronts?.get(p),overlap=storefrontOpeningOverlap(face,level,u,ww+.22,opening),entrance=options.entranceOpenings?.get(p);
     if(level===0&&i===Math.floor(bays/2)&&face===1){
      if(overlap){retailOpenings++;continue;}
      // A safe numbered entrance replaces the former decorative generic door.
      // Remove the orphan panel rather than advertise another non-enterable door.
      if(entrance){entryLegacyClears++;continue;}
      const dh=Math.min(2.02,floorH*.88);
      patch("solid",trim,u,ground+dh*.50,.02,Math.min(1.24,bay*.73),dh,.04);
      patch("solid","#5e625d",u,ground+dh*.48,.055,Math.min(1.02,bay*.61),dh*.90,.05);
      continue;
     }
     if(overlap){retailOpenings++;if(rand()>.83)rand();continue;}
     // Reserve the entire actual door/header width. Skip glass, frame, sill
     // and optional stain together, preserving the old RNG draw for other bays.
     if(doorwayWindowOverlap(face,level,u,ww+.22,entrance)){entryWindowClears++;if(rand()>.83)rand();continue;}
     windowsCount++;
     patch("solid",shadow,u,y,.025,ww+.14,wh+.14,.07);
     const style=windowStyle(p,face,i,level);windowStyleCounts[style]++;
     patch("glass",style===0?window:"#ffffff",u,y,.072,ww-.09,wh-.10,.035,style);
     // Protected plain windows remain exactly the old appearance. Intact
     // glazed facades gain a physically raised rim only in HD. No obstacle.
     if(style!==0){
      const tint=style%3===0?"#aaa293":"#535c59",offset=.103;
      if(alongX)frameAt(across+u,y,perp+side*(dep/2+offset),ww+.11,wh+.11,side===1?0:Math.PI,tint);
      else frameAt(perp+side*(dep/2+offset),y,across+u,ww+.11,wh+.11,side*Math.PI/2,tint);
     }
     patch("solid",trim,u,y-wh/2-.035,.12,ww+.22,.13,.18);
     if(options.quality){
      patch("metal",rail,u,y,.105,.075,wh,.035);
      patch("metal",rail,u,y,.105,ww,.045,.035);
     }
     // Weathered plaster rectangle under an occasional window.
     if(rand()>.83)patch("concrete","#a99d8b",u,y-wh*.76,.026,ww*.76,.18+rand()*.24,.022);
    }
   }
   if(!damaged&&levels>=2&&span>=6&&(face===1||face===3&&index%3===0)){
    const level=levels>2?1+index%(levels-1):1,yy=ground+floorH*level+.08,bw=Math.min(span*.72,5.2);
    // Real balcony depth is held above pedestrian head height so the
    // underlying collision rectangle can be reused.
    patch("concrete",slab,0,yy,.43,bw,.17,.86);
    patch("metal",rail,0,yy+.89,.82,bw,.075,.065);
    patch("metal",rail,0,yy+.20,.82,bw,.055,.065);
    const bars=Math.ceil(bw/(options.quality?.48:.95));
    for(let j=0;j<=bars;j++){
     const u=-bw/2+j*bw/bars;
     patch("metal",rail,u,yy+.52,.82,.045,.74,.055);
    }
    for(const u of [-bw/2,bw/2]){
     patch("solid",slab,u,yy+.37,.41,.10,.51,.82);
    }
    // Everyday touches on intact fictional balcony slabs only. Use the
    // existing solid tile material; no new ground obstacle or asset request.
    const planterColors=["#ad7956","#8c8060","#b5a28a"];
    const plantSide=(index+face)%2?1:-1;
    const planterU=plantSide*(bw*.5-.38);
    if(face===1||(index+face)%5!==4){
     patch("solid",planterColors[index%3],planterU,yy+.23,.40,.36,.29,.32);
     patch("solid","#b8a18a",planterU,yy+.38,.40,.40,.055,.35);
     for(const [j,shift] of [-.12,0,.12].entries()){
      const u=planterU+shift,y=yy+.48+(j===1?.10:0),offset=.40+(j-1)*.038;
      const tint=["#576d43","#778b56","#405e46"][(index+j)%3];
      if(alongX)piece(balconyLeaf,"solid",tint,across+u,y,perp+side*(dep/2+offset),.28,.42,.28,0,index*.35+j*.6,0);
      else piece(balconyLeaf,"solid",tint,perp+side*(dep/2+offset),y,across+u,.28,.42,.28,0,index*.35+j*.6,0);
     }
     balconyPlanters++;
    }
    if((index+face)%4===0){
     const u=-plantSide*(bw*.5-.52),fabric=["#c5b89e","#8d9d89","#b38e76"][index%3];
     // A small folded piece of cloth on the existing railing; no flag or
     // decorative sign connected to real people/addresses.
     patch("solid",fabric,u,yy+.65,.855,.49,.40,.026);
     patch("solid","#d3c4a7",u,yy+.82,.858,.49,.035,.026);
     balconyFabric++;
    }
    // A fabric awning is kept occasional, not a generic high-rise motif.
    if(index%4===0){
     patch("solid","#9d6e56",0,yy+1.9,.48,bw*.88,.08,.78);
     patch("solid","#c6b49b",0,yy+1.85,.84,bw*.88,.13,.05);
    }
   }
  }
 }
 let faces=0,batches=0;
 const tiles=new Map<string,T.Group>();
 for(const tile of pending.values()){
  const geometry=tile.vertices.finish();
  geometry.computeBoundingSphere();geometry.computeBoundingBox();const key=`${tile.cellX}:${tile.cellZ}`;let holder=tiles.get(key);
  if(!holder){holder=new T.Group();holder.name="architecture tile / "+key;holder.userData.centerX=(tile.cellX+.5)*cellSize;holder.userData.centerZ=(tile.cellZ+.5)*cellSize;group.add(holder);tiles.set(key,holder)}
  const mesh=new T.Mesh(geometry,materials[tile.batch]);mesh.name="architecture / "+tile.batch;mesh.castShadow=tile.batch!=="glass";mesh.receiveShadow=true;holder.add(mesh);
  faces+=geometry.getAttribute("position").count/3;batches++;
 }
 const frameMeshes:T.InstancedMesh[]=[];let frameCount=0;
 for(const [key,frames] of windowFrames){
  // All these windows have a glass batch; guard against any malformed tile.
  const holder=tiles.get(key);if(!holder||!frames.length)continue;
  const mesh=new T.InstancedMesh(frameGeometry,frameMaterial,frames.length);mesh.name="architecture / window-frame";
  frames.forEach((frame,i)=>{mesh.setMatrixAt(i,frame.mat);mesh.setColorAt(i,frame.color)});
  mesh.instanceMatrix.needsUpdate=true;if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true;
  mesh.computeBoundingSphere();mesh.castShadow=false;mesh.receiveShadow=true;holder.add(mesh);frameMeshes.push(mesh);frameCount+=frames.length;
 }
 const tankMeshes:T.InstancedMesh[]=[];let tankCount=0;
 for(const [key,tanks] of tankDetails){
  const holder=tiles.get(key);if(!holder||!tanks.length)continue;
  const mesh=new T.InstancedMesh(tankGeometry,tankMaterial,tanks.length);mesh.name="architecture / roof-tank-rib";
  tanks.forEach((v,i)=>{mesh.setMatrixAt(i,v.mat);mesh.setColorAt(i,v.color)});
  mesh.instanceMatrix.needsUpdate=true;if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true;
  mesh.computeBoundingSphere();mesh.castShadow=false;mesh.receiveShadow=true;holder.add(mesh);tankMeshes.push(mesh);tankCount+=tanks.length;
 }
 const tankTriangles=tankCount*(tankGeometry.index?.count??tankGeometry.attributes.position.count)/3;
 function setWindowDetail(hd:boolean){
  const map=hd?glazingRoughness:null;
  if(windowMaterial.roughnessMap!==map){windowMaterial.roughnessMap=map;windowMaterial.roughness=hd?1:.55;windowMaterial.needsUpdate=true}
  for(const mesh of frameMeshes)mesh.visible=hd;for(const mesh of tankMeshes)mesh.visible=hd;
 }
 setWindowDetail(Boolean(options.quality));if(!frameMeshes.length){frameGeometry.dispose();frameMaterial.dispose()}if(!tankMeshes.length){tankGeometry.dispose();tankMaterial.dispose()}
 balconyLeaf.dispose();boxGeo.dispose();cylinderGeo.dispose();planeGeo.dispose();unitBox.dispose();unitCylinder.dispose();unitPlane.dispose();
 return {group,windowMaterial,setWindowDetail,frameMeshes,tankMeshes,materials,tiles:[...tiles.values()],textures:[stoneMap,concreteMap,glazingMap,glazingEmission,glazingRoughness],stats:{frameCount,frameBatches:frameMeshes.length,frameTriangles:frameCount*16,tankCount,tankDetailBatches:tankMeshes.length,tankDetailTriangles:tankTriangles,buildings:buildings.length,damagedCount,windowsCount,retailOpenings,balconyPlanters,balconyFabric,batches,faces,windowStyleCounts,...(options.entranceOpenings?{entryWindowClears,entryLegacyClears}:{})}};
}
