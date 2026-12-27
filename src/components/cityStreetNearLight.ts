import * as T from "three";
import type {CityLightMode} from "../lib/cityLighting";
type Pole={x:number;z:number};
type LocalLight={x:number;z:number;power:number};
export const STREET_LOCAL_POWER:Record<CityLightMode,number>={morning:0,sunset:5,night:24};
const NEAR_RANGE=13;
const smooth=(t:number)=>{t=Math.max(0,Math.min(1,t));return t*t*(3-2*t)};
/** Only the two closest existing poles can contribute real local light.
 * Their intensity fades before the selection boundary, and the actual
 * wide downward light falloff is additionally limited to a short local radius. */
export function selectStreetNearLights(poles:readonly Pole[],x:number,z:number,mode:CityLightMode,enabled:boolean):LocalLight[]{
 if(!enabled||!STREET_LOCAL_POWER[mode]||!Number.isFinite(x+z))return [];
 let first=-1,second=-1,a=Infinity,b=Infinity;
 for(let i=0;i<poles.length;i++){
  const p=poles[i],d=(p.x-x)**2+(p.z-z)**2;if(d>=NEAR_RANGE**2)continue;
  if(d<a){second=first;b=a;first=i;a=d}else if(d<b){second=i;b=d}
 }
 return [[first,a],[second,b]].flatMap(([i,d])=>{
  if(i<0)return [];
  const p=poles[i],factor=1-smooth((Math.sqrt(d)-5)/(NEAR_RANGE-5));
  return [{x:p.x,z:p.z,power:STREET_LOCAL_POWER[mode]*factor}];
 });
}
export function createStreetNearLightRig(scene:T.Object3D,poles:readonly Pole[]){
 const root=new T.Group();root.name="HD local street lamp illumination";root.visible=false;scene.add(root);
 const lights=Array.from({length:2},()=>{const light=new T.SpotLight("#ffd8a0",0,10,Math.PI*.44,.35,2);light.name="Warm downward non-shadow street lamp";light.castShadow=false;root.add(light,light.target);return light});
 function update(x:number,z:number,mode:CityLightMode,enabled:boolean){
  const selected=selectStreetNearLights(poles,x,z,mode,enabled);root.visible=selected.length>0;
  for(let i=0;i<lights.length;i++){const p=selected[i],l=lights[i];l.intensity=p?.power??0;if(p){l.position.set(p.x,2.96,p.z);l.target.position.set(p.x,0,p.z)}}
  return {count:selected.length,power:selected.reduce((n,p)=>n+p.power,0),positions:selected.map(p=>[p.x,p.z,Number(p.power.toFixed(2))]),shadows:0};
 }
 return {root,lights,update};
}
