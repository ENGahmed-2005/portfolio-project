import type {CityId} from "./city";
// Fictional floating docents beside their stations. Keep roads and station bays clear.
export const hosts = [
 {id:"wave",station:"experience",en:"Wave",ar:"موج",x:7.5,z:83,color:"#0bbab0",zone:{en:"Arrival plaza",ar:"ساحة البداية"}},
 {id:"spark",station:"menupilot",en:"Spark",ar:"شرارة",x:7.7,z:-2.6,color:"#ff902e",zone:{en:"MenuPilot café",ar:"مطعم MenuPilot"}},
 {id:"nabta",station:"khotwa",en:"Nabta",ar:"نبتة",x:7,z:26.4,color:"#679a83",zone:{en:"Khotwa school",ar:"مدرسة خطوة"}},
 {id:"midad",station:"rukza",en:"Midad",ar:"مداد",x:-8,z:-7.6,color:"#789dad",zone:{en:"Rukza library",ar:"مكتبة رُكزة"}},
 {id:"vector",station:"skills",en:"Vector",ar:"متّجه",x:49.5,z:64.2,color:"#b9a873",zone:{en:"Skills academy",ar:"أكاديمية المهارات"}},
 {id:"wasl",station:"contact",en:"Wasl",ar:"وصل",x:9.5,z:-37.6,color:"#9b8064",zone:{en:"Contact tower",ar:"برج التواصل"}},
] as const;
export type Host = typeof hosts[number];
export function nearbyHost(x:number,z:number,walking:boolean){
 return walking ? hosts.find(h=>Math.hypot(h.x-x,h.z-z)<=4.2) : undefined;
}

/** Moving residents are fictional conversation partners, not real witnesses. */
export type ResidentHost={id:"resident";station:CityId;en:string;ar:string;x:number;z:number;color:string;zone:{en:string;ar:string}};
export type ConversationHost=Host|ResidentHost;
export function residentConversation(id:string|undefined|null):ResidentHost|undefined{
 if(!id)return;
 const districts:Readonly<Record<string,{station:CityId;zone:{en:string;ar:string}}>>={
  "central-west":{station:"experience",zone:{en:"Central plaza",ar:"الساحة المركزية"}},
  "central-east":{station:"experience",zone:{en:"Central plaza",ar:"الساحة المركزية"}},
  "market-west":{station:"menupilot",zone:{en:"Coastal market",ar:"سوق الساحل"}},
  "market-east":{station:"menupilot",zone:{en:"Coastal market",ar:"سوق الساحل"}},
  harbour:{station:"archive",zone:{en:"Harbour",ar:"الميناء"}},
  "library-west":{station:"rukza",zone:{en:"Rukza library",ar:"مكتبة رُكزة"}},
  "studio-west":{station:"process",zone:{en:"Design studio",ar:"استوديو التصميم"}},
  "academy-east":{station:"skills",zone:{en:"Developer academy",ar:"أكاديمية المهارات"}},
  "archive-east":{station:"archive",zone:{en:"Project archive",ar:"معرض المشاريع"}},
  "workshop-east":{station:"services",zone:{en:"Creative workshop",ar:"ورشة الخدمات"}},
 };
 const district=districts[id];if(!district)return;
 return {id:"resident",...district,en:"City resident",ar:"أحد سكان المدينة",x:0,z:0,color:"#b8a47a"};
}
