import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js';
import {avatarCadence,residentWalkCadence} from '../src/lib/cityAvatarMotion.ts';
// Decode the actual embedded meshes, bones and animation, but no raster
// rendering is needed for this numerical stance proxy.
globalThis.self=globalThis;
globalThis.createImageBitmap=async()=>({width:1,height:1,close(){}});
const median=a=>{const s=[...a].sort((a,b)=>a-b),m=s.length>>1;return s.length%2?s[m]:(s[m-1]+s[m])/2};
const mean=a=>a.reduce((s,v)=>s+v,0)/a.length;
async function load(file){
 const bytes=fs.readFileSync('public/models/'+file),g=await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength),'');
 const root=new T.Group();g.scene.rotation.y=Math.PI;root.add(g.scene);root.updateMatrixWorld(true);
 const box=new T.Box3().setFromObject(root),size=box.getSize(new T.Vector3());root.scale.setScalar(1.85/size.y);root.updateMatrixWorld(true);
 const bounds=new T.Box3().setFromObject(root),c=bounds.getCenter(new T.Vector3());root.position.set(-c.x,-bounds.min.y,-c.z);root.updateMatrixWorld(true);
 let sole;g.scene.traverse(o=>{if(o.isSkinnedMesh&&o.material.name==='Sole_White')sole=o});assert(sole);
 const points=Array.from({length:sole.geometry.attributes.position.count},(_,i)=>sole.getVertexPosition(i,new T.Vector3()).applyMatrix4(sole.matrixWorld));
 const groups={};for(const side of [-1,1])for(const end of ['toe','heel']){
  const inds=points.flatMap((p,i)=>p.x*side>0&&p.y<.025&&(end==='toe'?p.z<-.09:p.z>.015)?[i]:[]);
  assert(inds.length>=10);groups[(side<0?'L':'R')+end]=inds;
 }return {root,g,sole,groups};
}
function stance(asset,name){
 const {root,g,sole,groups}=asset,clip=g.animations.find(a=>a.name===name);assert(clip);
 const mix=new T.AnimationMixer(g.scene),action=mix.clipAction(clip);action.reset().setLoop(T.LoopOnce,1);action.clampWhenFinished=true;action.play();
 const rate=120,N=Math.floor(clip.duration*rate),poses=[];
 for(let i=0;i<=N;i++){
  mix.setTime(i/rate);root.updateMatrixWorld(true);sole.skeleton.update();const frame={};
  for(const [key,inds] of Object.entries(groups)){
   const p=new T.Vector3();for(const idx of inds)p.add(sole.getVertexPosition(idx,new T.Vector3()).applyMatrix4(sole.matrixWorld));p.multiplyScalar(1/inds.length);frame[key]=p.toArray();
  }poses.push(frame);
 }
 const contact=[];
 for(let i=1;i<poses.length;i++)for(const side of ['L','R']){
  const key=poses[i][side+'toe'][1]<poses[i][side+'heel'][1]?side+'toe':side+'heel',a=poses[i-1][key],b=poses[i][key],v=(b[2]-a[2])*rate;
  // A deliberately bounded, stated stance proxy: lower sole anchor,
  // near floor, moving backward relative to the body.
  if(a[1]<.038&&b[1]<.038&&v>.15)contact.push(v);
 }assert(contact.length>30);
 return contact;
}
const hero=await load('amk-real-avatar.glb'),run=stance(hero,'Run');
for(const speed of [5,6.8]){
 const before=Math.max(.85,Math.min(1.6,speed/4.7)),after=avatarCadence('Run',speed);
 const old=run.map(v=>Math.abs(speed-v*before)),next=run.map(v=>Math.abs(speed-v*after));
 console.log('Run at',speed,'m/s:',{samples:run.length,previousMedian:median(old),candidateMedian:median(next),previousMean:mean(old),candidateMean:mean(next)});
 assert(median(next)<median(old)*.9&&mean(next)<mean(old));
}
assert.equal(avatarCadence('Walk',3.3),Math.max(.55,Math.min(1.75,3.3/2.05)));
const resident=await load('amk-resident.glb'),walk=stance(resident,'Walk');
for(const stature of [.89,.96,.93,1.01]){
 const old=walk.map(v=>Math.abs(1.18-v*stature*.85)),candidate=walk.map(v=>Math.abs(1.18-v*stature*residentWalkCadence(1.18,stature)));
 console.log('Resident at stature',stature,{samples:walk.length,previousMedian:median(old),candidateMedian:median(candidate),previousMean:mean(old),candidateMean:mean(candidate)});
 assert(median(candidate)<median(old)*.8&&mean(candidate)<mean(old));
}
assert(residentWalkCadence(.4,.89)<residentWalkCadence(1.18,.89));
assert(residentWalkCadence(1.18,.89)>residentWalkCadence(1.18,1.01));
console.log('PASS actual rig stance proxy improved; no assertion of full IK or eliminated foot slide');
