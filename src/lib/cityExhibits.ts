import type {CityId} from "./city";
export type CityExhibitId="menupilot"|"khotwa"|"rukza";
export const cityExhibits:Record<CityExhibitId,{name:string;en:string;ar:string;steps:readonly string[];color:string}>={
 menupilot:{name:"MENUPILOT",en:"From menu to order",ar:"من القائمة إلى الطلب",steps:["QR MENU","ORDER","STAFF STATUS"],color:"#a46f4f"},
 khotwa:{name:"KHOTWA",en:"From evidence to plan",ar:"من الأدلة إلى الخطة",steps:["EVIDENCE","HUMAN REVIEW","PLAN"],color:"#578c83"},
 rukza:{name:"RUKZA",en:"A clearer focus session",ar:"جلسة تركيز أوضح",steps:["GOAL","FOCUS","REFLECT"],color:"#697f73"},
};
export function isCityExhibit(id:CityId|null|undefined):id is CityExhibitId{return id==="menupilot"||id==="khotwa"||id==="rukza"}

export const CITY_EXHIBIT_RANGE=4.8;
export function withinExhibitRange(x:number,z:number,bay:readonly [number,number]){return Number.isFinite(x)&&Number.isFinite(z)&&Math.hypot(x-bay[0],z-bay[1])<CITY_EXHIBIT_RANGE}
