import * as T from "three";
import {mergeGeometries} from "three/addons/utils/BufferGeometryUtils.js";
import {places,spawn,collides,clamp,nearestPlace,bounds,crossStreets,secondaryBuildings,fragments,canals,bridges,nearWater,kioskPosition,crates,nearestCrate,hills,heightAt,type CityId} from "@/lib/city";

type Keys={up:boolean;down:boolean;left:boolean;right:boolean;boost:boolean};
export type CitySnapshot={x:number;z:number;speed:number;near:CityId|null;walking:boolean;nearCrate:string|null;canEnterCar:boolean};
export type CityEngine={keys:Keys;waypoint:(id:CityId)=>void;reset:()=>void;toggleWalk:()=>void;setNight:(night:boolean)=>void;setTop:(top:boolean)=>void;setInspect:(inspect:boolean)=>void;setPaused:(paused:boolean)=>void;setActive:(active:boolean)=>void;setCollected:(ids:string[])=>void;setDestroyed:(ids:string[])=>void;breakCrate:()=>boolean;orbit:(delta:number)=>void;setBoost:(enabled:boolean)=>void;setQuality:(high:boolean)=>void;dispose:()=>void};
type Callbacks={onState:(s:CitySnapshot)=>void;onError:()=>void;onPickup:(id:string)=>void;onBreak:(id:string)=>void;onVisit:(id:CityId)=>void;collected?:string[];destroyed?:string[];boost?:boolean;quality?:boolean};

export function createCity(host:HTMLElement, callbacks:Callbacks):CityEngine{
 const renderer=new T.WebGLRenderer({antialias:true,alpha:false,powerPreference:"high-performance"});
 renderer.setPixelRatio(Math.min(window.devicePixelRatio,callbacks.quality?1.5:1));renderer.shadowMap.enabled=Boolean(callbacks.quality);renderer.shadowMap.type=T.PCFSoftShadowMap;
 renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=.96;
 const canvas=renderer.domElement;canvas.setAttribute("aria-label","AMK Creative City 3D");canvas.setAttribute("data-city-canvas","");canvas.style.display="block";host.appendChild(canvas);
 const scene=new T.Scene();scene.background=new T.Color("#d9c5a7");scene.fog=new T.Fog("#e0c8a5",160,455);
 const camera=new T.PerspectiveCamera(58,1,.1,550);
 const ambient=new T.HemisphereLight("#e0eaf2","#9a7d61",1.35);scene.add(ambient);
 const sun=new T.DirectionalLight("#ffd1a1",3.1);sun.position.set(-48,40,36);sun.castShadow=true;
 sun.shadow.mapSize.set(1536,1536);sun.shadow.camera.left=-30;sun.shadow.camera.right=30;sun.shadow.camera.top=34;sun.shadow.camera.bottom=-34;sun.shadow.camera.far=130;sun.shadow.normalBias=.055;scene.add(sun);scene.add(sun.target);
 const fill=new T.DirectionalLight("#b4d5e5",.53);fill.position.set(42,22,-25);scene.add(fill);
 const envCanvas=document.createElement("canvas");envCanvas.width=384;envCanvas.height=192;const ec=envCanvas.getContext("2d")!;
 const gradient=ec.createLinearGradient(0,0,0,192);gradient.addColorStop(0,"#82abc6");gradient.addColorStop(.42,"#f5d6ae");gradient.addColorStop(.53,"#b9a48b");gradient.addColorStop(1,"#535f5d");ec.fillStyle=gradient;ec.fillRect(0,0,384,192);
 const glow=ec.createRadialGradient(89,83,1,89,83,55);glow.addColorStop(0,"#fff4d6");glow.addColorStop(1,"#f7d5a500");ec.fillStyle=glow;ec.fillRect(0,0,384,192);
 const environment=new T.CanvasTexture(envCanvas);environment.colorSpace=T.SRGBColorSpace;environment.mapping=T.EquirectangularReflectionMapping;scene.environment=callbacks.quality?environment:null;scene.environmentIntensity=.72;
 const cache=new Map<string,T.MeshStandardMaterial>();
 const mats=(color:string)=>{let m=cache.get(color);if(!m){m=new T.MeshStandardMaterial({color,roughness:.82});cache.set(color,m)}return m};
 const boxG=new T.BoxGeometry(1,1,1),cylG=new T.CylinderGeometry(1,1,1,12),sphereG=new T.SphereGeometry(1,12,8),coneG=new T.ConeGeometry(1,1,5);
 function mesh(g:T.BufferGeometry,color:string,x:number,y:number,z:number,sx:number,sy:number,sz:number,parent:T.Object3D=scene,cast=true){const o=new T.Mesh(g,mats(color));o.position.set(x,y,z);o.scale.set(sx,sy,sz);o.castShadow=cast;o.receiveShadow=true;parent.add(o);return o}
 function box(color:string,x:number,y:number,z:number,w:number,h:number,d:number,parent:T.Object3D=scene,cast=true){return mesh(boxG,color,x,y,z,w,h,d,parent,cast)}
 function cyl(color:string,x:number,y:number,z:number,r:number,h:number,parent:T.Object3D=scene){return mesh(cylG,color,x,y,z,r,h,r,parent)}
 const grass="#8d9c79",sand="#d8bc90",walk="#d6c9b6",road="#555f63";
 const surfaceTextures:T.Texture[]=[];
 function texturedSurface(color:string,type:"asphalt"|"pavers"){
  const c=document.createElement("canvas");c.width=256;c.height=256;const ctx=c.getContext("2d")!;ctx.fillStyle=color;ctx.fillRect(0,0,256,256);let seed=41;
  for(let i=0;i<1800;i++){seed=(Math.imul(seed,1664525)+1013904223)>>>0;const x=(seed>>>16)%256;seed=(Math.imul(seed,1664525)+1013904223)>>>0;const y=(seed>>>16)%256;ctx.fillStyle=i%2?"#ffffff0b":"#1d282516";ctx.fillRect(x,y,1,1)}
  if(type==="pavers"){ctx.strokeStyle="#79684930";ctx.lineWidth=.6;for(let i=0;i<=256;i+=16){ctx.beginPath();ctx.moveTo(0,i);ctx.lineTo(256,i);ctx.stroke();for(let x=(i%32?0:10);x<=256;x+=20){ctx.beginPath();ctx.moveTo(x,i);ctx.lineTo(x,i+16);ctx.stroke()}}}
  const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.repeat.set(type==="pavers"?7:3,type==="pavers"?7:12);tex.anisotropy=Math.min(renderer.capabilities.getMaxAnisotropy(),4);surfaceTextures.push(tex);const m=mats(color);m.color.set("#ffffff");m.map=tex;
 }
 texturedSurface(road,"asphalt");texturedSurface(walk,"pavers");
 // Two connected coastal districts, an inland boulevard, parks, pier and golden-hour waterfront.
 box("#447f85",0,-.6,0,500,.35,500,scene,false);
 box("#548f90",-105,-.36,0,48,.35,280,scene,false);
 box("#77adaa",-90,-.24,0,14,.12,270,scene,false);
 box(sand,-83,-.17,1,10,.26,259,scene,false);
 box("#bca789",0,-.29,1,164,.5,244,scene,false);
 box(walk,0,-.02,1,163,.12,243,scene,false);
 for(const x of bridges)box(road,x,.065,1,x===0?12:5.5,.12,240,scene,false);
 for(const z of crossStreets)box(road,0,.074,z,163,.14,6.3,scene,false);
 for(let z=-119;z<121;z+=4.2){box("#dbc79d",0,.155,z,.13,.027,1.45,scene,false);for(const x of bridges.filter(n=>n!==0))box("#d5c6a5",x,.155,z,.10,.023,1.3,scene,false)}
 for(const x of [-5.6,5.6,...bridges.filter(n=>n!==0).flatMap(x=>[x-2.55,x+2.55])])box("#e3d3b8",x,.15,1,.11,.03,239,scene,false);
 for(const z of crossStreets)for(const x of [-75,-72,-63,-60,-38,-35,-17,-15,-13,-11,-9,9,11,13,15,17,35,38,60,63,72,75])box("#eee8d4",x,.16,z,1,.03,.14,scene,false);
 // River channels run from the coastal sea through the town. Bridge lanes stay driveable.
 for(const channel of canals){
  box("#397d86",0,.12,channel.z,163.1,.065,channel.width,scene,false);
  box("#71b2b3",0,.157,channel.z,163,.025,channel.width-.44,scene,false);
  for(const edge of [-1,1])box("#b6ac92",0,.18,channel.z+edge*channel.width/2,163,.12,.23,scene,false);
  for(const bx of bridges){
   const w=bx===0?12:5.5;box("#657072",bx,.18,channel.z,w,.1,channel.width+1.35,scene,false);
   for(const side of [-1,1]){box("#b8a88c",bx+side*(w/2-.2),.48,channel.z,.18,.6,channel.width+1.3);for(let oz=-channel.width/2;oz<=channel.width/2;oz+=1.15)cyl("#5d6b64",bx+side*(w/2-.2),.68,channel.z+oz,.06,.8)}
  }
 }
 box("#d0aa79",-78.4,.12,1,3.8,.2,240,scene,false);
 for(let i=0;i<48;i++){const z=-115+i*4.9;box("#ad997f",-80.4,.5,z,.21,.85,.21);if(i<47)box("#ad997f",-80.4,.85,z+2.45,.1,.12,4.9)}
 function palm(x:number,z:number,s=1){cyl("#8d6a4c",x,1.8*s,z,.15*s,3.6*s);for(let k=0;k<8;k++){const a=k*Math.PI*2/8;const leaf=mesh(coneG,k%2?"#486a50":"#789466",x+Math.cos(a)*.82*s,3.65*s,z+Math.sin(a)*.82*s,.55*s,2.6*s,.25*s);leaf.rotation.z=-Math.PI/2.5;leaf.rotation.y=-a;leaf.rotateOnWorldAxis(new T.Vector3(0,1,0),a);}}
 for(let i=0;i<41;i++)palm(-76,-116+i*5.7,.82+(i%3)*.12);
 for(let i=0;i<31;i++){const z=-112+i*7.4;cyl("#d79d6d",-83.5,1.85,z,.12,3.3);mesh(coneG,i%2?"#d0b584":"#9b6753",-83.5,3.55,z,1.2,.65,1.2);box("#bda77c",-83.5,.28,z,1.5,.2,1.4);}
 for(let i=0;i<49;i++){const z=-129+i*5.3;box(i%2?"#9bcac1":"#b6dcd0",-89.5+Math.sin(i*.8)*1.8,-.11,z,2.7,.022,.15,scene,false);}
 function tree(x:number,z:number){cyl("#705f4c",x,.9,z,.12,1.8);mesh(sphereG,"#729068",x,1.95,z,.86,1.15,.86);mesh(sphereG,"#93aa79",x+.45,2.3,z,.65,.72,.65)}
 for(let z=-114;z<117;z+=10.4){if(!canals.some(c=>Math.abs(c.z-z)<5)){tree(6.9,z);tree(-6.9,z+2);tree(31.6,z+2);tree(-32,z+1)}}
 // Decorative coastal park, boardwalk and lighthouse beyond playable sea edge.
 box("#7f9277",-14,.11,50,15,.12,10,scene,false);for(let x=-20;x<-7;x+=3.2)tree(x,51)
 box("#b99c79",-88,.35,40,15,.35,3.4);for(let x=-96;x<-82;x+=2){cyl("#84705c",x,.1,40,.13,1.3)}
 box("#c4ab7b",-92,.2,-75,9,.4,10);
 cyl("#d7d3c0",-92,4,-75,1.45,7.7);cyl("#b76d53",-92,3.4,-75,1.48,.65);cyl("#b76d53",-92,5.8,-75,1.48,.6);cyl("#ded4b9",-92,8.1,-75,1.75,.32);cyl("#daca8d",-92,8.7,-75,1.0,1.1);mesh(coneG,"#4e665c",-92,9.55,-75,1.55,1.0,1.55);
 for(let z=-114;z<118;z+=14){for(const x of [-6,6]){cyl("#555f58",x,1.65,z,.075,3.1);box("#948569",x,3.15,z,.65,.09,.15);box("#f4deb0",x,3.06,z,.46,.1,.18)}}
 // Actual traversable rolling terrain, not decorative cubes: use the same height sampler for avatar/vehicle.
 const hillMat=new T.MeshStandardMaterial({color:"#789b65",roughness:.91,vertexColors:true});
 for(const p of hills){
  const geo=new T.PlaneGeometry(p.rx*2,p.rz*2,26,26);geo.rotateX(-Math.PI/2);const attr=geo.attributes.position;const colors=[];const c1=new T.Color("#6c8e5c"),c2=new T.Color("#b6ad76");
  for(let i=0;i<attr.count;i++){const wx=p.x+attr.getX(i),wz=p.z+attr.getZ(i),h=heightAt(wx,wz);attr.setY(i,h+.055);const c=c1.clone().lerp(c2,Math.min(.65,h/p.h*.62));colors.push(c.r,c.g,c.b)}
  geo.setAttribute("color",new T.Float32BufferAttribute(colors,3));geo.computeVertexNormals();const hill=new T.Mesh(geo,hillMat);hill.position.set(p.x,0,p.z);hill.castShadow=true;hill.receiveShadow=true;scene.add(hill);
  for(let i=0;i<8;i++){const a=i*Math.PI/4,tx=p.x+Math.cos(a)*p.rx*.65,tz=p.z+Math.sin(a)*p.rz*.65,h=heightAt(tx,tz);cyl("#705f4c",tx,h+.9,tz,.13,1.8);mesh(sphereG,"#698e65",tx,h+2,tz,.9,1.3,.9)}
 }
  // Each smaller block breaks up the silhouette and has collision defined in city.ts.
 for(const p of secondaryBuildings){
  box("#bba784",p.x,.16,p.z,p.w+.6,.26,p.d+.6);
  box(p.color,p.x,p.h/2+.25,p.z,p.w,p.h,p.d);
  box("#e5d6bb",p.x,p.h+.34,p.z,p.w+.24,.2,p.d+.24);
  for(let fl=0;fl<Math.floor(p.h/1.8);fl++)for(let dx=-p.w/2+1;dx<p.w/2-.4;dx+=1.6){box("#53746e",p.x+dx,1.3+fl*1.7,p.z+p.d/2+.06,1.0,.95,.12);box("#e9ddc5",p.x+dx,.8+fl*1.7,p.z+p.d/2+.16,1.15,.12,.22)}
  box("#887b66",p.x,p.h+.72,p.z,1.5,.7,1.2);if(p.h>6.5){box("#bda889",p.x,p.h*.52,p.z+p.d/2+.18,p.w+.15,.13,.65);box("#6b786c",p.x,p.h*.52+.06,p.z+p.d/2+.45,p.w-.25,.52,.07)}
 }
 function texture(text:string,sub:string,color:string){const c=document.createElement("canvas");c.width=768;c.height=240;const ctx=c.getContext("2d")!;ctx.fillStyle="#253832";ctx.fillRect(0,0,768,240);ctx.fillStyle=color;ctx.fillRect(0,0,18,240);ctx.textAlign="center";ctx.fillStyle="#f9eedb";ctx.font="bold 56px sans-serif";ctx.fillText(text,384,102,714);ctx.fillStyle="#c7d0bf";ctx.font="32px sans-serif";ctx.fillText(sub,384,173,690);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;return t}
 const textures:T.Texture[]=[];
 function sign(name:string,sub:string,color:string,x:number,y:number,z:number,side:number,scale=1){const tex=texture(name,sub,color);textures.push(tex);const g=new T.PlaneGeometry(3.7*scale,1.15*scale);const m=new T.MeshBasicMaterial({map:tex,side:T.DoubleSide});const o=new T.Mesh(g,m);o.position.set(x,y,z);o.rotation.y=side*Math.PI/2;scene.add(o);return o}
 function benches(x:number,z:number){box("#916d49",x,.48,z,1.5,.13,.46);box("#916d49",x,.72,z+.22,1.5,.4,.09);for(const dx of [-.55,.55])box("#414e49",x+dx,.25,z,.12,.5,.35)}
 const nightWindows:T.Mesh[]=[];
 for(const p of places){
  const side=p.x<0?1:-1,front=p.x+side*(p.w/2+.015);
  box(grass,p.x,.11,p.z,p.w+2.2,.14,p.d+2.2,scene,false);
  box("#a18e75",p.x,.32,p.z,p.w+.35,.43,p.d+.35);
  box(p.color,p.x,p.h/2+.36,p.z,p.w,p.h,p.d);
  box("#f2e0c2",p.x,p.h+.46,p.z,p.w+.28,.22,p.d+.28);
  box(p.color,p.x,p.h+.77,p.z,p.w-.32,.47,p.d-.32);
  for(const dz of [-p.d/2+.25,p.d/2-.25])box("#e8d7b8",p.x,p.h+1.03,p.z+dz,p.w-.25,.13,.22);
  for(const dx of [-p.w/2+.18,p.w/2-.18])box("#e8d7b8",p.x+dx,p.h+1.03,p.z,.22,.13,p.d-.25);
  for(let floor=0;floor<Math.floor(p.h/2.1);floor++){
   const y=1.75+floor*2.0;
   for(let dz=-Math.floor(p.d/2)+1;dz<p.d/2;dz+=2){
    if(floor===0&&Math.abs(dz)<1.2)continue;
    box("#f0e1c4",front,y,p.z+dz,.08,1.3,1.35);
    const win=box("#52736d",front+side*.065,y,p.z+dz,.085,1.04,1.09);nightWindows.push(win);
    box("#b7b8a2",front+side*.125,y,p.z+dz,.025,1.03,.035);
   }
  }
  for(let dx=-p.w/2+1.2;dx<p.w/2;dx+=2.0){box("#e9d9be",p.x+dx,p.h*.56,p.z+p.d/2+.045,1.0,1.45,.1);nightWindows.push(box("#547c7c",p.x+dx,p.h*.56,p.z+p.d/2+.12,.78,1.22,.08))}
  box("#eee3cc",front+side*.05,1.19,p.z,.16,2.18,1.65);
  box("#293c39",front+side*.15,1.19,p.z,.12,1.95,1.35);
  box("#e1d8c2",front+side*.72,.26,p.z,1.45,.21,3.2);
  sign(p.en.toUpperCase(),p.ar,p.color,front+side*.21,Math.min(p.h-.38,3.75),p.z,side,1.12);
  // front awnings, balcony strips, roof details vary by project
  if(p.id==="menupilot"){for(let i=-3;i<=3;i++)box(i%2?"#eadac1":"#ad5146",front+side*.86,2.7,p.z+i*.45,1.68,.13,.45);for(let k=-1;k<=1;k++){const x=p.bay[0]+side*-2,z=p.z+k*2.6;cyl("#9b7c58",x,.56,z,.56,.13);cyl("#67554b",x,.27,z,.08,.55)}}
  if(p.id==="khotwa"){box("#e9d4ad",p.x,p.h+.93,p.z,3,.2,2.3);for(let i=-1;i<=1;i++)box(["#cf8c55","#e3c872","#648c7e"][i+1],p.x+i*.72,p.h+1.35,p.z,.5,.7,1.45);}
  if(p.id==="rukza"){for(let i=-1;i<=1;i++)box(["#d5a565","#7b9084","#a36f63"][i+1],p.x+i*1.2,p.h+1.1,p.z,1,.85,2.6)}
  if(p.id==="process"){for(let i=-2;i<=2;i++)box("#374944",p.x+i*1.3,p.h+1.4,p.z,1.05,1.3,1.8);box("#cfb67e",p.x,p.h+.9,p.z,7,.15,2.5)}
  if(p.id==="contact"||p.id==="services"||p.id==="archive"){box("#be9b68",p.x,p.h+1.15,p.z,2.1,1.1,2.1);cyl("#dcdbc3",p.x,p.h+2.3,p.z,.08,2.1);mesh(sphereG,"#e6c47b",p.x,p.h+3.35,p.z,.3,.3,.3)}
  const bay=p.bay;box("#c9a763",bay[0],.175,bay[1],1.7,.04,1.7,scene,false);
  benches(p.x+side*1.5,p.z+p.d/2+1.1);
  // marker post by road
  cyl("#857a61",bay[0]-side*.6,.72,bay[1]+1.35,.08,1.25);
  box(p.color,bay[0]-side*.6,1.4,bay[1]+1.35,.65,.34,.65);
 }
 const windowsMat=new T.MeshStandardMaterial({color:"#567c77",roughness:.8,emissive:"#ffc267",emissiveIntensity:0});
 nightWindows.forEach(x=>x.material=windowsMat);
 // plaza & starting arch
 for(const x of [-4.1,4.1])box("#b99c6e",x,1.85,83,.65,3.7,.66);
 box("#334b44",0,3.7,83,8.9,.8,.8); const archCanvas=document.createElement("canvas");archCanvas.width=1536;archCanvas.height=160;const ac=archCanvas.getContext("2d")!;ac.fillStyle="#334b44";ac.fillRect(0,0,1536,160);ac.fillStyle="#d7ab65";ac.fillRect(18,10,10,140);ac.textAlign="center";ac.font="bold 96px sans-serif";ac.fillStyle="#ffe4a4";ac.fillText("AMK  /  FROM GAZA TO THE WORLD",768,112,1450);const archTex=new T.CanvasTexture(archCanvas);archTex.colorSpace=T.SRGBColorSpace;textures.push(archTex);
 const arch=new T.Mesh(new T.PlaneGeometry(7.8,.7),new T.MeshBasicMaterial({map:archTex,side:T.DoubleSide}));arch.position.set(0,3.7,83.42);scene.add(arch);
 // Bake immobile architecture into material batches: avoid hundreds of draw calls per frame.
 scene.updateMatrixWorld(true);
 const groups=new Map<string,{items:T.Mesh[];mat:T.Material;cast:boolean;receive:boolean}>();
 for(const child of [...scene.children])if(child instanceof T.Mesh&&child.material instanceof T.MeshStandardMaterial){
   const key=child.material.uuid+":"+child.castShadow+":"+child.receiveShadow;
   const g=groups.get(key)||{items:[],mat:child.material,cast:child.castShadow,receive:child.receiveShadow};g.items.push(child);groups.set(key,g);
 }
 for(const group of groups.values()){if(group.items.length<2)continue;const clones=group.items.map(i=>i.geometry.clone().applyMatrix4(i.matrixWorld));const geometry=mergeGeometries(clones,false);clones.forEach(g=>g.dispose());if(!geometry)continue;const batched=new T.Mesh(geometry,group.mat);batched.castShadow=group.cast;batched.receiveShadow=group.receive;group.items.forEach(i=>scene.remove(i));scene.add(batched)}
 const riverWaves:T.Mesh[]=[];const rippleGeometry=new T.PlaneGeometry(1,1),rippleMat=new T.MeshBasicMaterial({color:"#b9dedd",transparent:true,opacity:.47,depthWrite:false});
 for(const channel of canals)for(let i=0;i<57;i++){const rx=-79+i*2.75;if(bridges.some(b=>Math.abs(rx-b)<(b===0?6.1:2.2)))continue;const o=new T.Mesh(rippleGeometry,rippleMat);o.rotation.x=-Math.PI/2;o.position.set(rx,.178,channel.z+Math.sin(i*1.7)*1.2);o.scale.set(.95+(i%3)*.4,.07,1);o.userData.baseZ=o.position.z;o.userData.phase=i*.67;scene.add(o);riverWaves.push(o)}
 // Clickable desks and exhibits with project-specific objects. Screens first show a local caption;
 // actual interface images are loaded only when a visitor gets near the desk.
 const kioskHits:T.Object3D[]=[];const kioskScreens=new Map<CityId,{mesh:T.Mesh;material:T.MeshBasicMaterial;loaded:boolean}>();
 const screenImages:Partial<Record<CityId,string>>={khotwa:"khotwa-home.webp",menupilot:"menupilot-menu.webp",rukza:"rukza-study.webp"};
 const logoImages:Partial<Record<CityId,string>>={khotwa:"/media/project-logos/khotwa.png",menupilot:"/media/project-logos/menupilot.svg",process:"/icon.svg"};
 for(const p of places){
  const [kx,kz]=kioskPosition(p),side=p.x<0?1:-1;
  const desk=new T.Group();desk.position.set(kx,0,kz);scene.add(desk);
  box("#594e44",0,.88,0,1.95,.14,3.1,desk);box("#a98c61",0,.98,0,1.96,.06,3.1,desk);
  for(const x of [-.75,.75])for(const z of [-1.25,1.25])box("#3e4c45",x,.43,z,.13,.87,.13,desk);
  box("#283a35",-side*.22,1.04,0,1.0,.09,1.53,desk);
  box("#293a39",-side*.36,1.66,0,.11,1.28,2.5,desk);
  const defaultTex=texture(p.en.toUpperCase(),p.ar,p.color);textures.push(defaultTex);
  const mat=new T.MeshBasicMaterial({map:defaultTex,side:T.DoubleSide});const monitor=new T.Mesh(new T.PlaneGeometry(2.36,1.16),mat);
  monitor.rotation.y=side*Math.PI/2;monitor.position.set(-side*.29,1.66,0);monitor.userData.place=p.id;desk.add(monitor);kioskHits.push(monitor);kioskScreens.set(p.id,{mesh:monitor,material:mat,loaded:false});
  const badgeTex=texture(p.en.toUpperCase(),"PROJECT  /  E",p.color);textures.push(badgeTex);const badge=new T.Sprite(new T.SpriteMaterial({map:badgeTex,depthTest:true}));badge.position.set(0,2.8,0);badge.scale.set(3.65,1.15,1);badge.userData.place=p.id;desk.add(badge);kioskHits.push(badge);
  const hit=new T.Mesh(new T.BoxGeometry(2.0,2.15,3.1),new T.MeshBasicMaterial({transparent:true,opacity:0,depthWrite:false}));hit.position.set(0,1.08,0);hit.userData.place=p.id;desk.add(hit);kioskHits.push(hit);
  // tactile, themed objects on each desk
  if(p.id==="khotwa"||p.id==="rukza"||p.id==="experience"){for(let i=0;i<3;i++)box(["#ca8463","#e5c477","#688c83"][i],side*.36,1.06+i*.085,1.0,.74,.08,1.06,desk)}
  if(p.id==="menupilot"){cyl("#f3e3c0",side*.24,1.03,1.13,.37,.07,desk);cyl("#9f5e41",side*.24,1.12,1.13,.17,.11,desk);cyl("#e7d7be",side*.5,1.14,-1.04,.17,.3,desk)}
  if(p.id==="rukza"){cyl("#556f67",side*.42,1.22,-1.04,.21,.40,desk);box("#e9e4cd",side*.42,1.23,-1.04,.1,.21,.2,desk)}
  if(p.id==="process"||p.id==="skills"){for(let i=0;i<5;i++)box(i%2?"#d0af6a":"#465e56",side*.38,1.04,-.94+i*.145,.65,.045,.09,desk)}
  if(p.id==="contact"||p.id==="services"||p.id==="archive"){box("#f7e5bf",side*.33,1.06,1.02,.68,.035,.9,desk);box("#eac779",side*.32,1.07,-1.02,.8,.05,.55,desk)}
  const signPost=cyl("#596b5e",side*.84,1.2,-1.24,.05,.4,desk);
  const marker=mesh(sphereG,p.color,side*.84,1.45,-1.24,.16,.16,.16,desk);marker.userData.place=p.id;kioskHits.push(marker);
 }
 function loadKiosk(id:CityId){
  const slot=kioskScreens.get(id),p=places.find(x=>x.id===id);if(!slot||!p||slot.loaded)return;slot.loaded=true;
  const file=screenImages[id],logo=logoImages[id];
  if(!file&&!logo)return;
  const getImage=(src:string)=>new Promise<HTMLImageElement|null>(resolve=>{const im=new Image();im.onload=()=>resolve(im);im.onerror=()=>resolve(null);im.src=src});
  void Promise.all([file?getImage("/media/"+file):Promise.resolve(null),logo?getImage(logo):Promise.resolve(null)]).then(([shot,brand])=>{if(disposed||(!shot&&!brand))return;
   const c=document.createElement("canvas");c.width=768;c.height=384;const g=c.getContext("2d")!;g.fillStyle="#223b33";g.fillRect(0,0,768,384);g.fillStyle=p.color;g.fillRect(0,0,14,384);
   if(brand){const r=Math.min(130/brand.width,130/brand.height);g.drawImage(brand,38,28,brand.width*r,brand.height*r)}
   g.fillStyle="#fff1d0";g.font="bold 32px sans-serif";g.fillText(p.en,37,190,270);g.font="22px sans-serif";g.fillText(p.ar,37,228,270);
   if(shot){const r=Math.min(425/shot.width,330/shot.height);g.drawImage(shot,325+(425-shot.width*r)/2,27+(330-shot.height*r)/2,shot.width*r,shot.height*r)}
   const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;textures.push(tex);slot.material.map=tex;slot.material.needsUpdate=true;canvas.dataset.lastDeskAsset=id;draw();
  });
 }
 const ray=new T.Raycaster(),pointer=new T.Vector2();
 function selectKiosk(e:MouseEvent){if(disposed||paused||wasDrag)return;const rect=canvas.getBoundingClientRect();pointer.set((e.clientX-rect.left)/rect.width*2-1,-((e.clientY-rect.top)/rect.height)*2+1);ray.setFromCamera(pointer,camera);const hit=ray.intersectObjects([...kioskHits,...crateTargets.filter(o=>o.parent?.visible)],false)[0];const crate=hit?.object.userData.crate as string|undefined;if(crate){destroyCrate(crate);return}const id=hit?.object.userData.place as CityId|undefined;if(id){if(nearestPlace(x,z)?.id!==id)waypoint(id);loadKiosk(id);callbacks.onVisit(id)}}
 let dragPointer:number|null=null,dragX=0,dragTotal=0,wasDrag=false;
 function startDrag(e:PointerEvent){dragPointer=e.pointerId;dragX=e.clientX;dragTotal=0;wasDrag=false;canvas.setPointerCapture(e.pointerId)}
 function moveDrag(e:PointerEvent){if(dragPointer!==e.pointerId)return;const dx=e.clientX-dragX;dragX=e.clientX;dragTotal+=Math.abs(dx);if(dragTotal>5){wasDrag=true;const amount=dx*.007;if(walking)walkAngle-=amount;else carOrbit-=amount;top=false;inspect=false;setCamera(true);draw()}}
 function endDrag(e:PointerEvent){if(dragPointer===e.pointerId)dragPointer=null}
 canvas.addEventListener("pointerdown",startDrag);canvas.addEventListener("pointermove",moveDrag);canvas.addEventListener("pointerup",endDrag);canvas.addEventListener("pointercancel",endDrag);
 canvas.addEventListener("click",selectKiosk);
 const car=new T.Group();scene.add(car);
 // Original low-poly touring roadster: sculpted loft, glass canopy, slim LED lamps, forged-style wheels.
 function loft(rings:number[][],material:T.Material,parent:T.Object3D){
  const positions:number[]=[],indices:number[]=[],sides=16;
  for(const [z,w,b,h] of rings){for(let i=0;i<sides;i++){const a=(i/sides)*Math.PI*2;const c=Math.cos(a),u=Math.sin(a);positions.push(c*w,b+(u>0?u*.96:u*.25)*(h-b),z)}}
  for(let r=0;r<rings.length-1;r++)for(let i=0;i<sides;i++){const a=r*sides+i,b=r*sides+(i+1)%sides,c=(r+1)*sides+i,d=(r+1)*sides+(i+1)%sides;indices.push(a,b,c,b,d,c)}
  for(let i=1;i<sides-1;i++){indices.push(0,i+1,i);const last=(rings.length-1)*sides;indices.push(last,last+i,last+i+1)}
  const g=new T.BufferGeometry();g.setAttribute("position",new T.Float32BufferAttribute(positions,3));g.setIndex(indices);g.computeVertexNormals();const o=new T.Mesh(g,material);o.castShadow=true;o.receiveShadow=true;parent.add(o);return o
 }
 const paint=new T.MeshStandardMaterial({color:"#dedbd0",roughness:.24,metalness:.53,side:T.DoubleSide});
 const black=new T.MeshStandardMaterial({color:"#1a2b30",roughness:.22,metalness:.35,side:T.DoubleSide});
 const trim=new T.MeshStandardMaterial({color:"#303b3b",roughness:.34,metalness:.65});
 const gold=new T.MeshStandardMaterial({color:"#bea16d",roughness:.31,metalness:.73});
 loft([[-1.78,.56,.45,.51],[-1.62,.84,.50,.68],[-1.23,.98,.49,.88],[-.75,.99,.50,.94],[-.2,.96,.52,.91],[.43,.98,.52,.92],[1.0,1.01,.51,.94],[1.46,.86,.52,.78],[1.7,.68,.45,.59]],paint,car);
 loft([[-.96,.49,.79,.84],[-.67,.66,.84,1.22],[-.29,.68,.9,1.35],[.15,.69,.92,1.37],[.49,.65,.9,1.29],[.92,.49,.86,1.00]],black,car);
 // Carbon side skirts & broad rear diffuser.
 box("#263234",-.87,.35,0,.12,.18,2.5,car);box("#263234",.87,.35,0,.12,.18,2.5,car);
 box("#293638",0,.38,1.52,1.32,.18,.36,car);box("#293638",0,.37,-1.55,1.4,.12,.36,car);
 for(const side of [-1,1]){
  const mirror=mesh(sphereG,"#ddd9cd",side*.78,1.0,-.59,.18,.09,.14,car);mirror.rotation.y=side*.2;
  const lamp=box("#fff3d6",side*.56,.59,-1.56,.49,.075,.10,car);lamp.rotation.y=side*.22;
  const rear=box("#ed514b",side*.55,.64,1.55,.53,.075,.105,car);rear.rotation.y=-side*.15;
  box("#394b4d",side*.88,.63,.13,.024,.052,.38,car);
 }
 box("#b93432",0,.64,1.65,.75,.055,.05,car);
 const wheels:T.Object3D[]=[];let modelWheels:T.Object3D[]=[];let modelRoot:T.Group|null=null;
 for(const side of [-1,1])for(const z of [-1.05,1.05]){
  const wheel=new T.Group();wheel.position.set(side*.91,.38,z);car.add(wheel);
  const tyre=cyl("#171d20",0,0,0,.381,.30,wheel);tyre.rotation.z=Math.PI/2;
  const rim=new T.Mesh(new T.CylinderGeometry(.29,.29,.31,24),trim);rim.rotation.z=Math.PI/2;wheel.add(rim);
  const hub=new T.Mesh(new T.CylinderGeometry(.10,.10,.33,16),gold);hub.rotation.z=Math.PI/2;wheel.add(hub);
  for(let i=0;i<7;i++){const a=i*Math.PI*2/7;const spoke=new T.Mesh(new T.BoxGeometry(.035,.23,.034),gold);spoke.position.set(side*.17,Math.cos(a)*.13,Math.sin(a)*.13);spoke.rotation.x=a;wheel.add(spoke)}
  wheels.push(wheel);
 }
 const plateTex=texture("AMK","01","#cda35f");textures.push(plateTex);const plate=new T.Mesh(new T.PlaneGeometry(.53,.19),new T.MeshBasicMaterial({map:plateTex,side:T.DoubleSide}));plate.position.set(0,.49,1.727);car.add(plate);
 const collected=new Set(callbacks.collected||[]);const destroyed=new Set(callbacks.destroyed||[]);let boostUnlocked=Boolean(callbacks.boost);
 const fragmentMeshes=new Map<string,T.Group>();const crystalMat=new T.MeshStandardMaterial({color:"#f7c56e",emissive:"#e89d43",emissiveIntensity:.65,metalness:.45,roughness:.28});
 for(const item of fragments){const marker=new T.Group();marker.position.set(item.x,heightAt(item.x,item.z)+.75,item.z);const gem=new T.Mesh(new T.OctahedronGeometry(.38),crystalMat);gem.castShadow=true;marker.add(gem);const ring=new T.Mesh(new T.TorusGeometry(.51,.06,8,24),new T.MeshBasicMaterial({color:"#ebba68"}));ring.rotation.x=Math.PI/2;ring.position.y=-.43;marker.add(ring);marker.visible=!collected.has(item.id);fragmentMeshes.set(item.id,marker);scene.add(marker)}
 // Fictional code caches: collectable objects that dissolve into programming symbols, not real explosives.
 const crateMeshes=new Map<string,T.Group>();const crateTargets:T.Object3D[]=[];
 const codeLabel=texture("CODE CACHE","{ } / E","#66bbaa");textures.push(codeLabel);
 for(const c of crates){
  const object=new T.Group();object.position.set(c.x,heightAt(c.x,c.z)+.13,c.z);scene.add(object);object.visible=!destroyed.has(c.id);
  const core=box("#284e51",0,.73,0,1.3,1.35,1.3,object);core.userData.crate=c.id;crateTargets.push(core);
  for(const xx of [-.57,.57])for(const zz of [-.57,.57])box("#5ec7ac",xx,.73,zz,.15,1.43,.15,object);
  box("#204143",0,1.38,0,1.42,.1,1.42,object);
  const badge=new T.Sprite(new T.SpriteMaterial({map:codeLabel,transparent:true,depthTest:true}));badge.position.set(0,1.94,0);badge.scale.set(2.5,.78,1);badge.userData.crate=c.id;object.add(badge);crateTargets.push(badge);crateMeshes.set(c.id,object);
 }
 const burstGlyphs=["{ }","</>","01","JS","=>","AMK"].map((name,i)=>{const c=document.createElement("canvas");c.width=256;c.height=128;const g=c.getContext("2d")!;g.clearRect(0,0,256,128);g.shadowBlur=18;g.shadowColor=i%2?"#ffcc66":"#57ffc4";g.fillStyle=i%2?"#ffe59a":"#9affe0";g.font="bold 75px monospace";g.textAlign="center";g.textBaseline="middle";g.fillText(name,128,64,245);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;textures.push(t);return t});
 const particles:Array<{sprite:T.Sprite;v:T.Vector3;life:number;max:number}>=[];let ringLife=0;const burstRing=new T.Mesh(new T.RingGeometry(.23,.29,48),new T.MeshBasicMaterial({color:"#8fffca",transparent:true,opacity:0,depthWrite:false,side:T.DoubleSide}));burstRing.rotation.x=-Math.PI/2;burstRing.visible=false;scene.add(burstRing);
 for(let i=0;i<30;i++){const sprite=new T.Sprite(new T.SpriteMaterial({map:burstGlyphs[i%burstGlyphs.length],transparent:true,depthWrite:false,opacity:0}));sprite.visible=false;scene.add(sprite);particles.push({sprite,v:new T.Vector3(),life:0,max:1})}
 function startBurst(c:{x:number;z:number}){
  const y=heightAt(c.x,c.z)+1.15;ringLife=1;burstRing.position.set(c.x,heightAt(c.x,c.z)+.19,c.z);burstRing.scale.setScalar(1);burstRing.visible=true;burstRing.material.opacity=.85;
  for(let i=0;i<particles.length;i++){const p=particles[i];const a=i*Math.PI*2/particles.length;const force=2.8+(i%5)*.8;p.life=p.max=1.26+(i%4)*.16;p.sprite.position.set(c.x+Math.cos(a)*.26,y+(i%3)*.18,c.z+Math.sin(a)*.26);p.sprite.scale.set(.95+(i%4)*.16,.48+(i%3)*.08,1);p.v.set(Math.cos(a)*force,2.4+(i%4)*.55,Math.sin(a)*force);p.sprite.material.opacity=1;p.sprite.visible=true}
 }
 function destroyCrate(id?:string){const c=id?crates.find(q=>q.id===id&&!destroyed.has(q.id)):nearestCrate(x,z,destroyed);if(!c||Math.hypot(c.x-x,c.z-z)>4.5)return false;
  destroyed.add(c.id);const group=crateMeshes.get(c.id);if(group)group.visible=false;canvas.dataset.lastBurst=c.id;callbacks.onBreak(c.id);startBurst(c);publish();return true}
 // Animated stylized third-person avatar with articulated arms/legs, hoodie, shoes and original AMK back badge.
 const person=new T.Group();scene.add(person);person.visible=true;
 const torso=mesh(boxG,"#245357",0,1.17,0,.66,.64,.39,person);box("#345c5d",0,1.52,.015,.57,.13,.32,person);
 cyl("#a46e51",0,1.58,0,.12,.12,person);mesh(sphereG,"#bf8d65",0,1.78,0,.23,.27,.225,person);mesh(sphereG,"#292f2d",0,1.95,.034,.235,.135,.233,person);box("#23302d",0,1.56,.14,.36,.13,.21,person);
 const backTexture=texture("AMK","","#d7bb81");textures.push(backTexture);const back=new T.Mesh(new T.PlaneGeometry(.41,.15),new T.MeshBasicMaterial({map:backTexture}));back.position.set(0,1.21,.201);person.add(back);
 const arms:T.Group[]=[],legs:T.Group[]=[];
 for(const side of [-1,1]){
  const arm=new T.Group();arm.position.set(side*.39,1.43,0);person.add(arm);box("#2e5b5d",0,-.22,0,.16,.46,.19,arm);mesh(sphereG,"#bf8d65",0,-.48,0,.092,.12,.095,arm);arms.push(arm);
  const leg=new T.Group();leg.position.set(side*.18,.77,0);person.add(leg);box("#273a3c",0,-.33,0,.22,.66,.25,leg);box("#252d2e",0,-.69,-.062,.24,.15,.36,leg);legs.push(leg);
 }
 const keys={up:false,down:false,left:false,right:false,boost:false};let x=spawn.x,z=spawn.z,yaw=spawn.yaw,speed=0,walking=true,active=true,paused=false,top=false,inspect=false,frame=0,last=0,lastPublish=0,night=false,disposed=false;
 let walkAngle=spawn.yaw,carOrbit=0;let personPhase=0;
 let parked={x:spawn.x+3.8,z:spawn.z-.4,yaw:0};
 car.position.set(parked.x,heightAt(parked.x,parked.z)+.14,parked.z);person.position.set(x,heightAt(x,z)+.13,z);
 let highQuality=Boolean(callbacks.quality),lastWaterDraw=0;const camGoal=new T.Vector3();const look=new T.Vector3();
 function canEnter(){return Math.hypot(x-parked.x,z-parked.z)<5.1}
 function publish(){const crate=nearestCrate(x,z,destroyed);canvas.dataset.playerMode=walking?"walking":"driving";callbacks.onState({x,z,speed,near:nearestPlace(x,z)?.id??null,walking,nearCrate:crate?.id??null,canEnterCar:canEnter()});}
 function setCamera(immediate=false){
  const y=heightAt(x,z),view=walking?walkAngle:yaw+carOrbit,dirX=Math.sin(view),dirZ=Math.cos(view);
  if(inspect){const ox=walking?parked.x:x,oz=walking?parked.z:z,oy=heightAt(ox,oz),inward=ox>2?-1:ox<-2?1:1;camGoal.set(ox+inward*7.3,oy+4.6,oz+5.7);look.set(ox,oy+.85,oz)}
  else if(top){camGoal.set(0,253,110);look.set(0,0,0)}
  else{const dist=walking?9.8:16.4;camGoal.set(x+dirX*dist,y+(walking?4.9:7.5),z+dirZ*dist);look.set(x-dirX*(walking?3.2:5.8),y+(walking?1.5:1.2),z-dirZ*(walking?3.2:5.8));const blocked=(px:number,pz:number,py:number)=>[...places,...secondaryBuildings].some(b=>Math.abs(px-b.x)<b.w/2+.2&&Math.abs(pz-b.z)<b.d/2+.2&&py<b.h+1);if(blocked(camGoal.x,camGoal.z,camGoal.y)){camGoal.x=x+dirX*dist*.62;camGoal.z=z+dirZ*dist*.62;camGoal.y=Math.max(y+6.8,camGoal.y);if(blocked(camGoal.x,camGoal.z,camGoal.y))camGoal.y=Math.max(camGoal.y,y+12)}}
  if(scene.fog instanceof T.Fog){scene.fog.near=top?300:160;scene.fog.far=top?600:455}if(immediate)camera.position.copy(camGoal);else camera.position.lerp(camGoal,.17);camera.lookAt(look);
 }
 function draw(){setCamera();if(!reduced){const time=performance.now();for(const marker of fragmentMeshes.values())if(marker.visible)marker.rotation.y=time*.0011;for(const wave of riverWaves){wave.position.z=wave.userData.baseZ+Math.sin(time*.0014+wave.userData.phase)*.18;wave.scale.x=1.15+Math.sin(time*.001+wave.userData.phase)*.32;}}sun.target.position.set(x,heightAt(x,z),z);sun.position.set(x-48,40+heightAt(x,z),z+36);sun.target.updateMatrixWorld();renderer.render(scene,camera)}
 const resize=()=>{if(disposed)return;const w=Math.max(1,host.clientWidth),h=Math.max(1,host.clientHeight);renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();draw()};const ro=new ResizeObserver(resize);ro.observe(host);
 const reduced=matchMedia("(prefers-reduced-motion: reduce)").matches;
 function loop(now:number){
  if(disposed)return;frame=requestAnimationFrame(loop);if(!active||document.hidden){last=now;return}
  const dt=Math.min(.06,(now-(last||now))/1000);last=now;if(paused)return;
  const turn=Number(keys.right)-Number(keys.left),throttle=Number(keys.up)-Number(keys.down);let changed=false;
  if(walking){
   let dx=turn*Math.cos(walkAngle)-throttle*Math.sin(walkAngle),dz=-turn*Math.sin(walkAngle)-throttle*Math.cos(walkAngle);const moving=Math.hypot(dx,dz);
   const max=keys.boost?8.0:5.2;
   if(moving){dx/=moving;dz/=moving;speed=Math.min(max,speed+18*dt);const target=Math.atan2(-dx,-dz);const delta=Math.atan2(Math.sin(target-yaw),Math.cos(target-yaw));yaw+=delta*Math.min(1,dt*13);const nx=x+dx*speed*dt,nz=z+dz*speed*dt;if(!collides(nx,z,.36))x=nx;if(!collides(x,nz,.36))z=nz;changed=true}
   else{speed=0}
   personPhase+=speed*dt*2.2;for(let i=0;i<2;i++){const angle=!reduced&&speed>0?Math.sin(personPhase+i*Math.PI)*.48:0;legs[i].rotation.x=angle;arms[i].rotation.x=-angle*.75}
   person.position.set(x,heightAt(x,z)+.13+(speed&&!reduced?Math.abs(Math.sin(personPhase))*.035:0),z);person.rotation.y=yaw;
  }else{
   const max=keys.boost&&boostUnlocked?25:16;
   if(throttle!==0){speed=clamp(speed+throttle*12*dt,-max*.55,max);changed=true}else{speed*=Math.exp(-dt*3.3);if(Math.abs(speed)<.04)speed=0}
   if(turn&&Math.abs(speed)>.03){yaw-=turn*dt*1.65*Math.sign(speed);changed=true}
   if(Math.abs(speed)>.02){const nx=x-Math.sin(yaw)*speed*dt,nz=z-Math.cos(yaw)*speed*dt;let hit=false;if(!collides(nx,z,1.02))x=nx;else hit=true;if(!collides(x,nz,1.02))z=nz;else hit=true;if(hit)speed*=.25;changed=true;for(const w of wheels)w.rotation.x+=speed*dt*2.6;for(const w of modelWheels)w.rotateX(speed*dt*2.6)}
   car.position.set(x,heightAt(x,z)+.14,z);car.rotation.y=yaw;parked={x,z,yaw};
  }
  for(const item of fragments){if(!collected.has(item.id)&&Math.hypot(x-item.x,z-item.z)<1.35){collected.add(item.id);fragmentMeshes.get(item.id)!.visible=false;callbacks.onPickup(item.id);changed=true}}
  let burstActive=false;if(ringLife>0){ringLife-=dt*1.7;burstRing.scale.setScalar(1+(1-Math.max(0,ringLife))*13);burstRing.material.opacity=Math.max(0,ringLife)*.85;burstRing.visible=ringLife>0;burstActive=true}for(const p of particles){if(p.life<=0)continue;p.life-=dt;if(p.life<=0){p.sprite.visible=false;changed=true;continue}burstActive=true;if(!reduced){p.v.y-=5.8*dt;p.sprite.position.addScaledVector(p.v,dt)}p.sprite.material.opacity=Math.max(0,p.life/p.max);}
  const movingCam=camera.position.distanceTo(camGoal)>.045,ambientMotion=highQuality&&!reduced&&nearWater(x,z)&&now-lastWaterDraw>280;
  if(changed||movingCam||ambientMotion||burstActive){lastWaterDraw=now;if(reduced)setCamera(true);draw()}
  if(now-lastPublish>=150){lastPublish=now;const near=nearestPlace(x,z);if(near)loadKiosk(near.id);publish()}
 }
 const lost=(e:Event)=>{e.preventDefault();callbacks.onError();dispose()};canvas.addEventListener("webglcontextlost",lost);
 function setNight(v:boolean){night=v;scene.background=new T.Color(v?"#182d4a":"#d9c5a7");scene.fog=new T.Fog(v?"#203350":"#e0c8a5",160,455);sun.intensity=v?.65:3.1;ambient.intensity=v?.83:1.35;fill.intensity=v?.3:.53;windowsMat.emissiveIntensity=v?1.1:0;for(const beam of beams)beam.intensity=v?13:0;renderer.toneMappingExposure=v?1.05:.96;draw()}
 function waypoint(id:CityId){const p=places.find(p=>p.id===id);if(!p)return;loadKiosk(id);x=p.bay[0];z=p.bay[1];yaw=0;speed=0;walkAngle=0;carOrbit=0;inspect=false;top=false;walking=true;person.visible=true;person.position.set(x,heightAt(x,z)+.13,z);person.rotation.y=yaw;const pz=z+3;parked=collides(x,pz,1.02)?{x:x,z:z-3,yaw:0}:{x,z:pz,yaw:0};car.visible=true;car.position.set(parked.x,heightAt(parked.x,parked.z)+.14,parked.z);car.rotation.y=parked.yaw;setCamera(true);draw();publish()}
 function reset(){x=spawn.x;z=spawn.z;yaw=spawn.yaw;speed=0;walking=true;walkAngle=0;carOrbit=0;inspect=false;top=false;person.visible=true;person.position.set(x,heightAt(x,z)+.13,z);person.rotation.y=yaw;parked={x:spawn.x+3.8,z:spawn.z-.4,yaw:0};car.visible=true;car.position.set(parked.x,heightAt(parked.x,parked.z)+.14,parked.z);car.rotation.y=parked.yaw;setCamera(true);draw();publish()}
 function toggleWalk(){
  speed=0;inspect=false;top=false;
  if(!walking){parked={x,z,yaw};const nx=x+1.7;if(!collides(nx,z,.36))x=nx;else if(!collides(x-1.7,z,.36))x-=1.7;else return;walking=true;walkAngle=yaw;person.visible=true;person.position.set(x,heightAt(x,z)+.13,z);}
  else if(!canEnter()){for(const [dx,dz] of [[2.8,0],[-2.8,0],[0,3],[0,-3]]){if(!collides(x+dx,z+dz,1.02)){parked={x:x+dx,z:z+dz,yaw};car.position.set(parked.x,heightAt(parked.x,parked.z)+.14,parked.z);car.rotation.y=yaw;break}}}
  else{x=parked.x;z=parked.z;yaw=parked.yaw;carOrbit=0;walking=false;person.visible=false}
  setCamera(true);draw();publish();
 }
 const fallbackParts=[...car.children];const beams:T.SpotLight[]=[];
 for(const side of [-1,1]){const beam=new T.SpotLight("#eee5c5",0,14,.31,.65,1.4);beam.position.set(side*.57,.62,-1.9);beam.target.position.set(side*.45,.05,-12);car.add(beam,beam.target);beams.push(beam)}
 canvas.setAttribute("data-car-model","lite");let modelLoading=false;
 async function loadRealRoadster(){
  if(modelLoading||modelRoot||disposed)return;modelLoading=true;canvas.setAttribute("data-car-model","loading");
  try{
   const [{GLTFLoader},{MeshoptDecoder}]=await Promise.all([import("three/addons/loaders/GLTFLoader.js"),import("three/addons/libs/meshopt_decoder.module.js")]);
   const loader=new GLTFLoader();loader.setMeshoptDecoder(MeshoptDecoder);
   const gltf=await loader.loadAsync("/models/amk-roadster.glb");if(disposed){gltf.scene.traverse(o=>{if(o instanceof T.Mesh){o.geometry.dispose();(Array.isArray(o.material)?o.material:[o.material]).forEach(m=>m.dispose())}});return}
   const root=new T.Group();gltf.scene.rotation.y=Math.PI;root.add(gltf.scene);root.updateMatrixWorld(true);
   const b=new T.Box3().setFromObject(root);const size=b.getSize(new T.Vector3());
   if(!Number.isFinite(size.z)||size.z<=0)throw Error("Invalid vehicle bounds");
   root.scale.setScalar(4.25/size.z);root.updateMatrixWorld(true);const bb=new T.Box3().setFromObject(root),centre=bb.getCenter(new T.Vector3());
   root.position.set(-centre.x,-bb.min.y,-centre.z);
   gltf.scene.traverse(o=>{if(o instanceof T.Mesh){o.castShadow=true;o.receiveShadow=true}});
   const wheelNames=new Set(["TR.DEF-Wheel.Ft.R","TR.DEF-Wheel.Ft.L","TR.DEF-Wheel.Bk.R","TR.DEF-Wheel.Bk.L"]);
   modelWheels=[];gltf.scene.traverse(o=>{if(wheelNames.has(o.userData.name??o.name))modelWheels.push(o);if(o instanceof T.Mesh){for(const m of Array.isArray(o.material)?o.material:[o.material])if(m instanceof T.MeshStandardMaterial&&m.name.includes("car_main_paint")){m.color.set("#9b2535");m.metalness=.42;m.roughness=.25;}}});
   canvas.dataset.modelWheels=String(modelWheels.length);
   modelRoot=root;car.add(root);root.visible=highQuality;fallbackParts.forEach(p=>p.visible=!highQuality);canvas.setAttribute("data-car-model",highQuality?"tesla-roadster":"lite");draw();
  }catch{if(!disposed)canvas.setAttribute("data-car-model","fallback")}finally{modelLoading=false}
 }
 function clear(){for(const k of Object.keys(keys) as (keyof Keys)[])keys[k]=false;speed=0}
 function dispose(){if(disposed)return;disposed=true;cancelAnimationFrame(frame);ro.disconnect();canvas.removeEventListener("webglcontextlost",lost);canvas.removeEventListener("click",selectKiosk);canvas.removeEventListener("pointerdown",startDrag);canvas.removeEventListener("pointermove",moveDrag);canvas.removeEventListener("pointerup",endDrag);canvas.removeEventListener("pointercancel",endDrag);const geo=new Set<T.BufferGeometry>(),material=new Set<T.Material>();scene.traverse(o=>{if(o instanceof T.Mesh){geo.add(o.geometry);for(const m of Array.isArray(o.material)?o.material:[o.material])material.add(m)}});geo.forEach(g=>g.dispose());cache.forEach(m=>material.add(m));material.forEach(m=>m.dispose());textures.forEach(t=>t.dispose());surfaceTextures.forEach(t=>t.dispose());environment.dispose();renderer.dispose();canvas.remove()}
 resize();setCamera(true);draw();publish();frame=requestAnimationFrame(loop);if(highQuality)void loadRealRoadster();
 return {keys,waypoint,reset,toggleWalk,setNight,setTop(v){top=v;inspect=false;setCamera(true);draw()},setInspect(v){inspect=v;top=false;setCamera(true);draw()},setPaused(v){paused=v;clear();if(!v)draw()},setActive(v){active=v;if(!v)clear();else draw()},setCollected(ids){collected.clear();ids.forEach(id=>collected.add(id));for(const [id,o] of fragmentMeshes)o.visible=!collected.has(id);draw()},setDestroyed(ids){destroyed.clear();ids.forEach(id=>destroyed.add(id));for(const [id,o] of crateMeshes)o.visible=!destroyed.has(id);draw();publish()},breakCrate(){return destroyCrate()},orbit(delta){if(walking)walkAngle+=delta;else carOrbit+=delta;top=false;inspect=false;setCamera(true);draw()},setBoost(v){boostUnlocked=v},setQuality(v){highQuality=v;scene.environment=v?environment:null;if(v&&!modelRoot&&!modelLoading)void loadRealRoadster();if(modelRoot){modelRoot.visible=v;fallbackParts.forEach(p=>p.visible=!v);canvas.setAttribute("data-car-model",v?"tesla-roadster":"lite")}renderer.setPixelRatio(Math.min(window.devicePixelRatio,v?2:1));renderer.shadowMap.enabled=v;resize()},dispose};
}
