"use client";

import { useEffect,useRef,useState, type CSSProperties, type PointerEvent as ReactPointerEvent } from "react";
import * as THREE from "three";
import {COLS,ROWS,key,levels,type Point,type QuestState} from "@/lib/quest";
import type {Language} from "@/lib/portfolio";
import { QuestSoftwareRenderer } from "./QuestSoftwareRenderer";

const themes=[
 {floor:0x506d63,alt:0x466258,wall:0x334e44,trim:0xa88d5c,accent:0xd7ad69,light:0xc8e6cc,bg:0x1e302e},
 {floor:0x425c6b,alt:0x3e5162,wall:0x293b4c,trim:0x668b9c,accent:0x6ad0cb,light:0xc7eced,bg:0x172935},
 {floor:0x636a52,alt:0x575f48,wall:0x394839,trim:0xb3a16d,accent:0xc3da82,light:0xdef0c4,bg:0x283329},
];
type Theme=typeof themes[number];
const world=(p:Point)=>new THREE.Vector3(p[0]-(COLS-1)/2,0,p[1]-(ROWS-1)/2);
const radians=(x:number)=>x*Math.PI/180;
type Avatar={group:THREE.Group;arms:THREE.Group[];legs:THREE.Group[]};
type SceneObjects={stage:number;root:THREE.Group;avatar:Avatar;tokens:THREE.Group[];switches:{group:THREE.Group;led:THREE.MeshStandardMaterial;lever:THREE.Group}[];gates:{bars:THREE.Group;light:THREE.MeshStandardMaterial}[];terminal:THREE.MeshStandardMaterial;terminalDots:THREE.MeshStandardMaterial;exit:THREE.MeshStandardMaterial;portal:THREE.Mesh;portalSurface:THREE.MeshStandardMaterial;shadows:THREE.Mesh[];theme:Theme;dispose:()=>void};
const material=(color:THREE.ColorRepresentation,opts:THREE.MeshStandardMaterialParameters={})=>new THREE.MeshStandardMaterial({color,roughness:.74,metalness:.12,...opts});
const boxGeo=new THREE.BoxGeometry(1,1,1);
const cylGeo=new THREE.CylinderGeometry(1,1,1,24);
const sphereGeo=new THREE.SphereGeometry(1,16,12);
const octGeo=new THREE.OctahedronGeometry(1,0);
function block(parent:THREE.Object3D,mat:THREE.Material,x:number,y:number,z:number,w:number,h:number,d:number,cast=true){
 const m=new THREE.Mesh(boxGeo,mat);m.position.set(x,y,z);m.scale.set(w,h,d);m.castShadow=cast;m.receiveShadow=true;parent.add(m);return m;
}
function cylinder(parent:THREE.Object3D,mat:THREE.Material,x:number,y:number,z:number,r:number,h:number,cast=true){
 const m=new THREE.Mesh(cylGeo,mat);m.position.set(x,y,z);m.scale.set(r,h,r);m.castShadow=cast;m.receiveShadow=true;parent.add(m);return m;
}
function ball(parent:THREE.Object3D,mat:THREE.Material,x:number,y:number,z:number,r:number,sz=1){
 const m=new THREE.Mesh(sphereGeo,mat);m.position.set(x,y,z);m.scale.set(r,r*sz,r);m.castShadow=true;parent.add(m);return m;
}
function createAvatar(root:THREE.Group,m:(c:THREE.ColorRepresentation,o?:THREE.MeshStandardMaterialParameters)=>THREE.MeshStandardMaterial):Avatar{
 const navy=m(0x233f59),navyLight=m(0x365f77),skin=m(0xc79065),hair=m(0x222421),pants=m(0x28353d),sole=m(0x171e20),white=m(0xeee5d0),badge=m(0xe5bd82,{emissive:0x856238,emissiveIntensity:.23});
 const group=new THREE.Group();group.userData.cpuDynamic=true;root.add(group);
 block(group,navy,0,.57,0,.43,.43,.27);
 block(group,navyLight,0,.67,.147,.38,.12,.025);
 block(group,white,0,.67,.171,.045,.28,.02);
 block(group,badge,-.13,.66,.168,.07,.07,.02);
 block(group,pants,0,.34,0,.4,.14,.25);
 block(group,skin,0,.83,0,.14,.10,.13);
 ball(group,skin,0,1.02,.01,.205,1.08);
 ball(group,hair,0,1.125,-.045,.207,.61);
 block(group,hair,0,1.165,.02,.30,.085,.25);
 ball(group,skin,-.204,1.01,.01,.035);
 ball(group,skin,.204,1.01,.01,.035);
 ball(group,hair,-.073,1.036,.192,.018);
 ball(group,hair,.073,1.036,.192,.018);
 block(group,skin,0,.995,.213,.046,.05,.045);
 const arms:THREE.Group[]=[],legs:THREE.Group[]=[];
 for(const sign of [-1,1]){
  const arm=new THREE.Group();arm.position.set(sign*.265,.75,0);group.add(arm);arms.push(arm);
  block(arm,navyLight,0,-.135,0,.13,.30,.14);ball(arm,skin,0,-.31,0,.071,.85);
  const leg=new THREE.Group();leg.position.set(sign*.115,.32,0);group.add(leg);legs.push(leg);
  block(leg,pants,0,-.13,0,.16,.28,.17);block(leg,sole,0,-.27,.04,.19,.10,.27);
 }
 // A small gold-backed laptop bag, distinctive from generic player cubes.
 block(group,navyLight,0,.57,-.196,.34,.36,.15);
 block(group,badge,0,.72,-.28,.28,.055,.018);
 return {group,arms,legs};
}
function createLevel(stage:number):SceneObjects{
 const lv=levels[stage],theme=themes[stage],root=new THREE.Group(),materials:THREE.Material[]=[];
 const m=(c:THREE.ColorRepresentation,o?:THREE.MeshStandardMaterialParameters)=>{const mat=material(c,o);materials.push(mat);return mat};
 const floorA=m(theme.floor),floorB=m(theme.alt),base=m(0x23342f),edge=m(theme.trim),wall=m(theme.wall),walltop=m(theme.wall,{color:new THREE.Color(theme.wall).multiplyScalar(1.27)}),dark=m(0x1d302e),cream=m(0xd6c8ad),screen=m(theme.light,{emissive:theme.accent,emissiveIntensity:.32}),gold=m(0xf4ca70,{emissive:0xd9a13a,emissiveIntensity:.42,metalness:.42,roughness:.31}),black=m(0x172624);
 // A layered pedestal, inset tile surfaces and a clean beveled-looking perimeter.
 block(root,base,0,-.36,0,COLS+.58,.5,ROWS+.58).userData.cpuLayer=-2;
 block(root,edge,0,-.13,0,COLS+.33,.09,ROWS+.33).userData.cpuLayer=-1.9;
 block(root,base,0,-.055,0,COLS+.09,.10,ROWS+.09).userData.cpuLayer=-1.8;
 // Use instancing for the full floor and wall modules.
 for(const [mat,parity] of [[floorA,0],[floorB,1]] as const){
  const cells:Point[]=[];for(let r=0;r<ROWS;r++)for(let c=0;c<COLS;c++)if((c+r)%2===parity)cells.push([c,r]);
  const mesh=new THREE.InstancedMesh(boxGeo,mat,cells.length);const obj=new THREE.Object3D();
  cells.forEach((p,i)=>{const v=world(p);obj.position.set(v.x,.015,v.z);obj.scale.set(.975,.085,.975);obj.updateMatrix();mesh.setMatrixAt(i,obj.matrix)});mesh.receiveShadow=true;mesh.userData.cpuLayer=-1;root.add(mesh);
 }
 const shell=new THREE.Group();root.add(shell);
 const walls:Point[]=[];for(let r=0;r<ROWS;r++)for(let c=0;c<COLS;c++)if(lv.walls.has(key([c,r])))walls.push([c,r]);
 const obj=new THREE.Object3D();
 const bases=new THREE.InstancedMesh(boxGeo,wall,walls.length),tops=new THREE.InstancedMesh(boxGeo,walltop,walls.length);
 walls.forEach((p,i)=>{
  const v=world(p),perimeter=p[0]===0||p[0]===COLS-1||p[1]===0||p[1]===ROWS-1;
  const h=perimeter ? .38 : .48;
  obj.position.set(v.x,h/2+.04,v.z);obj.scale.set(.87,h,.87);obj.updateMatrix();bases.setMatrixAt(i,obj.matrix);
  obj.position.set(v.x,h+.055,v.z);obj.scale.set(.90,.07,.90);obj.updateMatrix();tops.setMatrixAt(i,obj.matrix);
  if(!perimeter){
   if(stage===0){
    block(shell,edge,v.x,.61,v.z,.76,.12,.67);
    block(shell,dark,v.x,.78,v.z-.18,.08,.21,.09);
    block(shell,black,v.x,.95,v.z-.19,.59,.32,.09);
    block(shell,screen,v.x,.95,v.z-.137,.49,.235,.018);
    for(let j=0;j<3;j++)block(shell,cream,v.x-.1+j*.05,.91+j*.06,v.z-.121,.14,.013,.012,false);
    block(shell,dark,v.x,.685,v.z+.12,.49,.035,.22,false);
   }else if(stage===1){
    block(shell,dark,v.x,.89,v.z,.63,.76,.61);
    for(let j=0;j<4;j++){
     block(shell,edge,v.x,.65+j*.19,v.z+.316,.52,.13,.025);
     block(shell,screen,v.x-.15,.65+j*.19,v.z+.337,.045,.043,.02,false);
     block(shell,black,v.x+.06,.65+j*.19,v.z+.337,.23,.034,.02,false);
    }
   }else{
    block(shell,edge,v.x,.65,v.z,.73,.24,.68);
    block(shell,dark,v.x,.83,v.z-.12,.56,.14,.31);
    block(shell,screen,v.x,.915,v.z-.12,.48,.028,.26);
    for(let j=0;j<3;j++)block(shell,cream,v.x-.17+j*.17,.81,v.z+.20,.10,.095,.12);
   }
  }
 });
 bases.castShadow=true;bases.receiveShadow=true;tops.castShadow=true;tops.receiveShadow=true;root.add(bases,tops);
 // Tiny guide markers on the floor, outside the collision-critical tile surfaces.
 const start=world(lv.start);
 const startRim=m(theme.accent,{emissive:theme.accent,emissiveIntensity:.14});
 cylinder(root,startRim,start.x,.08,start.z,.36,.06,false);cylinder(root,dark,start.x,.115,start.z,.27,.035,false);
 const tokens=lv.tokens.map((p,i)=>{
  const v=world(p);cylinder(root,dark,v.x,.105,v.z,.30,.10);cylinder(root,startRim,v.x,.175,v.z,.22,.065);
  const g=new THREE.Group();g.position.set(v.x,.62,v.z);root.add(g);
  const crystal=new THREE.Mesh(octGeo,gold);crystal.scale.set(.24,.33,.24);crystal.castShadow=true;g.add(crystal);
  const rim=new THREE.Mesh(new THREE.TorusGeometry(.32,.018,8,28),gold);rim.rotation.x=Math.PI/2;rim.position.y=-.04;g.add(rim);
  for(let j=0;j<3;j++){const spark=ball(g,gold,Math.sin(j*2.1)*.32,-.14+j*.14,Math.cos(j*2.1)*.32,.017);spark.castShadow=false}
  return g;
 });
 const switches=lv.switches.map(p=>{
  const v=world(p),g=new THREE.Group();g.position.set(v.x,0,v.z);root.add(g);
  block(g,dark,0,.13,0,.66,.2,.70);block(g,edge,0,.26,0,.55,.07,.57);
  const led=m(0xd38951,{emissive:0xd38951,emissiveIntensity:.4});cylinder(g,led,0,.305,-.19,.07,.05);
  const lever=new THREE.Group();lever.position.set(0,.33,.085);g.add(lever);
  block(lever,black,0,.12,0,.095,.25,.09);
  block(lever,gold,0,.25,0,.29,.11,.13);
  return {group:g,led,lever}
 });
 const gates=lv.gates.map(g=>{
  const v=world(g.at),gate=new THREE.Group();gate.position.set(v.x,.063,v.z);root.add(gate);
  const horizontal=stage===1;
  if(horizontal)gate.rotation.y=Math.PI/2;
  block(gate,dark,0,.04,0,.82,.08,.92);
  for(const z of [-.44,.44]){
   block(gate,wall,0,.49,z,.27,.94,.20);
   block(gate,edge,0,.97,z,.34,.10,.26);
  }
  const light=m(0xbc7b4e,{emissive:0xbc7b4e,emissiveIntensity:.5});
  for(const z of [-.44,.44])block(gate,light,0,1.04,z,.12,.08,.13,false);
  const bars=new THREE.Group();gate.add(bars);
  for(let j=0;j<4;j++)block(bars,light,0,.15+j*.20,0,.14,.12,.78);
  return{bars,light}
 });
 const termPos=world(lv.terminal),term=new THREE.Group();term.position.set(termPos.x,0,termPos.z);root.add(term);
 block(term,dark,0,.13,0,.80,.22,.80);block(term,edge,0,.30,0,.67,.13,.62);
 block(term,black,0,.64,-.16,.65,.48,.12);
 const terminal=m(0x6caaad,{emissive:0x3c9b9e,emissiveIntensity:.35});block(term,terminal,0,.64,-.088,.54,.38,.025);
 const terminalDots=m(0xe6d49d,{emissive:0xbaa261,emissiveIntensity:.4});
 for(let j=0;j<3;j++){block(term,terminalDots,-.09,.72-j*.08,-.067,.11+j*.05,.016,.012,false)}
 block(term,dark,0,.39,.13,.55,.055,.26,false);
 for(let j=0;j<3;j++)block(term,cream,-.15+j*.15,.425,.12,.09,.02,.13,false);
 const ex=world(lv.exit),exitGroup=new THREE.Group();exitGroup.position.set(ex.x,0,ex.z);root.add(exitGroup);
 block(exitGroup,dark,0,.10,0,.89,.13,.86);
 const exit=m(0xad8057,{emissive:0xa96031,emissiveIntensity:.3});
 block(exitGroup,exit,-.36,.59,-.25,.13,1.08,.15);
 block(exitGroup,exit,.36,.59,-.25,.13,1.08,.15);
 block(exitGroup,exit,0,1.13,-.25,.84,.14,.15);
 cylinder(exitGroup,exit,0,.19,.05,.31,.06,false);
 const portalSurface=m(0xd5af70,{transparent:true,opacity:.12,emissive:0x997a46,emissiveIntensity:.3,depthWrite:false,side:THREE.DoubleSide,roughness:.2});
 const plane=new THREE.PlaneGeometry(.58,.93);const portal=new THREE.Mesh(plane,portalSurface);portal.position.set(0,.61,-.252);exitGroup.add(portal);
 const avatar=createAvatar(root,m);
 const shadowMat=new THREE.MeshBasicMaterial({color:0x132521,transparent:true,opacity:.32,depthWrite:false});
 materials.push(shadowMat);
 const shadowGeo=new THREE.CircleGeometry(.32,28);
 const shadow=new THREE.Mesh(shadowGeo,shadowMat);shadow.rotation.x=-Math.PI/2;shadow.position.y=.073;shadow.userData.cpuLayer=-.5;shadow.userData.cpuDynamic=true;root.add(shadow);
 return {stage,root,avatar,tokens,switches,gates,terminal,terminalDots,exit,portal,portalSurface,shadows:[shadow],theme,dispose:()=>{materials.forEach(mat=>mat.dispose());portal.geometry.dispose();shadowGeo.dispose();tokens.forEach(g=>g.traverse(o=>{if(o instanceof THREE.Mesh&&o.geometry.type==="TorusGeometry")o.geometry.dispose()}))}};
}

export function Quest3D({state,lang,onTile,onUnavailable}:{state:QuestState;lang:Language;onTile:(x:number,y:number)=>void;onUnavailable:()=>void}){
 const container=useRef<HTMLDivElement>(null);
 const canvas=useRef<HTMLCanvasElement>(null);
 const fallbackCanvas=useRef<HTMLCanvasElement>(null);
 const [software,setSoftware]=useState(false);
 const stateRef=useRef(state);stateRef.current=state;
 const tileRef=useRef(onTile);tileRef.current=onTile;
 const unavailableRef=useRef(onUnavailable);unavailableRef.current=onUnavailable;
 const cameraRef=useRef<THREE.OrthographicCamera|null>(null);
 const [view,setView]=useState({yaw:29,zoom:1,top:false});
 const viewRef=useRef(view);viewRef.current=view;
 const [loaded,setLoaded]=useState(false);
 const [slow,setSlow]=useState(false);
 const drag=useRef<{x:number;y:number;startX:number;startY:number;moving:boolean}|null>(null);
 const rotate=(delta:number)=>setView(v=>({...v,yaw:(v.yaw+delta+360)%360,top:false}));
 const zoom=(delta:number)=>setView(v=>({...v,zoom:Math.max(.7,Math.min(1.65,v.zoom+delta))}));
 useEffect(()=>{
   const el=canvas.current,host=container.current;
   if(!el||!host)return;
   let renderer:THREE.WebGLRenderer|QuestSoftwareRenderer;let usingSoftware=false;
   try{renderer=new THREE.WebGLRenderer({canvas:el,antialias:true,alpha:false,powerPreference:"high-performance"})}
   catch{
    try{if(!fallbackCanvas.current)throw Error("no canvas");renderer=new QuestSoftwareRenderer(fallbackCanvas.current);usingSoftware=true;setSoftware(true)}
    catch{unavailableRef.current();return}
   }
   let disposed=false,frame=0,sceneObjects:SceneObjects|null=null;
   // A software WebGL implementation can keep queuing expensive frames even
   // when renderer.render() returns quickly. Poll WebGL2 fences without
   // blocking the main thread. Hardware keeps its normal frame cadence.
   const context=!usingSoftware?(renderer as THREE.WebGLRenderer).getContext():null;
   const gl=context&&"fenceSync" in context?context as WebGL2RenderingContext:null;
   const debugInfo=context?.getExtension("WEBGL_debug_renderer_info");
   const rendererName=context?String(context.getParameter(debugInfo?.UNMASKED_RENDERER_WEBGL??context.RENDERER)):"CPU";
   const guarded=Boolean(gl&&/swiftshader|llvmpipe|software|lavapipe|softpipe/i.test(rendererName));
   let fence:WebGLSync|null=null,fenceSince=0,skipped=0,submitted=0,confirmed=0,readyReported=false,pendingReduction=false,slowCompletions=0;
   host.dataset.questGpuGuard=guarded?"software":gl?"initial":"none";
   host.dataset.questFrameState="preparing";host.dataset.questGpuSkips="0";host.dataset.questSubmittedFrames="0";host.dataset.questConfirmedFrames="0";
   const releaseFence=()=>{if(fence&&gl)gl.deleteSync(fence);fence=null};
   function reportReady(){
    if(readyReported||disposed)return;readyReported=true;host!.dataset.questFrameState="ready";setLoaded(true);
   }
   function gpuReady(now:number){
    if(!fence||!gl)return true;
    const status=gl.clientWaitSync(fence,0,0);
    if(status===gl.TIMEOUT_EXPIRED&&now-fenceSince<2500){host!.dataset.questGpuSkips=String(++skipped);return false}
    releaseFence();
    if(status===gl.ALREADY_SIGNALED||status===gl.CONDITION_SATISFIED){
     host!.dataset.questConfirmedFrames=String(++confirmed);reportReady();
     if(guarded){slowCompletions=now-fenceSince>65?slowCompletions+1:Math.max(0,slowCompletions-1);if(slowCompletions>=2)pendingReduction=true}
    }else{
     // Never show a false 3D-ready badge on a lost or unconfirmed first frame.
     // The existing 2D path is the safe fallback for a stalled context.
     host!.dataset.questFrameState="fallback";unavailableRef.current();disposed=true;return false;
    }
    return true;
   }

   const scene=new THREE.Scene();
   const camera=new THREE.OrthographicCamera(-13,13,8,-8,.1,100);cameraRef.current=camera;
   const hemi=new THREE.HemisphereLight(0xe2efdd,0x24332c,2.3);scene.add(hemi);
   const keyLight=new THREE.DirectionalLight(0xffe9c3,2.55);keyLight.position.set(-8,16,8);scene.add(keyLight);
   const fillLight=new THREE.DirectionalLight(0xa4ccc8,1.1);fillLight.position.set(11,9,-8);scene.add(fillLight);
   renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.55));
   renderer.outputColorSpace=THREE.SRGBColorSpace;
   renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.12;
   // One directional shadow map, limited resolution and DPR for mobile.
   renderer.shadowMap.enabled=!usingSoftware;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
   keyLight.castShadow=true;keyLight.shadow.mapSize.set(1024,1024);keyLight.shadow.camera.left=-13;keyLight.shadow.camera.right=13;keyLight.shadow.camera.top=13;keyLight.shadow.camera.bottom=-13;keyLight.shadow.camera.near=1;keyLight.shadow.camera.far=42;keyLight.shadow.bias=-.0005;keyLight.shadow.normalBias=.026;
   let aspect=1.5,needsFrame=true,pendingSize:{w:number;h:number}|null=null;
   function resize(){
    if(disposed)return;
    const rect=host!.getBoundingClientRect();
    if(rect.width<=0||rect.height<=0)return;
    pendingSize={w:rect.width,h:rect.height};needsFrame=true;
   }
   function applySize(){if(!pendingSize)return;const {w,h}=pendingSize;pendingSize=null;aspect=w/h;renderer.setSize(w,h,false)}

   const obs=new ResizeObserver(resize);obs.observe(host);resize();
   const reduced=window.matchMedia("(prefers-reduced-motion: reduce)");
   
   let last=performance.now(),lastRender=0,lastPos:Point=stateRef.current.pos,anim=0,frameCount=0,lastFPS=performance.now(),slowReported=false;
   let lastState:QuestState|null=null,lastView:typeof viewRef.current|null=null;
   let expensiveFrames=0;
   function reduceCost(){
    if(slowReported||usingSoftware)return;
    slowReported=true;renderer.setPixelRatio(1);renderer.shadowMap.enabled=false;resize();setSlow(true);
   }
   function tick(now:number){
    if(disposed)return;
    frame=requestAnimationFrame(tick);
    if(document.hidden)return;
    if(!gpuReady(now))return;
    // A ratio/size change clears the drawing buffer. Apply it only when
    // this same tick can actually repaint, not before a frame-rate return.
    if(pendingReduction&&now-lastRender<16)return;
    if(pendingReduction){pendingReduction=false;reduceCost()}
    const s=stateRef.current,v=viewRef.current;
    const changed=needsFrame||s!==lastState||v!==lastView;
    const onDemand=usingSoftware||slowReported||reduced.matches;
    if(onDemand&&!changed)return;
    if(!changed&&now-lastRender<40)return;
    if(changed&&now-lastRender<16)return;
    applySize();
    const delta=Math.min(.1,(now-last)/1000);last=now;lastRender=now;lastState=s;lastView=v;needsFrame=false;
    if(!sceneObjects||sceneObjects.stage!==s.stage){
     if(sceneObjects){scene.remove(sceneObjects.root);sceneObjects.dispose()}
     sceneObjects=createLevel(s.stage);scene.add(sceneObjects.root);
     scene.background=new THREE.Color(sceneObjects.theme.bg);
     const p=world(s.pos);sceneObjects.avatar.group.position.set(p.x,.07,p.z);lastPos=s.pos;
    }
    const data=sceneObjects!;
    // Camera uses a 3D orthographic projection, with alterable azimuth and zoom.
    const az=radians(v.yaw),elv=radians(v.top?89:58),r=28;
    const halfX=(COLS+.78)/2,halfZ=(ROWS+.78)/2;
    const halfW=Math.abs(Math.cos(az))*halfX+Math.abs(Math.sin(az))*halfZ;
    const halfH=Math.sin(elv)*(Math.abs(Math.sin(az))*halfX+Math.abs(Math.cos(az))*halfZ)+Math.cos(elv)*.7;
    const fit=v.top?13.5:Math.max(14.2,(halfH+.52)*2,(halfW+.45)*2/aspect);
    const height=fit/v.zoom;
    camera.left=-height*aspect/2;camera.right=height*aspect/2;camera.top=height/2;camera.bottom=-height/2;
    camera.position.set(r*Math.cos(elv)*Math.sin(az),r*Math.sin(elv),r*Math.cos(elv)*Math.cos(az));
    camera.lookAt(0,.15,0);camera.updateProjectionMatrix();
    const target=world(s.pos);
    const player=data.avatar.group;
    const tx=target.x-player.position.x,tz=target.z-player.position.z,dist=Math.hypot(tx,tz);
    if(s.pos[0]!==lastPos[0]||s.pos[1]!==lastPos[1]){const dx=s.pos[0]-lastPos[0],dz=s.pos[1]-lastPos[1];player.rotation.y=Math.atan2(dx,dz);lastPos=s.pos}
    const ease=onDemand?1:1-Math.pow(.0006,delta);
    player.position.x+=tx*ease;player.position.z+=tz*ease;
    if(dist<.025){player.position.x=target.x;player.position.z=target.z}
    const moving=dist>.055&&!onDemand;
    anim+=moving?delta*13:0;
    for(let i=0;i<2;i++){data.avatar.arms[i].rotation.x=moving?Math.sin(anim+i*Math.PI)*.48:0;data.avatar.legs[i].rotation.x=moving?Math.sin(anim+(i+1)*Math.PI)*.49:0;}
    player.position.y=.07+(moving?Math.abs(Math.sin(anim))*.038:0);
    data.shadows[0].position.x=player.position.x;data.shadows[0].position.z=player.position.z;
    data.tokens.forEach((g,i)=>{g.visible=!s.collected.includes(i);if(!onDemand){g.rotation.y=now*.0016+i;g.position.y=.60+Math.sin(now*.003+i)*.11}});
    data.switches.forEach((item,i)=>{const on=s.powered.includes(i);item.led.color.setHex(on?0x91e5a1:0xd38951);item.led.emissive.setHex(on?0x57c17a:0xd38951);item.lever.rotation.x+=(on?-.8-item.lever.rotation.x:.55-item.lever.rotation.x)*(onDemand?1:.22)});
    data.gates.forEach((gate,i)=>{const on=s.powered.includes(levels[s.stage].gates[i].switchIndex);gate.bars.position.y+=((on?1.18:0)-gate.bars.position.y)*(onDemand?1:.18);gate.light.color.setHex(on?0x9ce7a9:0xc78a60);gate.light.emissive.setHex(on?0x57a567:0xb06e3c);gate.bars.visible=!on||gate.bars.position.y<1.13});
    data.terminal.color.setHex(s.solved?0xa3e2ad:0x6caaad);data.terminal.emissive.setHex(s.solved?0x75cf81:0x3c9b9e);
    data.exit.color.setHex(s.solved?0x99d69e:0xad8057);data.exit.emissive.setHex(s.solved?0x77c27d:0xa96031);data.portalSurface.opacity=s.solved ? .36+(!onDemand?Math.sin(now*.004)*.055:0):.1;data.portalSurface.color.setHex(s.solved?0xa6e2ad:0xd5af70);
    // Software rendering runs on demand. The cache rebuilds only for room,
    // camera or progression changes, not for each player movement.
    const start=performance.now();
    if(usingSoftware){
      const revision=[s.stage,s.collected.join(","),s.powered.join(","),s.solved,v.yaw,v.zoom,v.top,aspect].join("|");
      (renderer as QuestSoftwareRenderer).render(scene,camera,revision);host!.dataset.questSubmittedFrames=String(++submitted);host!.dataset.questConfirmedFrames=String(++confirmed);reportReady();
    }else{
      renderer.render(scene,camera);host!.dataset.questSubmittedFrames=String(++submitted);
      if(gl&&(guarded||!readyReported)){
       fence=gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE,0);fenceSince=performance.now();
       if(fence){host!.dataset.questFrameState=readyReported?"ready":"submitted";gl.flush()}
       else{host!.dataset.questFrameState="fallback";unavailableRef.current();disposed=true;return}
      }else reportReady();
      const cost=performance.now()-start;
      if(cost>34)expensiveFrames++;else expensiveFrames=Math.max(0,expensiveFrames-1);
      if(expensiveFrames>=2||cost>100)pendingReduction=true;
      if(!slowReported&&++frameCount>=25){const fps=frameCount/Math.max(.1,(now-lastFPS)/1000);if(fps<12)pendingReduction=true;else{lastFPS=now;frameCount=0}}
    }
   }
   function lost(e:Event){e.preventDefault();if(!disposed)unavailableRef.current()}
   el.addEventListener("webglcontextlost",lost);
   const visibility=()=>{needsFrame=true};document.addEventListener("visibilitychange",visibility);
   frame=requestAnimationFrame(tick);
   return()=>{disposed=true;cancelAnimationFrame(frame);releaseFence();obs.disconnect();el.removeEventListener("webglcontextlost",lost);document.removeEventListener("visibilitychange",visibility);if(sceneObjects){scene.remove(sceneObjects.root);sceneObjects.dispose()};renderer.dispose();cameraRef.current=null;keyLight.shadow.dispose();};
 },[]);
 function down(e:ReactPointerEvent<HTMLCanvasElement>){
  if(e.button!==0)return;
  const view=viewRef.current;drag.current={x:e.clientX,y:e.clientY,startX:view.yaw,startY:0,moving:false};
  e.currentTarget.setPointerCapture(e.pointerId);
 }
 function moving(e:ReactPointerEvent<HTMLCanvasElement>){
  const d=drag.current;if(!d)return;
  const dx=e.clientX-d.x,dy=e.clientY-d.y;
  if(Math.abs(dx)+Math.abs(dy)>9)d.moving=true;
  if(d.moving)setView(v=>({...v,yaw:(d.startX-dx*.36+3600)%360,top:false}));
 }
 function up(e:ReactPointerEvent<HTMLCanvasElement>){
  const d=drag.current;drag.current=null;
  if(!d||d.moving)return;
  const c=cameraRef.current;if(!c)return;
  const bounds=e.currentTarget.getBoundingClientRect();
  const nx=(e.clientX-bounds.left)/bounds.width*2-1,ny=-(e.clientY-bounds.top)/bounds.height*2+1;
  const ray=new THREE.Raycaster();ray.setFromCamera(new THREE.Vector2(nx,ny),c);
  const point=new THREE.Vector3();
  if(!ray.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0,1,0),-.07),point))return;
  const x=Math.round(point.x+(COLS-1)/2),y=Math.round(point.z+(ROWS-1)/2);
  if(x>=0&&x<COLS&&y>=0&&y<ROWS)tileRef.current(x,y);
 }
 const ar=lang==="ar";
 return <div className="quest-3d" data-3d-ready={loaded?"true":"false"}>
   <div ref={container} className="quest-3d-viewport">
    <canvas ref={canvas} data-quest-canvas="" hidden={software} onPointerDown={down} onPointerMove={moving} onPointerUp={up} onPointerCancel={()=>{drag.current=null}} aria-label={ar?"عالم اللعبة ثلاثي الأبعاد":"3D game world"} />
    <canvas ref={fallbackCanvas} data-quest-software-canvas="" hidden={!software} onPointerDown={down} onPointerMove={moving} onPointerUp={up} onPointerCancel={()=>{drag.current=null}} aria-label={ar?"عالم 3D بإخراج برمجي":"Software rendered 3D world"} />
    {!loaded&&<div className="quest-3d-loading">{ar?"جاري تهيئة العالم ثلاثي الأبعاد…":"Preparing the 3D world…"}</div>}
    <div className="quest-3d-badge"><i/> AMK / {software?"CPU 3D":"THREE.JS · 3D"}</div>
    <div className="quest-3d-compass" aria-hidden="true" style={{"--compass-angle":view.yaw+"deg"} as CSSProperties}><span>↑</span><small>N</small></div>
   </div>
   <div className="quest-camera-controls" dir="ltr" role="group" aria-label={ar?"تحكم الكاميرا":"Camera controls"}>
    <button type="button" onClick={()=>rotate(-30)} aria-label={ar?"دوّر الكاميرا لليسار":"Rotate camera left"}>↶</button>
    <button type="button" onClick={()=>rotate(30)} aria-label={ar?"دوّر الكاميرا لليمين":"Rotate camera right"}>↷</button>
    <button type="button" onClick={()=>zoom(-.16)} aria-label={ar?"صغّر العرض":"Zoom out"}>−</button>
    <button type="button" onClick={()=>zoom(.16)} aria-label={ar?"كبّر العرض":"Zoom in"}>+</button>
    <button type="button" data-camera-top="" onClick={()=>setView(v=>({...v,top:!v.top,yaw:v.top?29:0,zoom:1}))} aria-pressed={view.top} aria-label={ar?"بدّل العرض العلوي":"Toggle top view"}>{ar?"علوي":"Top"}</button>
    <button type="button" onClick={()=>setView({yaw:29,zoom:1,top:false})} aria-label={ar?"استعد وضع الكاميرا":"Reset camera"}>⌂</button>
    <span dir={ar?"rtl":"ltr"}>{software?(ar?"عرض 3D متوافق · اسحب للتدوير":"Compatible 3D · drag to orbit"):slow?(ar?"وضع أداء مخفّض":"Performance mode"):(ar?"اسحب لتدوير الكاميرا":"Drag to orbit")}</span>
   </div>
 </div>;
}
