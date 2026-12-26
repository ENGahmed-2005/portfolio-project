"use client";

import { memo } from "react";
import {nearbyBuildingDoors,type CityDoorPin} from "@/lib/cityBuildingDoors";
import {pocketPlantings} from "@/lib/cityPocketPlantingData";
import { bounds, places, secondaryBuildings, hills, bridges, canals, crossRoadSpans, coastalAvenueX, sceneryStops, fragments, crates, cityNavDestination, type CityNavId } from "@/lib/city";
import {commonsBounds,commonsPlanters,commonsBasin} from "@/lib/cityCommonsData";
import {servicesWorkshopForecourt,servicesWorkshopNiches} from "@/lib/cityServicesWorkshopData";
import {projectArchiveForecourt,projectArchiveNiches} from "@/lib/cityProjectArchiveData";
import {academyForecourt,academyNiches} from "@/lib/citySkillsAcademyData";
import {libraryForecourt,libraryNiches} from "@/lib/cityRukzaLibraryData";
import {studioForecourt,studioPlanters} from "@/lib/cityAMKStudioData";
import {marketBounds,marketGroundObstacles} from "@/lib/cityCoastalMarketData";
import {garageForecourtBounds} from "@/lib/cityGarageForecourtData";
import {coastalOverlookBounds} from "@/lib/cityCoastalOverlookData";
import type { CityProgress } from "@/lib/cityProgress";
import type { Language } from "@/lib/portfolio";
import { localMapSpan, localMapHeading, localMapEdge, projectLocalMap, localMapRotation, rotateLocalMapPoint, type LocalMapOrientation, type LocalMapPoint } from "@/lib/cityLocalMap";
import "./cityLocalMap.css";

export type CityLocalMapProps = {
  lang: Language;
  x: number;
  z: number;
  heading?: number;
  progress: CityProgress;
  points: readonly LocalMapPoint[];
  target: CityNavId | null;
  walking?: boolean;
  nextPoint?:LocalMapPoint|null;
  orientation?:LocalMapOrientation;
  doorPin?:CityDoorPin|null;
};
const land="#d0c3a5", water="#418087", road="#52635c", border="#293f37";
const buildingPath=secondaryBuildings.reduce((result,p)=>{
  const group=p.damaged?"memory":"ordinary";
  result[group]+="M"+(p.x-p.w/2)+" "+(p.z-p.d/2)+"h"+p.w+"v"+p.d+"h"+(-p.w)+"Z ";
  return result;
},{ordinary:"",memory:""});
const avenuePath=Array.from({length:100},(_,i)=>{
  const z=bounds.minZ+(bounds.maxZ-bounds.minZ)*i/99;
  return (i?"L":"M")+coastalAvenueX(z)+" "+z;
}).join(" ");
// Source terrain matches the authored city road/bridge footprints in metres;
// shoreline is the approximate world water boundary, not a real-world map.
const StaticLocalTerrain=memo(function StaticLocalTerrain(){
 return <g data-local-map-layer="terrain">
    <rect x={-200} y={-300} width={400} height={600} fill={water}/>
    <rect x={-142} y={-300} width={350} height={600} fill={land}/>
    <rect x={bounds.minX} y={bounds.minZ} width={bounds.maxX-bounds.minX} height={bounds.maxZ-bounds.minZ} fill="#dfd5bd" stroke="#948f7e" strokeWidth=".65"/>
    {hills.map((p,i)=><ellipse key={i} cx={p.x} cy={p.z} rx={p.rx} ry={p.rz} fill="#9cab87"/>)}
    {bridges.filter(x=>x!==-106).map(x=><rect key={x} x={x-(x===0?6:2.75)} y={bounds.minZ} width={x===0?12:5.5} height={bounds.maxZ-bounds.minZ} fill={road}/>)}
    <path d={avenuePath} fill="none" stroke={road} strokeWidth="5.5"/>
    {crossRoadSpans.map(r=><rect key={r.z} x={r.start} y={r.z-3.15} width={r.end-r.start} height="6.3" fill={road}/>)}
    {canals.map(c=><g key={c.z}><rect x={bounds.minX} y={c.z-c.width/2} width={bounds.maxX-bounds.minX} height={c.width} fill={water}/>{bridges.map(x=><rect key={x} x={x-(x===0?6:2.75)} y={c.z-(c.width+1.35)/2} width={x===0?12:5.5} height={c.width+1.35} fill="#b9ab8d"/>)}</g>)}
    <path d={buildingPath.ordinary} fill="#a8aa94" stroke="#939784" strokeWidth=".35"/>
    <path d={buildingPath.memory} fill="#998b7c" stroke="#897868" strokeWidth=".35"/>
    {[garageForecourtBounds,coastalOverlookBounds].map((p,i)=><rect key={i} x={p.minX} y={p.minZ} width={p.maxX-p.minX} height={p.maxZ-p.minZ} rx=".6" fill={i?"#acc3a5":"#c8b18e"} stroke="#68806a" strokeWidth=".5"/>)}
    <g data-local-archive=""><rect x={projectArchiveForecourt.minX} y={projectArchiveForecourt.minZ} width={projectArchiveForecourt.maxX-projectArchiveForecourt.minX} height={projectArchiveForecourt.maxZ-projectArchiveForecourt.minZ} rx=".3" fill="#d8bd96" stroke="#6d6248" strokeWidth=".28"/>{projectArchiveNiches.map((p,i)=><rect key={i} x={p.x-p.w/2} y={p.z-p.d/2} width={p.w} height={p.d} rx=".2" fill="#648166" stroke="#465849" strokeWidth=".18"/>)}</g>
    <g data-local-commons=""><rect x={commonsBounds.minX} y={commonsBounds.minZ} width={commonsBounds.maxX-commonsBounds.minX} height={commonsBounds.maxZ-commonsBounds.minZ} rx=".4" fill="#d8c9a4" stroke="#8b896b" strokeWidth=".28"/>{commonsPlanters.map((p,i)=><rect key={i} x={p.x-p.w/2} y={p.z-p.d/2} width={p.w} height={p.d} rx=".2" fill="#739267" stroke="#536e4d" strokeWidth=".2"/>)}<rect x={commonsBasin.x-commonsBasin.w/2} y={commonsBasin.z-commonsBasin.d/2} width={commonsBasin.w} height={commonsBasin.d} rx=".15" fill="#588d8f" stroke="#8a8368" strokeWidth=".2"/></g>
    <g data-local-workshop=""><rect x={servicesWorkshopForecourt.minX} y={servicesWorkshopForecourt.minZ} width={servicesWorkshopForecourt.maxX-servicesWorkshopForecourt.minX} height={servicesWorkshopForecourt.maxZ-servicesWorkshopForecourt.minZ} rx=".3" fill="#dfc59e" stroke="#6d6248" strokeWidth=".28"/>{servicesWorkshopNiches.map((p,i)=><rect key={i} x={p.x-p.w/2} y={p.z-p.d/2} width={p.w} height={p.d} rx=".2" fill="#7c986e" stroke="#465849" strokeWidth=".18"/>)}</g>
    <g data-local-academy=""><rect x={academyForecourt.minX} y={academyForecourt.minZ} width={academyForecourt.maxX-academyForecourt.minX} height={academyForecourt.maxZ-academyForecourt.minZ} rx=".3" fill="#d3bb91" stroke="#6c654e" strokeWidth=".28"/>{academyNiches.map((p,i)=><rect key={i} x={p.x-p.w/2} y={p.z-p.d/2} width={p.w} height={p.d} rx=".2" fill="#8b845a" stroke="#575d4a" strokeWidth=".18"/>)}</g>
    <g data-local-library=""><rect x={libraryForecourt.minX} y={libraryForecourt.minZ} width={libraryForecourt.maxX-libraryForecourt.minX} height={libraryForecourt.maxZ-libraryForecourt.minZ} rx=".3" fill="#c6b89d" stroke="#567278" strokeWidth=".28"/>{libraryNiches.map((p,i)=><rect key={i} x={p.x-p.w/2} y={p.z-p.d/2} width={p.w} height={p.d} rx=".2" fill="#5c918b" stroke="#315a59" strokeWidth=".18"/>)}</g>
    <g data-local-studio=""><rect x={studioForecourt.minX} y={studioForecourt.minZ} width={studioForecourt.maxX-studioForecourt.minX} height={studioForecourt.maxZ-studioForecourt.minZ} rx=".3" fill="#c1b18d" stroke="#575d4a" strokeWidth=".28"/>{studioPlanters.map((p,i)=><rect key={i} x={p.x-p.w/2} y={p.z-p.d/2} width={p.w} height={p.d} rx=".2" fill="#62816c" stroke="#385a49" strokeWidth=".18"/>)}</g>
    <g data-local-market=""><rect x={marketBounds.minX} y={marketBounds.minZ} width={marketBounds.maxX-marketBounds.minX} height={marketBounds.maxZ-marketBounds.minZ} rx=".3" fill="#c4b18b" stroke="#8d7b5e" strokeWidth=".28"/>{marketGroundObstacles.map((p,i)=><rect key={i} x={p.x-p.w/2} y={p.z-p.d/2} width={p.w} height={p.d} rx=".2" fill={["#688775","#b16c55","#587c8a"][i]} stroke="#5e6958" strokeWidth=".18"/>)}</g>
    <g data-local-pocket-plantings="">{pocketPlantings.map(p=><g key={p.x+":"+p.z} data-local-pocket-planting=""><rect x={p.x-p.w/2} y={p.z-p.d/2} width={p.w} height={p.d} rx=".18" fill="#87956e" stroke="#526b49" strokeWidth=".20"/><circle cx={p.x} cy={p.z} r=".72" fill="#58764c"/></g>)}</g>{sceneryStops.map(p=><circle key={p.id} cx={p.x} cy={p.z} r="1.3" fill="#56765c" stroke="#f3eed8" strokeWidth=".5"/>)}
 </g>
});
const LocalPlaces=memo(function LocalPlaces({completed,rotation}:{completed:CityProgress["completed"];rotation:number}){
 return <g data-local-map-layer="stations">{places.map(p=><g key={p.id}><rect x={p.x-p.w/2} y={p.z-p.d/2} width={p.w} height={p.d} fill={p.color} rx="1" stroke={completed.includes(p.id)?"#ffe094":border} strokeWidth=".7"/><text x={p.x} y={p.z+1} transform={`rotate(${-rotation} ${p.x} ${p.z+1})`} fontSize="3.1" fontWeight="750" textAnchor="middle" fill="#20382f">{p.district}</text></g>)}</g>
});
const LocalCollectibles=memo(function LocalCollectibles({collected,destroyed}:{collected:CityProgress["collected"];destroyed:CityProgress["destroyed"]}){
 return <g data-local-map-layer="collectibles">{fragments.filter(p=>!collected.includes(p.id)).map(p=><path key={p.id} d={`M${p.x} ${p.z-.85}l.85 .85-.85 .85-.85-.85Z`} data-local-chip={p.id} fill="#ffd27b" stroke="#6a502f" strokeWidth=".28"/>)}{crates.filter(p=>!destroyed.includes(p.id)).map(p=><rect key={p.id} x={p.x-.8} y={p.z-.8} width="1.6" height="1.6" rx=".25" data-local-cache={p.id} fill="#58ac9a" stroke="#284e42" strokeWidth=".35"/>)}</g>
});
const LocalRoute=memo(function LocalRoute({points,target}:{points:readonly LocalMapPoint[];target:CityNavId|null}){
 const valid=points.filter(p=>Number.isFinite(p.x)&&Number.isFinite(p.z));
 const path=valid.length>1?valid.map((p,i)=>(i?"L":"M")+p.x.toFixed(2)+" "+p.z.toFixed(2)).join(" "):"";
 const p=cityNavDestination(target);
 return <g data-local-map-layer="route">
   {path&&<><path d={path} stroke="#233c31" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" fill="none"/><path d={path} data-local-route-line stroke="#ffcf78" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" fill="none"/></>}
   {p&&<circle cx={p.x} cy={p.z} r="1.5" stroke="#f9df9b" strokeWidth=".8" fill="none"/>}
 </g>
});
export const CityLocalMap=memo(function CityLocalMap({lang,x,z,heading,progress,points,target,walking=true,nextPoint=null,orientation="north",doorPin}:CityLocalMapProps){
 const span=localMapSpan(walking);
 const center={x:Number.isFinite(x)?x:0,z:Number.isFinite(z)?z:0};
 const rotation=localMapRotation(orientation,heading);
 const angle=orientation==="heading"?0:localMapHeading(heading);
 const destination=cityNavDestination(target);
 const targetPosition=destination?{x:destination.x,z:destination.z}:points[points.length-1];
 const routeWaypoint=nextPoint??(points.length===0?targetPosition:null);
 const markedDoor=!routeWaypoint&&!target?doorPin:null;
 const waypoint=routeWaypoint??markedDoor;
 const projectedWaypoint=waypoint?rotateLocalMapPoint(projectLocalMap(waypoint,center,span),rotation):null;
 const edge=projectedWaypoint?localMapEdge(projectedWaypoint):null;
 const localized=(en:string,ar:string)=>lang==="ar"?ar:en;
 // The scale line spans exactly 10 fictional world metres.
 const scaleWidth=1000/span;
 const doors=walking?nearbyBuildingDoors(center.x,center.z):[];
 return <svg className="city-local-map" viewBox="0 0 100 100" data-local-map-span={span} data-local-marked-door={markedDoor?.number} data-local-door-count={doors.length} data-map-orientation={orientation} data-map-rotation={rotation} data-guidance-x={waypoint?.x} data-guidance-z={waypoint?.z} role="img" aria-label={(orientation==="heading"?localized("Heading-up local map, click for full map","خريطة محلية تتبع اتجاه التحكم، اضغط لعرض الخريطة الكاملة"):localized("North-up local map, click for full map","خريطة محلية باتجاه الشمال، اضغط لعرض الخريطة الكاملة"))+(walking?localized(" · nearby entrances: "," · المداخل القريبة: ")+doors.length:"")+(markedDoor?localized(" · marked entrance "," · المدخل المحدد ")+markedDoor.number:"")}>
   <svg x="0" y="0" width="100" height="100" viewBox={[center.x-span/2,center.z-span/2,span,span].join(" ")} overflow="hidden">
     <g data-local-map-world="" transform={`rotate(${rotation} ${center.x} ${center.z})`}><StaticLocalTerrain/><LocalPlaces completed={progress.completed} rotation={rotation}/><LocalCollectibles collected={progress.collected} destroyed={progress.destroyed}/><g aria-hidden="true" data-local-map-layer="doors">{doors.map((door,i)=><g key={door.id} data-local-door={door.id} transform={`translate(${door.x} ${door.z}) rotate(${-rotation})`}><rect x="-1.08" y="-1.30" width="2.16" height="2.60" rx=".28" fill={i===0?"#6b3d91":"#8e67ac"} stroke="#fff5dd" strokeWidth=".36"/><path d="M-.47 .92V-.72H.49V.92" stroke="#fff5dd" strokeWidth=".31" fill="none" strokeLinecap="round"/><circle cx=".22" cy=".19" r=".13" fill="#fff5dd"/></g>)}</g><LocalRoute points={points} target={target}/></g>
   </svg>
   {projectedWaypoint&&!edge&&<circle cx={projectedWaypoint.x} cy={projectedWaypoint.y} r="3.1" data-guidance-marker="" fill={markedDoor?"#d6a5f5":"#ffcf78"} stroke="#233c31" strokeWidth="1.3" aria-hidden="true"/>}
   {edge&&<g transform={`translate(${edge.x} ${edge.y}) rotate(${edge.angle})`} data-local-map-edge="" aria-hidden="true"><path d="M0 -6 L5.1 4.2 L0 2.6 L-5.1 4.2Z" fill={markedDoor?"#d6a5f5":"#ffd07c"} stroke="#243e32" strokeWidth="1.5" strokeLinejoin="round"/></g>}
   <g transform={`translate(50 50) rotate(${angle})`} data-local-map-player="">
     <circle r="7.8" fill="#203f35a6" stroke="#fff0ca" strokeWidth=".8"/>
     <path d="M0 -6.2 4.5 4.1 0 2.1 -4.5 4.1Z" fill="#fff2c9" stroke="#243a31" strokeWidth="1.1" strokeLinejoin="round"/>
   </g>
   <g aria-hidden="true"><rect x="4" y="4" width="15" height="17" rx="3" fill="#1b372eed"/><text x="11.5" y="12" fill="#fff5d7" fontSize="8" fontWeight="750" textAnchor="middle">{localized("N","ش")}</text><path d="M11.5 14v4m-2 -2 2-2 2 2" transform={`rotate(${rotation} 11.5 16)`} data-local-north-pointer="" stroke="#efcb86" strokeWidth="1.15" fill="none"/></g>
   <g transform="translate(5 84)" aria-hidden="true"><rect x="-1" y="-2" width={scaleWidth+7} height="15" rx="2.5" fill="#1b372eef"/><text x={(scaleWidth+3)/2} y="5.5" textAnchor="middle" fontSize="6.9" fill="#fff3d0">{localized("10 m","١٠ م")}</text><path d={`M2 8v2h${scaleWidth}v-2`} fill="none" stroke="#f2d39a" strokeWidth="1.2"/></g>
 </svg>
});
export default CityLocalMap;
