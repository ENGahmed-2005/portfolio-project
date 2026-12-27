import assert from "node:assert/strict";
import {flipCityPhotoRows,readCityPhotoAsync} from "../src/lib/cityPhotoReadback.ts";
const raw=Uint8Array.from([1,2,3,255,4,5,6,255,7,8,9,255,10,11,12,255]);
assert.deepEqual(Array.from(flipCityPhotoRows(raw,2,2)),[7,8,9,255,10,11,12,255,1,2,3,255,4,5,6,255]);
assert.deepEqual(Array.from(flipCityPhotoRows(raw.slice(0,4),1,1)),[1,2,3,255]);
const previous={name:"prior"};let encoded=null;
globalThis.ImageData=class{constructor(data,width,height){this.data=data;this.width=width;this.height=height}};
globalThis.document={createElement(){return {width:0,height:0,getContext(){return {putImageData(info){encoded=info}}},toBlob(cb){setTimeout(()=>cb(new Blob(["synthetic-png"])),0)}}}};
function fake(statuses){
 const gl={drawingBufferWidth:2,drawingBufferHeight:2,PIXEL_PACK_BUFFER:1,PIXEL_PACK_BUFFER_BINDING:2,STREAM_READ:3,RGBA:4,UNSIGNED_BYTE:5,SYNC_GPU_COMMANDS_COMPLETE:6,TIMEOUT_EXPIRED:7,WAIT_FAILED:8,ALREADY_SIGNALED:9,CONDITION_SATISFIED:10,bind:previous,deletedBuffers:0,deletedFences:0,reads:0,copies:0,
 isContextLost(){return false},createBuffer(){return {new:true}},getParameter(){return this.bind},bindBuffer(_target,b){this.bind=b},bufferData(_target,n){assert.equal(n,16)},readPixels(_x,_y,w,h,_format,_type,off){assert.deepEqual([w,h,off],[2,2,0]);this.reads++},fenceSync(){return {sync:true}},flush(){},clientWaitSync(){return statuses.shift()??this.CONDITION_SATISFIED},deleteSync(){this.deletedFences++},deleteBuffer(){this.deletedBuffers++},getBufferSubData(_target,_off,pixels){this.copies++;pixels.set(raw)} };
 return gl;
}
let gl=fake([7,10]),phases=[];const shot=readCityPhotoAsync(gl,x=>phases.push(x));assert.equal(gl.bind,previous);assert.equal(gl.reads,1);assert.equal(gl.copies,0);const blob=await shot.promise;assert(blob.size>0);assert.deepEqual(phases,["enqueue","waiting","copy","encoding","ready"]);assert.deepEqual(Array.from(encoded.data),Array.from(flipCityPhotoRows(raw,2,2)));assert.equal(gl.bind,previous);assert.equal(gl.deletedFences,1);assert.equal(gl.deletedBuffers,1);
gl=fake([7]);phases=[];const cancelled=readCityPhotoAsync(gl,x=>phases.push(x));cancelled.cancel();await assert.rejects(cancelled.promise,/Photo mode closed/);assert.equal(gl.copies,0);assert.equal(gl.bind,previous);assert.equal(gl.deletedFences,1);assert.equal(gl.deletedBuffers,1);
gl=fake([8]);await assert.rejects(readCityPhotoAsync(gl).promise,/Photo read failed/);assert.equal(gl.deletedFences,1);assert.equal(gl.deletedBuffers,1);
console.log("PASS row orientation, asynchronous pack/fence order, binding restoration and cancellation/error cleanup");
