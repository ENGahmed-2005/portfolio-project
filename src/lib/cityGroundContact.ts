import {bridges,canals,coastalAvenueX,crossRoadSpans,heightAt,places} from "./city";
import {coastalOverlookBounds} from "./cityCoastalOverlookData";
import {coastalPlazaBounds} from "./cityCoastalPlazaData";
import {garageForecourtBounds} from "./cityGarageForecourtData";
import {marketBounds} from "./cityCoastalMarketData";
import {isGradedRoad} from "./cityRoadGrade";
import {commonsBounds} from "./cityCommonsData";
import {servicesWorkshopForecourt} from "./cityServicesWorkshopData";
import {projectArchiveForecourt} from "./cityProjectArchiveData";
import {academyForecourt} from "./citySkillsAcademyData";
import {libraryForecourt} from "./cityRukzaLibraryData";
import {studioForecourt} from "./cityAMKStudioData";
/** Local artistic contact shading, not a physically ray-traced sun shadow.
 * Samples the same walkable world geometry; no physics/gameplay changes. */
export type ContactGround={y:number;slopeX:number;slopeZ:number};
const inside=(x:number,z:number,b:{minX:number;maxX:number;minZ:number;maxZ:number})=>x>=b.minX&&x<=b.maxX&&z>=b.minZ&&z<=b.maxZ;
export function cityContactGround(x:number,z:number):ContactGround{
 if(!Number.isFinite(x)||!Number.isFinite(z))return{y:.15,slopeX:0,slopeZ:0};
 // Walkable harbor deck and bridge top are authored flat above the base plane.
 if(x<-125.26&&z>=41&&z<=47)return{y:.239,slopeX:0,slopeZ:0};
 if(canals.some(c=>Math.abs(z-c.z)<=c.width/2+.675)&&bridges.some(b=>Math.abs(x-b)<(b===0?6:2.75)))return{y:.238,slopeX:0,slopeZ:0};
 const h=heightAt(x,z);
 if(h>.012){
  const r=.35,sx=(heightAt(x+r,z)-heightAt(x-r,z))/(2*r),sz=(heightAt(x,z+r)-heightAt(x,z-r))/(2*r);
  return{y:h+(isGradedRoad(x,z)?.172:.074),slopeX:sx,slopeZ:sz}
 }
 // The raised project pad and hand-laid pavers use different elevations.
 if(places.some(p=>Math.abs(x-p.bay[0])<.86&&Math.abs(z-p.bay[1])<.86))return{y:.205,slopeX:0,slopeZ:0};
 if([studioForecourt,libraryForecourt,academyForecourt,projectArchiveForecourt,servicesWorkshopForecourt,commonsBounds,marketBounds,coastalOverlookBounds,coastalPlazaBounds,garageForecourtBounds].some(b=>inside(x,z,b)))return{y:.170,slopeX:0,slopeZ:0};
 if(x<-120.8&&x>-125.4)return{y:.224,slopeX:0,slopeZ:0};
 if(crossRoadSpans.some(r=>x>=r.start&&x<=r.end&&Math.abs(z-r.z)<=3.20))return{y:.172,slopeX:0,slopeZ:0};
 if(bridges.some(b=>Math.abs(x-(b===-106?coastalAvenueX(z):b))<=(b===0?6:2.85)))return{y:.169,slopeX:0,slopeZ:0};
 // Small height allowance for curb surfaces near road edges and unraised ground.
 if(bridges.some(b=>Math.abs(x-(b===-106?coastalAvenueX(z):b))<=(b===0?7.8:4.0)))return{y:.183,slopeX:0,slopeZ:0};
 if(crossRoadSpans.some(r=>x>=r.start&&x<=r.end&&Math.abs(z-r.z)<4.3))return{y:.185,slopeX:0,slopeZ:0};
 if(places.some(p=>Math.abs(x-p.x)<=p.w/2+1.1&&Math.abs(z-p.z)<=p.d/2+1.1))return{y:.185,slopeX:0,slopeZ:0};
 return{y:.065,slopeX:0,slopeZ:0};
}
export function contactPose(kind:"person"|"car"|"resident",jump:number,high:boolean,night:boolean){
 const j=kind==="person"?Math.max(0,Math.min(2.2,Number.isFinite(jump)?jump:0)):0,base=kind==="car"?(high?.43:.69):kind==="resident"?.58:high?.45:.79;
 const width=kind==="car"?2.65:kind==="resident"?1.22:1.42,depth=kind==="car"?5.02:kind==="resident"?1.08:1.23;
 const factor=1+j*.35;return{width:width*factor,depth:depth*factor,opacity:base*(night?.64:1)/(1+j*1.35)};
}

/** Soft tyre/underbody contact for non-shadow-casting ambient vehicles.
 * Fade in world distance so no additional far scenery or model is needed. */
export function trafficContactPose(kind:"sedan"|"taxi"|"van",distance:number,high:boolean,night:boolean){
 const d=Number.isFinite(distance)?Math.max(0,distance):Infinity;
 const t=Math.max(0,Math.min(1,(d-22)/20)),fade=1-t*t*(3-2*t);
 return {width:2.72,depth:kind==="van"?5.45:4.85,opacity:(high?.78:.72)*(night?.62:1)*fade};
}
