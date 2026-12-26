import type {CityId} from "./city";
import type {BuildingRoomId} from "./cityBuildingDoors";
export type InteriorId=CityId|BuildingRoomId;
export type OrdinaryRoomKind="home"|"shop";
export type InteriorDescriptor={id:InteriorId;near:InteriorZone;kind?:OrdinaryRoomKind;light?:boolean};
export const INTERIOR_ORIGIN={x:900,z:900} as const;
export const INTERIOR_ENTRY={x:0,z:5.7} as const;
export const INTERIOR_EXIT={x:0,z:7.8} as const;
export const INTERIOR_EXHIBIT={x:0,z:-3.1} as const;
export const INTERIOR_WIDTH=16,INTERIOR_LENGTH=20;
export type InteriorZone="exit"|"exhibit"|null;
export type InteriorProfile={ar:string;en:string;accent:string;kind:"gallery"|"school"|"cafe"|"library"|"studio"|"contact"|"workshop"};
export const interiorProfiles:Readonly<Record<CityId,InteriorProfile>>={
 experience:{ar:"قاعة الرحلة",en:"Journey hall",accent:"#b18b5a",kind:"gallery"},
 khotwa:{ar:"مختبر خطوة",en:"Khotwa learning lab",accent:"#729681",kind:"school"},
 menupilot:{ar:"مقهى MenuPilot",en:"MenuPilot cafe",accent:"#b86c4c",kind:"cafe"},
 rukza:{ar:"مكتبة رُكزة",en:"Rukza library",accent:"#6e8f9e",kind:"library"},
 process:{ar:"استوديو التصميم",en:"Design studio",accent:"#c5a66c",kind:"studio"},
 contact:{ar:"قاعة التواصل",en:"Contact lounge",accent:"#498f80",kind:"contact"},
 archive:{ar:"معرض المشاريع",en:"Project gallery",accent:"#b78c68",kind:"gallery"},
 skills:{ar:"أكاديمية المهارات",en:"Developer academy",accent:"#8ba69c",kind:"workshop"},
 services:{ar:"ورشة الخدمات",en:"Creative workshop",accent:"#83956b",kind:"workshop"},
};
export const interiorObstacles=[{x:0,z:-5.8,w:4.6,d:1.45},{x:-5.8,z:-2.4,w:1.8,d:3.3},{x:5.8,z:-2.4,w:1.8,d:3.3},{x:-5.65,z:4.2,w:1.7,d:2.5},{x:5.65,z:4.2,w:1.7,d:2.5}] as const;
export function interiorPoint(local:{x:number;z:number}){return {x:INTERIOR_ORIGIN.x+local.x,z:INTERIOR_ORIGIN.z+local.z}}
export function interiorCoords(x:number,z:number){return x>800&&z>800}
export function interiorCollision(x:number,z:number,r:number){
 const a=x-INTERIOR_ORIGIN.x,b=z-INTERIOR_ORIGIN.z;
 if(!Number.isFinite(a)||!Number.isFinite(b)||Math.abs(a)>INTERIOR_WIDTH/2-.25-r||Math.abs(b)>INTERIOR_LENGTH/2-.25-r)return true;
 return interiorObstacles.some(o=>Math.abs(a-o.x)<o.w/2+r&&Math.abs(b-o.z)<o.d/2+r)
}
export function interiorNear(x:number,z:number):InteriorZone{
 const a=x-INTERIOR_ORIGIN.x,b=z-INTERIOR_ORIGIN.z;
 return Math.hypot(a-INTERIOR_EXIT.x,b-INTERIOR_EXIT.z)<2.20?"exit":Math.hypot(a-INTERIOR_EXHIBIT.x,b-INTERIOR_EXHIBIT.z)<2.6?"exhibit":null;
}
export function interiorCameraPoint(x:number,y:number,z:number){return {x:Math.max(INTERIOR_ORIGIN.x-7.25,Math.min(INTERIOR_ORIGIN.x+7.25,x)),y:Math.max(1.65,Math.min(3.95,y)),z:Math.max(INTERIOR_ORIGIN.z-9.25,Math.min(INTERIOR_ORIGIN.z+9.25,z))}}

export function isLandmarkInterior(id:InteriorId):id is CityId{return Object.prototype.hasOwnProperty.call(interiorProfiles,id)}
export function roomProfile(id:InteriorId,kind?:OrdinaryRoomKind):InteriorProfile{if(isLandmarkInterior(id))return interiorProfiles[id];const number=id.slice("building-".length);return kind==="shop"?{ar:"متجر المدينة "+number,en:"City shop "+number,accent:"#b48d59",kind:"cafe"}:{ar:"بيت المدينة "+number,en:"City home "+number,accent:"#81978c",kind:"gallery"}}

/** Deterministic original geometric interior palette, unrelated to real addresses. */
export const ordinaryHomeDecor=Object.freeze([
 {id:"olive",base:"#665b3c",edge:"#e0cca2",motif:"#b3825f",cloth:"#a5a28a"},
 {id:"terracotta",base:"#803f38",edge:"#ecd4a9",motif:"#b98052",cloth:"#c8a189"},
 {id:"sea",base:"#34565d",edge:"#e2d8b7",motif:"#8da6a0",cloth:"#aabfba"},
 {id:"sand",base:"#786347",edge:"#eedab2",motif:"#a16048",cloth:"#cfba90"}
] as const);
export function homeDecor(id:string){
 const number=Number(id.replace(/^building-/,""));
 return ordinaryHomeDecor[Number.isSafeInteger(number)&&number>0?number%ordinaryHomeDecor.length:0];
}
