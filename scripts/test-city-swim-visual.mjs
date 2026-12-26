import assert from 'node:assert/strict';
import {swimVisual} from '../src/lib/citySwimVisual.ts';
const rest=swimVisual(0,0,false),moving=swimVisual(2.15,0,false);
assert.equal(rest.blend,0);assert.equal(moving.blend,1);assert(rest.pitch>moving.pitch);assert(rest.y< -1&&moving.y<-.3);
for(let v=0;v<=2.15;v+=.05){
 const pose=swimVisual(v,0,false),anchor=1.43-.12*pose.blend;
 assert(Math.abs(pose.y+Math.cos(pose.pitch)*anchor+.097)<1e-6);
 assert(Number.isFinite(pose.y)&&Number.isFinite(pose.offset));assert(pose.offset>=0);
}
assert.deepEqual(swimVisual(NaN,Infinity,false),rest);
assert.deepEqual(swimVisual(1,.5,true),swimVisual(1,0,true));
console.log('PASS decorative flotation continuity, waterline, bounded bob and reduced motion');
