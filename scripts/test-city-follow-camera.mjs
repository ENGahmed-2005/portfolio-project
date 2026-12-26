import assert from 'node:assert/strict';
import {followCameraRequest,normalizeFollowCamera,nextFollowCamera,normalizeLookSensitivity,lookSensitivityScale} from '../src/lib/cityFollowCamera.ts';
import {chooseCityCameraFraming} from '../src/lib/cityCameraFraming.ts';
for(const walking of [false,true])for(const f of [0,.2,1])for(const c of [0,.7,1])for(const p of [-2.1,0,2,6])for(const j of [0,.4,1.5]){
 const standard=followCameraRequest('standard',walking,f,c,p,j);
 // Exact numeric identity with the former default camera.
 assert.deepEqual(standard,{distance:walking?9.2+f*4:16.2,height:Math.max(1.8,(walking?3.9+f*.9:7)+p+j*.7),ahead:walking?2.05:4.6,lookHeight:(walking?1.4+f*.9+c*1.0:1.15)+j*.6});
 const near=followCameraRequest('near',walking,f,c,p,j),wide=followCameraRequest('wide',walking,f,c,p,j);
 assert(near.distance<standard.distance&&standard.distance<wide.distance);
 assert(near.height<=standard.height&&standard.height<=wide.height);
 assert(near.ahead<standard.ahead&&standard.ahead<wide.ahead);
 assert(near.lookHeight===standard.lookHeight&&wide.lookHeight===standard.lookHeight);
 for(const pose of [near,standard,wide])assert(Object.values(pose).every(Number.isFinite));
}
assert.equal(normalizeFollowCamera('wide'),'wide');assert.equal(normalizeFollowCamera(null),'standard');
assert.equal(normalizeFollowCamera('injected'),'standard');assert.equal(nextFollowCamera('standard'),'wide');assert.equal(nextFollowCamera('wide'),'near');assert.equal(nextFollowCamera('near'),'standard');
const invalid=followCameraRequest('standard',true,NaN,Infinity,NaN,NaN);assert.deepEqual(invalid,followCameraRequest('standard',true,0,0,0,0));
for(const walking of [true,false])for(const preset of ['near','standard','wide']){
 const r=followCameraRequest(preset,walking,0,0,0,0);
 const options={x:0,y:0,z:0,view:0,distance:r.distance,height:r.height,walking};
 const clear=chooseCityCameraFraming({...options,clear:()=>true});
 assert.equal(clear.arm,r.distance);assert.equal(clear.kind,'nominal');assert(clear.confirmed);
 const limited=chooseCityCameraFraming({...options,clear:(x,y,z)=>Math.hypot(x,z)<=r.distance*.8});
 assert(limited.arm<r.distance&&limited.confirmed&&limited.checks<=28);
 const denied=chooseCityCameraFraming({...options,clear:()=>false});assert(!denied.confirmed&&denied.checks<=28);
}
console.log('PASS exact original defaults, bounded follow requests, invalid preference, near/wide cycle, and existing collision fallback for all six modes.');
const {advanceFollowZoom,normalizeFollowZoom,FOLLOW_ZOOM_MIN,FOLLOW_ZOOM_MAX}=await import('../src/lib/cityFollowCamera.ts');
assert.equal(normalizeFollowZoom(NaN),1);
assert(advanceFollowZoom(1,120)>1&&advanceFollowZoom(1,-120)<1);
assert.equal(advanceFollowZoom(FOLLOW_ZOOM_MAX,9999),FOLLOW_ZOOM_MAX);
assert.equal(advanceFollowZoom(FOLLOW_ZOOM_MIN,-9999),FOLLOW_ZOOM_MIN);
assert.equal(advanceFollowZoom(1,1,1),advanceFollowZoom(1,16,0));
for(const walking of [true,false])for(const preset of ['near','standard','wide']){
 const a=followCameraRequest(preset,walking,0,0,0,0,.72),b=followCameraRequest(preset,walking,0,0,0,0,1.45);
 assert(a.distance<b.distance&&a.height<b.height&&a.ahead<b.ahead&&a.lookHeight===b.lookHeight);
}
console.log('PASS bounded mouse-wheel normalization and existing default-preset identity');

assert.equal(normalizeLookSensitivity(null),"standard");assert.equal(normalizeLookSensitivity("bogus"),"standard");assert.equal(lookSensitivityScale("standard"),1);assert.ok(lookSensitivityScale("slow")<1&&lookSensitivityScale("fast")>1);
