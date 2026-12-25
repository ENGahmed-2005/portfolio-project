/** View-aware selection for already registered, fictional scenic HD props.
 * No loading, geometry, scene mutation or Three.js dependency. Unselected
 * props keep their existing lightweight fallback in the caller. */
export type CityScenicPropKind="palm"|"olive"|"boat";
export type CityScenicProp={kind:CityScenicPropKind;x:number;z:number;scale?:number};
export type CityPropView={
 playerX:number;playerZ:number;cameraX:number;cameraZ:number;lookX:number;lookZ:number;
 highQuality:boolean;top?:boolean;
 /** Actual horizontal field of view in radians, if available. */
 horizontalFov?:number;
};
export const CITY_HD_PROP_LIMITS:Readonly<Record<CityScenicPropKind,number>>=Object.freeze({palm:5,olive:3,boat:2});
export const CITY_HD_PROP_RANGE=74;
export const CITY_PROP_PLAYER_REFRESH_METRES=2;
export const CITY_PROP_CAMERA_REFRESH_METRES=1.4;
export const CITY_PROP_ORBIT_REFRESH_RADIANS=.14;
const EPS=1e-8;
const finite=(v:number)=>Number.isFinite(v);
const clamp=(v:number,a:number,b:number)=>Math.min(b,Math.max(a,v));
const validView=(o:CityPropView)=>finite(o.playerX)&&finite(o.playerZ)&&finite(o.cameraX)&&finite(o.cameraZ)&&finite(o.lookX)&&finite(o.lookZ);
const field=(v:CityPropView)=>finite(v.horizontalFov??NaN)?clamp(v.horizontalFov!,.35,2.8):1.65;
const direction=(v:CityPropView)=>{
 const x=v.lookX-v.cameraX,z=v.lookZ-v.cameraZ,len=Math.hypot(x,z);
 return len>EPS?{x:x/len,z:z/len}:null;
};

/** Refresh when either the driver/walker moves or the rendered camera shifts.
 * Keeping the last *refreshed* view, not the last frame, makes slow cumulative
 * orbit changes count and avoids ordinary smoothing jitter causing updates. */
export function shouldRefreshCityProps(last:CityPropView|null|undefined,next:CityPropView){
 if(!last)return true;
 if(last.highQuality!==next.highQuality||Boolean(last.top)!==Boolean(next.top))return true;
 if(!next.highQuality||next.top)return false;
 const wasValid=validView(last),isValid=validView(next);
 if(wasValid!==isValid)return true;
 if(!isValid)return false;
 if(Math.hypot(last.playerX-next.playerX,last.playerZ-next.playerZ)>=CITY_PROP_PLAYER_REFRESH_METRES)return true;
 if(Math.hypot(last.cameraX-next.cameraX,last.cameraZ-next.cameraZ)>=CITY_PROP_CAMERA_REFRESH_METRES)return true;
 if(Math.abs(field(last)-field(next))>=.08)return true;
 const prev=direction(last),current=direction(next);
 if(Boolean(prev)!==Boolean(current))return true;
 return !!prev&&!!current&&prev.x*current.x+prev.z*current.z<=Math.cos(CITY_PROP_ORBIT_REFRESH_RADIANS);
}

type Ranked<T>={prop:T;score:number;index:number};
/**
 * Rank by view-facing importance, apparent distance and a small prior-
 * selection bonus. A prop behind the camera has a large penalty compared
 * with a visible prop, even if physically closer to the player. Each kind
 * maintains only its bounded top-K list, rather than filtering/sorting all
 * props or creating Three vectors each frame.
 */
export function selectCityProps<T extends CityScenicProp>(
 props:readonly T[],view:CityPropView,previous?:ReadonlySet<T>
):Set<T>{
 const chosen=new Set<T>();
 if(view.highQuality!==true||view.top||!validView(view))return chosen;
 const forward=direction(view);
 if(!forward)return chosen;
 const fov=field(view);
 const cutoff=Math.cos(fov*.5+.11);
 const ranks:Record<CityScenicPropKind,Ranked<T>[]>={
  palm:[],olive:[],boat:[],
 };
 for(let i=0;i<props.length;i++){
  const prop=props[i];
  if(!prop||!(prop.kind==="palm"||prop.kind==="olive"||prop.kind==="boat")||
   !finite(prop.x)||!finite(prop.z)||(prop.scale!==undefined&&(!finite(prop.scale)||prop.scale<=0)))continue;
  const dx=prop.x-view.playerX,dz=prop.z-view.playerZ;
  const playerDistance=Math.hypot(dx,dz);
  if(playerDistance>=CITY_HD_PROP_RANGE)continue;
  const vx=prop.x-view.cameraX,vz=prop.z-view.cameraZ;
  const cameraDistance=Math.hypot(vx,vz);
  const dot=cameraDistance>EPS?clamp((vx*forward.x+vz*forward.z)/cameraDistance,-1,1):1;
  // Off-axis penalty grows continuously past the field of view. A behind-
  // camera object gets an additional strong penalty, so a stale prior choice
  // can't starve a visible canopy or boat when a player rotates the camera.
  const anglePenalty=12*(1-dot)+Math.max(0,cutoff-dot)*56+(dot<0?80:0);
  const sizeBonus=clamp(Math.log2(prop.scale??1),-1.3,1.3)*3.5;
  const keep=previous?.has(prop)?3.6:0;
  const score=cameraDistance*.58+playerDistance*.30+anglePenalty-sizeBonus-keep;
  const list=ranks[prop.kind],limit=CITY_HD_PROP_LIMITS[prop.kind];
  // Stable ties use the registration order, which is deterministic.
  let insert=list.length;
  while(insert>0){
   const prior=list[insert-1];
   if(prior.score<score-EPS||(Math.abs(prior.score-score)<=EPS&&prior.index<i))break;
   insert--;
  }
  if(insert>=limit)continue;
  list.splice(insert,0,{prop,score,index:i});
  if(list.length>limit)list.pop();
 }
 for(const kind of ["palm","olive","boat"] as const)for(const item of ranks[kind])chosen.add(item.prop);
 return chosen;
}
