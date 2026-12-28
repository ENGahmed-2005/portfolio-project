import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js';
import {neutralAvatarPresence,stepAvatarPresence,avatarPresenceLimits} from '../src/lib/cityAvatarPresence.ts';
import {createAvatarPresenceRig} from '../src/lib/cityAvatarPresenceRig.ts';
globalThis.self=globalThis;globalThis.createImageBitmap=async()=>({width:1,height:1,close(){}});
let state=neutralAvatarPresence();
for(let i=0;i<60;i++)state=stepAvatarPresence(state,{heading:0,look:1.2,speed:0,dt:1/60,enabled:true});
assert(state.headYaw>.2&&state.pitch===0&&state.roll===0);
for(let i=0;i<60;i++){state=stepAvatarPresence(state,{heading:i*.045,look:i*.045,speed:6.8,dt:1/60,enabled:true});assert(Math.abs(state.pitch)<=avatarPresenceLimits.pitch&&Math.abs(state.roll)<=avatarPresenceLimits.roll&&Math.abs(state.headYaw)<=avatarPresenceLimits.headYaw)}
assert(state.pitch<-.04&&state.roll>.04);
for(let i=0;i<90;i++)state=stepAvatarPresence(state,{heading:state.heading,look:state.heading,speed:0,dt:1/60,enabled:true});
assert.equal(state.pitch,0);assert.equal(state.roll,0);assert.equal(state.headYaw,0);
const zero=stepAvatarPresence(state,{heading:3,speed:5,look:1,dt:.016,enabled:false});assert.deepEqual(zero,neutralAvatarPresence(3,5));
assert.deepEqual(stepAvatarPresence(state,{heading:NaN,speed:Infinity,look:0,dt:.016,enabled:true}),neutralAvatarPresence());
let wrap=neutralAvatarPresence(Math.PI-.01,3);wrap=stepAvatarPresence(wrap,{heading:-Math.PI+.01,look:-Math.PI+.01,speed:3,dt:.016,enabled:true});assert(Math.abs(wrap.roll)<.02);
for(const name of ['amk-real-avatar.glb','amk-real-avatar-balanced.glb']){
 const bytes=fs.readFileSync('public/models/'+name),g=await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength),'');
 const parent=new T.Group(),root=new T.Group();parent.rotation.y=1.7;parent.add(root);g.scene.rotation.y=Math.PI;root.add(g.scene);root.updateMatrixWorld(true);
 const pose={...neutralAvatarPresence(1.7,3),headYaw:.2,pitch:-.07,roll:.06};
 const rig=createAvatarPresenceRig(root,parent);assert(rig);
 const chest=root.getObjectByName('Chest'),head=root.getObjectByName('Head'),feet=['Foot_L','Foot_R'].map(n=>root.getObjectByName(n));assert(chest&&head&&feet.every(Boolean));
 const mixer=new T.AnimationMixer(g.scene);mixer.clipAction(g.animations.find(a=>a.name==='Walk')).play();mixer.update(.31);parent.updateMatrixWorld(true);
 const bases=[chest.quaternion.clone(),head.quaternion.clone()],footBefore=feet.map(f=>f.getWorldPosition(new T.Vector3())),p0=parent.position.clone(),q0=parent.quaternion.clone();
 rig.apply(pose);parent.updateMatrixWorld(true);
 assert(chest.quaternion.angleTo(bases[0])>.08);assert(head.quaternion.angleTo(bases[1])>.19);assert(Math.abs(rig.headAngle()-head.quaternion.angleTo(bases[1]))<1e-8);
 assert(feet.every((f,i)=>f.getWorldPosition(new T.Vector3()).distanceTo(footBefore[i])<1e-8));
 assert(parent.position.equals(p0)&&parent.quaternion.angleTo(q0)<1e-7);
 const once=[chest.quaternion.clone(),head.quaternion.clone()];for(let i=0;i<50;i++)rig.apply(pose);
 assert(chest.quaternion.angleTo(once[0])<1e-6&&head.quaternion.angleTo(once[1])<1e-6);
 rig.restore();assert(chest.quaternion.angleTo(bases[0])<1e-6&&head.quaternion.angleTo(bases[1])<1e-6);assert.equal(rig.headAngle(),0);
 rig.restore();assert(chest.quaternion.angleTo(bases[0])<1e-6&&head.quaternion.angleTo(bases[1])<1e-6);
 console.log('PASS actual',name,'animated upper bones respond, foot world transforms and parent position unchanged, no quaternion accumulation');
}
console.log('PASS bounded smoothed head/chest response, shortest-angle wrap, reduced mode neutral and actual embedded rigs');
