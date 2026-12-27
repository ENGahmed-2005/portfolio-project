/** Photo mode never changes simulation or progress. Values are bounded camera-only controls. */
export type CityPhotoPose={yaw:number;distance:number;height:number;fov:number;exposure:number;subject:"player"|"car"};
export const CITY_PHOTO_DEFAULT:CityPhotoPose=Object.freeze({yaw:-28,distance:12,height:5,fov:53,exposure:0,subject:"player"});
export const CITY_PHOTO_PORTRAIT:CityPhotoPose=Object.freeze({yaw:180,distance:4,height:2,fov:19,exposure:0,subject:"player"});
export const PHOTO_LIMITS={
 yaw:{min:-180,max:180,step:3},distance:{min:4,max:24,step:1},height:{min:2,max:12,step:.5},fov:{min:19,max:75,step:2},exposure:{min:-1,max:1,step:.25},
} as const;
export type CityPhotoAxis=keyof typeof PHOTO_LIMITS;
const valid=(v:unknown,fallback:number,min:number,max:number)=>typeof v==="number"&&Number.isFinite(v)?Math.min(max,Math.max(min,v)):fallback;
export function normalizeCityPhotoPose(value:unknown):CityPhotoPose{
 const v=value&&typeof value==="object"?value as Partial<CityPhotoPose>:{};
 return {yaw:valid(v.yaw,CITY_PHOTO_DEFAULT.yaw,-180,180),distance:valid(v.distance,CITY_PHOTO_DEFAULT.distance,4,24),height:valid(v.height,CITY_PHOTO_DEFAULT.height,2,12),fov:valid(v.fov,CITY_PHOTO_DEFAULT.fov,19,75),exposure:valid(v.exposure,CITY_PHOTO_DEFAULT.exposure,-1,1),subject:v.subject==="car"?"car":"player"};
}
export function photoFilename(now:Date){return "AMK-Creative-City-"+now.toISOString().replace(/[:.]/g,"-")+".png"}


/** Photographer's compositions; no simulation, time, or exposure changes. */
export const cityPhotoPresets=[
 {id:"panorama",ar:"مشهد واسع",en:"Wide scene",pose:{yaw:-24,distance:20,height:5.5,fov:63,subject:"player"}},
 {id:"street",ar:"مستوى الشارع",en:"Street level",pose:{yaw:-24,distance:10,height:2.5,fov:41,subject:"player"}},
 {id:"roadster",ar:"لقطة السيارة",en:"Roadster",pose:{yaw:135,distance:7,height:2.5,fov:31,subject:"car"}},
] as const;
export type CityPhotoPresetId=typeof cityPhotoPresets[number]["id"];
export function applyCityPhotoPreset(id:CityPhotoPresetId,pose:CityPhotoPose):CityPhotoPose{
 const selected=cityPhotoPresets.find(item=>item.id===id);
 return selected?normalizeCityPhotoPose({...selected.pose,exposure:pose.exposure}):normalizeCityPhotoPose(pose);
}
export function matchesCityPhotoPreset(id:CityPhotoPresetId,pose:CityPhotoPose){
 const selected=cityPhotoPresets.find(item=>item.id===id);
 return Boolean(selected&&Object.entries(selected.pose).every(([key,value])=>pose[key as keyof CityPhotoPose]===value));
}
