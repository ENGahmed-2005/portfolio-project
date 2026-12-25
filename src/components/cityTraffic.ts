import * as T from "three";
type Kind="sedan"|"van"|"taxi";
type Pt={x:number;z:number};
type Slot={kind:Kind;path:Pt[];segment:number;x:number;z:number;yaw:number;speed:number;fallback:T.Group;root:T.Group;model:T.Group|null;wheels:T.Object3D[]};
const dist=(a:Pt,b:Pt)=>Math.hypot(a.x-b.x,a.z-b.z);
/** Non-combat ambient traffic. Cars yield to player and parked vehicle; no
 * pedestrian damage, collision reward or attack mechanics. */
export function createCityTraffic(scene:T.Scene,onReady:()=>void){
 const shapes={box:new T.BoxGeometry(1,1,1),wheel:new T.CylinderGeometry(.34,.34,.25,12)};
 const mats=[new T.MeshStandardMaterial({color:"#d1d6d0",roughness:.36,metalness:.2}),new T.MeshStandardMaterial({color:"#e6cf67",roughness:.44}),new T.MeshStandardMaterial({color:"#597c90",roughness:.44}),new T.MeshStandardMaterial({color:"#26383d",roughness:.35,metalness:.3}),new T.MeshStandardMaterial({color:"#292b2b",roughness:.87}),new T.MeshStandardMaterial({color:"#ece2c8",emissive:"#ffebbe",emissiveIntensity:.12}),new T.MeshStandardMaterial({color:"#9e3b34",emissive:"#c74c42",emissiveIntensity:.15})];
 const routes:{kind:Kind;path:Pt[];start:number}[]=[
  {kind:"sedan",path:[{x:-2.8,z:75.4},{x:-2.8,z:-43},{x:-42.3,z:-43},{x:-42.3,z:75.4}],start:14},
  {kind:"taxi",path:[{x:2.8,z:-45},{x:2.8,z:75.4},{x:42.3,z:75.4},{x:42.3,z:-45}],start:50},
  {kind:"van",path:[{x:79.5,z:75.4},{x:79.5,z:-43},{x:47.6,z:-43},{x:47.6,z:75.4}],start:10},
 ];
 const slots:Slot[]=routes.map((r,i)=>{
  const root=new T.Group(),fallback=new T.Group();root.add(fallback);scene.add(root);
  const box=(m:number,x:number,y:number,z:number,w:number,h:number,d:number)=>{const o=new T.Mesh(shapes.box,mats[m]);o.position.set(x,y,z);o.scale.set(w,h,d);o.receiveShadow=true;fallback.add(o)};
  const col=r.kind==="van"?0:r.kind==="taxi"?1:2,van=r.kind==="van";
  box(col,0,.69,0,1.7,.74,3.5);box(3,0,1.25,van?.1:-.15,1.46,van?1.12:.66,van?2.25:1.72);box(col,0,van?1.78:1.6,van?.1:-.15,1.44,.11,van?2.25:1.72);
  for(const side of [-1,1])for(const z of [-1.12,1.12]){const w=new T.Mesh(shapes.wheel,mats[4]);w.rotation.z=Math.PI/2;w.position.set(side*.83,.36,z);fallback.add(w)}
  for(const side of [-1,1]){box(5,side*.54,.74,1.78,.34,.10,.06);box(6,side*.54,.74,-1.78,.34,.10,.06)}
  if(r.kind==="taxi")box(1,0,1.72,0,.48,.17,.45);
  const a=r.path[0],b=r.path[1],d=dist(a,b),start=r.start/d;
  const x=T.MathUtils.lerp(a.x,b.x,start),z=T.MathUtils.lerp(a.z,b.z,start),yaw=Math.atan2(b.x-a.x,b.z-a.z);
  root.position.set(x,.15,z);root.rotation.y=yaw;
  return {kind:r.kind,path:r.path,segment:0,x,z,yaw,speed:0,fallback,root,model:null,wheels:[]};
 });
 const sources=new Map<Kind,T.Group>(),loading=new Set<Kind>(),textures:T.Texture[]=[];let closed=false;
 const file:Record<Kind,string>={sedan:"family-sedan.glb",van:"delivery-van.glb",taxi:"yellow-taxi.glb"};
 const normalize=(source:T.Group,kind:Kind)=>{
  const model=new T.Group(),instance=source.clone(true);model.add(instance);model.updateMatrixWorld(true);
  const bounds=new T.Box3().setFromObject(model),size=bounds.getSize(new T.Vector3());const scale=Math.min(1.86/size.x,(kind==="van"?4.5:3.75)/size.z);model.scale.setScalar(scale);model.updateMatrixWorld(true);const b=new T.Box3().setFromObject(model),c=b.getCenter(new T.Vector3());model.position.set(-c.x,-b.min.y,-c.z);return model;
 };
 function quality(high:boolean,x:number,z:number){
  for(const slot of slots){
   const near=Math.hypot(slot.x-x,slot.z-z)<72;
   if(high&&near&&sources.has(slot.kind)&&!slot.model){const model=normalize(sources.get(slot.kind)!,slot.kind);slot.root.add(model);slot.model=model;model.traverse(o=>{if(/^wheel_(FL|FR|RL|RR)$/.test(o.name))slot.wheels.push(o)})}
   const show=Boolean(high&&near&&slot.model);slot.fallback.visible=!show;if(slot.model)slot.model.visible=show;
   if(!high||!near||loading.has(slot.kind)||sources.has(slot.kind)||closed)continue;
   loading.add(slot.kind);const kind=slot.kind;
   void import("three/addons/loaders/GLTFLoader.js").then(async({GLTFLoader})=>{const gltf=await new GLTFLoader().loadAsync("/models/environment/traffic/"+file[kind]);if(closed){gltf.scene.traverse(o=>{if(o instanceof T.Mesh){o.geometry.dispose();for(const m of Array.isArray(o.material)?o.material:[o.material])m.dispose()}});return}
    gltf.scene.traverse(o=>{if(o instanceof T.Mesh){o.receiveShadow=true;o.castShadow=false;for(const m of Array.isArray(o.material)?o.material:[o.material])if(m instanceof T.MeshStandardMaterial)for(const t of [m.map,m.normalMap,m.roughnessMap,m.metalnessMap,m.emissiveMap])if(t&&!textures.includes(t))textures.push(t)}});
    sources.set(kind,gltf.scene);onReady();
   }).catch(()=>{/* retain local fallback */});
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
   const goalSpeed=stop?0:4.4;slot.speed+=T.MathUtils.clamp(goalSpeed-slot.speed,-dt*10,dt*2.8);
   if(slot.speed>.025){const delta=Math.min(d,slot.speed*dt);slot.x+=dx*delta;slot.z+=dz*delta;slot.root.position.set(slot.x,.15,slot.z);slot.root.rotation.y=slot.yaw;for(const wheel of slot.wheels)wheel.rotateX((/_(FR|RR)$/.test(wheel.name)?-1:1)*delta/.34);moved=true}
  }
  quality(high,player.x,player.z);return moved;
 }
 return {step,quality,close(){closed=true},textures,loaded:()=>[...sources.keys()].join(","),positions:()=>slots.map(s=>({x:s.x,z:s.z})),blocked(x:number,z:number,r:number){return slots.some(s=>s.root.visible&&Math.hypot(x-s.x,z-s.z)<1.4+r)}};
}
