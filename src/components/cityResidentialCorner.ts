import * as T from "three";
import {mergeGeometries} from "three/addons/utils/BufferGeometryUtils.js";
import type {CityBuilding} from "@/lib/city";

/** Two fictional homes across the avenue, replacing (not adding to) existing
 * procedural footprints. All details remain within their existing collision
 * envelopes; city data and map/camera bounds remain untouched. */
export const residentialCornerIds=[{x:15,z:67},{x:35,z:65}] as const;
export function isResidentialCorner(p:Pick<CityBuilding,"x"|"z">){return residentialCornerIds.some(o=>Math.abs(o.x-p.x)<.02&&Math.abs(o.z-p.z)<.02);}
type Batch="stone"|"plaster"|"solid"|"metal"|"glass"|"fabric"|"foliage";
type Spec={x:number;z:number;w:number;d:number;h:number;variant:number};
const specs:Spec[]=[{x:15,z:67,w:11,d:12,h:8.5,variant:0},{x:35,z:65,w:9,d:9,h:9,variant:1}];
function seeded(seed=123132){let s=seed>>>0;return()=>{s=(Math.imul(s,1664525)+1013904223)>>>0;return s/4294967296};}
function stoneAtlas(){
 if(typeof document==="undefined")return null;
 const c=document.createElement("canvas");c.width=256;c.height=256;
 const ctx=c.getContext("2d");if(!ctx)return null;
 const rng=seeded(),rowH=25.6;
 ctx.fillStyle="#aaa69d";ctx.fillRect(0,0,256,256);
 // Irregular running bond, chipped corners, faint chisel strokes. Neutral
 // luminance atlas tint is applied per building, never a photo/reference.
 for(let r=0;r<10;r++){
  let x=-((r%2)*34.5),y=r*rowH;
  let k=0;
  while(x<256){
   const width=42+rng()*38,hh=rowH-1.6,base=204+Math.floor(rng()*31);
   ctx.fillStyle="rgb("+base+","+base+","+base+")";
   ctx.beginPath();ctx.moveTo(x+1.1,y+1.1);ctx.lineTo(x+width-.9,y+.9+rng()*.9);ctx.lineTo(x+width-1.0,y+hh-.5);ctx.lineTo(x+2.4,y+hh);ctx.closePath();ctx.fill();
   ctx.fillStyle="#ffffff25";ctx.fillRect(x+3,y+2,Math.max(0,width-6),2.4);
   ctx.fillStyle="#302a2b18";ctx.fillRect(x+2,y+hh-2.4,Math.max(0,width-4),1.7);
   for(let i=0;i<12;i++){
    const xx=x+4+rng()*Math.max(width-7,1),yy=y+5+rng()*(hh-8),value=rng()>.5?"#ffffff25":"#4c453b19";
    ctx.fillStyle=value;ctx.fillRect(xx,yy,1.1+rng()*3.3,.75+rng()*1.1);
   }
   x+=width;k++;if(k>12)break;
  }
 }
 // Weathering and tiny pitting kept subtle; no obvious repeating graffiti.
 for(let i=0;i<2200;i++){ctx.fillStyle=i%2?"#ffffff11":"#4b433912";ctx.fillRect(rng()*256,rng()*256,.6+rng()*.9,.6);}
 const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=2;return t;
}
type Side="west"|"east"|"north"|"south";
export function addCityResidentialCorner(scene:T.Object3D,options:{quality?:boolean}={}){
 const group=new T.Group();group.name="Residential corner / two courtyard homes";scene.add(group);
 const atlas=stoneAtlas(),mats:Record<Batch,T.MeshStandardMaterial>={
  stone:new T.MeshStandardMaterial({vertexColors:true,map:atlas,roughness:.98}),
  plaster:new T.MeshStandardMaterial({vertexColors:true,roughness:.91}),
  solid:new T.MeshStandardMaterial({vertexColors:true,roughness:.86}),
  metal:new T.MeshStandardMaterial({vertexColors:true,roughness:.76,metalness:.13}),
  glass:new T.MeshStandardMaterial({vertexColors:true,roughness:.42,metalness:.04,emissive:"#f2cc8f",emissiveIntensity:0}),
  fabric:new T.MeshStandardMaterial({vertexColors:true,roughness:1,side:T.DoubleSide}),
  foliage:new T.MeshStandardMaterial({vertexColors:true,roughness:1}),
 };
 const batches:Record<Batch,T.BufferGeometry[]>={stone:[],plaster:[],solid:[],metal:[],glass:[],fabric:[],foliage:[]};
 const rng=seeded(8329),raw=[new T.BoxGeometry(1,1,1),new T.CylinderGeometry(.5,.44,1,10),new T.IcosahedronGeometry(.5,0)];
 const [cube,cyl,leaf]=raw.map(g=>g.index?g.toNonIndexed():g.clone());
 const m=new T.Matrix4(),p=new T.Vector3(),s=new T.Vector3(),q=new T.Quaternion(),e=new T.Euler(),tint=new T.Color();
 function paint(g:T.BufferGeometry,b:Batch,c:string,variation=0){const n=g.getAttribute("position").count,a=new Float32Array(n*3);tint.set(c);for(let i=0;i<n;i+=3){const f=1+(rng()-.5)*variation;for(let k=i;k<Math.min(i+3,n);k++){a[k*3]=tint.r*f;a[k*3+1]=tint.g*f;a[k*3+2]=tint.b*f;}}g.setAttribute("color",new T.BufferAttribute(a,3));batches[b].push(g);}
 function add(g:T.BufferGeometry,b:Batch,c:string,x:number,y:number,z:number,w:number,h:number,d:number,rx=0,ry=0,rz=0,variation=0){
  const geom=g.clone();if(b==="stone"){
   const n=geom.getAttribute("normal"),uv=geom.getAttribute("uv");
   for(let j=0;j<uv.count;j++){const sf=Math.abs(n.getX(j))>.5?d:w,tf=Math.abs(n.getY(j))>.5?d:h;uv.setXY(j,uv.getX(j)*sf/2.35+x*.083+z*.061,uv.getY(j)*tf/2.35+y*.081);}
  }
  m.compose(p.set(x,y,z),q.setFromEuler(e.set(rx,ry,rz)),s.set(w,h,d));geom.applyMatrix4(m);paint(geom,b,c,variation);
 }
 const box=(b:Batch,c:string,x:number,y:number,z:number,w:number,h:number,d:number,ry=0)=>add(cube,b,c,x,y,z,w,h,d,0,ry);
 function beam(b:Batch,c:string,a:number[],v:number[],w:number,d=w,g=cube){
  const first=new T.Vector3(...a),last=new T.Vector3(...v),dir=last.clone().sub(first);m.compose(p.copy(first).add(last).multiplyScalar(.5),q.setFromUnitVectors(new T.Vector3(0,1,0),dir.clone().normalize()),s.set(w,dir.length(),d));paint(g.clone().applyMatrix4(m),b,c,.03);
 }
 // Facade-local coordinates: along is horizontal, out is measured from the
 // inset structural wall. Balconies, trim and awnings fit the outer envelope.
 function front(b:Spec,side:Side){
  const inset=side==="west"||side==="east"?.78:.50;
  const nx=side==="west"?-1:side==="east"?1:0,nz=side==="north"?-1:side==="south"?1:0;
  const faceX=b.x+nx*(b.w/2-inset),faceZ=b.z+nz*(b.d/2-inset);
  const at=(u:number,y:number,o:number):[number,number,number]=>[faceX+u*nz+nx*o,y,faceZ-u*nx+nz*o];
  function rect(batch:Batch,c:string,u:number,y:number,o:number,width:number,h:number,depth:number){
   const [x,Y,z]=at(u,y,o);box(batch,c,x,Y,z,nx===0?width:depth,h,nx===0?depth:width);
  }
  return {at,rect,nx,nz,inset,width:nx===0?b.w-1.56:b.d-1};
 }
 const base=.11;
 for(const b of specs){
  const v=b.variant,stone=v?"#d2b9a1":"#e2d0b0",plaster=v?"#c1c7b0":"#decbb0",trim=v?"#e6ded0":"#f0dfbe",shutter=v?"#657e77":"#788c6c",rail=v?"#596b62":"#6d6a54";
  const bodyHeight=v?6.45:6.65;
  const BW=b.w-1.56,BD=b.d-1;
  box("solid","#a89b87",b.x,.20,b.z,b.w-.12,.18,b.d-.12);
  // A darker lower plinth, two textured elevations, and a plaster upper
  // level broken by a recessed rooftop apartment/terrace.
  box("stone",v?"#bfa990":"#d4c2a5",b.x,base+1.26,b.z,BW,2.52,BD);
  box("stone",stone,b.x,base+4.22,b.z,BW,3.45,BD);
  box("plaster",plaster,b.x,base+6.26,b.z,BW,.66,BD);
  box("solid",trim,b.x,base+bodyHeight,b.z,BW+.10,.19,BD+.10);
  // Architectural floor bands; no repetitive tower extrusion.
  for(const y of [2.57,4.78,6.13])box("solid",v?"#d9d0ba":"#e0ccb0",b.x,y,b.z,BW+.12,.09,BD+.12);
  // Off-center penthouse over roof creates an L-shaped outdoor terrace.
  const annexW=BW*(v?.64:.58),annexD=BD*(v?.69:.53),ax=b.x+(v?.52:-.65),az=b.z+(v?.51:BD*.16),annexH=v?1.53:1.16;
  box("plaster",v?"#d6d0bf":"#e5d8be",ax,bodyHeight+base+annexH/2,az,annexW,annexH,annexD);
  box("solid",trim,ax,bodyHeight+base+annexH+.065,az,annexW+.16,.13,annexD+.18);
  for(const sx of [-1,1])box("stone",stone,b.x+sx*(BW/2-.11),bodyHeight+base+.43,b.z,.22,.69,BD);
  for(const sz of [-1,1])box("stone",stone,b.x,bodyHeight+base+.43,b.z+sz*(BD/2-.11),BW,.69,.22);
  for(const sx of [-1,1])box("solid",trim,b.x+sx*(BW/2-.11),bodyHeight+base+.80,b.z,.29,.09,BD+.02);
  for(const sz of [-1,1])box("solid",trim,b.x,bodyHeight+base+.80,b.z+sz*(BD/2-.11),BW+.10,.09,.29);
  const tankX=b.x+(v?1.38:-1.95),tankZ=b.z-(v?2.36:3.5),ty=bodyHeight+base+.17;
  box("solid","#8c8c78",tankX,ty-.045,tankZ,1.64,.18,1.30);
  add(cyl,"solid",v?"#a9b3ac":"#515955",tankX,ty+.60,tankZ,1.12,1.12,1.12);
  add(cyl,"metal","#777e72",tankX,ty+1.17,tankZ,.92,.11,.92);
  for(const yy of [ty+.25,ty+.94])add(cyl,"metal","#707970",tankX,yy,tankZ,1.15,.04,1.15);
  beam("metal","#84887f",[tankX+.62,ty+1.1,tankZ],[tankX+.62,ty-.08,tankZ],.055);
  // Roof terrace trellis and wind-screen, entirely under existing h envelope.
  const pergolaX=b.x+(v?-1.7:1.80),pergolaZ=b.z-(v?1.78:2.55),roofY=bodyHeight+base;
  for(const dx of [-.83,.83])for(const dz of [-.92,.92])box("solid","#987a58",pergolaX+dx,roofY+.73,pergolaZ+dz,.095,1.42,.095);
  for(let i=0;i<6;i++)box("solid","#a1855e",pergolaX-.94+i*.37,roofY+1.49,pergolaZ,.11,.10,2.10);
  for(const dz of [-.95,.95])box("solid","#8d7251",pergolaX,roofY+1.43,pergolaZ+dz,2.03,.10,.105);
  function window(side:Side,u:number,y:number,width:number,height:number,shutters:boolean,balconyDoor=false){
   const f=front(b,side),r=f.rect;
   r("solid","#57574c",u,y,.036,width+.14,height+.14,.07);
   r("solid",trim,u,y,.086,width+.22,height+.22,.075);
   r("glass",v?"#77918a":"#789190",u,y,.134,width,height,.024);
   r("metal","#4d6259",u,y,.153,.035,height,.025);
   r("metal","#4d6259",u,y+.10,.153,width,.037,.025);
   // Pale offset vertical reflection, no pretend interior or identifying view.
   r("glass","#a5b2a4",u+width*.22,y+.12,.164,.085,height*.70,.015);
   r("solid",trim,u,y-height/2-.15,.11,width+.32,.10,.21);
   if(shutters&&!balconyDoor){
    for(const sign of [-1,1]){
     const pos=u+sign*(width*.5+.29);r("solid",shutter,pos,y,.10,.42,height+.07,.09);
     for(let i=0;i<7;i++)r("metal",v?"#536d66":"#667a58",pos,y-height*.39+i*height*.13,.155,.34,.036,.02);
    }
   }
  }
  function balcony(side:Side,u:number,y:number,width:number){
   const f=front(b,side),r=f.rect;
   // A shallow but real projecting slab: structural front wall deliberately
   // inset .78m, so rail and everything on it stay inside old footprint.
   r("solid",trim,u,y,.35,width,.17,.70);
   r("solid","#c9b596",u,y+.098,.35,width-.04,.04,.65);
   r("solid",v?"#b4bdac":"#c4ae91",u,y-.10,.66,width+.08,.08,.09);
   r("metal",rail,u,y+.80,.71,width-.04,.065,.062);
   r("metal",rail,u,y+.29,.71,width-.04,.042,.062);
   const n=Math.ceil(width/.25);
   for(let i=0;i<=n;i++)r("metal",rail,u-width/2+.05+(width-.10)*i/n,y+.53,.71,.026,.52,.033);
   for(const sign of [-1,1]){
    const x=u+sign*(width/2-.035);
    const a=f.at(x,y+.80,.03),c=f.at(x,y+.80,.71);beam("metal",rail,a,c,.061);
    r("metal",rail,x,y+.53,.35,.03,.52,.033);
   }
   // Terracotta trough and irregular muted succulent foliage, no occupant.
   for(const dir of [-1,1]){
    const [x,yy,z]=f.at(u+dir*(width/2-.37),y+.22,.37);
    box("solid",v?"#bc8661":"#c48456",x,yy,z,.28,.22,.28);
    for(let i=0;i<3;i++)add(leaf,"foliage",["#66825c","#8e9c66","#587653"][i],x+Math.sin(i*2)*.08,yy+.21+(i%2)*.05,z+Math.cos(i*2)*.09,.32,.34,.29,.2,i*.8);
   }
   // Balcony awning on alternate floor, stepped shallow slats.
   if((v===0&&y>4)||(v===1&&y<4)){
    for(let i=0;i<11;i++){
     const wu=width/11,cu=u-width/2+wu*(i+.5),a=f.at(cu,y+1.88,.02),bb=f.at(cu,y+1.61,.70);
     beam("fabric",i%2?"#e3d7bc":shutter,a,bb,.06,wu+.018);
    }
    r("solid","#ac9570",u,y+1.59,.70,width,.09,.08);
   }
  }
  // Two view-facing elevations receive differing rows: large shaded upper
  // terrace bays, framed windows and a distinct recessed arch entry.
  for(const side of ["west","east"] as const){
   const f=front(b,side),w=f.width;
   const facing=v===0?side==="west":side==="west";
   const upperCenters=v===0?[-w*.25,w*.23]:[-w*.20,w*.25];
   for(const [j,u] of upperCenters.entries()){
    const width=Math.min(1.48,w*.21);
    window(side,u,3.56,width,1.36,facing&&j===0);
    window(side,u,5.76,width,1.28,j===1);
   }
   if(facing){balcony(side,v?-.35:-.55,2.56,Math.min(w-.66,v?4.6:5.2));balcony(side,v?1.35:.85,4.77,Math.min(w-.66,v?2.7:3.7));}
   else balcony(side,0,4.77,Math.min(w-.66,3.25));
   for(const u of [-w*.30,w*.30])window(side,u,1.23,1.06,1.07,true);
   if(facing){
    const r=f.rect;const entryU=v?.85:-.18;
    r("solid","#c6b292",entryU,1.20,.075,1.40,2.20,.14);
    r("solid","#43564d",entryU,1.15,.16,1.10,1.89,.055);
    r("metal",v?"#a9a99b":"#9e9c7d",entryU+.34,1.12,.203,.045,.25,.025);
    r("solid",trim,entryU,.205,.35,1.75,.18,.66);
    // Split round-headed sandstone trim around the doorway transom.
    for(let j=0;j<8;j++){const a=j*Math.PI/8,c=(j+1)*Math.PI/8;
     beam("stone",trim,f.at(entryU+Math.cos(a)*.70,2.05+Math.sin(a)*.49,.17),f.at(entryU+Math.cos(c)*.70,2.05+Math.sin(c)*.49,.17),.12,.12);
    }
    for(const du of [entryU-.82,entryU+.82]){
     r("metal","#7e795d",du,2.12,.22,.10,.16,.12);r("solid","#dfc58a",du,2.12,.31,.075,.095,.04);
    }
    // A narrow protective hedge inside the shallow frontage.
    for(let i=0;i<4;i++){
     const u=-w*.37+i*.28,[x,yy,z]=f.at(u,.52,.36);
     if(Math.abs(u-entryU)<1.4)continue;
     r("stone","#c7b08c",u,.29,.32,.31,.35,.48);
     add(leaf,"foliage",["#6b825b","#84976a"][i%2],x,yy,z,.43,.46,.49,.2,i*.8);
    }
   }
  }
  for(const side of ["north","south"] as const){
   const f=front(b,side),width=f.width;
   for(const y of [1.40,3.57,5.68])for(const u of [-width*.28,width*.27])window(side,u,y,1.14,1.17,(Math.round(y)+v)%2===0);
   // One service panel and modest external AC housing along side return.
   for(const u of [-width*.25,width*.27]){
    f.rect("solid","#b4b5a5",u,3.03,.18,.54,.27,.29);
    f.rect("metal","#747c71",u,3.03,.34,.38,.18,.031);
    for(let j=0;j<4;j++)f.rect("metal","#d2d2c2",u-.13+j*.09,3.03,.365,.02,.17,.014);
   }
  }
 }
 let triangles=0,count=0;
 for(const b of Object.keys(batches) as Batch[]){
  const list=batches[b];if(!list.length){mats[b].dispose();continue;}const g=mergeGeometries(list);list.forEach(i=>i.dispose());if(!g){mats[b].dispose();continue;}
  triangles+=g.getAttribute("position").count/3;
  const mesh=new T.Mesh(g,mats[b]);mesh.castShadow=b!=="glass";mesh.receiveShadow=true;group.add(mesh);count++;
 }
 [...raw,cube,cyl,leaf].forEach(g=>g.dispose());
 return {group,textures:atlas?[atlas]:[],windowMaterial:mats.glass,stats:{houses:specs.length,triangles,batches:count}};
}
