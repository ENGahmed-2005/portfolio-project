import * as T from "three";
import {mergeGeometries} from "three/addons/utils/BufferGeometryUtils.js";
import type {CityBuilding} from "@/lib/city";

type BatchName="stone"|"concrete"|"solid"|"metal"|"glass";
type Rng=()=>number;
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

/**
 * Builds a stylized, regionally inspired residential streetscape, not a map
 * of actual homes. Damage is a fixed, quiet architectural condition, not a
 * player action/target or a recreation of an event. All added debris is
 * contained inside the supplied collision footprints.
 */
export function addGazaArchitecture(scene:T.Object3D,buildings:readonly CityBuilding[],options:{quality?:boolean}={}){
 const group=new T.Group();group.name="Gaza-inspired architecture";scene.add(group);
 const stoneMap=texture(true),concreteMap=texture(false);
 const windowMaterial=new T.MeshStandardMaterial({vertexColors:true,roughness:.55,metalness:.06,emissive:"#ffc995",emissiveIntensity:0});
 const materials:Record<BatchName,T.MeshStandardMaterial>={
  stone:new T.MeshStandardMaterial({vertexColors:true,map:stoneMap,roughness:1}),
  concrete:new T.MeshStandardMaterial({vertexColors:true,map:concreteMap,roughness:.96}),
  solid:new T.MeshStandardMaterial({vertexColors:true,roughness:.87}),
  metal:new T.MeshStandardMaterial({vertexColors:true,roughness:.72,metalness:.12}),
  glass:windowMaterial,
 };
 const pending:Record<BatchName,T.BufferGeometry[]>={stone:[],concrete:[],solid:[],metal:[],glass:[]};
 const matrix=new T.Matrix4(),pos=new T.Vector3(),scale=new T.Vector3(),quat=new T.Quaternion(),euler=new T.Euler(),color=new T.Color();
 const unitBox=new T.BoxGeometry(1,1,1),unitCylinder=new T.CylinderGeometry(.5,.5,1,10),unitPlane=new T.PlaneGeometry(1,1);
 const boxGeo=unitBox.toNonIndexed(), cylinderGeo=unitCylinder.toNonIndexed(), planeGeo=unitPlane.toNonIndexed();
 function piece(source:T.BufferGeometry,batch:BatchName,tint:string,x:number,y:number,z:number,w:number,h:number,d:number,rx=0,ry=0,rz=0){
  if(Math.min(w,h,d)<=0)return;
  pos.set(x,y,z);scale.set(w,h,d);quat.setFromEuler(euler.set(rx,ry,rz));
  matrix.compose(pos,quat,scale);
  const g=source.clone().applyMatrix4(matrix),count=g.getAttribute("position").count;
  const colors=new Float32Array(count*3);color.set(tint);
  for(let i=0;i<count;i++){colors[i*3]=color.r;colors[i*3+1]=color.g;colors[i*3+2]=color.b;}
  g.setAttribute("color",new T.BufferAttribute(colors,3));
  // Physical masonry scale varies with the face dimensions, not building count.
  if(batch==="stone"||batch==="concrete"){
   const uv=g.getAttribute("uv"),normal=source.getAttribute("normal");
   for(let i=0;i<count;i++){
    const nx=Math.abs(normal.getX(i)),ny=Math.abs(normal.getY(i));
    const sx=nx>.5?d:w,sy=ny>.5?d:h;
    uv.setXY(i,uv.getX(i)*sx/3,uv.getY(i)*sy/3);
   }
  }
  pending[batch].push(g);
 }
 const box=(batch:BatchName,tint:string,x:number,y:number,z:number,w:number,h:number,d:number,rx=0,ry=0,rz=0)=>piece(boxGeo,batch,tint,x,y,z,w,h,d,rx,ry,rz);
 const tank=(tint:string,x:number,y:number,z:number,r:number,h:number)=>piece(cylinderGeo,"solid",tint,x,y,z,r*2,h,r*2);
 const solid=(c:string,x:number,y:number,z:number,w:number,h:number,d:number)=>box("solid",c,x,y,z,w,h,d);
 let damagedCount=0,windowsCount=0;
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
   const lower=h-floorH;
   box(batch,tone,x,ground+lower/2,z,w,lower,d);
   box("concrete",slab,x,ground+lower,z,w,.22,d);
   // Standing portions of a damaged upper shell, no animated collapse.
   for(const side of [-1,1]){
    const rem=floorH*(.55+rand()*.32);
    box(batch,tone,x+side*(w/2-.18),ground+lower+rem/2,z-.25*d,.36,rem,d*.50);
    box("concrete","#b2aaa0",x+side*(w*.40),ground+lower+floorH*.40,z+d*.34,.35,floorH*.8,.34);
   }
   box(batch,tone,x,ground+lower+floorH*.30,z-d/2+.17,w*.78,floorH*.6,.34);
   box("concrete",slab,x-w*.24,ground+lower+floorH*.86,z-d*.20,w*.5,.20,d*.45,0,0,.06);
   for(let j=0;j<11;j++){
    const rw=.22+rand()*.69,rh=.10+rand()*.24,rd=.18+rand()*.52;
    const px=x+(rand()-.5)*(w-2),pz=z+(rand()-.5)*(d-2);
    box("concrete",limestone[int(limestone.length)],px,ground+lower+.18+rh/2,pz,rw,rh,rd,rand()*.28,rand()*3.14,rand()*.26);
   }
   // Near the wall, inside the obstacle footprint.
   for(let j=0;j<6;j++){
    const px=x+(rand()-.5)*(w-1.4),pz=z+d*.43;
    box("concrete","#afa291",px,ground+.14,pz,.22+rand()*.38,.18,.18+rand()*.21,0,rand()*1.4,.08);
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
    tank(i%2?"#bcb6a0":(index%3?"#414b47":"#d8d5c5"),tx,ground+h+.32+th/2,tz,r,th);
    tank("#b8b6aa",tx,ground+h+.32+th+.03,tz,r*.92,.08);
   }
  }
  const levels=damaged?floors-1:floors;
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
   function patch(category:BatchName,c:string,u:number,y:number,offset:number,width:number,height:number,depth:number){
    // Shaded frame, glass and surface stains are shallow textured planes,
    // not six-sided boxes: keep balconies volumetric without heavy window meshes.
    if(category==="glass"||c===shadow||depth<.05){
     if(alongX)piece(planeGeo,category,c,across+u,y,perp+side*(dep/2+offset),width,height,1,0,side===1?0:Math.PI);
     else piece(planeGeo,category,c,perp+side*(dep/2+offset),y,across+u,width,height,1,0,side*Math.PI/2);
    }else if(alongX)box(category,c,across+u,y,perp+side*(dep/2+offset),width,height,depth);
    else box(category,c,perp+side*(dep/2+offset),y,across+u,depth,height,width);
   }
   const bays=Math.min(options.quality?5:3,Math.max(1,Math.floor(span/2.0)));
   const bay=span/(bays+0.4),ww=Math.min(1.16,bay*.6),wh=Math.min(1.38,floorH*.51);
   for(let i=0;i<bays;i++){
    const u=(i-(bays-1)/2)*bay;
    for(let level=0;level<levels;level++){
     const y=ground+floorH*(level+.58);
     if(level===0&&i===Math.floor(bays/2)&&face===1){
      const dh=Math.min(2.02,floorH*.88);
      patch("solid",trim,u,ground+dh*.50,.02,Math.min(1.24,bay*.73),dh,.04);
      patch("solid","#5e625d",u,ground+dh*.48,.055,Math.min(1.02,bay*.61),dh*.90,.05);
      continue;
     }
     windowsCount++;
     patch("solid",shadow,u,y,.025,ww+.14,wh+.14,.07);
     patch("glass",window,u,y,.072,ww-.09,wh-.10,.035);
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
    // A fabric awning is kept occasional, not a generic high-rise motif.
    if(index%4===0){
     patch("solid","#9d6e56",0,yy+1.9,.48,bw*.88,.08,.78);
     patch("solid","#c6b49b",0,yy+1.85,.84,bw*.88,.13,.05);
    }
   }
  }
 }
 let faces=0,batches=0;
 for(const key of Object.keys(pending) as BatchName[]){
  const parts=pending[key];
  if(parts.length===0)continue;
  const merged=mergeGeometries(parts,false);
  for(const p of parts)p.dispose();
  if(!merged)continue;
  const mesh=new T.Mesh(merged,materials[key]);mesh.name="architecture / "+key;
  mesh.castShadow=key!=="glass";mesh.receiveShadow=true;group.add(mesh);
  faces+=merged.getAttribute("position").count/3;batches++;
 }
 boxGeo.dispose();cylinderGeo.dispose();planeGeo.dispose();unitBox.dispose();unitCylinder.dispose();unitPlane.dispose();
 return {group,windowMaterial,textures:[stoneMap,concreteMap],stats:{buildings:buildings.length,damagedCount,windowsCount,batches,faces}};
}
