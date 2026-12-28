import assert from "node:assert/strict";
import {cafeAwningWind,cafeAwningOffset,CAFE_AWNING_MAX_OFFSET} from "../src/lib/cityCafeAwning.ts";
assert(cafeAwningWind("clear",false)<cafeAwningWind("overcast",false));
assert(cafeAwningWind("overcast",false)<cafeAwningWind("rain",false));
for(const weather of ["clear","overcast","rain"])assert.equal(cafeAwningWind(weather,true),0);
const delta=[99,99,99];assert.equal(cafeAwningOffset(9.34,2.45,3,1,0,delta),delta);assert.deepEqual(delta,[0,0,0]);
let maximum=0,moved=0;
for(let tick=0;tick<120;tick++){
 const t=tick/30;
 for(let j=0;j<=26;j++){
  const z=-4.905+j*3.05/26;
  for(const [x,y] of [[11.33,2.98],[9.35,2.67]])assert.deepEqual(cafeAwningOffset(x,y,z,t,1),[0,0,0]);
  for(const [x,y] of [[10.80,2.89],[10.20,2.72],[9.58,2.64],[9.34,2.45],[9.34,2.51]]){
   const a=cafeAwningOffset(x,y,z,t,1),b=cafeAwningOffset(x,y,z,t,1);
   assert.deepEqual(a,b);assert(a.every(Number.isFinite));const len=Math.hypot(...a);maximum=Math.max(maximum,len);if(len>.001)moved++;
  }
 }
}
assert(maximum>.05&&maximum<CAFE_AWNING_MAX_OFFSET&&moved>100);
assert.notDeepEqual(cafeAwningOffset(9.34,2.45,3,1,1),cafeAwningOffset(9.34,2.45,3,2,1));
console.log("Bounded original fabric, seam consistency, weather/reduced, fixed rails, max",maximum);
