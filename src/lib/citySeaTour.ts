import {boatCanDock,boatOnWater} from "./cityBoating";

/** A fictional, optional learning route in clear water. The three stops are
 * an analogy for a PERN request. They are not real maritime instructions. */
export const seaTourStops=Object.freeze([
 {id:"client",x:-146.2,z:67.5,radius:2.8,en:"React · the interface",ar:"React · الواجهة",explanation:{en:"The interface collects an action and sends a request.",ar:"تجمع الواجهة إجراء المستخدم وترسل الطلب."}},
 {id:"server",x:-168,z:87,radius:5,en:"Express + Node.js · the server",ar:"Express + Node.js · الخادم",explanation:{en:"The server validates the request and runs the relevant logic.",ar:"يتحقق الخادم من الطلب وينفذ المنطق المناسب."}},
 {id:"database",x:-182,z:112,radius:6,en:"PostgreSQL · the data",ar:"PostgreSQL · البيانات",explanation:{en:"The database stores or retrieves data; the server returns the response to React.",ar:"تحفظ قاعدة البيانات المعلومات أو تسترجعها ليعيد الخادم الاستجابة إلى React."}}
] as const);
export type SeaTourSample={x:number;z:number;heading:number;speed:number;epoch:number;travel:number;aboard:boolean;blocked?:boolean};
export type SeaTour={status:"active"|"complete"|"cancelled";step:number;epoch:number;legTravel:number;last:SeaTourSample};
const valid=(s:SeaTourSample)=>[s.x,s.z,s.heading,s.speed,s.epoch,s.travel].every(Number.isFinite)&&s.travel>=0;
export function beginSeaTour(s:SeaTourSample):SeaTour|null{
 if(!s.aboard||!valid(s)||!boatCanDock({x:s.x,z:s.z,yaw:s.heading,speed:s.speed}))return null;
 return {status:"active",step:0,epoch:s.epoch,legTravel:s.travel,last:{...s}};
}
export function cancelSeaTour(t:SeaTour):SeaTour{return t.status==="active"?{...t,status:"cancelled"}:t;}
function segmentGap(x:number,z:number,a:{x:number;z:number},b:{x:number;z:number}){
 const dx=b.x-a.x,dz=b.z-a.z,n=dx*dx+dz*dz;
 const u=n<1e-9?0:Math.min(1,Math.max(0,((x-a.x)*dx+(z-a.z)*dz)/n));
 return Math.hypot(x-a.x-u*dx,z-a.z-u*dz);
}
export function advanceSeaTour(t:SeaTour,s:SeaTourSample):SeaTour{
 if(t.status!=="active")return t;
 if(!s.aboard||!valid(s)||s.epoch!==t.epoch||s.travel<t.last.travel-.01)return cancelSeaTour(t);
 const moved=Math.hypot(s.x-t.last.x,s.z-t.last.z),progress=s.travel-t.last.travel;
 // A genuine continuous simulation sample cannot cover much more planar
 // distance than its measured travel. Reject invalidated or stale jumps.
 if(moved>progress+.08)return cancelSeaTour(t);
 const stop=seaTourStops[t.step];
 if(!stop)return {...t,status:"complete"};
 const reached=progress>.002&&s.travel-t.legTravel>1&&segmentGap(stop.x,stop.z,t.last,s)<=stop.radius;
 const step=t.step+(reached?1:0);
 return {...t,step,last:{...s},legTravel:reached?s.travel:t.legTravel,status:step===seaTourStops.length?"complete":"active"};
}
export function seaTourDirection(t:SeaTour,s:SeaTourSample){
 const stop=t.status==="active"?seaTourStops[t.step]:undefined;if(!stop)return null;
 const d=Math.hypot(stop.x-s.x,stop.z-s.z),target=Math.atan2(-(stop.x-s.x),-(stop.z-s.z)),delta=Math.atan2(Math.sin(target-s.heading),Math.cos(target-s.heading));
 const direction:"ahead"|"right"|"left"=Math.abs(delta)<.17?"ahead":delta<0?"right":"left";return {distance:d,angle:delta,direction};
}
/** Verify the authored route against the same existing simulated water
 * exclusions (including the pier and all 18 anchored boats). */
export function seaTourLegClear(from:{x:number;z:number},to:{x:number;z:number}){
 const steps=Math.max(1,Math.ceil(Math.hypot(to.x-from.x,to.z-from.z)/.16));
 for(let i=0;i<=steps;i++){const p=i/steps;if(!boatOnWater(from.x+(to.x-from.x)*p,from.z+(to.z-from.z)*p))return false;}
 return true;
}
