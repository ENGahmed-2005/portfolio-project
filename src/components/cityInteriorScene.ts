import * as T from "three";
import {RoundedBoxGeometry} from "three/addons/geometries/RoundedBoxGeometry.js";
import {createCafeCounter} from "./cityCafeCounter";
import {createKhotwaDesk} from "./cityKhotwaDesk";
import {createRukzaDesk} from "./cityRukzaDesk";
import {createContactDesk} from "./cityContactDesk";
import {roomSurfaceKind,roomSurfacePixels,roomRunnerPixels} from "@/lib/cityRoomSurface";
import {roomPropPlan} from "@/lib/cityRoomProps";
import {roomContactPlan,roomContactPixels,roomContactOpacity,type RoomContactPatch} from "@/lib/cityRoomContact";
import {roomFixtureLights,roomFixturePositions} from "@/lib/cityRoomLighting";
import {INTERIOR_ORIGIN,roomProfile,isLandmarkInterior,interiorObstacles,homeDecor,type InteriorId,type OrdinaryRoomKind} from "@/lib/cityInterior";

/** Original self-contained physical room. Only built on explicit entry. */
export function createInteriorScene(scene:T.Scene,id:InteriorId,kind?:OrdinaryRoomKind,projectBrand?:HTMLImageElement|null){
 const spec=roomProfile(id,kind),root=new T.Group();root.name="AMK interior / "+id;root.position.set(INTERIOR_ORIGIN.x,0,INTERIOR_ORIGIN.z);scene.add(root);
 const geo=new T.BoxGeometry(1,1,1),mats=new Map<string,T.MeshStandardMaterial>(),unique:T.Material[]=[],textures:T.Texture[]=[],decorGeometries:T.BufferGeometry[]=[];
 const mat=(c:string)=>{let m=mats.get(c);if(!m){m=new T.MeshStandardMaterial({color:c,roughness:.78});mats.set(c,m)}return m};
 const box=(c:string,x:number,y:number,z:number,w:number,h:number,d:number)=>{const m=new T.Mesh(geo,mat(c));m.position.set(x,y,z);m.scale.set(w,h,d);m.receiveShadow=true;root.add(m);return m};
 const ordinaryHome=!isLandmarkInterior(id)&&kind==="home",ordinaryShop=!isLandmarkInterior(id)&&kind==="shop";
 const layout=ordinaryHome?"home":ordinaryShop?"shop":spec.kind;
 const props=roomPropPlan(layout);
 let cafe:ReturnType<typeof createCafeCounter>|null=null;let khotwa:ReturnType<typeof createKhotwaDesk>|null=null;let rukza:ReturnType<typeof createRukzaDesk>|null=null;let contactDesk:ReturnType<typeof createContactDesk>|null=null;
 const decor=ordinaryHome?homeDecor(id):null;
 if(decor)root.userData.roomDecor="home-"+decor.id;
 if(ordinaryShop)root.userData.roomDecor="shop-stock-v1";
 // Home furnishings are a local, original design. A shared low-segment
 // bevel softens upholstery; the two tiny procedural textures use no assets.
 const rounded=ordinaryHome?new RoundedBoxGeometry(1,1,1,1,.13):null;
 if(rounded)decorGeometries.push(rounded);
 let woven:T.CanvasTexture|null=null,glass:T.MeshStandardMaterial|null=null;
 const clothMaterials=new Map<string,T.MeshStandardMaterial>(),clothMatrices=new Map<T.MeshStandardMaterial,T.Matrix4[]>(),furnitureInstances:T.InstancedMesh[]=[];
 if(ordinaryHome){
  const cloth=document.createElement("canvas");cloth.width=cloth.height=128;
  const c=cloth.getContext("2d");
  if(c){
   c.fillStyle="#cfcac0";c.fillRect(0,0,128,128);
   for(let i=0;i<128;i+=2){c.fillStyle=i%4?"#dcd8d0":"#bcb8af";c.fillRect(i,0,1,128);c.fillStyle="#ffffff24";c.fillRect(0,i,128,1)}
   woven=new T.CanvasTexture(cloth);woven.colorSpace=T.SRGBColorSpace;woven.wrapS=woven.wrapT=T.RepeatWrapping;woven.repeat.set(3,3);textures.push(woven);
  }
  const pane=document.createElement("canvas");pane.width=128;pane.height=192;const g=pane.getContext("2d");
  if(g){
   const grad=g.createLinearGradient(0,0,0,192);grad.addColorStop(0,"#dae3de");grad.addColorStop(.54,"#b6c4ba");grad.addColorStop(1,"#9ba9a0");g.fillStyle=grad;g.fillRect(0,0,128,192);
   // Frosted, diffuse glazing; deliberately not a simulation of a view outside.
   g.fillStyle="#f7f5de30";g.beginPath();g.moveTo(0,0);g.lineTo(51,0);g.lineTo(96,192);g.lineTo(61,192);g.closePath();g.fill();
   let seed=90211;for(let i=0;i<2400;i++){seed=(Math.imul(seed,1664525)+1013904223)>>>0;const x=(seed>>>9)%128;seed=(Math.imul(seed,1664525)+1013904223)>>>0;const y=(seed>>>9)%192;g.fillStyle=i%2?"#ffffff15":"#5c6e6412";g.fillRect(x,y,1,1)}
   const t=new T.CanvasTexture(pane);t.colorSpace=T.SRGBColorSpace;t.anisotropy=2;textures.push(t);glass=new T.MeshStandardMaterial({map:t,roughness:.88});unique.push(glass);
  }
  root.userData.homeFurnishing="rounded-cloth-v1";
 }
 function soft(c:string,x:number,y:number,z:number,w:number,h:number,d:number,tilt=0){
  if(!rounded){box(c,x,y,z,w,h,d);return}
  let material=clothMaterials.get(c);if(!material){material=new T.MeshStandardMaterial({color:c,map:woven,roughness:.98});clothMaterials.set(c,material);unique.push(material)}
  const transforms=clothMatrices.get(material)??[];
  transforms.push(new T.Matrix4().compose(new T.Vector3(x,y,z),new T.Quaternion().setFromAxisAngle(new T.Vector3(1,0,0),tilt),new T.Vector3(w,h,d)));
  clothMatrices.set(material,transforms);
 }

 // Locally painted generic shelf labels; one atlas and batched label mesh.
 const stockColors=["#9e6b3e","#42644a","#d2b476","#657f91"];
 const stockArt=[["قهوة","COFFEE"],["شاي","TEA"],["أرز","RICE"],["صابون","SOAP"]];
 const stockPos:number[]=[],stockUv:number[]=[],stockIdx:number[]=[];
 let stockTexture:T.CanvasTexture|null=null;
 if(ordinaryShop){
  const atlas=document.createElement("canvas");atlas.width=512;atlas.height=192;
  const g=atlas.getContext("2d");
  if(g){for(let i=0;i<4;i++){
   const x=i*128;g.fillStyle="#efe4c9";g.fillRect(x,0,128,192);
   g.fillStyle=stockColors[i];g.fillRect(x+5,5,118,182);
   g.fillStyle="#e9d8b1";g.fillRect(x+12,15,104,162);
   g.strokeStyle=stockColors[i];g.lineWidth=2;g.strokeRect(x+17,20,94,152);
   g.fillStyle=stockColors[i];g.textAlign="center";g.textBaseline="middle";
   g.font="bold 29px Arial";g.direction="rtl";g.fillText(stockArt[i][0],x+64,64,94);
   g.font="bold 14px Arial";g.direction="ltr";g.fillText(stockArt[i][1],x+64,93,94);
   g.fillRect(x+33,115,62,3);g.fillRect(x+43,125,42,3);g.fillRect(x+23,147,82,10);
  }stockTexture=new T.CanvasTexture(atlas);stockTexture.colorSpace=T.SRGBColorSpace;stockTexture.anisotropy=4;textures.push(stockTexture)}
 }
 const addStockLabel=(side:number,x:number,y:number,z:number,h:number,d:number,variant:number)=>{
  const k=stockPos.length/3,halfD=d*.43,halfH=h*.40,x1=x-side*.174;
  stockPos.push(x1,y-halfH,z-side*halfD,x1,y-halfH,z+side*halfD,x1,y+halfH,z+side*halfD,x1,y+halfH,z-side*halfD);
  const u=(variant*128+1)/512,v=((variant+1)*128-1)/512;
  stockUv.push(u,.014,v,.014,v,.986,u,.986);stockIdx.push(k,k+1,k+2,k,k+2,k+3);
 };


 const styles:Record<string,{floor:string;wall:string;runner:string;trim:string;title:string;en:string}>={home:{floor:"#c8ae86",wall:"#e8d8ba",runner:"#8b7260",trim:"#b2946f",title:"بيت المدينة",en:"HOME"},shop:{floor:"#c4c4b9",wall:"#efebe1",runner:"#5d6e62",trim:"#9d8d6f",title:"سوق المدينة",en:"MARKET"},cafe:{floor:"#b49b78",wall:"#f1e0c9",runner:"#825c49",trim:"#ac805f",title:"القائمة",en:"MENU"},library:{floor:"#bdab8d",wall:"#e5d9c2",runner:"#405765",trim:"#78929d",title:"اقرأ · ركّز",en:"READ · FOCUS"},school:{floor:"#d4c3a5",wall:"#f4ead5",runner:"#557b6a",trim:"#86a38b",title:"أ · ب · ت",en:"LEARN · PRACTICE"},workshop:{floor:"#b6b5a9",wall:"#e3dfd3",runner:"#40524d",trim:"#7b8c79",title:"ابنِ · جرّب",en:"BUILD · TEST"},studio:{floor:"#cdb99b",wall:"#eee4d0",runner:"#75694e",trim:"#9f8f73",title:"فكرة · تصميم",en:"DESIGN · ITERATE"},gallery:{floor:"#d6c5a7",wall:"#eee3d0",runner:"#534e46",trim:"#ba9d7a",title:"رحلة AMK",en:"AMK / JOURNEY"},contact:{floor:"#d3c7ab",wall:"#eee2d0",runner:"#4c7770",trim:"#8bafa2",title:"تواصل",en:"CONTACT"}};
 const style=styles[layout]??styles.gallery;
 // Architectural finish, plinths and a clean aisle. The invisible back of
 // the ceiling is not a camera cutaway; the camera remains physically inside.
 box(style.floor,0,-.12,0,16.2,.24,20.2);
 // World-scaled original room finish. Only rendered after entering this
 // room; replaces many separate painted seam boxes, no collision changes.
 const surfaceKind=roomSurfaceKind(layout);
 const makeRoomMap=(data:Uint8Array<ArrayBuffer>,name:string,repeatX:number,repeatY:number)=>{
  const map=new T.DataTexture(data,128,128,T.RGBAFormat);map.name=name;map.colorSpace=T.SRGBColorSpace;map.wrapS=map.wrapT=T.RepeatWrapping;map.repeat.set(repeatX,repeatY);map.minFilter=T.LinearMipmapLinearFilter;map.magFilter=T.LinearFilter;map.generateMipmaps=true;map.anisotropy=2;map.needsUpdate=true;textures.push(map);return map;
 };
 const floorMap=makeRoomMap(roomSurfacePixels(surfaceKind),"AMK room / "+surfaceKind,8,10);
 const floorMaterial=new T.MeshStandardMaterial({map:floorMap,color:style.floor,roughness:surfaceKind==="ceramic"?.72:surfaceKind==="wood"?.84:surfaceKind==="concrete"?.91:.87});
 unique.push(floorMaterial);
 const floorGeometry=new T.PlaneGeometry(16.16,20.16);decorGeometries.push(floorGeometry);
 const floorSurface=new T.Mesh(floorGeometry,floorMaterial);floorSurface.name="Original world-scaled "+surfaceKind+" floor";floorSurface.rotation.x=-Math.PI/2;floorSurface.position.y=.005;floorSurface.receiveShadow=true;root.add(floorSurface);
 root.userData.roomSurface=surfaceKind;
 box(style.wall,-8,2.25,0,.30,4.5,20);
 box(style.wall,8,2.25,0,.30,4.5,20);
 box("#f0e6d3",0,2.25,-10,16,.30+4.2,.30);
 box("#e6dac2",-4.65,2.25,10,6.7,4.5,.30);box("#e6dac2",4.65,2.25,10,6.7,4.5,.30);
 box("#e6dac2",0,3.92,10,2.6,1.16,.3);
 box("#e2d6bf",0,4.53,0,16,.14,20);
 for(const side of [-1,1]){box(spec.accent,side*7.82,.27,0,.12,.54,19.7);box("#263b37",side*1.45,1.55,9.8,.13,3.1,.18)}
 box(spec.accent,0,.28,-9.82,15.6,.56,.14);
 box(style.runner,0,.015,.8,4.2,.022,13);
 if(!decor){
  const runnerMap=makeRoomMap(roomRunnerPixels(),"AMK original woven room runner",2,7);
  const runnerMaterial=new T.MeshStandardMaterial({map:runnerMap,color:style.runner,roughness:.98});unique.push(runnerMaterial);
  const runnerGeometry=new T.PlaneGeometry(4.13,12.95);decorGeometries.push(runnerGeometry);
  const runnerSurface=new T.Mesh(runnerGeometry,runnerMaterial);runnerSurface.name="Original woven room runner";runnerSurface.rotation.x=-Math.PI/2;runnerSurface.position.set(0,.028,.8);runnerSurface.receiveShadow=true;root.add(runnerSurface);
 }
 for(const side of [-1,1])box("#d3be82",side*2.04,.029,.8,.055,.008,12.9);
 root.userData.roomLayout=layout;
 // Low-cost local ambient contact shadows under the already-existing
 // furniture. Floor-aligned, below the runner, no extra real-time lights.
 const contactPatches=roomContactPlan(layout);
 const contactMap=new T.DataTexture(roomContactPixels(),64,64,T.RGBAFormat);
 contactMap.name="AMK original room contact shading";contactMap.colorSpace=T.SRGBColorSpace;contactMap.minFilter=T.LinearFilter;contactMap.magFilter=T.LinearFilter;contactMap.generateMipmaps=false;contactMap.needsUpdate=true;textures.push(contactMap);
 const contactGeo=new T.PlaneGeometry(1,1).rotateX(-Math.PI/2);decorGeometries.push(contactGeo);
 const contactMaterials:{kind:RoomContactPatch["kind"];material:T.MeshBasicMaterial}[]=[];
 for(const kind of ["soft","foot"] as const){
  const patches=contactPatches.filter(p=>p.kind===kind);if(!patches.length)continue;
  const material=new T.MeshBasicMaterial({map:contactMap,transparent:true,opacity:roomContactOpacity(kind,true),depthWrite:false,toneMapped:false});
  unique.push(material);contactMaterials.push({kind,material});
  const mesh=new T.InstancedMesh(contactGeo,material,patches.length);mesh.name="AMK room furniture contact / "+kind;
  const dummy=new T.Object3D();
  patches.forEach((p,i)=>{dummy.position.set(p.x,.009,p.z);dummy.scale.set(p.width,1,p.depth);dummy.updateMatrix();mesh.setMatrixAt(i,dummy.matrix)});
  mesh.instanceMatrix.needsUpdate=true;mesh.computeBoundingSphere();mesh.castShadow=false;mesh.receiveShadow=false;mesh.renderOrder=1;root.add(mesh);furnitureInstances.push(mesh);
 }
 root.userData.roomContactCount=contactPatches.length;root.userData.roomContactBatches=contactMaterials.length;
 root.userData.roomContactLight=String(true);
 // Original geometric textile details: local canvas, no external photos/patterns.
 let textileMaterial:T.MeshStandardMaterial|null=null;
 if(decor){
  const cloth=document.createElement("canvas");cloth.width=384;cloth.height=768;
  const g=cloth.getContext("2d");
  if(g){
   g.fillStyle=decor.base;g.fillRect(0,0,384,768);
   g.strokeStyle=decor.edge;g.lineWidth=7;g.strokeRect(11,11,362,746);g.lineWidth=2;g.strokeRect(24,24,336,720);
   for(const x of [45,339])for(let y=40;y<740;y+=28){g.fillStyle=decor.edge;g.fillRect(x-2,y-5,4,10);}
   function diamond(x:number,y:number,r:number,color:string){
    g!.fillStyle=color;g!.beginPath();g!.moveTo(x,y-r);g!.lineTo(x+r,y);g!.lineTo(x,y+r);g!.lineTo(x-r,y);g!.closePath();g!.fill();
   }
   for(let y=84;y<720;y+=100){for(let x=92;x<=292;x+=100){diamond(x,y,32,decor.edge);diamond(x,y,25,decor.base);diamond(x,y,15,decor.motif);diamond(x,y,5,decor.edge)}}
   const tex=new T.CanvasTexture(cloth);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;textures.push(tex);
   textileMaterial=new T.MeshStandardMaterial({map:tex,roughness:.96});unique.push(textileMaterial);
   const rugGeo=new T.PlaneGeometry(4.05,12.8);decorGeometries.push(rugGeo);const rug=new T.Mesh(rugGeo,textileMaterial);rug.rotation.x=-Math.PI/2;rug.position.set(0,.034,.8);rug.receiveShadow=true;root.add(rug);
  }
 }

 // All furniture is confined to existing tested collision footprints.
 const wood="#9e764d",darkWood="#70543a",linen="#ded1b5",metal="#435759";
 for(const [i,o] of interiorObstacles.entries()){
  const main=i===0,side=Math.sign(o.x)||1;
  if(main){
   box(darkWood,o.x,.48,o.z,o.w*.92,.96,o.d*.88);
   box("#d8bd89",o.x,1.01,o.z,o.w,.09,o.d);
   if(layout==="home"){
    // Dining and writing surface, a runner and books.
    box(spec.accent,0,1.07,o.z,2.9,.025,.64);
    // Recessed plinth, four framed cabinet fronts and small metal pulls.
    const face=o.z+o.d*.445;
    box("#5e4934",o.x,.092,face,o.w*.87,.13,.045);
    for(const dx of [-1.56,-.52,.52,1.56]){
     box("#9f7950",o.x+dx,.52,face,1.00,.72,.04);
     box("#b28d61",o.x+dx,.52,face+.022,.77,.50,.02);
     box("#513f30",o.x+dx,.52,face+.036,.16,.043,.037);
    }
    for(const x of [-1.25,.95]){
     box("#d4c6a9",x,1.105,o.z,.43,.055,.315);
     box("#9a6947",x,1.14,o.z,.44,.018,.324);box("#9a6947",x,1.07,o.z,.44,.014,.324);
     box("#e6dcc5",x+.02,1.17,o.z,.33,.04,.24);box("#6c8270",x+.02,1.196,o.z,.34,.014,.25)
    }
   }else if(layout==="cafe"&&id==="menupilot"){
    // A physical, self-contained original MenuPilot set in the same desk
    // footprint. Its screen only illustrates the existing local exercise.
    cafe=createCafeCounter();root.add(cafe.root);root.userData.roomCafe="counter-v1";root.userData.roomCafeTriangles=cafe.triangles;root.userData.roomCafeBatches=cafe.batches;root.userData.roomCafeScreen=cafe.screen;
   }else if(id==="khotwa"){
    khotwa=createKhotwaDesk(projectBrand);root.add(khotwa.root);root.userData.roomKhotwa="learning-desk-v1";root.userData.roomKhotwaTriangles=khotwa.triangles;root.userData.roomKhotwaBatches=khotwa.batches;root.userData.roomKhotwaLogo=khotwa.logo();
   }else if(id==="rukza"){
    rukza=createRukzaDesk();root.add(rukza.root);root.userData.roomRukza="study-desk-v1";root.userData.roomRukzaTriangles=rukza.triangles;root.userData.roomRukzaBatches=rukza.batches;root.userData.roomRukzaScreen=rukza.screen;
   }else if(id==="contact"){
    contactDesk=createContactDesk();root.add(contactDesk.root);root.userData.roomContactDesk="reception-v1";root.userData.roomContactDeskTriangles=contactDesk.triangles;root.userData.roomContactDeskBatches=contactDesk.batches;root.userData.roomContactDeskScreen=contactDesk.screen;
   }else if(layout==="shop"){
    // The ordinary shop keeps its existing generic service counter.
    box("#253d3b",-1.25,1.23,o.z,.65,.39,.15);
    box(metal,-1.25,1.06,o.z,.30,.06,.26);
    for(const x of [.4,.78,1.2,1.6])box(linen,x,1.15,o.z,.19,.2,.18);
    box(spec.accent,0,.86,o.z+o.d*.45,o.w*.74,.22,.025);
   }else{
    // Landmark exhibit remains a physical interactive desk.
    for(const x of [-.93,0,.93]){
     box("#344f48",x,1.24,o.z-.05,.68,.38,.10);
     box("#c8c4a9",x,1.04,o.z,.63,.035,.43);
     box(spec.accent,x,1.27,o.z+.01,.54,.25,.018);
    }
   }
  }else if(layout==="home"||layout==="contact"||layout==="cafe"){
   // Upholstered seating faces the aisle. Fit within existing obstacle.
   if(ordinaryHome){
    box(darkWood,o.x,.18,o.z,o.w*.89,.25,o.d*.87);
    for(const dx of [-.32,.32])for(const dz of [-.34,.34])box("#725138",o.x+dx*o.w,.075,o.z+dz*o.d,.13,.15,.13);
    soft(decor?.cloth??linen,o.x,.39,o.z,o.w*.89,.25,o.d*.88);
    // Individual seat cushions, gently rounded backrests and broad armrests.
    for(let j=0;j<3;j++){
     const z=o.z+(j-1)*o.d*.265;
     soft(linen,o.x-side*.06,.57,z,o.w*.66,.21,o.d*.252);
     soft(decor?.cloth??spec.accent,o.x+side*o.w*.31,.94,z,.30,.68,o.d*.255);
    }
    for(const end of [-1,1])soft(decor?.cloth??spec.accent,o.x,.72,o.z+end*o.d*.411,o.w*.88,.42,o.d*.15);
    for(const end of [-1,1])soft(end===1?decor?.edge??linen:decor?.motif??spec.accent,o.x+side*.18,.81,o.z+end*o.d*.26,.31,.37,.39,end*.10);
   }else{
    box(darkWood,o.x,.24,o.z,o.w*.91,.44,o.d*.88);
    box(linen,o.x,.53,o.z,o.w*.76,.21,o.d*.86);
    box(spec.accent,o.x+side*o.w*.35,.93,o.z,.34,.75,o.d*.90);
    for(let end of [-1,1])box(spec.accent,o.x,.72,o.z+end*o.d*.39,o.w*.84,.30,.20);
    for(let j=0;j<3;j++)box(j%2?spec.accent:"#c5b28d",o.x+side*.2,.70,o.z+(j-1)*o.d*.24,.32,.30,.42);
   }
  }else if(layout==="library"||layout==="shop"){
   // Open shelving, narrow books/products with deliberately varied spines.
   box(darkWood,o.x+side*o.w*.38,1.15,o.z,.17,2.3,o.d*.90);
   for(const y of [.22,.8,1.38,1.96,2.32])box(wood,o.x,y,o.z,o.w*.9,.09,o.d*.92);
   for(const z of [-.42,.42])box(wood,o.x,1.15,o.z+z*o.d,o.w*.9,2.3,.10);
   for(let row=0;row<3;row++)for(let j=0;j<6;j++){
    const h=.26+.11*((j+row+i)%3),colors=[spec.accent,"#ba8f62","#c9baa1","#47655f"];
    const variant=(j+row+i)%4,x=o.x-side*.18,y=.83+row*.58+h/2,z=o.z-o.d*.36+(j+.5)*o.d*.12,d=o.d*.09;
    if(ordinaryShop){box(stockColors[variant],x,y,z,.34,h,d);addStockLabel(side,x,y,z,h,d,variant)}
    else if(!props)box(colors[(j+row)%4],x,y,z,.34,h,d);
   }
  }else{
   // Classroom tables, studio benches and museum plinths are distinct.
   const desk=layout==="school"||layout==="studio"||layout==="workshop";
   if(desk){for(let x of [-1,1])for(let z of [-1,1])box(metal,o.x+x*o.w*.36,.47,o.z+z*o.d*.38,.10,.94,.10);
    box(wood,o.x,.98,o.z,o.w,.10,o.d);
    if(!props)for(let j=0;j<3;j++){box(j%2?spec.accent:linen,o.x,.06+1.04,o.z-o.d*.31+j*o.d*.31,.52,.035,.33);if(layout==="workshop")box(metal,o.x,.18+1.04,o.z-o.d*.31+j*o.d*.31,.22,.25,.21)}
   }else{box("#ccb998",o.x,.48,o.z,o.w*.84,.96,o.d*.88);
    box(linen,o.x,1.0,o.z,o.w*.88,.1,o.d*.9);
    for(let j=0;j<3;j++)box(spec.accent,o.x,1.25,o.z-o.d*.29+j*o.d*.29,.47,.39,.39);
   }
  }
 }
 // Room-specific original props, batched by material. Nothing extends
 // beyond the existing furniture footprints, every object has no new collision.
 if(props){
  const batches=new Map<string,typeof props.boxes>();
  for(const b of props.boxes){const list=batches.get(b.color)??[];list.push(b);batches.set(b.color,list)}
  const dummy=new T.Object3D();
  for(const [color,boxes] of batches){
   const mesh=new T.InstancedMesh(geo,mat(color),boxes.length);mesh.name="AMK original room props / "+color;
   boxes.forEach((b,i)=>{dummy.position.set(b.x,b.y,b.z);dummy.scale.set(b.w,b.h,b.d);dummy.updateMatrix();mesh.setMatrixAt(i,dummy.matrix)});
   mesh.instanceMatrix.needsUpdate=true;mesh.computeBoundingSphere();mesh.receiveShadow=true;root.add(mesh);furnitureInstances.push(mesh);
  }
  const atlas=document.createElement("canvas");atlas.width=props.tiles.length*192;atlas.height=192;
  const ctx=atlas.getContext("2d");
  if(ctx){
   for(const [i,tile] of props.tiles.entries()){
    const x=i*192;ctx.fillStyle=tile.color;ctx.fillRect(x,0,192,192);
    if(props.theme==="bookcase"){
     ctx.strokeStyle="#d8c69a";ctx.lineWidth=3;ctx.strokeRect(x+12,8,168,176);
     ctx.fillStyle="#d8c69a";ctx.fillRect(x+23,17,146,7);ctx.fillRect(x+23,165,146,5);
     ctx.save();ctx.translate(x+96,94);ctx.rotate(-Math.PI/2);ctx.textAlign="center";ctx.textBaseline="middle";ctx.direction="ltr";ctx.font="bold 34px Arial";ctx.fillText(tile.title,0,0,128);ctx.restore();
     ctx.textAlign="center";ctx.font="bold 18px Arial";ctx.fillText(tile.subtitle,x+96,153);
    }else if(props.theme==="learning"){
     ctx.fillStyle="#f7f1dc";ctx.fillRect(x+8,8,176,176);ctx.strokeStyle="#8b9f87";ctx.lineWidth=3;ctx.strokeRect(x+16,16,160,160);
     ctx.fillStyle="#314d44";ctx.direction="rtl";ctx.textAlign="center";ctx.textBaseline="middle";ctx.font="bold 92px Arial";ctx.fillText(tile.title,x+96,72);
     ctx.direction="ltr";ctx.font="bold 19px Arial";ctx.fillText(tile.subtitle,x+96,145,155);
    }else{
     ctx.fillStyle="#adc8b4";ctx.fillRect(x+9,12,174,3);ctx.textAlign="left";ctx.textBaseline="middle";ctx.direction="ltr";
     ctx.fillStyle="#e8d3a0";ctx.font="bold 21px Arial";ctx.fillText(tile.title,x+12,40,168);
     ctx.fillStyle="#eff0d9";ctx.font="bold 16px monospace";ctx.fillText(tile.subtitle,x+12,90,168);
     ctx.fillStyle="#739b8c";for(let j=0;j<3;j++)ctx.fillRect(x+12,122+j*14,106-j*20,3);
    }
   }
   const tex=new T.CanvasTexture(atlas);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=2;tex.name="AMK original "+props.theme+" atlas";textures.push(tex);
   const faceMaterial=new T.MeshStandardMaterial({map:tex,roughness:.88,emissive:props.theme==="workbench"?"#ffffff":"#000000",emissiveMap:props.theme==="workbench"?tex:null,emissiveIntensity:props.theme==="workbench"?.19:0});
   unique.push(faceMaterial);
   const pos:number[]=[],uv:number[]=[],idx:number[]=[];
   for(const f of props.faces){
    const k=pos.length/3,halfZ=f.width/2,halfY=f.height/2;
    pos.push(f.x,f.y-halfY,f.z-f.side*halfZ,f.x,f.y-halfY,f.z+f.side*halfZ,f.x,f.y+halfY,f.z+f.side*halfZ,f.x,f.y+halfY,f.z-f.side*halfZ);
    const u=(f.tile*192+2)/atlas.width,v=((f.tile+1)*192-2)/atlas.width;
    uv.push(u,.014,v,.014,v,.986,u,.986);idx.push(k,k+1,k+2,k,k+2,k+3);
   }
   const labels=new T.BufferGeometry();labels.setAttribute("position",new T.Float32BufferAttribute(pos,3));labels.setAttribute("uv",new T.Float32BufferAttribute(uv,2));labels.setIndex(idx);labels.computeVertexNormals();decorGeometries.push(labels);
   const mesh=new T.Mesh(labels,faceMaterial);mesh.name="AMK original "+props.theme+" printed faces";mesh.receiveShadow=true;root.add(mesh);root.userData.roomPropAtlas="ready";
  }else root.userData.roomPropAtlas="fallback";
  root.userData.roomProps=props.theme;root.userData.roomPropItems=props.items;root.userData.roomPropChairs=props.chairs;root.userData.roomPropBatches=batches.size;
 }
 // One instance batch per fabric colour instead of one draw per cushion.
 if(rounded)for(const [material,transforms] of clothMatrices){
  const mesh=new T.InstancedMesh(rounded,material,transforms.length);transforms.forEach((matrix,i)=>mesh.setMatrixAt(i,matrix));mesh.instanceMatrix.needsUpdate=true;mesh.computeBoundingSphere();mesh.receiveShadow=true;root.add(mesh);furnitureInstances.push(mesh);
 }
 if(id==="skills"){
  // Three original practice display panels on the existing physical desk.
  // No screenshots of live accounts or real credentials, no backend request.
  const atlas=document.createElement("canvas");atlas.width=768;atlas.height=192;
  const d=atlas.getContext("2d");
  if(d){
   const screens=[["REACT UI","GET /products","Render JSON"],["EXPRESS / NODE","200 OK","Return JSON"],["POSTGRESQL","SELECT id, name","FROM products"]];
   for(let i=0;i<3;i++){
    const x=i*256;d.fillStyle="#18352c";d.fillRect(x,0,256,192);d.fillStyle="#c6aa70";d.fillRect(x+3,3,250,3);
    d.textAlign="left";d.textBaseline="middle";d.direction="ltr";
    d.fillStyle="#e1cb92";d.font="bold 21px Arial";d.fillText(screens[i][0],x+12,27,232);
    d.fillStyle="#e0f1cf";d.font="bold 20px monospace";d.fillText(screens[i][1],x+12,80,232);d.fillText(screens[i][2],x+12,116,232);
    d.fillStyle="#8cb9a5";d.font="bold 18px Arial";d.fillText("FICTIONAL LAB",x+12,166,232);
   }
   const tex=new T.CanvasTexture(atlas);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;textures.push(tex);
   const mat=new T.MeshBasicMaterial({map:tex});unique.push(mat);
   const desk=interiorObstacles[0];
   for(const [i,x] of [-.93,0,.93].entries()){
    const geom=new T.PlaneGeometry(.54,.25);const uv=geom.getAttribute("uv");for(let j=0;j<uv.count;j++)uv.setX(j,(i*256+2+uv.getX(j)*252)/768);
    decorGeometries.push(geom);const screen=new T.Mesh(geom,mat);screen.position.set(x,1.27,desk.z+.022);root.add(screen);
   }
  }
 }
 if(stockTexture&&stockPos.length){const labels=new T.BufferGeometry();labels.setAttribute("position",new T.Float32BufferAttribute(stockPos,3));labels.setAttribute("uv",new T.Float32BufferAttribute(stockUv,2));labels.setIndex(stockIdx);labels.computeVertexNormals();decorGeometries.push(labels);const material=new T.MeshStandardMaterial({map:stockTexture,roughness:.89});unique.push(material);const mesh=new T.Mesh(labels,material);mesh.receiveShadow=true;root.add(mesh)}
 // Layered wall trim, frosted decorative window niches and contextual signs.
 // All wall details stay within the existing inaccessible wall margin.
 for(const side of [-1,1]){
  for(const z of [-6,0,6]){
   box(style.trim,side*7.80,2.54,z,.10,2.14,2.68);
   box("#314a49",side*7.72,2.54,z,.06,1.91,2.45);
   const pane=box("#bacbc5",side*7.68,2.54,z,.025,1.75,2.29);if(glass)pane.material=glass;
   box("#e8ddbd",side*7.65,2.54,z,.03,1.72,.055);
   box("#e8ddbd",side*7.65,2.54,z,.03,.065,2.27);
   box(style.trim,side*7.72,1.52,z,.22,.15,2.76);
   if(decor){for(const end of [-1,1])for(let fold=0;fold<4;fold++){const at=z+end*(1.08+fold*.075);box(fold%2?decor.cloth:decor.edge,side*(7.61-(fold%2)*.018),2.6,at,.042,2.0,.09)}}

  }
  box(style.trim,side*7.79,3.91,0,.11,.12,19.7);
 }
 const panel=document.createElement("canvas");panel.width=512;panel.height=256;const pc=panel.getContext("2d")!;
 pc.fillStyle="#233e39";pc.fillRect(0,0,512,256);pc.strokeStyle="#d1b77d";pc.lineWidth=6;pc.strokeRect(9,9,494,238);
 pc.fillStyle="#e7d8b5";pc.textAlign="center";pc.textBaseline="middle";pc.font="bold 42px Arial";pc.direction="rtl";pc.fillText(id==="skills"?"PERN":style.title,256,86,470);pc.direction="ltr";pc.font="bold 26px Arial";pc.fillText(id==="skills"?"WEB · API · DATA":style.en,256,173,470);
 const pt=new T.CanvasTexture(panel);pt.colorSpace=T.SRGBColorSpace;textures.push(pt);const pm=new T.MeshBasicMaterial({map:pt});unique.push(pm);const pg=new T.PlaneGeometry(2.4,1.2);
 for(const side of [-1,1]){const p=new T.Mesh(pg,pm);p.rotation.y=-side*Math.PI/2;p.position.set(side*7.64,2.38,-3);root.add(p)}
 // Reusable local sign atlas: true station identity, not fabricated project screenshots.
 const c=document.createElement("canvas");c.width=1024;c.height=512;const ctx=c.getContext("2d")!;
 ctx.fillStyle="#1d3931";ctx.fillRect(0,0,c.width,c.height);ctx.strokeStyle="#e8cd93";ctx.lineWidth=8;ctx.strokeRect(12,12,1000,488);
 ctx.textAlign="center";ctx.textBaseline="middle";ctx.fillStyle="#e3c58b";ctx.font="bold 34px Arial";ctx.fillText(id==="skills"?"PERN / DEVELOPMENT":"AMK / INTERIOR",512,72);
 ctx.fillStyle="#fff2d0";
 if(id==="skills"){ctx.direction="rtl";ctx.font="bold 70px Arial";ctx.fillText(spec.ar,512,174,960);ctx.direction="ltr";ctx.font="bold 86px Arial";ctx.fillText("PERN STACK",512,282,960);ctx.fillStyle="#e3c58b";ctx.font="bold 39px Arial";ctx.fillText("REACT  ·  EXPRESS / NODE  ·  POSTGRESQL",512,420,960)}
 else{ctx.font="bold 70px Arial";ctx.fillText(spec.en,512,174,960);ctx.direction="rtl";ctx.font="bold 74px Arial";ctx.fillText(spec.ar,512,282,960);ctx.direction="ltr";ctx.font="bold 34px Arial";ctx.fillStyle="#e3c58b";ctx.fillText(isLandmarkInterior(id)?"E · INTERACT AT DESK":"E · SWITCH ROOM LIGHT",512,420)}
 const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;textures.push(t);const signMat=new T.MeshBasicMaterial({map:t});unique.push(signMat);
 const signGeo=new T.PlaneGeometry(ordinaryHome||ordinaryShop?3.5:(id==="menupilot"||id==="khotwa")?6.0:8.4,ordinaryHome||ordinaryShop?1.75:(id==="menupilot"||id==="khotwa")?3:4.2);const sign=new T.Mesh(signGeo,signMat);sign.position.set(0,ordinaryHome||ordinaryShop?3.15:(id==="menupilot"||id==="khotwa")?2.99:2.49,-9.82);root.add(sign);
 if(decor&&textileMaterial){
  const panelGeo=new T.PlaneGeometry(1.4,2.12);decorGeometries.push(panelGeo);
  for(const x of [-3.5,3.5]){box(darkWood,x,2.72,-9.78,1.62,2.34,.11);const art=new T.Mesh(panelGeo,textileMaterial);art.position.set(x,2.72,-9.708);root.add(art)}
 }
 // Original recessed linear ceiling fixtures. The sources align with the
 // visible diffusers, distributing light across the room without shadow maps.
 const ceilingPanel=new T.MeshBasicMaterial({color:"#fff1c7"});unique.push(ceilingPanel);
 for(const z of roomFixturePositions){
  box("#968f7e",0,4.43,z,3.52,.09,.43);
  box("#5d655f",0,4.383,z,3.39,.052,.35);
  const lamp=new T.Mesh(geo,ceilingPanel);lamp.scale.set(3.22,.035,.28);lamp.position.set(0,4.350,z);root.add(lamp);
  for(const x of [-1.63,1.63])box("#c8c4b6",x,4.359,z,.063,.035,.31);
 }
 const illumination=roomFixtureLights(true).map(p=>{
  const light=new T.PointLight("#fff2d6",p.intensity,p.range,2);light.position.set(0,4.2,p.z);root.add(light);return light;
 });
 root.userData.roomFixtureCount=roomFixturePositions.length;root.userData.roomFixtureSources=illumination.length;
 root.userData.roomFixturePower=illumination.reduce((sum,l)=>sum+l.intensity,0);
 // A room fixture changes actual lighting, purely local and reversible.
 const lampMaterial=new T.MeshStandardMaterial({color:"#e2c791",emissive:"#f5cd84",emissiveIntensity:.75,roughness:.72,side:ordinaryHome||id==="rukza"?T.DoubleSide:T.FrontSide});unique.push(lampMaterial);
 if(ordinaryHome||id==="rukza"){
  const fixture=(g:T.BufferGeometry,material:T.Material,y:number)=>{decorGeometries.push(g);const mesh=new T.Mesh(g,material);mesh.position.set(1.92,y,-5.65);mesh.receiveShadow=true;root.add(mesh)};
  fixture(new T.CylinderGeometry(.14,.17,.045,16),mat("#8b7043"),1.09);
  fixture(new T.CylinderGeometry(.027,.034,.29,12),mat("#9e814c"),1.25);
  fixture(new T.CylinderGeometry(.105,.202,.26,20,1,true),lampMaterial,1.48);
  fixture(new T.TorusGeometry(.199,.012,5,20).rotateX(Math.PI/2),mat("#c5a775"),1.35);
 }else if(id!=="menupilot"&&id!=="khotwa"&&id!=="contact"){
  box("#896c3e",1.92,1.22,-5.65,.18,.40,.18);box("#e2c791",1.92,1.47,-5.65,.35,.19,.35).material=lampMaterial;
 }
 let lightOn=true;function toggleLight(){lightOn=!lightOn;roomFixtureLights(lightOn).forEach((p,i)=>illumination[i].intensity=p.intensity);root.userData.roomFixturePower=illumination.reduce((sum,l)=>sum+l.intensity,0);lampMaterial.emissiveIntensity=lightOn?.75:0;ceilingPanel.color.set(lightOn?"#fff1c7":"#716957");for(const {kind,material} of contactMaterials)material.opacity=roomContactOpacity(kind,lightOn);root.userData.roomContactLight=String(lightOn);return lightOn}
 
 return {root,id,toggleLight,setProjectBrand(brand:HTMLImageElement){if(!khotwa||!khotwa.setBrand(brand))return false;root.userData.roomKhotwaLogo=khotwa.logo();return true},dispose(){cafe?.dispose();khotwa?.dispose();rukza?.dispose();contactDesk?.dispose();scene.remove(root);furnitureInstances.forEach(m=>m.dispose());geo.dispose();signGeo.dispose();pg.dispose();decorGeometries.forEach(g=>g.dispose());for(const m of mats.values())m.dispose();unique.forEach(m=>m.dispose());textures.forEach(t=>t.dispose());}};
}
