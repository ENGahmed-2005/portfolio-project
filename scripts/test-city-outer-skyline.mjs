import assert from "node:assert/strict";
import {outerSkyline} from "../src/lib/cityOuterSkyline.ts";
const blocks=outerSkyline();
assert.deepEqual(blocks,outerSkyline());
assert.equal(blocks.length,138);
const coords=new Set();
for(const b of blocks){
 for(const k of ["x","z","w","d","h"])assert(Number.isFinite(b[k]));
 assert(b.w>=8&&b.d>=9&&b.h>=5&&b.h<=20);
 assert(b.x-b.w/2>=171-1e-9||Math.abs(b.z)-b.d/2>=213-1e-9,"background footprint must stay outside playable coordinates with 2m buffer");
 assert(/^#[0-9a-f]{6}$/.test(b.color));
 const key=b.x+":"+b.z;assert(!coords.has(key));coords.add(key);
}
assert(blocks.some(b=>b.z>211)&&blocks.some(b=>b.z<-211)&&blocks.some(b=>b.x>285));
console.log("PASS deterministic outer skyline footprints only, 138 non-interactive background buildings");
