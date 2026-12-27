import * as T from "three";
import {createCityPropLoadLifecycle} from "../lib/cityPropLoadLifecycle";
import {createTrafficVisual,type TrafficKind as Kind} from "./cityTrafficVisual";
import {createTrafficBeamTexture,trafficLighting,type TrafficLightMode} from "./cityTrafficLights";
type Pt={x:number;z:number};
type Slot={kind:Kind;path:Pt[];segment:number;x:number;z:number;yaw:number;speed:number;fallback:T.Group;root:T.Group;model:T.Group|null;wheels:T.Object3D[];localWheels:T.Group[];phase:number;yielding:boolean;localLamps:{front:T.MeshStandardMaterial;rear:T.MeshStandardMaterial};modelLamps:{front:T.MeshStandardMaterial[];rear:T.MeshStandardMaterial[]};beams:T.Group;beamMaterial:T.MeshBasicMaterial;lightKey:string;high:boolean};
const dist=(a:Pt,b:Pt)=>Math.hypot(a.x-b.x,a.z-b.z);
/** Non-combat ambient traffic. Cars yield to player and parked vehicle; no
 * pedestrian damage, collision reward or attack mechanics. */
export function createCityTraffic(scene:T.Scene,onReady:()=>void){
 const routes:{kind:Kind;path:Pt[];start:number}[]=[
  {kind:"sedan",path:[{x:-2.8,z:75.4},{x:-2.8,z:-43},{x:-42.3,z:-43},{x:-42.3,z:75.4}],start:14},
  {kind:"taxi",path:[{x:2.8,z:-45},{x:2.8,z:75.4},{x:42.3,z:75.4},{x:42.3,z:-45}],start:50},
  {kind:"van",path:[{x:79.5,z:75.4},{x:79.5,z:-43},{x:47.6,z:-43},{x:47.6,z:75.4}],start:10},
 ];
 const beamTexture=createTrafficBeamTexture(),beamGeometry=new T.PlaneGeometry(2.65,6.4).rotateX(-Math.PI/2);let lightMode:TrafficLightMode="morning";
 const slots:Slot[]=routes.map(r=>{
  const root=new T.Group(),visual=createTrafficVisual(r.kind),fallback=visual.group;root.add(fallback);scene.add(root);
  const beams=new T.Group(),beamMaterial=new T.MeshBasicMaterial({name:"Original soft road headlamp glow",color:"#ffe9b6",map:beamTexture,transparent:true,blending:T.AdditiveBlending,depthWrite:false,opacity:0});
  for(const side of [-1,1]){const beam=new T.Mesh(beamGeometry,beamMaterial);beam.position.set(side*.47,.048,1.76+3.2);beam.renderOrder=3;beams.add(beam)}
  beams.visible=false;root.add(beams);
  const a=r.path[0],b=r.path[1],d=dist(a,b),start=r.start/d;
  const x=T.MathUtils.lerp(a.x,b.x,start),z=T.MathUtils.lerp(a.z,b.z,start),yaw=Math.atan2(b.x-a.x,b.z-a.z);
  root.position.set(x,.15,z);root.rotation.y=yaw;
  return {kind:r.kind,path:r.path,segment:0,x,z,yaw,speed:0,fallback,root,model:null,wheels:[],localWheels:visual.wheels,phase:0,yielding:false,localLamps:visual.lamps,modelLamps:{front:[],rear:[]},beams,beamMaterial,lightKey:"",high:false};
 });
 const sources=new Map<Kind,T.Group>(),loads=createCityPropLoadLifecycle<Kind>(["sedan","taxi","van"]),textures:T.Texture[]=[beamTexture];let closed=false;
 const file:Record<Kind,string>={sedan:"family-sedan.glb",van:"delivery-van.glb",taxi:"yellow-taxi.glb"};
 const normalize=(source:T.Group,kind:Kind)=>{
  const model=new T.Group(),instance=source.clone(true);model.add(instance);model.updateMatrixWorld(true);
  const bounds=new T.Box3().setFromObject(model),size=bounds.getSize(new T.Vector3());const scale=Math.min(1.86/size.x,(kind==="van"?4.5:3.75)/size.z);model.scale.setScalar(scale);model.updateMatrixWorld(true);const b=new T.Box3().setFromObject(model),c=b.getCenter(new T.Vector3());model.position.set(-c.x,-b.min.y,-c.z);return model;
 };
 function updateLights(slot:Slot,force=false){
  const lights=trafficLighting(lightMode,slot.yielding,slot.high);
  const key=[lights.front,lights.rear,lights.beam].join(":");
  if(force||slot.lightKey!==key){
   slot.lightKey=key;slot.localLamps.front.emissiveIntensity=lights.front;slot.localLamps.rear.emissiveIntensity=lights.rear;
   for(const m of slot.modelLamps.front)m.emissiveIntensity=lights.front;
   for(const m of slot.modelLamps.rear)m.emissiveIntensity=lights.rear;
   slot.beamMaterial.opacity=lights.beam;
  }
  slot.beams.visible=slot.root.visible&&slot.high&&lights.beam>0;
 }
 function setLighting(mode:TrafficLightMode){
  if(mode!=="morning"&&mode!=="sunset"&&mode!=="night")return;
  lightMode=mode;for(const slot of slots)updateLights(slot);
 }
 function selectImportedLamps(slot:Slot,model:T.Group){
  const front=new Set<T.MeshStandardMaterial>(),rear=new Set<T.MeshStandardMaterial>();
  model.traverse(o=>{if(o instanceof T.Mesh)for(const m of Array.isArray(o.material)?o.material:[o.material])if(m instanceof T.MeshStandardMaterial){
   if(/^light_front(?:_body)?$/.test(m.name))front.add(m);
   if(/^light_rear(?:_body)?$/.test(m.name))rear.add(m);
  }});
  slot.modelLamps={front:[...front],rear:[...rear]};updateLights(slot,true);
 }
 function quality(high:boolean,x:number,z:number){
  for(const slot of slots){
   const near=Math.hypot(slot.x-x,slot.z-z)<72;slot.high=high&&near;
   if(high&&near&&sources.has(slot.kind)&&!slot.model){const model=normalize(sources.get(slot.kind)!,slot.kind);slot.root.add(model);slot.model=model;model.traverse(o=>{if(/^wheel_(FL|FR|RL|RR)$/.test(o.name)){slot.wheels.push(o);o.rotateX((/_(FR|RR)$/.test(o.name)?-1:1)*slot.phase)}});selectImportedLamps(slot,model)}
   const show=Boolean(high&&near&&slot.model);slot.fallback.visible=!show;if(slot.model)slot.model.visible=show;updateLights(slot);
   if(!high||!near||sources.has(slot.kind)||closed||navigator.onLine===false||!loads.start(slot.kind,true))continue;
   const kind=slot.kind;
   void import("three/addons/loaders/GLTFLoader.js").then(async({GLTFLoader})=>{const gltf=await new GLTFLoader().loadAsync("/models/environment/traffic/"+file[kind]);if(closed){gltf.scene.traverse(o=>{if(o instanceof T.Mesh){o.geometry.dispose();for(const m of Array.isArray(o.material)?o.material:[o.material])m.dispose()}});return}
    gltf.scene.traverse(o=>{if(o instanceof T.Mesh){o.receiveShadow=true;o.castShadow=false;for(const m of Array.isArray(o.material)?o.material:[o.material])if(m instanceof T.MeshStandardMaterial)for(const t of [m.map,m.normalMap,m.roughnessMap,m.metalnessMap,m.emissiveMap])if(t&&!textures.includes(t))textures.push(t)}});
    sources.set(kind,gltf.scene);loads.ready(kind);onReady();
   }).catch(()=>{if(!closed){loads.fail(kind);onReady()}/* retain local fallback */});
  }
 }
 function step(dt:number,player:Pt,parked:Pt|null,high:boolean,top:boolean){
  let moved=false;
  for(const slot of slots){
   const near=dist(slot,player)<100;slot.root.visible=near&&!top;if(!near||top)continue;
   const goal=slot.path[(slot.segment+1)%slot.path.length];let dx=goal.x-slot.x,dz=goal.z-slot.z,d=Math.hypot(dx,dz);
   if(d<.25){slot.segment=(slot.segment+1)%slot.path.length;continue}
   dx/=d;dz/=d;const desired=Math.atan2(dx,dz),angle=Math.atan2(Math.sin(desired-slot.yaw),Math.cos(desired-slot.yaw));slot.yaw+=angle*Math.min(1,dt*5.5);
   const ahead=(p:Pt)=>{const px=p.x-slot.x,pz=p.z-slot.z;return px*dx+pz*dz>-.4&&px*dx+pz*dz<6&&Math.abs(px*dz-pz*dx)<2.3};
   const stop=ahead(player)||Boolean(parked&&ahead(parked))||slots.some(s=>s!==slot&&ahead(s));
   slot.yielding=stop;const goalSpeed=stop?0:4.4;slot.speed+=T.MathUtils.clamp(goalSpeed-slot.speed,-dt*10,dt*2.8);
   if(slot.speed>.025){const delta=Math.min(d,slot.speed*dt);slot.x+=dx*delta;slot.z+=dz*delta;slot.root.position.set(slot.x,.15,slot.z);slot.root.rotation.y=slot.yaw;slot.phase=(slot.phase+delta/.34)%(2*Math.PI);for(const wheel of slot.localWheels)wheel.rotation.x=slot.phase;for(const wheel of slot.wheels)wheel.rotateX((/_(FR|RR)$/.test(wheel.name)?-1:1)*delta/.34);moved=true}
  }
  quality(high,player.x,player.z);return moved;
 }
 return {step,quality,setLighting,allowRecovery(eligible:boolean){return !closed&&loads.allowRecovery(eligible)},loadState:()=>loads.snapshot(),close(){closed=true},textures,loaded:()=>[...sources.keys()].join(","),positions:(frozen=false)=>slots.map(s=>({x:s.x,z:s.z,speed:frozen?0:s.speed,visible:s.root.visible})),visuals:()=>slots.map(s=>({kind:s.kind,x:+s.x.toFixed(3),z:+s.z.toFixed(3),speed:+s.speed.toFixed(3),yaw:+s.yaw.toFixed(4),phase:+s.phase.toFixed(4),local:s.fallback.visible,visible:s.root.visible,wheels:s.localWheels.length,yielding:s.yielding,lights:trafficLighting(lightMode,s.yielding,s.high),beamVisible:s.beams.visible})),blocked(x:number,z:number,r:number){return slots.some(s=>s.root.visible&&Math.hypot(x-s.x,z-s.z)<1.4+r)}};
}
