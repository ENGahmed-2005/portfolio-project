import assert from "node:assert/strict";
import {coastalFinishMeters,coastalFinishSample,makeCoastalFinish} from "../src/lib/cityCoastalFinish.ts";
for(const kind of ["pavers","pier"]){
 const a=makeCoastalFinish(kind),b=makeCoastalFinish(kind);assert.deepEqual(a,b);
 assert.equal(a.color.length,256*256*4);assert.equal(a.normal.length,a.color.length);
 let min=255,max=0,relief=0;
 for(let i=0;i<a.color.length;i+=4){min=Math.min(min,a.color[i]);max=Math.max(max,a.color[i]);assert(a.color[i]===a.color[i+1]&&a.color[i]===a.color[i+2]&&a.color[i+3]===255);assert(a.normal[i+2]>=230&&a.normal[i+3]===255);relief+=Math.abs(a.normal[i]-128)}
 assert(max-min>20&&min>=140&&relief>500);
 for(const u of [.01,.139,.499,.71,.998])for(const v of [0,.3,.71,.95]){
  const c=coastalFinishSample(kind,u,v),d=coastalFinishSample(kind,u+1,v-1);assert(Math.abs(c.albedo-d.albedo)<1e-9&&Math.abs(c.height-d.height)<1e-9);
 }
 assert(coastalFinishMeters[kind]>2&&coastalFinishMeters[kind]<5);
 console.log(kind,{min,max,relief},"PASS seamless periodic albedo and bounded relief");
}
