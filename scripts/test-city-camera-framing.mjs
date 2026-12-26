import assert from "node:assert/strict";
import {chooseCityCameraFraming} from "../src/lib/cityCameraFraming.ts";

const standard={x:3,y:1,z:-2,view:0,distance:7.8,height:3.6,walking:true};
{
 const calls=[];
 const r=chooseCityCameraFraming({...standard,clear:(x,y,z,wide)=>{calls.push({x,y,z,wide});return true}});
 assert.equal(r.kind,"nominal");assert.equal(r.arm,7.8);assert.equal(r.yawOffset,0);
 assert.equal(r.confirmed,true);assert.equal(r.wide,true);assert.equal(r.checks,1);
 assert.deepEqual(calls,[{x:3,y:4.6,z:5.8,wide:true}]);
}
{
 const seen=[];
 const options={...standard,clear:(x,y,z,wide)=>{seen.push(wide);return wide&&Math.abs(x-3)>1.2&&z>5}};
 const r=chooseCityCameraFraming(options);
 assert.equal(r.kind,"lateral");assert.equal(r.arm,7.8);assert.ok(Math.abs(r.yawOffset)<=.4);
 assert.ok(r.confirmed&&r.wide&&seen.every(Boolean));
 assert.deepEqual(chooseCityCameraFraming(options),r);
}
{
 const r=chooseCityCameraFraming({...standard,clear:(x,y,z,wide)=>wide&&y<3.6&&z>5});
 assert.equal(r.kind,"lowered");assert.equal(r.arm,7.8);assert.ok(r.y<3.6);
 assert.ok(r.confirmed&&r.wide);
}
{
 const r=chooseCityCameraFraming({...standard,clear:(x,y,z,wide)=>wide&&Math.hypot(x-3,z+2)<6&&y<4.5});
 assert.equal(r.kind,"closer");assert.ok(r.arm<7.8&&r.arm>5);assert.ok(r.confirmed&&r.wide);
}
{
 const r=chooseCityCameraFraming({...standard,clear:(x,y,z,wide)=>wide&&Math.hypot(x-3,z+2)<2.6&&Math.abs(x-3)>1});
 assert.equal(r.kind,"closer");assert.equal(r.arm,2.35);assert.ok(r.confirmed&&r.wide);assert.ok(r.checks<=28);
}
{
 const sequence=[];
 const r=chooseCityCameraFraming({...standard,clear:(x,y,z,wide)=>{sequence.push(wide);return !wide&&Math.abs(x-3)<.05&&z>5}});
 assert.equal(r.kind,"single-ray");assert.ok(r.confirmed&&!r.wide);
 assert.deepEqual(sequence.slice(0,-1),Array(23).fill(true));assert.equal(sequence.at(-1),false);
 assert.ok(r.checks<=28);
}
{
 let calls=0;
 const r=chooseCityCameraFraming({...standard,clear:()=>{calls++;return false}});
 assert.equal(r.kind,"unresolved");assert.equal(r.confirmed,false);assert.equal(r.wide,false);
 assert.equal(r.checks,calls);assert.equal(calls,28);
 assert.ok([r.x,r.y,r.z,r.arm,r.yawOffset].every(Number.isFinite));
 for(const invalid of [{distance:NaN},{height:0},{view:Infinity},{x:Infinity},{distance:-1}]){
  const result=chooseCityCameraFraming({...standard,...invalid,clear:()=>{throw Error("invalid input must not query")}});
  assert.equal(result.kind,"invalid");assert.equal(result.checks,0);assert.equal(result.confirmed,false);
  assert.ok([result.x,result.y,result.z,result.arm,result.yawOffset].every(Number.isFinite));
 }
}
console.log("PASS nominal, lateral, low canopy, closer, safe narrow fallback, unresolved, invalid and deterministic bounded checks");
