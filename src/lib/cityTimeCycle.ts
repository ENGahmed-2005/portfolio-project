import {nextCityLightMode,type CityLightMode} from "./cityLighting";
/** Accelerated fictional daylight, counted only while the visitor is exploring. */
export const CITY_TIME_PHASE_MS=75000;
export function advanceCityTime(mode:CityLightMode,elapsed:number,delta:number){
 const before=Number.isFinite(elapsed)?Math.max(0,Math.min(CITY_TIME_PHASE_MS-1,elapsed)):0;
 const dt=Number.isFinite(delta)?Math.max(0,Math.min(1500,delta)):0;
 const sum=before+dt;
 return sum>=CITY_TIME_PHASE_MS?{mode:nextCityLightMode(mode),elapsed:sum-CITY_TIME_PHASE_MS}:{mode,elapsed:sum};
}
