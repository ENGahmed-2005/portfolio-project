import * as T from "three";
import {mergeGeometries} from "three/addons/utils/BufferGeometryUtils.js";
import {cafeAwningOffset,CAFE_AWNING_MAX_OFFSET} from "../lib/cityCafeAwning";
import {createCafeFacade} from "./cityCafeFacade";

// Original fictional storefront for the MenuPilot project, not a reconstruction.
// Only these furniture footprints require collision; canopy is overhead.
export const cafeTerraceObstacles=[
 {x:10.45,z:-3.57,w:2.10,d:2.47},
 {x:10.45,z:3.57,w:2.10,d:2.47},
] as const;

function makeAtlas(){
 if(typeof document==="undefined")return null;
 const canvas=document.createElement("canvas");canvas.width=1024;canvas.height=512;
 const c=canvas.getContext("2d");if(!c)return null;
 // Upper half: storefront identity board. Lower half: menu/chalkboard art.
 c.fillStyle="#253e35";c.fillRect(0,0,1024,256);
 c.strokeStyle="#c6a776";c.lineWidth=5;c.strokeRect(14,14,996,228);
 c.fillStyle="#bc844f";c.beginPath();c.roundRect(51,64,120,120,22);c.fill();
 c.fillStyle="#253e35";for(const x of [78,124])for(const y of [91,137])c.fillRect(x,y,24,24);
 c.fillStyle="#f6e6c8";c.textAlign="center";c.textBaseline="middle";c.direction="ltr";
 c.font="bold 76px sans-serif";c.fillText("MenuPilot",600,88);
 c.font="bold 56px Arial, sans-serif";c.direction="rtl";c.fillStyle="#dbb985";c.fillText("مقهى ومنيو",600,181);
 c.fillStyle="#ece1c7";c.fillRect(0,256,1024,256);
 c.fillStyle="#34483c";c.fillRect(14,270,996,228);
 c.fillStyle="#e9d4ad";c.font="bold 47px Arial, sans-serif";c.fillText("قهوة • شاي",512,323);
 c.font="32px Arial, sans-serif";c.fillText("اطلب من طاولتك",512,383);
 c.direction="ltr";c.font="bold 28px sans-serif";c.fillText("ORDER LAB  /  DEMO",512,458);
 c.strokeStyle="#bd9d68";c.lineWidth=3;c.strokeRect(27,284,970,199);
 const tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=2;return tex;
}

type Batch="solid"|"glass"|"fabric"|"label";
export function addCityCafeTerrace(scene:T.Object3D){
 const group=new T.Group();group.name="MenuPilot / terrace and storefront";scene.add(group);
 const atlas=makeAtlas();
 const materials:Record<Batch,T.Material>={
  solid:new T.MeshStandardMaterial({vertexColors:true,roughness:.88}),
  glass:new T.MeshStandardMaterial({vertexColors:true,roughness:.3,metalness:.14}),
  fabric:new T.MeshStandardMaterial({vertexColors:true,roughness:1,side:T.DoubleSide}),
  label:new T.MeshStandardMaterial({vertexColors:true,map:atlas,roughness:.85,side:T.FrontSide}),
 };
 const pieces:Record<Batch,T.BufferGeometry[]>={solid:[],glass:[],fabric:[],label:[]};
 const raw=[new T.BoxGeometry(1,1,1),new T.CylinderGeometry(.5,.5,1,10),new T.IcosahedronGeometry(.5,0),new T.PlaneGeometry(1,1)];
 const [boxG,cylG,leafG,planeG]=raw.map(g=>g.index?g.toNonIndexed():g.clone());
 const m=new T.Matrix4(),pos=new T.Vector3(),scale=new T.Vector3(),q=new T.Quaternion(),e=new T.Euler();
 function paint(g:T.BufferGeometry,b:Batch,color:string){
  const t=new T.Color(color),n=g.getAttribute("position").count,colors=new Float32Array(n*3);
  for(let i=0;i<n;i++)colors.set([t.r,t.g,t.b],i*3);g.setAttribute("color",new T.BufferAttribute(colors,3));pieces[b].push(g);
 }
 function add(template:T.BufferGeometry,b:Batch,c:string,x:number,y:number,z:number,w:number,h:number,d:number,rx=0,ry=0,rz=0,panel?:number){
  const g=template.clone();pos.set(x,y,z);scale.set(w,h,d);q.setFromEuler(e.set(rx,ry,rz));m.compose(pos,q,scale);g.applyMatrix4(m);
  if(panel!==undefined){const uv=g.getAttribute("uv");for(let i=0;i<uv.count;i++)uv.setY(i,(panel===0?.5:0)+.014+uv.getY(i)*.472);}
  paint(g,b,c);
 }
 const box=(c:string,x:number,y:number,z:number,w:number,h:number,d:number,ry=0,b:Batch="solid")=>add(boxG,b,c,x,y,z,w,h,d,0,ry);
 const cyl=(c:string,x:number,y:number,z:number,d:number,h:number)=>add(cylG,"solid",c,x,y,z,d,h,d);
 const leaf=(c:string,x:number,y:number,z:number,w:number,h:number,d:number,ry:number)=>add(leafG,"solid",c,x,y,z,w,h,d,0,ry);
 function cloth(z:number){
  // Sloping, subtly draped retractable awning in thirteen colored stripes.
  const width=3.05,stripes=13,start=z-width/2,cols=[11.33,10.80,10.20,9.58,9.35],ys=[2.98,2.89,2.72,2.64,2.67];
  for(let i=0;i<stripes;i++){
   const a=start+i*width/stripes,b=start+(i+1)*width/stripes;
   const vertices:number[]=[],uv:number[]=[];
   const quad=(v:number[][])=>{vertices.push(...v[0],...v[1],...v[2],...v[0],...v[2],...v[3]);uv.push(0,0,1,0,1,1,0,0,1,1,0,1);};
   for(let j=0;j<cols.length-1;j++)quad([[cols[j],ys[j],a],[cols[j+1],ys[j+1],a],[cols[j+1],ys[j+1],b],[cols[j],ys[j],b]]);
   const mid=(a+b)/2;quad([[9.35,2.67,a],[9.35,2.67,mid],[9.34,2.45,mid],[9.34,2.51,a]]);
   quad([[9.35,2.67,mid],[9.35,2.67,b],[9.34,2.51,b],[9.34,2.45,mid]]);
   const g=new T.BufferGeometry();g.setAttribute("position",new T.Float32BufferAttribute(vertices,3));g.setAttribute("uv",new T.Float32BufferAttribute(uv,2));g.computeVertexNormals();
   paint(g,"fabric",i%2?"#dcbf92":"#9b4c3d");
  }
  box("#455146",9.40,2.65,z,.08,.075,width+.03);
  box("#4a5143",11.31,2.99,z,.15,.14,width+.10);
  // No low support columns: all mountings are attached to the building.
  for(const off of [-1.40,1.40])add(boxG,"solid","#6d6655",10.48,2.65,z+off,1.65,.07,.07,0,0,.19);
 }
 // Facade overlays cover generic window fronts while leaving doorwaykiosk area.
 for(const side of [-1,1]){
  const z=side*3.03;
  box("#eee1c3",11.37,1.86,z,.25,2.52,3.35);
  box("#354b41",11.225,1.83,z,.10,2.23,3.04);
  box("#637d74",11.16,1.84,z,.035,2.02,2.86,0,"glass");
  // Mullions and horizontal lower rail frame tall glazing. Pale reflections stay
  // flat and within the panels; no fake see-through depth.
  for(const off of [-1.43,-.47,.47,1.43])box("#354b41",11.125,1.84,z+off,.045,2.05,.045);
  box("#354b41",11.115,1.15,z,.055,.06,2.92);
  for(const off of [-.86,.09,1.04])add(boxG,"glass","#90a59a",11.134,2.12,z+off,.015,.78,.11,.20,0,0);
  box("#b68e61",11.1,.63,z,.31,.14,3.35);
  cloth(z+.35*side);
 }
 // A wider fascia sits just in front of the generic center sign.
 box("#34483b",11.22,3.69,0,.34,1.33,8.80);
 box("#d2ad74",11.03,4.33,0,.09,.065,8.82);
 box("#c49464",11.03,3.05,0,.09,.065,8.82);
 if(atlas)add(planeG,"label","#ffffff",11.04,3.69,0,4.85,1.19,1,0,-Math.PI/2,0,0);
 for(const z of [-3.53,3.53]){
  // Amber wall lights with bronze arms; keep all furniture within exported AABBs.
  box("#403f35",11.01,3.69,z,.09,.64,.24);
  box("#af8d54",10.93,3.73,z,.19,.38,.19);
  box("#f6d59a",10.83,3.73,z,.04,.30,.14,0,"glass");
 }
 const furnitureY=.19;
 function seat(x:number,z:number,dir:number){
  const d=dir;
  box("#415449",x,furnitureY+.43,z,.51,.10,.47);
  box("#c4a475",x,furnitureY+.49,z,.48,.07,.45);
  for(const dx of [-.19,.19])for(const dz of [-.17,.17])box("#46584d",x+dx,furnitureY+.23,z+dz,.065,.46,.065);
  const backZ=z+d*.23;box("#46584d",x,furnitureY+.70,backZ,.48,.05,.06);
  for(const dx of [-.18,.18])box("#46584d",x+dx,furnitureY+.61,backZ,.06,.45,.06);
  box("#ccae78",x,furnitureY+.80,backZ,.46,.14,.07);
 }
 for(const s of [-1,1]){
  const z=s*3.57,x=10.43;
  box("#d0b58d",10.48,.17,z,2.12,.07,2.50);
  // Geometric edging on small paved outdoor dining area.
  for(const off of [-1.19,1.19])box("#9e7653",10.48,.211,z+off,2.06,.014,.055);
  cyl("#536256",x,.22,z,.52,.08);cyl("#465147",x,.48,z,.10,.48);
  cyl("#6b5440",x,.72,z,.96,.085);cyl("#dab889",x,.775,z,.94,.045);
  seat(x,z-.70,-1);seat(x,z+.70,1);
  // Menu folder and coffee cup. The project QR desk remains unchanged.
  box("#30463c",x+.13,.813,z+.13,.27,.035,.34,.16);
  cyl("#ebe0c9",x-.18,.812,z-.13,.21,.036);cyl("#eee2cb",x-.18,.887,z-.13,.15,.13);cyl("#76533f",x-.18,.958,z-.13,.105,.008);
  // A slim planter reinforces the warm olive palette, no props in the central opening.
  const px=9.72,pz=s*4.43;cyl("#ad6b4f",px,.39,pz,.45,.44);cyl("#725b41",px,.62,pz,.41,.04);
  for(let i=0;i<6;i++){const a=i*2.399,xx=px+.13*Math.cos(a),zz=pz+.13*Math.sin(a);leaf(["#526847","#768459","#8b915b"][i%3],xx,.74+i%2*.09,zz,.40,.50,.30,a);}
 }
 // Printed sample menu on the north-facing wall return, entirely within footprint.
 box("#35483e",12.25,1.65,-5.11,1.05,1.30,.16);
 if(atlas)add(planeG,"label","#ffffff",12.25,1.65,-5.20,.93,1.16,1,0,Math.PI,0,1);
 let triangles=0,batches=0,fabricMesh:T.Mesh<T.BufferGeometry,T.Material>|null=null;
 for(const key of Object.keys(pieces) as Batch[]){
  if(!pieces[key].length){materials[key].dispose();continue;}
  const g=mergeGeometries(pieces[key]);for(const p of pieces[key])p.dispose();if(!g){materials[key].dispose();continue;}
  triangles+=g.getAttribute("position").count/3;
  const mesh=new T.Mesh(g,materials[key]);mesh.castShadow=key==="solid"||key==="fabric";mesh.receiveShadow=true;group.add(mesh);if(key==="fabric"){fabricMesh=mesh;mesh.name="Original café moving fabric"}batches++;
 }
 [...raw,boxG,cylG,leafG,planeG].forEach(g=>g.dispose());
 // Keep the same material draw batch. Only its physical vertices change
 // while the visitor is nearby; the support rails and collision stay static.
 const fabricPosition=fabricMesh?.geometry.getAttribute("position") as T.BufferAttribute|undefined;
 const original=fabricPosition?new Float32Array(fabricPosition.array):null;
 const delta:[number,number,number]=[0,0,0];
 const sampleIndex=original?Array.from({length:original.length/3},(_,i)=>i).find(i=>original[i*3]<9.36&&original[i*3+1]<2.50)??0:0;
 let lastTime=-1,lastStrength=-1,lastActive=false,windState={active:false,phase:0,strength:0,max:0,sample:0,moved:0,vertices:fabricPosition?.count??0,anchors:0};
 if(fabricMesh&&fabricPosition){fabricPosition.setUsage(T.DynamicDrawUsage);fabricMesh.geometry.computeBoundingSphere();if(fabricMesh.geometry.boundingSphere)fabricMesh.geometry.boundingSphere.radius+=CAFE_AWNING_MAX_OFFSET}
 function updateWind(seconds:number,strength:number,near:boolean){
  const active=near&&strength>0,phase=active?Math.floor(seconds*30)/30:0,power=active?strength:0;
  if(!fabricMesh||!fabricPosition||!original)return windState;
  if(phase===lastTime&&power===lastStrength&&active===lastActive)return windState;
  lastTime=phase;lastStrength=power;lastActive=active;
  let maximum=0,moved=0,anchors=0;
  for(let i=0;i<fabricPosition.count;i++){
   const x=original[i*3],y=original[i*3+1],z=original[i*3+2],d=cafeAwningOffset(x,y,z,phase,power,delta);
   fabricPosition.setXYZ(i,x+d[0],y+d[1],z+d[2]);
   const offset=Math.hypot(fabricPosition.getX(i)-x,fabricPosition.getY(i)-y,fabricPosition.getZ(i)-z);maximum=Math.max(maximum,offset);
   if(offset>.00001)moved++;
   if(x>=11.3299||(Math.abs(x-9.35)<.0001&&y>2.63))anchors=Math.max(anchors,offset);
  }
  fabricPosition.needsUpdate=true;fabricMesh.geometry.computeVertexNormals();
  windState={active,phase,strength:power,max:maximum,sample:fabricPosition.getX(sampleIndex)-original[sampleIndex*3],moved,vertices:fabricPosition.count,anchors};
  return windState;
 }
 const facade=createCafeFacade();group.add(facade.root);
 return {group,textures:[...(atlas?[atlas]:[]),...facade.textures],stats:{triangles:triangles+facade.triangles,batches:batches+facade.batches,facadeTriangles:facade.triangles,facadeBatches:facade.batches,facade:facade.detail},obstacles:cafeTerraceObstacles,updateWind,setPbr:facade.setPbr};
}
