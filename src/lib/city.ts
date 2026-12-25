export type CityId = "experience"|"khotwa"|"menupilot"|"rukza"|"process"|"contact";
export type Place = {id: CityId; x:number; z:number; w:number; d:number; h:number; color:string; en:string; ar:string; bay:[number,number]; district:string};
export const bounds={minX:-33,maxX:33,minZ:-55,maxZ:57};
export const crossStreets=[-46,-20,11,43];
export const canals=[{z:18,width:3.8},{z:-24.5,width:3.5}];
export const bridges=[-25.5,0,25.5];
export const nearWater=(x:number,z:number)=>x<-26||canals.some(c=>Math.abs(z-c.z)<8);
export const places:Place[]=[
 {id:"experience",x:-15,z:34,w:9,d:9,h:6.5,color:"#d7a564",en:"The beginning",ar:"بداية الرحلة",bay:[-7,34],district:"01"},
 {id:"khotwa",x:15,z:29,w:12,d:10,h:6.3,color:"#68998a",en:"Khotwa school",ar:"مدرسة خطوة",bay:[7,29],district:"02"},
 {id:"menupilot",x:17,z:0,w:11,d:10,h:5,color:"#c77759",en:"MenuPilot café",ar:"مطعم MenuPilot",bay:[8,0],district:"03"},
 {id:"rukza",x:-17,z:-5,w:11,d:10,h:7.4,color:"#769cae",en:"Rukza library",ar:"مكتبة رُكزة",bay:[-8,-5],district:"04"},
 {id:"process",x:-17,z:-33,w:11,d:11,h:8.4,color:"#d4b97f",en:"AMK studio",ar:"استوديو AMK",bay:[-8,-33],district:"05"},
 {id:"contact",x:18,z:-35,w:12,d:11,h:7,color:"#3f7c77",en:"Next chapter",ar:"الفصل القادم",bay:[9,-35],district:"06"},
];
export type CityBuilding={x:number;z:number;w:number;d:number;h:number;color:string};
export const secondaryBuildings:CityBuilding[]=[
 {x:-30,z:23,w:4,d:8,h:4.2,color:"#e2cfad"},{x:-30,z:5,w:4,d:7,h:3.6,color:"#c4b38d"},{x:-30,z:-13,w:4,d:8,h:5.1,color:"#d7c8a4"},{x:-30,z:-35,w:4,d:9,h:4.9,color:"#b5c6ae"},
 {x:30,z:31,w:4,d:9,h:5.7,color:"#c9b28e"},{x:30,z:0,w:4,d:9,h:5.3,color:"#a3b9b0"},{x:30,z:-35,w:4,d:7,h:6.5,color:"#b8b8a4"},
 {x:15,z:-11,w:7,d:5,h:3.8,color:"#d5c3a1"},{x:-14,z:23,w:7,d:6,h:4.3,color:"#dbc8a3"},
 {x:-25,z:-50,w:8,d:5,h:3.6,color:"#cc9d7c"},{x:25,z:-50,w:8,d:5,h:3.6,color:"#bcc6ae"},
];
export type CityFragment={id:string;x:number;z:number};
export const fragments:CityFragment[]=[
 {id:"f01",x:0,z:47},{id:"f02",x:-7,z:40},{id:"f03",x:8,z:22},{id:"f04",x:0,z:13},
 {id:"f05",x:9,z:8},{id:"f06",x:-8,z:3},{id:"f07",x:-7,z:-14},{id:"f08",x:0,z:-21},
 {id:"f09",x:-9,z:-28},{id:"f10",x:9,z:-28},{id:"f11",x:0,z:-45},{id:"f12",x:0,z:-52},
];
export const spawn={x:0,z:53,yaw:0};
export const kioskPosition=(p:Place):[number,number]=>[p.bay[0]+(p.x<0?-2.5:2.5),p.bay[1]];
export const obstacles=[...places,...secondaryBuildings,...places.map(p=>{const [x,z]=kioskPosition(p);return {x,z,w:1.8,d:3.5}})].map(p=>({x:p.x,z:p.z,w:p.w,d:p.d}));
export const clamp=(n:number,a:number,b:number)=>Math.max(a,Math.min(b,n));
export function collides(x:number,z:number,r=1.05){
 if(x<bounds.minX+r||x>bounds.maxX-r||z<bounds.minZ+r||z>bounds.maxZ-r)return true;
 if(canals.some(c=>Math.abs(z-c.z)<c.width/2+r*.5)&&!bridges.some(b=>Math.abs(x-b)<(b===0?5.3:1.75)-r*.15))return true;
 return obstacles.some(b=>Math.abs(x-b.x)<b.w/2+r&&Math.abs(z-b.z)<b.d/2+r);
}
export function nearestPlace(x:number,z:number,r=8){
 let found:Place|null=null,distance=r;
 for(const p of places){const d=Math.hypot(x-p.bay[0],z-p.bay[1]);if(d<distance){found=p;distance=d}}
 return found;
}
