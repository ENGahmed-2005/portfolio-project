import assert from "node:assert/strict";
import {roomSurfaceKind,roomSurfaceSample,roomSurfacePixels,roomRunnerPixels} from "../src/lib/cityRoomSurface.ts";
for (const [layout,kind] of [["home","wood"],["library","wood"],["studio","wood"],["contact","wood"],["school","ceramic"],["shop","ceramic"],["cafe","ceramic"],["workshop","concrete"],["gallery","limestone"]])assert.equal(roomSurfaceKind(layout),kind);
const hashes=[];
for(const kind of ["wood","ceramic","concrete","limestone"]){
 for(let i=0;i<100;i++){
  const u=i*.0217,v=i*.1791-.37,a=roomSurfaceSample(kind,u,v);
  assert.equal(a,roomSurfaceSample(kind,u+1,v+1));
  assert(a>=130&&a<=255);
 }
 const x=roomSurfacePixels(kind),y=roomSurfacePixels(kind);assert.equal(x.length,128*128*4);assert.deepEqual(x,y);
 const q=[];for(let i=0;i<x.length;i+=4){assert.equal(x[i],x[i+1]);assert.equal(x[i+1],x[i+2]);assert.equal(x[i+3],255);q.push(x[i])}
 assert(new Set(q).size>25);assert(Math.min(...q)<Math.max(...q)-30);hashes.push(Buffer.from(x).toString("base64"));
}
assert.equal(new Set(hashes).size,4);
assert(roomSurfaceSample("wood",0,.41)<roomSurfaceSample("wood",.063,.41));
assert(roomSurfaceSample("ceramic",.25,.11)<roomSurfaceSample("ceramic",.125,.11));
const runner=roomRunnerPixels();assert.deepEqual(runner,roomRunnerPixels());assert.equal(runner.length,128*128*4);assert(new Set(runner).size>15);
assert.throws(()=>roomSurfacePixels("wood",1024));assert.throws(()=>roomRunnerPixels(1));
console.log("PASS room-specific periodic finish, wood/ceramic seams, deterministic grayscale texture and woven runner");
