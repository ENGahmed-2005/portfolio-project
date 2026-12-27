import assert from "node:assert/strict";
import {idleRoadsterSignal,stepRoadsterSignal,takeRoadsterFrame,roadsterLampLevels} from "../src/lib/cityRoadsterSignal.ts";
let s=stepRoadsterSignal(idleRoadsterSignal,3,1,.1,true);assert(!s.braking);
s=stepRoadsterSignal(s,2.5,-1,.1,true);assert(s.braking&&s.hold>.2);
s=stepRoadsterSignal(s,2.5,0,.1,true);assert(s.braking);
s=stepRoadsterSignal(s,2.5,0,.2,true);assert(!s.braking);
let coast=stepRoadsterSignal({speed:3,hold:0,braking:false},2.5,0,.1,true);assert(coast.braking);
assert(!stepRoadsterSignal({speed:3,hold:0,braking:false},2.98,0,.1,true).braking);
assert(!stepRoadsterSignal({speed:0,hold:0,braking:false},-.5,-1,.1,true).braking);
assert(stepRoadsterSignal({speed:-3,hold:0,braking:false},-2.5,1,.1,true).braking);
assert.deepEqual(stepRoadsterSignal(coast,3,-1,.1,false),idleRoadsterSignal);
assert.deepEqual(stepRoadsterSignal(coast,NaN,0,.1,true),idleRoadsterSignal);
for(const light of ["morning","sunset","night"]){
 const a=roadsterLampLevels(light,false),b=roadsterLampLevels(light,true);assert.equal(a.front,b.front);assert.equal(a.tail,b.tail);assert(b.rear>a.rear&&b.center>a.center);
}
assert(roadsterLampLevels("night",false).front>roadsterLampLevels("morning",false).front);
assert(roadsterLampLevels("night",false).tail>roadsterLampLevels("morning",false).tail);
console.log("PASS bounded original lamps: opposing motion and coasting response, parked reset, daytime/night intensity");

// Slow GPU: the simulation crosses positive speed through reverse between
// two actual frames. The cue is retained for one frame, then resets.
let skipped=stepRoadsterSignal(idleRoadsterSignal,4,1,.1,true);
skipped=stepRoadsterSignal(skipped,2,-1,.16,true);
skipped=stepRoadsterSignal(skipped,.2,-1,.16,true);
skipped=stepRoadsterSignal(skipped,-2,-1,.16,true);
skipped=stepRoadsterSignal(skipped,-4,-1,.16,true);
assert(!skipped.braking&&skipped.pending);
const cue=takeRoadsterFrame(skipped,true);assert(cue.braking&&cue.needsReset&&!cue.next.pending);
const reset=takeRoadsterFrame(cue.next,true);assert(!reset.braking&&!reset.needsReset);
assert.deepEqual(takeRoadsterFrame(skipped,false).next,idleRoadsterSignal);
assert(!takeRoadsterFrame(skipped,false).braking);
console.log("PASS skipped GPU frame retains actual brake cue for one render then restores");
