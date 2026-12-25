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
