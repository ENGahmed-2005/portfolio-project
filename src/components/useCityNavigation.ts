"use client";
import {useCallback,useEffect,useMemo,useRef,useState,type MutableRefObject} from "react";
import {cityNavDestination,type CityNavId} from "@/lib/city";
import type {CityRoute,CityRouteMode,CityRoutePoint} from "@/lib/cityRoute";
import type {CitySnapshot} from "./cityWorld";
import {hasCityMotionIntent} from "@/lib/cityMotion";
type RouteModule=typeof import("@/lib/cityRoute");
type Request={id:CityNavId;start:CityRoutePoint;mode:CityRouteMode;seq:number;avoid:readonly CityRoutePoint[]};
type NavStatus="planning"|"active"|"arrived"|"no-route";
const EMPTY:readonly CityRoutePoint[]=[];
const routeMode=(s:CitySnapshot):CityRouteMode=>s.walking?"walk":"drive";

/** Route calculation stays out of hydration, Three animation and keyboard
 * handlers. Explicit requests and mode changes launch an abortable,
 * time-sliced planner; moving off the path only retries after a cooldown. */
export function useCityNavigation(snap:CitySnapshot,enabled:boolean,liveSnap:MutableRefObject<CitySnapshot>){
 const seq=useRef(0),moduleRef=useRef<RouteModule|null>(null),abort=useRef<AbortController|null>(null),lastRequest=useRef(0);
 const [request,setRequest]=useState<Request|null>(null),[route,setRoute]=useState<CityRoute|null>(null),[failed,setFailed]=useState(false);
 const begin=useCallback((id:CityNavId,position?:CitySnapshot)=>{
  const p=position??liveSnap.current;
  abort.current?.abort();lastRequest.current=performance.now();
  setRoute(null);setFailed(false);setRequest({id,start:{x:p.x,z:p.z},mode:routeMode(p),seq:++seq.current,avoid:p.traffic??[]});
 },[liveSnap]);
 const cancel=useCallback(()=>{
  abort.current?.abort();seq.current++;setRequest(null);setRoute(null);setFailed(false);
 },[]);
 useEffect(()=>{if(!enabled)cancel()},[enabled,cancel]);
 useEffect(()=>{
  if(!request||!enabled)return;
  const controller=new AbortController();abort.current=controller;
  // Give the selection click a paint before importing or searching the grid.
  const timer=setTimeout(async()=>{
   try{
    const module=moduleRef.current??await import("@/lib/cityRoute");
    if(controller.signal.aborted||request.seq!==seq.current)return;
    moduleRef.current=module;
    const result=await module.planCityRoute({...request,target:request.id,signal:controller.signal});
    if(controller.signal.aborted||request.seq!==seq.current)return;
    if(result.status==="ok"){setRoute(result);setFailed(false)}
    else if(result.status!=="cancelled"){setRoute(null);setFailed(true)}
   }catch{if(!controller.signal.aborted&&request.seq===seq.current)setFailed(true)}
  },0);
  return()=>{clearTimeout(timer);controller.abort()};
 },[request,enabled]);
 const projection=useMemo(()=>route&&moduleRef.current?moduleRef.current.routeProgress(route,{x:snap.x,z:snap.z}):null,[route,snap.x,snap.z]);
 const distanceToGoal=route?Math.hypot(snap.x-route.goal.x,snap.z-route.goal.z):Infinity;
 const destination=request&&cityNavDestination(request.id);
 const scenery=destination?.kind==="scenic"||destination?.kind==="collectible";
 const chip=destination?.kind==="collectible"&&destination.collectible==="chip";
 const nearGoal=Boolean(route&&projection&&distanceToGoal<=(route.mode==="walk"?(chip?1.05:2.2):2.8));
 // Scenic check-in is physical: proximity across a wall or basin is not arrival.
 const arrived=Boolean(nearGoal&&(!scenery||route&&moduleRef.current?.cityRouteSegmentClear({x:snap.x,z:snap.z},route.goal,route.mode)));
 const status:NavStatus=request?failed?"no-route":!route?"planning":arrived?"arrived":"active":"planning";
 // Changing mobility invalidates the radius; a true displacement off the
 // approved static path triggers a new plan (not a teleport or autopilot).
 useEffect(()=>{
  if(!enabled||!request)return;
  if(routeMode(snap)!==request.mode){begin(request.id,snap);return}
  if(!route||!projection||arrived||projection.distanceToRoute<(route.mode==="walk"?5:8))return;
  const elapsed=performance.now()-lastRequest.current;
  if(elapsed>=1400){begin(request.id,snap);return}
  const timer=setTimeout(()=>{
   const current=liveSnap.current,project=moduleRef.current?.routeProgress(route,current);
   if(project&&project.distanceToRoute>=(route.mode==="walk"?5:8))begin(request.id,current);
  },Math.max(0,1400-elapsed));
  return()=>clearTimeout(timer);
 },[enabled,request,route,projection,arrived,snap,begin,liveSnap]);
 useEffect(()=>{
  if(!enabled||!request||!route||arrived)return;
  let anchor={x:liveSnap.current.x,z:liveSnap.current.z,since:performance.now()};
  const timer=setInterval(()=>{
   const p=liveSnap.current,now=performance.now();
   if(!hasCityMotionIntent(p.speed,p.blocked)||Math.hypot(p.x-anchor.x,p.z-anchor.z)>.45){anchor={x:p.x,z:p.z,since:now};return}
   const nearTraffic=p.traffic?.some(v=>Math.hypot(p.x-v.x,p.z-v.z)<(p.walking?3.1:4.5));
   if(nearTraffic&&now-anchor.since>1700&&now-lastRequest.current>1800){begin(request.id,p)}
  },450);
  return()=>clearInterval(timer);
 },[enabled,request,route,arrived,begin,liveSnap]);
 const nextPoint=useMemo(()=>{
  if(!route||!projection||arrived)return null;
  return moduleRef.current?.routeGuidancePoint(route,{x:snap.x,z:snap.z},projection)??projection.nextPoint;
 },[route,projection,arrived,snap.x,snap.z]);
 const bearing=useMemo(()=>{
  if(!nextPoint)return null;const next=nextPoint;
  const dx=next.x-snap.x,dz=next.z-snap.z,heading=snap.heading??0;
  if(Math.hypot(dx,dz)<.05)return null;
  // Match the real engine's W and right directions, not a north-only arrow.
  return Math.atan2(dx*Math.cos(heading)-dz*Math.sin(heading),-dx*Math.sin(heading)-dz*Math.cos(heading));
 },[nextPoint,snap.x,snap.z,snap.heading]);
 const target=request?.id??null;
 const retry=useCallback(()=>{if(request)begin(request.id,liveSnap.current)},[request,begin,liveSnap]);
 return {target,status,mode:request?.mode??routeMode(snap),points:route?.points??EMPTY,nextPoint,route,remaining:projection?projection.remaining+projection.distanceToRoute:null,
  fraction:projection?.fraction??0,bearing,parking:Boolean(request&&request.mode==="drive"),begin,cancel,retry};
}
