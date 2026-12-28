import type {CityWeatherMode} from "./cityWeather";

/** Small, authored fabric ripple in metres. Wall and front bar are fixed. */
export const CAFE_AWNING_REACH={wall:11.33,rail:9.35,valanceTop:2.67,valanceBottom:2.45} as const;
export const CAFE_AWNING_MAX_OFFSET=.12;
const clamp=(v:number,lo:number,hi:number)=>Math.max(lo,Math.min(hi,v));
export function cafeAwningWind(weather:CityWeatherMode,reduced:boolean){
 if(reduced)return 0;
 return weather==="rain"?1:weather==="overcast"?.58:.34;
}
export function cafeAwningOffset(x:number,y:number,z:number,seconds:number,strength:number,out:[number,number,number]=[0,0,0]):[number,number,number]{
 out[0]=out[1]=out[2]=0;
 if(!Number.isFinite(seconds)||!Number.isFinite(strength)||strength<=0)return out;
 const t=clamp((CAFE_AWNING_REACH.wall-x)/(CAFE_AWNING_REACH.wall-CAFE_AWNING_REACH.rail),0,1);
 const a=clamp(strength,0,1);
 // The free, scalloped lower edge is permitted a little fore/aft sway.
 // Shared vertices depend only on their original coordinates, not stripe ID.
 if(x<9.36&&y<2.63){
  const weight=clamp((CAFE_AWNING_REACH.valanceTop-y)/.22,0,1),flutter=Math.sin(seconds*2.9+z*2.15)*.72+Math.sin(seconds*4.2-z*1.3)*.28;
  out[0]=a*weight*.095*flutter;out[1]=a*weight*.018*Math.sin(seconds*3.7+z*2.4);return out;
 }
 // Explicit anchors prevent even Float32 rounding from moving the rails.
 if(t<.0001||t>.9999)return out;
 const support=Math.sin(Math.PI*t)**2,ripple=Math.sin(seconds*2.2+z*1.65+t*4)*.75+Math.sin(seconds*3.9-z*.85)*.25;
 out[1]=a*support*.045*ripple;return out;
}
