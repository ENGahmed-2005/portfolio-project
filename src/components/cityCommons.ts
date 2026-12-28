import * as T from "three";
import {mergeGeometries} from "three/addons/utils/BufferGeometryUtils.js";
import {commonsBounds as bounds,commonsPlanters as planters,commonsBasin as basin,commonsParking as parking,commonsParkingBay as parkingBay} from "@/lib/cityCommonsData";
import {createCityWater} from "./cityWater";
import {commonsPlantSprays} from "../lib/cityCommonsPlantSprays";
import {subdividedStoneGeometry} from "./citySubdividedStone";

/** A fictional ordinary neighbourhood garden, built locally. Planted seating
 * and a shallow reflecting basin replace an otherwise vacant paved parcel. */
type Batch="paving"|"stone"|"wood"|"plant"|"sign"|"crown"|"crownHD";
const colors={sand:"#d4c8af",edge:"#b8a47f",limestone:"#e6d9be",soil:"#79684b",wood:"#876747",metal:"#536d5a"};
function plaque(){
 const c=document.createElement("canvas");c.width=512;c.height=192;const g=c.getContext("2d")!;
 g.fillStyle="#335c4a";g.fillRect(0,0,512,192);g.strokeStyle="#d8b777";g.lineWidth=3;g.strokeRect(7,7,498,178);
 g.textAlign="center";g.textBaseline="middle";g.fillStyle="#faedca";g.direction="rtl";g.font="bold 52px Arial,sans-serif";g.fillText("ساحة الاستراحة",256,62);
 g.direction="ltr";g.font="bold 27px Arial,sans-serif";g.fillText("CREATIVE COMMONS",256,132);
 const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=2;return t
}
function paving(){
 const c=document.createElement("canvas");c.width=c.height=256;const g=c.getContext("2d")!;
 g.fillStyle="#b8b3a2";g.fillRect(0,0,256,256);let state=5623;const r=()=>{state=(Math.imul(state,1664525)+1013904223)>>>0;return state/4294967296};
 for(let z=0;z<8;z++)for(let x=-1;x<5;x++){const a=x*64+(z%2?32:0),b=z*32,v=218+Math.floor(r()*23);g.fillStyle=`rgb(${v},${v-6},${v-14})`;g.fillRect(a+1,b+1,62,30);for(let j=0;j<10;j++){g.fillStyle=j%2?"#77644819":"#fffce52a";g.fillRect(a+2+r()*59,b+2+r()*27,1+r()*3,1)}}
 const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;return t
}
export function addCityCommons(scene:T.Object3D,quality:boolean,leafMaterial?:T.MeshStandardMaterial|null){
 const root=new T.Group();root.name="Creative commons / fictional pocket garden";scene.add(root);
 const atlas=plaque(),tile=paving();
 const mats:Record<Batch,T.MeshStandardMaterial>={
 paving:new T.MeshStandardMaterial({vertexColors:true,map:tile,roughness:.96}),
 stone:new T.MeshStandardMaterial({vertexColors:true,roughness:.95}),
 wood:new T.MeshStandardMaterial({vertexColors:true,roughness:.84}),
 plant:new T.MeshStandardMaterial({vertexColors:true,roughness:.94}),
 crown:new T.MeshStandardMaterial({vertexColors:true,roughness:.94}),crownHD:new T.MeshStandardMaterial({vertexColors:true,roughness:.94}),
 sign:new T.MeshStandardMaterial({vertexColors:true,map:atlas,roughness:.9})};
 const chunks:Record<Batch,T.BufferGeometry[]>={paving:[],stone:[],wood:[],plant:[],sign:[],crown:[],crownHD:[]};
 const stoneCages:{original:T.BufferGeometry;color:string;x:number;y:number;z:number;w:number;h:number;d:number;bevel:number}[]=[];
 const raw=[new T.BoxGeometry(1,1,1),new T.PlaneGeometry(1,1),new T.IcosahedronGeometry(.5,1),new T.CylinderGeometry(.5,.5,1,8)];
 const [cube,plane,leaf,cylinder]=raw.map(g=>g.index?g.toNonIndexed():g.clone());
 const irregularLeaf=leaf.clone(),lp=irregularLeaf.attributes.position;for(let i=0;i<lp.count;i++){const x=lp.getX(i),y=lp.getY(i),z=lp.getZ(i),w=.85+.09*Math.sin(x*19+y*11+z*13)+.06*Math.sin(y*23-z*12);lp.setXYZ(i,x*w,y*w,z*w)}lp.needsUpdate=true;irregularLeaf.computeVertexNormals();
 const m=new T.Matrix4(),p=new T.Vector3(),s=new T.Vector3(),q=new T.Quaternion(),e=new T.Euler(),tint=new T.Color();
 function part(g:T.BufferGeometry,b:Batch,color:string,x:number,y:number,z:number,w:number,h:number,d:number,rx=0,ry=0,rz=0){
  m.compose(p.set(x,y,z),q.setFromEuler(e.set(rx,ry,rz)),s.set(w,h,d));const k=g.clone().applyMatrix4(m),n=k.attributes.position.count,uv=k.attributes.uv;
  const values=new Float32Array(n*3);tint.set(color);for(let i=0;i<n;i++){values.set([tint.r,tint.g,tint.b],i*3);if(b==="paving")uv.setXY(i,k.attributes.position.getX(i)/2.2,k.attributes.position.getZ(i)/2.2)}
  k.setAttribute("color",new T.BufferAttribute(values,3));chunks[b].push(k)
 }
 const box=(b:Batch,c:string,x:number,y:number,z:number,w:number,h:number,d:number)=>part(cube,b,c,x,y,z,w,h,d);
 const flat=(b:Batch,c:string,x:number,y:number,z:number,w:number,d:number)=>part(plane,b,c,x,y,z,w,d,1,-Math.PI/2);
 // Flush hand-laid pavers and a path from the west; no perimeter fence.
 const x=(bounds.minX+bounds.maxX)/2,z=(bounds.minZ+bounds.maxZ)/2;
 flat("paving",colors.sand,x,.164,z,9,9);
 flat("paving","#e4dcc5",x,.166,z,8.62,3.0);
 for(const oz of [-4.40,4.40])flat("stone",colors.edge,x,.168,z+oz,8.79,.12);
 for(const ox of [-4.4,4.4])for(const dz of [-2.9,2.9])flat("stone",colors.edge,x+ox,.168,z+dz,.12,3);
 for(const dz of [-1.55,1.55])flat("stone","#baa585",x-.1,.169,z+dz,8.4,.075);
 // Faint painted corner lines designate the actual scenic parking bay.
 // Flush with the ground; keep the central walkway and resident route open.
 for(const sx of [-1,1])for(const sz of [-1,1]){
  const px=parking.x+sx*parkingBay.halfWidth,pz=parking.z+sz*parkingBay.halfLength;
  flat("stone","#c6b79a",px-sx*.25,.173,pz,.50,.075);
  flat("stone","#c6b79a",px,.173,pz-sz*.29,.075,.58);
 }
 // Thin, flush groundcover ribbons soften the stone without changing paths.
 for(const dz of [-3.63,3.63]){flat("stone","#82946d",x+.2,.170,z+dz,6.94,.38);flat("stone","#b4ae82",x+.2,.171,z+dz-.24,6.94,.06)}
 
 // Two planted seat walls. Every seat, planter and shade column remains
 // inside the static shared rectangle, so the approach is never obstructed.
 for(const [i,r] of planters.entries()){
  const inner=i===0?1:-1;
  box("stone",colors.edge,r.x,.39,r.z,r.w,.46,r.d);stoneCages.push({original:chunks.stone[chunks.stone.length-1],color:colors.edge,x:r.x,y:.39,z:r.z,w:r.w,h:.46,d:r.d,bevel:.095});
  box("stone",colors.limestone,r.x,.65,r.z,r.w+.0,.105,r.d);stoneCages.push({original:chunks.stone[chunks.stone.length-1],color:colors.limestone,x:r.x,y:.65,z:r.z,w:r.w,h:.105,d:r.d,bevel:.025});
  box("stone",colors.soil,r.x,.714,r.z-inner*.22,r.w-.18,.04,.64);
  for(let k=0;k<8;k++)box("wood",k%2?"#99774e":"#886747",r.x-1.83+k*.51,.743,r.z+inner*.39,.46,.12,.38);
  // clustered olives and low rosemary-like shrubs with colour variation
  for(let j=0;j<4;j++){
   const tx=r.x-1.46+j*.97,tz=r.z-inner*.18,th=i===1&&j===2?1.08:.43+(j%3)*.15;
   part(cylinder,"wood","#8a7157",tx,.75+th/2,tz,.13,th,.13,0,0,j%2?.13:-.10);
   for(let l=0;l<5;l++){const a=l*2.399,rr=l===0?0:i===1&&j===2?.26:.16;const size=i===1&&j===2?.70:.44;const col=["#667e52","#779269","#526d4e","#93a576","#72945c"][l],cx=tx+Math.cos(a)*rr,cy=.75+th+.07+(l===0?.10:0),cz=tz+Math.sin(a)*rr;part(leaf,"crown",col,cx,cy,cz,size+(l%2)*.12,size*.96,size,0,j+l*.7);if(leafMaterial)part(irregularLeaf,"crownHD",col,tx+Math.cos(a)*rr*.68,cy, tz+Math.sin(a)*rr*.68,(size+(l%2)*.12)*.64,size*.62,size*.64,0,j+l*.7)}
   // Low amber and lavender accents, clearly inside the raised bed.
   for(let k=0;k<3;k++)part(leaf,"plant",k===1?"#a990c0":"#b5a26d",tx-.25+k*.2,.80,tz+inner*.17,.15,.14,.15,0,k*.8)
   
  }
  if(i===0){
   for(const dx of [-1.98,1.98])for(const dz of [-.47,.47])box("wood",colors.metal,r.x+dx,1.64,r.z+dz,.12,2.26,.12);
   for(const dz of [-.67,.67])box("wood",colors.wood,r.x,2.71,r.z+dz,4.46,.16,.13);
   for(let j=0;j<13;j++)box("wood",j%2?"#a88457":"#806442",r.x-2.07+j*.345,2.76,r.z,.12,.075,1.70);
  }
 }
 // A closed stone basin, subtly reflective (analytic city water, not a real mirror).
 const rim=.13;
 box("stone","#a79575",basin.x,.32,basin.z,basin.w,.31,basin.d);
 box("stone","#51766d",basin.x,.486,basin.z,basin.w-rim*2,.025,basin.d-rim*2);
 for(const d of [-1,1]){
  box("stone",colors.limestone,basin.x+d*(basin.w/2-rim/2),.515,basin.z,rim,.15,basin.d);
  box("stone",colors.limestone,basin.x,.515,basin.z+d*(basin.d/2-rim/2),basin.w-rim*2,.15,rim);
 }
 const water=createCityWater({quality,foam:false,deepColor:"#356e71",shallowColor:"#6c9b92"});
 const sheet=new T.Mesh(new T.PlaneGeometry(basin.w-rim*2-.012,basin.d-rim*2-.012),water.material);
 sheet.rotation.x=-Math.PI/2;sheet.position.set(basin.x,.515,basin.z);sheet.name="Quiet reflecting basin";root.add(sheet);
 // Small locally drawn plaque set within the sheltered planter.
 const r=planters[0];box("wood",colors.metal,r.x-1.96,1.16,r.z-.25,.12,.98,.10);
 part(plane,"sign","#ffffff",r.x-2.06,1.68,r.z-.09,1.14,.45,1,0,-Math.PI/2);
 let triangles=2,crownMesh:T.Mesh|undefined,crownHDMesh:T.Mesh|undefined,stoneMesh:T.Mesh|undefined;let stoneRemainder:T.BufferGeometry|null=null,stoneLite:T.BufferGeometry|null=null,stoneHD:T.BufferGeometry|null=null,subdivisionTriangles=0;for(const b of Object.keys(chunks) as Batch[]){const list=chunks[b];if(!list.length){mats[b].dispose();continue}if(b==="stone")stoneRemainder=mergeGeometries(list.filter(g=>!stoneCages.some(c=>c.original===g)));const g=mergeGeometries(list);for(const k of list)k.dispose();if(!g)continue;if(b!=="crownHD")triangles+=g.attributes.position.count/3;const mesh=new T.Mesh(g,mats[b]);mesh.castShadow=b!=="paving"&&b!=="sign";mesh.receiveShadow=true;root.add(mesh);if(b==="crown")crownMesh=mesh;if(b==="crownHD")crownHDMesh=mesh;if(b==="stone"){stoneMesh=mesh;stoneLite=g}}
 let foliage:T.Mesh|undefined,detailCards=0;
 if(leafMaterial){
  const detail=commonsPlantSprays(),parts:T.BufferGeometry[]=[];
  for(const a of detail){
   const g=plane.clone(),uv=g.attributes.uv,col=new Float32Array(g.attributes.position.count*3);
   for(let i=0;i<uv.count;i++){uv.setXY(i,(a.tile+(3+uv.getX(i)*122)/128)/2,(3+uv.getY(i)*122)/128);col.set([a.tint,a.tint,a.tint],i*3)}
   g.setAttribute("color",new T.BufferAttribute(col,3));m.compose(p.set(a.x,a.y,a.z),q.setFromEuler(e.set(a.rx,a.ry,a.rz)),s.set(a.w,a.h,1));g.applyMatrix4(m);parts.push(g)
  }
  if(parts.length){const combined=mergeGeometries(parts);parts.forEach(g=>g.dispose());if(combined){combined.computeBoundingSphere();foliage=new T.Mesh(combined,leafMaterial);foliage.name="Commons / fine olive and rosemary sprays";foliage.castShadow=false;foliage.receiveShadow=true;foliage.visible=quality;root.add(foliage);detailCards=detail.length}}
 }
 for(const g of [...raw,cube,plane,leaf,cylinder,irregularLeaf])g.dispose();
 function setStoneDetail(hd:boolean){if(!stoneMesh||!stoneLite)return 0;if(hd&&!stoneHD&&stoneRemainder){const parts:T.BufferGeometry[]=[];for(const c of stoneCages){const g=subdividedStoneGeometry(c.w,c.h,c.d,c.bevel).translate(c.x,c.y,c.z);const n=g.attributes.position.count,a=new Float32Array(n*3),t=new T.Color(c.color);for(let i=0;i<n;i++)a.set([t.r,t.g,t.b],i*3);g.setAttribute("color",new T.BufferAttribute(a,3));parts.push(g)}const merged=mergeGeometries([stoneRemainder,...parts]);if(merged){stoneHD=merged;stoneHD.computeBoundingBox();stoneHD.computeBoundingSphere();subdivisionTriangles=parts.reduce((sum,g)=>sum+g.attributes.position.count/3,0)}parts.forEach(g=>g.dispose())}stoneMesh.geometry=hd&&stoneHD?stoneHD:stoneLite;return hd&&stoneHD?subdivisionTriangles:0}
 function disposeStoneDetail(){stoneRemainder?.dispose();if(stoneHD&&stoneMesh?.geometry!==stoneHD)stoneHD.dispose();if(stoneLite&&stoneMesh?.geometry!==stoneLite)stoneLite.dispose()}
 function setPlantDetail(hd:boolean){const use=hd&&Boolean(foliage&&crownHDMesh);if(foliage)foliage.visible=use;if(crownMesh)crownMesh.visible=!use;if(crownHDMesh)crownHDMesh.visible=use;return use?detailCards:0}
 setPlantDetail(quality);setStoneDetail(quality);
 return {textures:[atlas,tile],water,stats:{triangles,detailCards},setPlantDetail,setStoneDetail,disposeStoneDetail}
}
