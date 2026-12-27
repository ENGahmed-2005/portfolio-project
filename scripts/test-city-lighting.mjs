import assert from "node:assert/strict";
import {cityLightModes,cityLightProfiles,nextCityLightMode,normalizeCityLightMode} from "../src/lib/cityLighting.ts";
assert.deepEqual(cityLightModes.map(m=>m.id),["morning","sunset","night"]);
assert.equal(nextCityLightMode("morning"),"sunset");assert.equal(nextCityLightMode("sunset"),"night");assert.equal(nextCityLightMode("night"),"morning");assert.equal(normalizeCityLightMode({}),"morning");
for(const [id,p] of Object.entries(cityLightProfiles)){
 for(const n of [p.ambient,p.sun,p.fill,p.exposure,p.environment,p.windows,p.residences,p.architecture,p.streetLamps,...p.direction])assert(Number.isFinite(n));
 assert(p.direction[1]>0&&Math.abs(Math.hypot(...p.direction)-1)<.05);
 assert(p.skyStops[0][0]===0&&p.skyStops.at(-1)[0]===1&&p.skyStops.every(([i],j)=>j===0||i>p.skyStops[j-1][0]));
 assert.equal(p.night,id==="night");
}
assert(cityLightProfiles.sunset.direction[0]<0,"western coastal sunset");
assert(cityLightProfiles.night.streetLamps>cityLightProfiles.sunset.streetLamps);
console.log("PASS finite distinct time profiles, cycle and western fictional sunset");
const {cityLightRig}=await import("../src/lib/cityLighting.ts");
for(const mode of ["morning","sunset","night"])for(const weather of ["clear","overcast","rain"]){
 const profile=cityLightProfiles[mode],wet=weather!=="clear";
 const lite=cityLightRig(mode,weather,false),hd=cityLightRig(mode,weather,true);
 assert.deepEqual(lite,{ambient:profile.ambient*(wet?.89:1),sun:profile.sun*(wet?(weather==="rain"?.43:.65):1),fill:profile.fill*(wet?.88:1),environment:profile.environment*(wet?.66:1),hdrBackground:1,exposure:profile.exposure});
 for(const v of Object.values(hd))assert(Number.isFinite(v)&&v>0);
 assert.equal(hd.exposure,profile.exposure);
 if(mode==="night")assert.deepEqual(hd,lite);
 else{
  assert(hd.ambient<lite.ambient&&hd.fill<lite.fill&&hd.environment<lite.environment);
  assert(hd.sun<=lite.sun&&hd.sun>=lite.sun*.96);
  assert(hd.hdrBackground===(mode==="morning"&&!wet?.9:1));
 }
}
console.log("PASS quality-aware daylight calibration, unchanged Lite/night and photographer exposure");
