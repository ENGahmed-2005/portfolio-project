export type CityId = "experience"|"khotwa"|"menupilot"|"rukza"|"process"|"contact";
export type Place = {id: CityId; x:number; z:number; w:number; d:number; h:number; color:string; en:string; ar:string; bay:[number,number]; district:string};
export const places:Place[]=[
 {id:"experience",x:-13,z:14,w:8,d:7,h:5.5,color:"#d7a564",en:"The beginning",ar:"بداية الرحلة",bay:[-6,14],district:"01"},
 {id:"khotwa",x:11,z:14,w:9,d:8,h:5.3,color:"#68998a",en:"Khotwa school",ar:"مدرسة خطوة",bay:[5,14],district:"02"},
 {id:"menupilot",x:12,z:0,w:9,d:8,h:4.2,color:"#c77759",en:"MenuPilot café",ar:"مطعم MenuPilot",bay:[5,0],district:"03"},
 {id:"rukza",x:-13,z:-1,w:8,d:8,h:6.2,color:"#769cae",en:"Rukza library",ar:"مكتبة رُكزة",bay:[-6,-1],district:"04"},
 {id:"process",x:-13,z:-16,w:8,d:8,h:7.1,color:"#d4b97f",en:"AMK studio",ar:"استوديو AMK",bay:[-6,-16],district:"05"},
 {id:"contact",x:12,z:-15,w:9,d:8,h:5.8,color:"#3f7c77",en:"Next chapter",ar:"الفصل القادم",bay:[5,-15],district:"06"},
];
export const spawn={x:0,z:25,yaw:0};
export const obstacles=places.map(p=>({x:p.x,z:p.z,w:p.w,d:p.d}));
export const clamp=(n:number,a:number,b:number)=>Math.max(a,Math.min(b,n));
export function collides(x:number,z:number,r=1.05){
 if(x<-20+r||x>20-r||z<-26+r||z>29-r)return true;
 return obstacles.some(b=>Math.abs(x-b.x)<b.w/2+r&&Math.abs(z-b.z)<b.d/2+r);
}
export function nearestPlace(x:number,z:number,r=5.0){
 let found:Place|null=null,distance=r;
 for(const p of places){const d=Math.hypot(x-p.bay[0],z-p.bay[1]);if(d<distance){found=p;distance=d}}
 return found;
}
