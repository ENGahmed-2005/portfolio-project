import {bounds,bridges,coastalAvenueX,coastalShoreX,crossRoadSpans,heightAt} from "./city";
import {INTERIOR_ORIGIN,isLandmarkInterior,roomProfile,type InteriorDescriptor} from "./cityInterior";
import {roomSurfaceKind} from "./cityRoomSurface";
export type CityFootSurface="asphalt"|"pavement"|"sand"|"earth"|"wood"|"tile"|"carpet";
/** Authored material zones matching the existing room runner, floor types,
 * avenue widths and coast. These are game coordinates, not real places. */
export function cityFootSurface(x:number,z:number,interior?:InteriorDescriptor):CityFootSurface{
 if(!Number.isFinite(x)||!Number.isFinite(z))return "pavement";
 if(interior){
  const lx=x-INTERIOR_ORIGIN.x,lz=z-INTERIOR_ORIGIN.z;
  if(Math.abs(lx)<=2.10&&Math.abs(lz-.8)<=6.5)return "carpet";
  const kind=isLandmarkInterior(interior.id)?roomProfile(interior.id).kind:interior.kind==="shop"?"shop":"home";
  const floor=roomSurfaceKind(kind);
  return floor==="wood"?"wood":floor==="ceramic"?"tile":"pavement";
 }
 // Existing coastal platforms and gangway are hard, not loose sand.
 if(x<bounds.minX){
  if((Math.abs(x+143)<=17&&Math.abs(z-34)<=2.75)||(Math.abs(x+159)<=2&&Math.abs(z-52)<=17.5)||(z>=41&&z<=47))return "pavement";
  if(x>=coastalShoreX(z)-2)return "sand";
 }
 if(heightAt(x,z)>.6)return "earth";
 if(z>=bounds.minZ&&z<=bounds.maxZ&&bridges.some(n=>Math.abs(x-(n===-106?coastalAvenueX(z):n))<=(n===0?6:n===-106?2.85:2.75)))return "asphalt";
 if(crossRoadSpans.some(r=>x>=r.start&&x<=r.end&&Math.abs(z-r.z)<=3.15))return "asphalt";
 return "pavement";
}
type FootProfile={grain:number;q:number;body:number;bodyGain:number;attack:number;life:number;peak:number};
const profiles:Readonly<Record<CityFootSurface,FootProfile>>=Object.freeze({
 asphalt:{grain:825,q:.72,body:142,bodyGain:.017,attack:.012,life:.13,peak:.132},
 pavement:{grain:1175,q:.80,body:171,bodyGain:.023,attack:.009,life:.11,peak:.137},
 sand:{grain:385,q:.65,body:0,bodyGain:0,attack:.025,life:.18,peak:.118},
 earth:{grain:515,q:.70,body:98,bodyGain:.010,attack:.022,life:.16,peak:.105},
 wood:{grain:945,q:1.05,body:118,bodyGain:.035,attack:.008,life:.145,peak:.126},
 tile:{grain:1675,q:1.15,body:238,bodyGain:.029,attack:.006,life:.095,peak:.137},
 carpet:{grain:315,q:.72,body:82,bodyGain:.010,attack:.023,life:.12,peak:.082},
});
export const footstepProfile=(surface:CityFootSurface|undefined)=>profiles[surface??"pavement"]??profiles.pavement;
