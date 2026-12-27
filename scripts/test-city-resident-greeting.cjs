const fs=require('fs'),os=require('os'),path=require('path'),assert=require('node:assert/strict'),{execFileSync}=require('child_process');
const T=require('three'),dir=fs.mkdtempSync(path.join(os.tmpdir(),'amk-greeting-'));
try{
 execFileSync(process.execPath,['node_modules/typescript/bin/tsc','src/lib/cityResidentGreeting.ts','src/lib/cityResidentGreetingRig.ts','--module','nodenext','--moduleResolution','nodenext','--target','es2022','--outDir',dir,'--skipLibCheck']);
 fs.symlinkSync(path.resolve('node_modules'),path.join(dir,'node_modules'),'dir');
 const g=require(path.join(dir,'cityResidentGreeting.js')),rig=require(path.join(dir,'cityResidentGreetingRig.js'));
 let c=g.initialResidentGreetingClock;
 c=g.advanceResidentGreeting(c,5000);assert.equal(c.elapsed,0);c=g.advanceResidentGreeting(c,9000);assert.equal(c.elapsed,.2);
 c=g.advanceResidentGreeting(c,8000);assert.equal(c.elapsed,.2);
 assert.deepEqual(g.residentGreetingPose(0),{outward:0,forward:0,elbow:0});
 const end=g.residentGreetingPose(g.RESIDENT_GREETING_DURATION);assert(Object.values(end).every(x=>Math.abs(x)<1e-9));
 for(let t=0;t<=1.5;t+=.01){const q=g.residentGreetingPose(t);assert(q.outward>=0&&q.outward<=.52&&q.forward>=0&&q.forward<=.58&&q.elbow>=0&&q.elbow<=1.51);}
 // Actual existing public-license resident node hierarchy, including original joint rotations.
 const raw=fs.readFileSync('public/models/amk-resident.glb');assert.equal(raw.toString('ascii',0,4),'glTF');
 const model=JSON.parse(raw.toString('utf8',20,20+raw.readUInt32LE(12)));const bones=new Set(model.skins.flatMap(s=>s.joints));
 const nodes=model.nodes.map((n,i)=>{const o=bones.has(i)?new T.Bone():new T.Object3D();o.name=n.name||'';if(n.translation)o.position.fromArray(n.translation);if(n.rotation)o.quaternion.fromArray(n.rotation);if(n.scale)o.scale.fromArray(n.scale);return o;});
 model.nodes.forEach((n,i)=>(n.children||[]).forEach(j=>nodes[i].add(nodes[j])));
 const body=new T.Group();body.position.set(23,1,-8);body.rotation.y=.9;body.scale.setScalar(.89);model.scenes[model.scene||0].nodes.forEach(i=>body.add(nodes[i]));
 body.updateMatrixWorld(true);const upper=body.getObjectByName('UpperArm_R'),lower=body.getObjectByName('LowerArm_R');assert(upper&&lower);
 const pre=nodes.map(o=>o.quaternion.toArray()),root=body.matrixWorld.toArray(),u=upper.quaternion.clone(),l=lower.quaternion.clone();const create=rig.createResidentGreetingRig(body,body);assert(create);
 const pose=g.residentGreetingPose(.60),q=create.apply(pose);assert(q.upper>.35&&q.lower>.5,q);const raised=nodes.map(o=>o.quaternion.toArray());
 assert.deepEqual(create.apply(pose),q);assert.deepEqual(nodes.map(o=>o.quaternion.toArray()),raised);
 for(let i=0;i<nodes.length;i++)if(nodes[i]!==upper&&nodes[i]!==lower)assert.deepEqual(nodes[i].quaternion.toArray(),pre[i]);
 create.restore();assert.deepEqual(upper.quaternion.toArray(),u.toArray());assert.deepEqual(lower.quaternion.toArray(),l.toArray());assert.deepEqual(body.matrixWorld.toArray(),root);
 assert.equal(rig.createResidentGreetingRig(new T.Group(),body),null);
 console.log('PASS bounded render clock, actual generic resident right-arm joints, isolated repeatable gesture and exact restoration');
}finally{fs.rmSync(dir,{recursive:true,force:true})}
