import assert from 'node:assert/strict';
import * as T from 'three';
import {relaxAvatarIdle,IDLE_ARM_CLEARANCE} from '../src/components/cityAvatarIdleFit.ts';
const angles=[-.65,-.63,-.66],times=[0,.6,1.2];
function arm(name,sgn){const values=angles.flatMap(a=>new T.Quaternion().setFromAxisAngle(new T.Vector3(0,0,1),a*sgn).toArray());return new T.QuaternionKeyframeTrack(name+'.quaternion',times,values)}
let left=arm('UpperArm_L',1),right=arm('UpperArm_R',-1),leg=arm('UpperLeg_L',1),chest=arm('Chest',1),root=new T.VectorKeyframeTrack('Hips.position',times,[0,1,0,0,1.005,0,0,1,0]);
const original=new T.AnimationClip('Idle',1.2,[left,right,leg,chest,root]),snapshot=original.tracks.map(t=>Array.from(t.values)),next=relaxAvatarIdle(original);
assert.equal(next.name,'Idle');assert.equal(next.duration,original.duration);assert.equal(next.tracks.length,5);
for(let i=0;i<5;i++){
 assert.deepEqual(next.tracks[i].times,original.tracks[i].times);assert.deepEqual(Array.from(original.tracks[i].values),snapshot[i]);if(i>=2)assert.deepEqual(next.tracks[i].values,original.tracks[i].values);
}
for(let side=0;side<2;side++)for(let k=0;k<3;k++){
 const q=new T.Quaternion().fromArray(original.tracks[side].values,k*4),r=new T.Quaternion().fromArray(next.tracks[side].values,k*4),delta=r.clone().multiply(q.clone().invert());assert(Math.abs(r.length()-1)<1e-6);assert(Math.abs(delta.z-Math.sin(IDLE_ARM_CLEARANCE/2)*(side===0?1:-1))<1e-5);
}
const run=new T.AnimationClip('Run',1.2,original.tracks);assert.equal(relaxAvatarIdle(run),run);
const missing=new T.AnimationClip('Idle',1.2,[left]);assert.equal(relaxAvatarIdle(missing),missing);
console.log('PASS six-degree symmetric arm relaxation, original timings and all other tracks preserved');
