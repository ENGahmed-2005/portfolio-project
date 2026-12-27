import assert from "node:assert/strict";
import {roomFixturePositions,roomFixtureLights,estimateRoomFixtureIllumination} from "../src/lib/cityRoomLighting.ts";
assert.deepEqual(roomFixturePositions,[5,0,-5]);
const on=roomFixtureLights(true),off=roomFixtureLights(false);
assert.equal(on.reduce((a,b)=>a+b.intensity,0),60);assert.equal(off.reduce((a,b)=>a+b.intensity,0),5);
assert.equal(on.length,3);assert.equal(off.length,3);
for(const x of [-6,0,6])for(const z of [-8,-4,0,4,8]){
 assert.ok(estimateRoomFixtureIllumination(x,z,true)>estimateRoomFixtureIllumination(x,z,false)*10);
 assert.equal(estimateRoomFixtureIllumination(x,z,true),estimateRoomFixtureIllumination(-x,z,true));
 assert.ok(Math.abs(estimateRoomFixtureIllumination(x,z,true)-estimateRoomFixtureIllumination(x,-z,true))<1e-12);
}
const baseline=z=>40/(z*z+3.9**2);
assert.ok(estimateRoomFixtureIllumination(0,5,true)>baseline(5)*1.5);
assert.ok(estimateRoomFixtureIllumination(0,0,true)<baseline(0)*1.15);
console.log("PASS distributed fixture profiles, same total off power, symmetric, bounded center and improved off-center estimate");
