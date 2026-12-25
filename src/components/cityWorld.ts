import * as T from "three";
import {mergeGeometries} from "three/addons/utils/BufferGeometryUtils.js";
import {places,spawn,collides,clamp,nearestPlace,type CityId} from "@/lib/city";

type Keys={up:boolean;down:boolean;left:boolean;right:boolean;boost:boolean};
export type CitySnapshot={x:number;z:number;speed:number;near:CityId|null;walking:boolean};
export type CityEngine={keys:Keys;waypoint:(id:CityId)=>void;reset:()=>void;toggleWalk:()=>void;setNight:(night:boolean)=>void;setTop:(top:boolean)=>void;setPaused:(paused:boolean)=>void;setActive:(active:boolean)=>void;dispose:()=>void};
type Callbacks={onState:(s:CitySnapshot)=>void;onError:()=>void};

export function createCity(host:HTMLElement, callbacks:Callbacks):CityEngine{
 const renderer=new T.WebGLRenderer({antialias:true,alpha:false,powerPreference:"high-performance"});
 renderer.setPixelRatio(Math.min(window.devicePixelRatio,1.5));renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;
 renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.12;
 const canvas=renderer.domElement;canvas.setAttribute("aria-label","AMK Creative City 3D");canvas.setAttribute("data-city-canvas","");canvas.style.display="block";host.appendChild(canvas);
 const scene=new T.Scene();scene.background=new T.Color("#9ec6c8");scene.fog=new T.Fog("#a6c9c6",75,160);
 const camera=new T.PerspectiveCamera(43,1,.1,200);
 const ambient=new T.HemisphereLight("#ecf4ee","#81735d",2.2);scene.add(ambient);
 const sun=new T.DirectionalLight("#ffe3b3",3.0);sun.position.set(-32,48,28);sun.castShadow=true;
 sun.shadow.mapSize.set(1024,1024);sun.shadow.camera.left=-36;sun.shadow.camera.right=36;sun.shadow.camera.top=40;sun.shadow.camera.bottom=-40;sun.shadow.camera.far=110;sun.shadow.normalBias=.045;scene.add(sun);
 const cache=new Map<string,T.MeshStandardMaterial>();
 const mats=(color:string)=>{let m=cache.get(color);if(!m){m=new T.MeshStandardMaterial({color,roughness:.82});cache.set(color,m)}return m};
 const boxG=new T.BoxGeometry(1,1,1),cylG=new T.CylinderGeometry(1,1,1,12),sphereG=new T.SphereGeometry(1,12,8),coneG=new T.ConeGeometry(1,1,5);
 function mesh(g:T.BufferGeometry,color:string,x:number,y:number,z:number,sx:number,sy:number,sz:number,parent:T.Object3D=scene,cast=true){const o=new T.Mesh(g,mats(color));o.position.set(x,y,z);o.scale.set(sx,sy,sz);o.castShadow=cast;o.receiveShadow=true;parent.add(o);return o}
 function box(color:string,x:number,y:number,z:number,w:number,h:number,d:number,parent:T.Object3D=scene,cast=true){return mesh(boxG,color,x,y,z,w,h,d,parent,cast)}
 function cyl(color:string,x:number,y:number,z:number,r:number,h:number,parent:T.Object3D=scene){return mesh(cylG,color,x,y,z,r,h,r,parent)}
 const grass="#8d9c79",sand="#d8bc90",walk="#d6c9b6",road="#555f63";
 box("#447f85",0,-.6,0,160,.35,160,scene,false);
 box("#599998",-39,-.36,0,39,.35,75,scene,false);
 box("#6caaa6",-26,-.25,0,15,.13,72,scene,false);
 box(sand,-22,-.16,1,9,.28,66,scene,false);
 box("#c6b89d",0,-.28,1,43,.5,60,scene,false);
 box(walk,0,-.02,1,42,.12,59,scene,false);
 box(road,0,.065,1,12,.12,58,scene,false);
 for(const z of [-22,-8,7,22])box(road,0,.074,z,42,.14,5.0,scene,false);
 for(let z=-26;z<29;z+=3.6)box("#dbc79d",0,.155,z,.13,.027,1.45,scene,false);
 for(const x of [-5.6,5.6])box("#e3d3b8",x,.15,1,.13,.03,57.5,scene,false);
 for(const z of [-22,-8,7,22])for(const x of [-18,-15,-12,-9,9,12,15,18])box("#eee8d4",x,.16,z,1,.03,.14,scene,false);
 box("#d0aa79",-20,.12,1,2,.2,59,scene,false);
 for(let i=0;i<13;i++){const z=-27+i*4.5;box("#ad997f",-20,.5,z,.22,.85,.22);if(i<12)box("#ad997f",-20,.85,z+2.25,.1,.12,4.5)}
 // sea foam, promenade, shelters and planting
 for(let i=0;i<13;i++){const z=-30+i*5;box("#c4e0d6",-24.5+Math.sin(i*1.5)*.5,-.13,z,1.8,.03,1.8,scene,false)}
 function palm(x:number,z:number,s=1){cyl("#8d6a4c",x,1.8*s,z,.15*s,3.6*s);for(let k=0;k<7;k++){const a=k*Math.PI*2/7;const leaf=mesh(coneG,k%2?"#547a5d":"#789466",x+Math.cos(a)*.7*s,3.6*s,z+Math.sin(a)*.7*s,.5*s,2.3*s,.25*s);leaf.rotation.z=-Math.PI/2.5;leaf.rotation.y=-a;leaf.rotateOnWorldAxis(new T.Vector3(0,1,0),a);}}
 for(let i=0;i<11;i++)palm(-18.6,-26+i*5.1,.82+(i%3)*.12);
 for(let i=0;i<8;i++){const z=-25+i*7.4;const shade=cyl("#d79d6d",-22.4,1.85,z,.12,3.3);mesh(coneG,i%2?"#d0b584":"#9b6753",-22.4,3.55,z,1.2,.65,1.2);box("#bda77c",-22.4,.28,z,1.5,.2,1.4);}
 for(let i=0;i<14;i++){const z=-33+i*5.3;box(i%2?"#9bcac1":"#b6dcd0",-27.5+Math.sin(i*.8)*1.8,-.11,z,2.7,.022,.15,scene,false);}
 function tree(x:number,z:number){cyl("#705f4c",x,.9,z,.12,1.8);mesh(sphereG,"#729068",x,1.95,z,.8,1.1,.8);mesh(sphereG,"#93aa79",x+.45,2.3,z,.65,.72,.65)}
 for(const [x,z] of [[19,19],[19,10],[19,-5],[19,-21],[-8,20],[-8,9],[-8,-7],[-8,-22],[7,20],[7,8],[7,-7]])tree(x,z);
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
  if(p.id==="contact"){box("#be9b68",p.x,p.h+1.15,p.z,2.1,1.1,2.1);cyl("#dcdbc3",p.x,p.h+2.3,p.z,.08,2.1);mesh(sphereG,"#e6c47b",p.x,p.h+3.35,p.z,.3,.3,.3)}
  const bay=p.bay;box("#c9a763",bay[0],.175,bay[1],1.7,.04,1.7,scene,false);
  benches(p.x+side*1.5,p.z+p.d/2+1.1);
  // marker post by road
  cyl("#857a61",bay[0]-side*.6,.72,bay[1]+1.35,.08,1.25);
  box(p.color,bay[0]-side*.6,1.4,bay[1]+1.35,.65,.34,.65);
 }
 const windowsMat=new T.MeshStandardMaterial({color:"#567c77",roughness:.8,emissive:"#ffc267",emissiveIntensity:0});
 nightWindows.forEach(x=>x.material=windowsMat);
 // plaza & starting arch
 for(const x of [-4.1,4.1])box("#b99c6e",x,1.85,26,.65,3.7,.66);
 box("#334b44",0,3.7,26,8.9,.8,.8); const archCanvas=document.createElement("canvas");archCanvas.width=1536;archCanvas.height=160;const ac=archCanvas.getContext("2d")!;ac.fillStyle="#334b44";ac.fillRect(0,0,1536,160);ac.fillStyle="#d7ab65";ac.fillRect(18,10,10,140);ac.textAlign="center";ac.font="bold 96px sans-serif";ac.fillStyle="#ffe4a4";ac.fillText("AMK  /  FROM GAZA TO THE WORLD",768,112,1450);const archTex=new T.CanvasTexture(archCanvas);archTex.colorSpace=T.SRGBColorSpace;textures.push(archTex);
 const arch=new T.Mesh(new T.PlaneGeometry(7.8,.7),new T.MeshBasicMaterial({map:archTex,side:T.DoubleSide}));arch.position.set(0,3.7,26.42);scene.add(arch);
 // Bake immobile architecture into material batches: avoid hundreds of draw calls per frame.
 scene.updateMatrixWorld(true);
 const groups=new Map<string,{items:T.Mesh[];mat:T.Material;cast:boolean;receive:boolean}>();
 for(const child of [...scene.children])if(child instanceof T.Mesh&&child.material instanceof T.MeshStandardMaterial){
   const key=child.material.uuid+":"+child.castShadow+":"+child.receiveShadow;
   const g=groups.get(key)||{items:[],mat:child.material,cast:child.castShadow,receive:child.receiveShadow};g.items.push(child);groups.set(key,g);
 }
 for(const group of groups.values()){if(group.items.length<2)continue;const clones=group.items.map(i=>i.geometry.clone().applyMatrix4(i.matrixWorld));const geometry=mergeGeometries(clones,false);clones.forEach(g=>g.dispose());if(!geometry)continue;const batched=new T.Mesh(geometry,group.mat);batched.castShadow=group.cast;batched.receiveShadow=group.receive;group.items.forEach(i=>scene.remove(i));scene.add(batched)}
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
 const wheels:T.Object3D[]=[];
 for(const side of [-1,1])for(const z of [-1.05,1.05]){
  const wheel=new T.Group();wheel.position.set(side*.91,.38,z);car.add(wheel);
  const tyre=cyl("#171d20",0,0,0,.381,.30,wheel);tyre.rotation.z=Math.PI/2;
  const rim=new T.Mesh(new T.CylinderGeometry(.29,.29,.31,24),trim);rim.rotation.z=Math.PI/2;wheel.add(rim);
  const hub=new T.Mesh(new T.CylinderGeometry(.10,.10,.33,16),gold);hub.rotation.z=Math.PI/2;wheel.add(hub);
  for(let i=0;i<7;i++){const a=i*Math.PI*2/7;const spoke=new T.Mesh(new T.BoxGeometry(.035,.23,.034),gold);spoke.position.set(side*.17,Math.cos(a)*.13,Math.sin(a)*.13);spoke.rotation.x=a;wheel.add(spoke)}
  wheels.push(wheel);
 }
 const plateTex=texture("AMK","01","#cda35f");textures.push(plateTex);const plate=new T.Mesh(new T.PlaneGeometry(.53,.19),new T.MeshBasicMaterial({map:plateTex,side:T.DoubleSide}));plate.position.set(0,.49,1.727);car.add(plate);
 const person=new T.Group();scene.add(person);person.visible=false;mesh(sphereG,"#bf8d65",0,1.5,0,.22,.25,.22,person);box("#304b48",0,1.06,0,.53,.55,.34,person);box("#bf945e",-.16,.38,0,.18,.7,.22,person);box("#bf945e",.16,.38,0,.18,.7,.22,person);
 const keys={up:false,down:false,left:false,right:false,boost:false};let x=spawn.x,z=spawn.z,yaw=spawn.yaw,speed=0,walking=false,active=true,paused=false,top=false,frame=0,last=0,lastPublish=0,night=false,disposed=false;
 car.position.set(x,.16,z);
 let parked={x,z,yaw};const camGoal=new T.Vector3();const look=new T.Vector3();
 function publish(){callbacks.onState({x,z,speed,near:nearestPlace(x,z)?.id??null,walking});}
 function setCamera(immediate=false){const carDir=new T.Vector3(Math.sin(yaw),0,Math.cos(yaw));
 if(top){camGoal.set(x,44,z+21);look.set(x,0,z-3)}else{camGoal.set(x+carDir.x*9-8,14.5,z+carDir.z*12+3);look.set(x-1,1,z-3)}
 if(immediate)camera.position.copy(camGoal);else camera.position.lerp(camGoal,.12);
 camera.lookAt(look);
 }
 function draw(){setCamera();renderer.render(scene,camera)}
 const resize=()=>{if(disposed)return;const w=Math.max(1,host.clientWidth),h=Math.max(1,host.clientHeight);renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();draw()};const ro=new ResizeObserver(resize);ro.observe(host);
 const reduced=matchMedia("(prefers-reduced-motion: reduce)").matches;
 // movement is continuous, frame-rate independent; collision resolved independently on X/Z
 function loop(now:number){if(disposed)return;frame=requestAnimationFrame(loop);if(!active||document.hidden){last=now;return}const dt=Math.min(.06,(now-(last||now))/1000);last=now;if(paused)return;
 const turn=Number(keys.right)-Number(keys.left),throttle=Number(keys.up)-Number(keys.down);let changed=false;
 const max=walking?4.8:keys.boost?14:9;
 if(throttle!==0){speed=clamp(speed+throttle*(walking?18:12)*dt,-max*.55,max);changed=true}
 else {speed*=Math.exp(-dt*(walking?10:3.3));if(Math.abs(speed)<.04)speed=0}
 if(turn&&Math.abs(speed)>.03){yaw-=turn*dt*(walking?2.8:1.65)*Math.sign(speed);changed=true}
 if(Math.abs(speed)>.02){const nx=x-Math.sin(yaw)*speed*dt,nz=z-Math.cos(yaw)*speed*dt;const radius=walking?.36:1.02;let hit=false;if(!collides(nx,z,radius)){x=nx}else hit=true;if(!collides(x,nz,radius)){z=nz}else hit=true;if(hit)speed*=.25;changed=true;for(const w of wheels)w.rotation.x+=speed*dt*2.6}
 if(walking){person.position.set(x,.13,z);person.rotation.y=yaw;person.position.y=.13+(!reduced&&speed?Math.abs(Math.sin(now*.02))*.035:0)}
 else{car.position.set(x,.14,z);car.rotation.y=yaw}
 // Avoid the old continuous expensive idle renderer. Only render while moving / camera settles.
 const movingCam=camera.position.distanceTo(camGoal)>.045;
 if(changed||movingCam){if(reduced)setCamera(true);draw();}
 if(now-lastPublish>=150){lastPublish=now;publish()}
 }
 const lost=(e:Event)=>{e.preventDefault();callbacks.onError();dispose()};canvas.addEventListener("webglcontextlost",lost);
 function setNight(v:boolean){night=v;scene.background=new T.Color(v?"#243b4c":"#9ec6c8");scene.fog=new T.Fog(v?"#243b4c":"#a6c9c6",75,160);sun.intensity=v?.5:3;ambient.intensity=v?1.25:2.2;windowsMat.emissiveIntensity=v?.8:0;renderer.toneMappingExposure=v?1.0:1.12;draw()}
 function waypoint(id:CityId){const p=places.find(p=>p.id===id);if(!p)return;x=p.bay[0];z=p.bay[1];yaw=0;speed=0;walking=false;person.visible=false;car.visible=true;car.position.set(x,.14,z);car.rotation.y=yaw;setCamera(true);draw();publish()}
 function reset(){x=spawn.x;z=spawn.z;yaw=spawn.yaw;speed=0;walking=false;person.visible=false;car.visible=true;car.position.set(x,.14,z);car.rotation.y=yaw;setCamera(true);draw();publish()}
 function toggleWalk(){speed=0;if(!walking){parked={x,z,yaw};const nx=x+1.6;if(!collides(nx,z,.36))x=nx;else if(!collides(x-1.6,z,.36))x-=1.6;else return;walking=true;person.visible=true;person.position.set(x,.13,z)}else{x=parked.x;z=parked.z;yaw=parked.yaw;walking=false;person.visible=false}setCamera(true);draw();publish()}
 function clear(){for(const k of Object.keys(keys) as (keyof Keys)[])keys[k]=false;speed=0}
 function dispose(){if(disposed)return;disposed=true;cancelAnimationFrame(frame);ro.disconnect();canvas.removeEventListener("webglcontextlost",lost);const geo=new Set<T.BufferGeometry>(),material=new Set<T.Material>();scene.traverse(o=>{if(o instanceof T.Mesh){geo.add(o.geometry);for(const m of Array.isArray(o.material)?o.material:[o.material])material.add(m)}});geo.forEach(g=>g.dispose());cache.forEach(m=>material.add(m));material.forEach(m=>m.dispose());textures.forEach(t=>t.dispose());renderer.dispose();canvas.remove()}
 resize();setCamera(true);draw();publish();frame=requestAnimationFrame(loop);
 return {keys,waypoint,reset,toggleWalk,setNight,setTop(v){top=v;setCamera(true);draw()},setPaused(v){paused=v;clear();if(!v)draw()},setActive(v){active=v;if(!v)clear();else draw()},dispose};
}
