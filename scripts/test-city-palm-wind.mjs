import assert from "node:assert/strict";
import {palmWindAmplitude,palmCrownWind} from "../src/lib/cityPalmWind.ts";
assert.equal(palmWindAmplitude("clear",false),.065);assert(palmWindAmplitude("rain",false)>palmWindAmplitude("overcast",false));
for(const weather of ["clear","overcast","rain"])assert.equal(palmWindAmplitude(weather,true),0);
assert.deepEqual(palmCrownWind(1,-120,44,0),{x:0,z:0});assert.deepEqual(palmCrownWind(NaN,0,0,.16),{x:0,z:0});
const a=palmCrownWind(1,-120,44,.16),b=palmCrownWind(2,-120,44,.16);assert.notDeepEqual(a,b);
for(let i=0;i<100;i++){const w=palmCrownWind(i/5,-120,i,.16);assert(Math.abs(w.x)<=.015&&Math.abs(w.z)<=.027201)}
console.log("Original bounded wind amplitude, weather, rest and deterministic crown rotation passed");
