import assert from "node:assert/strict";
import {initialRenderScale,sampleRenderScale} from "../src/lib/cityRenderScale.ts";
let state=initialRenderScale,ratio=.82,now=0,reason;
const run=(elapsed,moving,cpuMs=8,software=true,cap=.82,floor=.57)=>{now+=elapsed;const r=sampleRenderScale(state,{now,cpuMs,moving,ratio,cap,floor,software});state=r.state;ratio=r.ratio;reason=r.reason;return r};
for(let i=0;i<8;i++)run(1000,false);assert.equal(ratio,.82);
run(250,true);assert.equal(ratio,.82);for(let i=0;i<3;i++)run(250,true);assert.equal(ratio,.82);run(250,true);assert.equal(ratio,.74);assert.equal(reason,"slow-motion");
for(let i=0;i<50;i++)run(250,true);assert(ratio>=.57&&ratio<=.60);const minimum=ratio;
for(let i=0;i<50;i++)run(25,true);assert.equal(ratio,minimum); // no software upswing
state=initialRenderScale;ratio=.7;now=0;for(let i=0;i<21;i++)run(24,true,8,false,1,.7);assert.equal(ratio,.75);assert.equal(reason,"recovery");
state=initialRenderScale;ratio=.82;now=0;for(let i=0;i<12;i++){run(1000,true);run(25,false)}assert.equal(ratio,.82);
console.log("Adaptive scale ignores idle gaps, reduces only sustained motion, respects floor/cap and recovers gradually on hardware");
