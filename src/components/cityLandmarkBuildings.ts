import * as T from "three";
import {createCityPropLoadLifecycle} from "../lib/cityPropLoadLifecycle";
import type {CityBuilding} from "@/lib/city";
import {addGazaArchitecture} from "./cityGazaArchitecture";
type Kind="apartment"|"shop";

/** Authored CC0 detail models are progressive replacements for a handful of
 * matching collision footprints, never a double-overlaid procedural shell.
 * The ordinary lightweight façade is immediately available before HD loads. */
export function createLandmarkBuildings(scene:T.Scene,buildings:CityBuilding[], quality:boolean, onUpdate:()=>void){
 const sources=new Map<Kind,T.Group>(),loads=createCityPropLoadLifecycle<Kind>(["apartment","shop"]),textures:T.Texture[]=[];
 const slots=buildings.filter(p=>p.showcase).map(p=>{
  const fallback=addGazaArchitecture(scene,[p],{quality});textures.push(...fallback.textures);
  return {p,kind:p.showcase!,fallback:fallback.group,detail:null as T.Group|null};
 });
 let closed=false;
 function update(x:number,z:number,high:boolean,top:boolean){
  if(closed)return;
  for(const slot of slots){
   const source=sources.get(slot.kind),near=Math.hypot(slot.p.x-x,slot.p.z-z)<95&&!top;
   if(high&&near&&source&&!slot.detail){
    const root=new T.Group(),model=source.clone(true);
    if(slot.kind==="apartment")model.rotation.y=Math.PI/2;
    root.add(model);root.updateMatrixWorld(true);
    const b=new T.Box3().setFromObject(root),size=b.getSize(new T.Vector3());
    if(size.x<=0||size.y<=0||size.z<=0)continue;
    root.scale.setScalar(Math.min(slot.p.w/size.x,slot.p.d/size.z,slot.p.h/size.y));
    root.updateMatrixWorld(true);const bb=new T.Box3().setFromObject(root),centre=bb.getCenter(new T.Vector3());
    root.position.set(slot.p.x-centre.x,.115-bb.min.y,slot.p.z-centre.z);
    scene.add(root);slot.detail=root;
   }
   const show=Boolean(high&&near&&slot.detail);slot.fallback.visible=!show;if(slot.detail)slot.detail.visible=show;
  }
  if(!high||top||navigator.onLine===false)return;
  for(const kind of ["apartment","shop"] as const){
   if(sources.has(kind)||!loads.start(kind,slots.some(p=>p.kind===kind&&Math.hypot(p.p.x-x,p.p.z-z)<95)))continue;
   const name=kind==="apartment"?"apartment-block":"corner-shop-block";
   void import("three/addons/loaders/GLTFLoader.js").then(async ({GLTFLoader})=>{
    const gltf=await new GLTFLoader().loadAsync("/models/environment/architecture/"+name+".glb");
    if(closed){gltf.scene.traverse(o=>{if(o instanceof T.Mesh){o.geometry.dispose();for(const m of Array.isArray(o.material)?o.material:[o.material])m.dispose()}});return}
    gltf.scene.traverse(o=>{if(o instanceof T.Mesh){o.castShadow=true;o.receiveShadow=true;for(const m of Array.isArray(o.material)?o.material:[o.material])if(m instanceof T.MeshStandardMaterial){if(m.emissiveIntensity>0)m.emissiveIntensity=.4;for(const tex of [m.map,m.normalMap,m.roughnessMap,m.metalnessMap,m.aoMap,m.emissiveMap])if(tex&&!textures.includes(tex))textures.push(tex)}}});
    sources.set(kind,gltf.scene);loads.ready(kind);onUpdate();
   }).catch(()=>{if(!closed){loads.fail(kind);onUpdate()}/* keep static fallback */});
  }
 }
 return {textures,update,allowRecovery(eligible:boolean){return !closed&&loads.allowRecovery(eligible)},loadState:()=>loads.snapshot(),close(){closed=true},loaded:()=>[...sources.keys()].join(","),count:slots.length};
}
